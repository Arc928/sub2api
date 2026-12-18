import { flushPromises } from '@vue/test-utils'
import { effectScope, nextTick, reactive, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getPlazaMatrix, type HealthState, type MonitorMatrixResponse } from '@/api/channelMonitorV2'
import type { ModelPlazaGroup } from '@/api/modelPlaza'
import { usePlazaMonitor } from '../usePlazaMonitor'

vi.mock('@/api/channelMonitorV2', () => ({ getPlazaMatrix: vi.fn() }))
vi.mock('@/stores/app', () => ({ useAppStore: () => ({ cachedPublicSettings: settings }) }))

const settings = reactive({
  channel_monitor_enabled: true,
  channel_monitor_mode: 'v2',
  channel_monitor_hide_throughput: false
})
const latency = { p50_ms: 270, p95_ms: null, avg_ms: 450, sample_count: 0 }
const metrics = {
  success_requests: 0, error_requests: 0, request_count: 0, token_count: 0, rpm: 0, tpm: 1500,
  error_rate: 0.01, success_rate: 0.95, cache_rate: 0, cache_rate_numerator: 0, cache_rate_denominator: 0,
  ttft: latency, duration: { ...latency, p50_ms: 3000 }
}
const health = { overall: 'healthy', error_rate: 'healthy', ttft: 'healthy', minimum_sample: 10 } as const
function bucket(start: string, overall: HealthState) {
  return { bucket_start: start, metrics, health: { ...health, overall } }
}
const row = {
  group_id: 7, platform: 'openai', model: 'alpha', metrics, health,
  buckets: [
    bucket('2026-12-01T23:00:00Z', 'critical'),
    bucket('2026-12-01T08:00:00+08:00', 'healthy'),
    bucket('2026-12-01T02:00:00Z', 'warning')
  ]
}
const matrix: MonitorMatrixResponse = {
  group_by: 'platform_group_model',
  coverage: {
    requested_start: '2026-12-01T00:00:00Z', requested_end: '2026-12-02T00:00:00Z',
    coverage_start: '2026-12-01T00:00:00Z', data_through: '2026-12-01T23:55:00Z',
    computed_at: '2026-12-01T23:55:00Z', bucket_seconds: 3600, aggregation_lag_seconds: 0, coverage_complete: true
  },
  items: [
    { ...row, ttft_90m_avg_ms: 2731.5 },
    { ...row, platform: 'gemini', metrics: { ...metrics, success_rate: 0, tpm: 0 } },
    { ...row, group_id: 8, buckets: [] },
    { ...row, model: '__other__' }
  ]
}

let scope: ReturnType<typeof effectScope>
function setup(authenticated = true) {
  const groups = ref([{ id: 7, platform: 'composite' }, { id: 8 }] as ModelPlazaGroup[])
  const signedIn = ref(authenticated)
  const lookup = scope.run(() => usePlazaMonitor(groups, signedIn))!
  return { groups, signedIn, lookup }
}

describe('usePlazaMonitor', () => {
  beforeEach(() => {
    scope = effectScope()
    settings.channel_monitor_enabled = true
    settings.channel_monitor_mode = 'v2'
    settings.channel_monitor_hide_throughput = false
    vi.mocked(getPlazaMatrix).mockReset().mockResolvedValue(matrix)
  })
  afterEach(() => {
    scope.stop()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('batches the catalog, matches exact group/platform/model and aligns sparse hours', async () => {
    const { lookup } = setup()
    await flushPromises()
    const stats = lookup(7, 'openai', 'alpha')
    expect(stats).toMatchObject({ successRate: '95.0%', latency: '2.73s', throughput: '25 tok/s' })
    expect(stats?.buckets).toEqual(['healthy', 'unknown', 'degraded', ...Array(20).fill('unknown'), 'down'])
    expect(lookup(7, 'gemini', 'alpha')).toMatchObject({ successRate: '0.00%', latency: '—', throughput: '0 tok/s' })
    expect(lookup(8, 'openai', 'alpha')).toBeUndefined()
    expect(lookup(7, 'openai', 'ALPHA')).toBeUndefined()
    expect(lookup(7, 'openai', '__other__')).toBeUndefined()
    expect(getPlazaMatrix).toHaveBeenCalledTimes(1)
  })

  it('does not request anonymous, disabled, v1 or empty catalogs and clears data on logout', async () => {
    const { groups, signedIn, lookup } = setup(false)
    expect(getPlazaMatrix).not.toHaveBeenCalled()
    settings.channel_monitor_mode = 'v1'
    signedIn.value = true
    await nextTick()
    settings.channel_monitor_enabled = false
    settings.channel_monitor_mode = 'v2'
    await nextTick()
    const catalog = groups.value
    groups.value = []
    settings.channel_monitor_enabled = true
    await nextTick()
    expect(getPlazaMatrix).not.toHaveBeenCalled()
    groups.value = catalog
    await flushPromises()
    expect(lookup(7, 'openai', 'alpha')).toBeDefined()
    signedIn.value = false
    await nextTick()
    expect(lookup(7, 'openai', 'alpha')).toBeUndefined()
  })

  it('hides throughput even before data arrives and for models with no samples', async () => {
    settings.channel_monitor_hide_throughput = true
    const { lookup } = setup()
    expect(lookup(7, 'openai', 'alpha')?.throughput).toBeNull()
    await flushPromises()
    expect(lookup(7, 'openai', 'alpha')).toMatchObject({ latency: '2.73s', throughput: null })
    expect(lookup(8, 'openai', 'alpha')).toEqual({
      successRate: '—', latency: '—', throughput: null, buckets: Array(24).fill('unknown')
    })
  })

  it('refreshes after five minutes, keeps data on failure and stops on logout', async () => {
    vi.useFakeTimers()
    const { signedIn, lookup } = setup()
    await flushPromises()
    vi.mocked(getPlazaMatrix).mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ ...matrix, items: [{ ...row, ttft_90m_avg_ms: 295 }] })
    await vi.advanceTimersByTimeAsync(299_999)
    expect(getPlazaMatrix).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(getPlazaMatrix).toHaveBeenCalledTimes(2)
    expect(lookup(7, 'openai', 'alpha')?.latency).toBe('2.73s')
    await vi.advanceTimersByTimeAsync(300_000)
    expect(lookup(7, 'openai', 'alpha')?.latency).toBe('0.30s')
    signedIn.value = false
    await nextTick()
    await vi.advanceTimersByTimeAsync(300_000)
    expect(getPlazaMatrix).toHaveBeenCalledTimes(3)
    expect(lookup(7, 'openai', 'alpha')).toBeUndefined()
  })

  it('pauses while hidden and refreshes on return without reviving a disposed scope', async () => {
    vi.useFakeTimers()
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    const { lookup } = setup()
    await flushPromises()
    visibility.mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(600_000)
    expect(getPlazaMatrix).toHaveBeenCalledTimes(1)
    vi.mocked(getPlazaMatrix).mockResolvedValueOnce({ ...matrix, items: [row] })
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()
    expect(lookup(7, 'openai', 'alpha')?.latency).toBe('—')
    expect(lookup(7, 'openai', 'alpha')?.buckets).toHaveLength(24)
    scope.stop()
    await vi.advanceTimersByTimeAsync(300_000)
    expect(getPlazaMatrix).toHaveBeenCalledTimes(2)
  })

  it('ignores late responses and tolerates an unavailable matrix', async () => {
    let resolve!: (value: MonitorMatrixResponse) => void
    vi.mocked(getPlazaMatrix).mockReturnValueOnce(new Promise(done => { resolve = done }))
      .mockRejectedValueOnce({ status: 404 })
    const { groups, lookup } = setup()
    const firstSignal = vi.mocked(getPlazaMatrix).mock.calls[0][0]
    groups.value = [groups.value[0]]
    await flushPromises()
    expect(firstSignal?.aborted).toBe(true)
    resolve(matrix)
    await flushPromises()
    expect(lookup(7, 'openai', 'alpha')).toBeUndefined()
    scope.stop()
    expect(vi.mocked(getPlazaMatrix).mock.calls[1][0].aborted).toBe(true)
  })
})
