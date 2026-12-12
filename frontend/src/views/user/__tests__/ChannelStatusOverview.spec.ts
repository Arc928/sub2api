import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import { getMatrix, getSnapshot } from '@/api/channelMonitorV2'
import type { HealthState, MonitorConfig, MonitorCoverage, MonitorHealth, MonitorMetric } from '@/api/channelMonitorV2'
import messages from '@/i18n/locales/en/channelMonitorV2'
import ChannelStatusOverview from '../ChannelStatusOverview.vue'

vi.mock('@/api/channelMonitorV2')
vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ isAdmin: false }) }))
vi.mock('@/stores/app', () => ({ useAppStore: () => ({ siteName: 'Sub2API', showError: vi.fn() }) }))

const coverage: MonitorCoverage = {
  requested_start: '2026-12-01T06:35:00Z',
  coverage_start: '2026-12-01T06:40:00Z',
  data_through: '2026-12-01T06:50:00Z',
  requested_end: '2026-12-01T06:55:00Z',
  computed_at: '2026-12-01T06:51:00Z',
  coverage_complete: false,
  aggregation_lag_seconds: 60,
  bucket_seconds: 300,
}
const latency = { p50_ms: 2000, p90_ms: 4000, p95_ms: null, avg_ms: 2700, sample_count: 0 }
const metrics: MonitorMetric = {
  request_count: 0, success_requests: 0, error_requests: 0, token_count: 0, rpm: 0, tpm: 0,
  success_rate: 0.8, error_rate: 0.15, cache_rate: 0.88, cache_rate_numerator: 0, cache_rate_denominator: 0,
  ttft: latency, duration: latency,
}
function health(overall: HealthState, score?: number): MonitorHealth {
  return { overall, score, error_rate: overall, ttft: overall, minimum_sample: 50 }
}

let wrapper: ReturnType<typeof mount> | undefined
async function openMonitor() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/monitor', component: ChannelStatusOverview },
      { path: '/dashboard', component: { template: '<div />' } },
    ],
  })
  await router.push('/monitor')
  wrapper = mount(ChannelStatusOverview, {
    global: {
      plugins: [router, createI18n({
        legacy: false, locale: 'en',
        messages: { en: { ...messages, common: { loading: 'Loading', refresh: 'Refresh' } } },
      })],
      stubs: { AppLayout: { template: '<main><slot /></main>' } },
    },
  })
  await flushPromises()
  return { wrapper, router }
}

describe('V2 channel status overview', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    localStorage.removeItem('channel-monitor-desktop-view')
    const bucket = { bucket_start: '2026-12-01T14:40:00+08:00', metrics, health: health('healthy', 94) }
    vi.mocked(getSnapshot).mockResolvedValue({
      config: { refresh_interval_seconds: 300 } as MonitorConfig,
      metrics, coverage, health: bucket.health, trend: [bucket],
    })
    vi.mocked(getMatrix).mockResolvedValue({
      coverage,
      group_by: 'platform_group',
      items: [
        { platform: 'openai', group_id: 1, group_name: 'Pro', group_rate_multiplier: 0.135, metrics, health: bucket.health, buckets: [bucket] },
        { platform: 'openai', group_id: 2, group_name: 'Free', group_rate_multiplier: 0, metrics, health: health('warning'), buckets: [bucket] },
        { platform: 'grok', group_id: 3, group_name: 'Low volume', metrics, health: health('unknown'), buckets: [bucket] },
        { platform: 'grok', group_id: 4, group_name: 'Idle', metrics, health: health('unknown'), buckets: [] },
        { platform: 'gemini', metrics, health: health('unknown'), buckets: [] },
      ],
    })
  })
  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('shows group rates, metrics, and interval details using redacted public data', async () => {
    const { wrapper } = await openMonitor()
    const summary = wrapper.get('section[aria-label="Selected range summary"]').text()
    expect(summary).toContain('Healthy groups / total (90m)')
    expect(summary).toContain('1 / 4')
    expect(summary).toContain('80.0%')
    expect(wrapper.get('thead').text()).toContain('Base rate')
    expect(wrapper.get('thead').text()).toContain('90m status')
    expect(wrapper.findAll('table')).toHaveLength(2)
    const rows = wrapper.findAll('tbody tr')
    expect(rows[0].findAll('td').slice(0, 5).map((cell) => cell.text())).toEqual([
      '0.135×', 'Healthy', '80.0%', '88.0%', '2.7s',
    ])
    expect(rows[1].text()).toContain('0×')
    expect(rows[1].text()).toContain('Unstable')
    expect(rows[2].text()).toContain('Insufficient samples')
    expect(rows[3].text()).toContain('No data')

    const cells = rows[0].findAll('[role="img"]')
    expect(cells).toHaveLength(4)
    expect(cells[0].attributes('aria-label')).toContain('No statistics')
    expect(cells[1].attributes('aria-label')).toContain('Health score 94')
    expect(cells[1].attributes('aria-label')).toContain('Success rate 80.0%')
    expect(cells[1].attributes('aria-label')).toContain('Error rate 15.0%')
    expect(cells[2].attributes('aria-label')).toContain('No traffic')
    await cells[1].trigger('focus')
    expect(document.body.querySelector('[role="tooltip"]')?.textContent).toContain('AVG 2.7s · P50 2.0s · P90 4.0s')
    await cells[1].trigger('keydown', { key: 'Escape' })
    expect(document.body.querySelector('[role="tooltip"]')).toBeNull()
  })

  it('links to details and a single group within the selected time range', async () => {
    const { wrapper, router } = await openMonitor()
    await wrapper.get('select').setValue('7d')
    await flushPromises()
    const details = wrapper.get('a.btn-primary')
    expect(details.text()).toContain('Detailed monitoring')
    expect(router.resolve(details.attributes('href')).query).toEqual({ range: '7d', trend_view: 'cards' })
    await wrapper.get('tbody th a').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({
      range: '7d', platform: 'openai', group: '1', trend_view: 'pulse', group_by: 'platform_model',
    })
  })

  it('pauses while hidden, refreshes once on return and cancels polling on unmount', async () => {
    vi.useFakeTimers()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    const { wrapper: view } = await openMonitor()
    hidden.mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(600_000)
    expect(getSnapshot).toHaveBeenCalledTimes(1)
    hidden.mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()
    expect(getSnapshot).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(300_000)
    expect(getSnapshot).toHaveBeenCalledTimes(3)
    view.unmount()
    wrapper = undefined
    await vi.advanceTimersByTimeAsync(300_000)
    expect(getSnapshot).toHaveBeenCalledTimes(3)
  })

  it('changes the time window, refreshes, and switches layouts', async () => {
    const { wrapper, router } = await openMonitor()
    await wrapper.get('select').setValue('24h')
    await flushPromises()
    expect(router.currentRoute.value.query.range).toBe('24h')
    expect(getMatrix).toHaveBeenLastCalledWith(
      { range: '24h', platforms: [], models: [], groupIds: [] }, 'platform_group', false, expect.anything()
    )
    expect(wrapper.get('thead').text()).toContain('24h health (old → new)')
    expect(wrapper.get('.responsive-groups .monitor-status').attributes('data-label')).toBe('24h status')
    expect(wrapper.get('.monitor-trend').attributes('data-label')).toBe('24h health (old → new)')
    await wrapper.get('button[aria-label="Refresh"]').trigger('click')
    await flushPromises()
    expect(getMatrix).toHaveBeenCalledTimes(3)
    await wrapper.get('button[aria-pressed="false"]').trigger('click')
    expect(wrapper.find('.responsive-groups').exists()).toBe(false)
    expect(wrapper.get('button[aria-pressed="true"]').text()).toContain('Responsive view')
    expect(localStorage.getItem('channel-monitor-desktop-view')).toBe('true')
  })
})
