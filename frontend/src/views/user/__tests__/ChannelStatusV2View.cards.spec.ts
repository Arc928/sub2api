import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { MonitorCoverage, MonitorDimensions, MonitorHealth, MonitorMetric } from '@/api/channelMonitorV2'
import * as api from '@/api/channelMonitorV2'
import FilterMultiSelect from '@/features/channel-monitor-v2/FilterMultiSelect.vue'
import messages from '@/i18n/locales/en/channelMonitorV2'
import ChannelStatusV2View from '../ChannelStatusV2View.vue'

vi.mock('@/api/channelMonitorV2')
vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ isAdmin: false }) }))
vi.mock('@/stores/app', () => ({ useAppStore: () => ({ showError: vi.fn() }) }))

const coverage: MonitorCoverage = {
  requested_start: '2026-12-01T06:40:00Z',
  coverage_start: '2026-12-01T06:40:00Z',
  data_through: '2026-12-01T06:50:00Z',
  requested_end: '2026-12-01T06:55:00Z',
  computed_at: '2026-12-01T06:51:00Z',
  coverage_complete: false,
  aggregation_lag_seconds: 60,
  bucket_seconds: 300,
}
const metrics: MonitorMetric = {
  success_requests: 0,
  error_requests: 0,
  request_count: 0,
  token_count: 0,
  rpm: 0,
  tpm: 0,
  success_rate: 0.94,
  error_rate: 0.04,
  cache_rate: 0.88,
  cache_rate_numerator: 0,
  cache_rate_denominator: 0,
  ttft: { p50_ms: 2700, p95_ms: null, avg_ms: 3000, sample_count: 0 },
  duration: { p50_ms: null, p95_ms: null, avg_ms: null, sample_count: 0 },
}
const health: MonitorHealth = {
  overall: 'healthy', error_rate: 'healthy', ttft: 'healthy', minimum_sample: 50,
}

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en: { ...messages, common: { loading: 'Loading', refresh: 'Refresh' } } },
})
let wrapper: ReturnType<typeof mount> | undefined

async function openMonitor(query = '') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/monitor', component: ChannelStatusV2View }],
  })
  await router.push('/monitor' + query)
  wrapper = mount(ChannelStatusV2View, {
    global: {
      plugins: [i18n, router],
      stubs: { AppLayout: { template: '<div><slot /></div>' }, MonitorTrendChart: true, RelayPulseMatrix: true },
    },
  })
  await flushPromises()
  return { wrapper, router }
}

describe('V2 channel monitor card view', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(api.getDimensions).mockResolvedValue({ platforms: [], groups: [], models: [] })
    vi.mocked(api.getModels).mockResolvedValue({ coverage, items: [] })
    vi.mocked(api.getSnapshot).mockResolvedValue({
      config: {} as Awaited<ReturnType<typeof api.getSnapshot>>['config'],
      coverage,
      metrics,
      health,
      trend: [],
    })
    vi.mocked(api.getMatrix).mockImplementation(async (_filter, group_by) => ({
      group_by,
      coverage,
      items: [
        {
          platform: 'openai', group_id: 1, group_name: 'Pro', metrics, health,
          buckets: [{ bucket_start: '2026-12-01T14:40:00+08:00', metrics, health }],
        },
        { platform: 'grok', group_id: 2, group_name: 'Super', metrics, health, buckets: [] },
      ],
    }))
  })

  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('opens a group link and returns to the overview with just the selected range', async () => {
    const { wrapper, router } = await openMonitor('?range=7d&platform=openai&group=1&trend_view=pulse&group_by=platform_model')
    expect(api.getMatrix).toHaveBeenCalledWith(
      { range: '7d', platforms: ['openai'], groupIds: [1], models: [] }, 'platform_model', false, expect.anything(),
    )
    const back = wrapper.get('header a')
    expect(back.text()).toContain('Back to overview')
    await back.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ range: '7d' })
  })

  it('defers loading hidden details and resumes fast polling during historical backfill', async () => {
    vi.useFakeTimers()
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    vi.mocked(api.getSnapshot).mockResolvedValueOnce({
      config: {} as Awaited<ReturnType<typeof api.getSnapshot>>['config'],
      coverage: { ...coverage, bootstrap: { active: true, progress_percent: 20 } },
      metrics, health, trend: [],
    })
    await openMonitor('?trend_view=cards')
    expect(api.getSnapshot).not.toHaveBeenCalled()
    hidden.mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()
    expect(api.getSnapshot).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(api.getSnapshot).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(api.getSnapshot).toHaveBeenCalledTimes(2)
    hidden.mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(300_000)
    expect(api.getSnapshot).toHaveBeenCalledTimes(2)
  })

  it('shows actual success alongside the scored error rate for the snapshot and model rows', async () => {
    vi.mocked(api.getModels).mockResolvedValueOnce({
      coverage,
      items: [{ platform: 'openai', model: 'gpt-5', metrics: { ...metrics, success_rate: 0 }, health }],
    })
    const { wrapper } = await openMonitor('?trend_view=pulse')
    const summary = wrapper.get('section[aria-label="Selected range summary"]').text()
    expect(summary).toContain('94.0%')
    expect(summary).toContain('Error rate 4.0%')
    expect(wrapper.get('tbody tr').text()).toContain('0.00%')
  })

  it('opens cards by default and shows traffic even when public request counts are redacted', async () => {
    const { wrapper } = await openMonitor()
    const cards = wrapper.findAll('article')

    expect(api.getMatrix).toHaveBeenCalledWith(expect.anything(), 'platform_group', false, expect.anything())
    expect(cards).toHaveLength(2)
    expect(cards[0].text()).toContain('94.0%')
    expect(cards[0].text()).toContain('88.0%')
    expect(cards[0].text()).toContain('2.7s')
    expect(cards[1].findAll('dd').map((metric) => metric.text())).toEqual(['—', '—', '—'])
    const intervals = cards[0].findAll('[role="img"][title]')
    expect(intervals).toHaveLength(3)
    expect(intervals[0].attributes('title')).toContain('Success rate 94.0%')
    expect(intervals[1].attributes('title')).toContain('No traffic')
    expect(intervals[2].attributes('title')).toContain('No statistics')

    await intervals[0].trigger('focus')
    expect(document.body.querySelector('[role="tooltip"]')?.textContent).toContain('Success rate 94.0%')
    await intervals[0].trigger('blur')
    expect(document.body.querySelector('[role="tooltip"]')).toBeNull()

    const buttons = wrapper.findAll('button')
    const platformButtons = wrapper.findAll('button[aria-controls]').filter((button) => button.attributes('aria-expanded') === 'true')
    const grids = cards.map((card) => card.element.parentElement!)
    expect(platformButtons).toHaveLength(2)
    const collapseAll = buttons.find((button) => button.text() === 'Collapse all')!
    await collapseAll.trigger('click')
    expect(platformButtons.every((button) => button.attributes('aria-expanded') === 'false')).toBe(true)
    expect(grids.every((grid) => grid.style.display === 'none')).toBe(true)
    await buttons.find((button) => button.text() === 'Expand all')!.trigger('click')
    expect(platformButtons.every((button) => button.attributes('aria-expanded') === 'true')).toBe(true)
    expect(grids.every((grid) => grid.style.display === '')).toBe(true)
  })

  it('retains a linked matrix dimension, avoids redundant fetches via line view, and fetches platform groups for cards', async () => {
    const { wrapper, router } = await openMonitor('?trend_view=pulse&group_by=platform_model')
    expect(wrapper.find('relay-pulse-matrix-stub').exists()).toBe(true)
    expect(api.getMatrix).toHaveBeenCalledTimes(1)
    expect(api.getMatrix).toHaveBeenCalledWith(expect.anything(), 'platform_model', false, expect.anything())

    await wrapper.findAll('button').find((button) => button.text() === 'Line chart')!.trigger('click')
    await flushPromises()
    expect(wrapper.find('monitor-trend-chart-stub').exists()).toBe(true)

    await wrapper.findAll('button').find((button) => button.text() === 'Pulse matrix')!.trigger('click')
    await flushPromises()
    expect(wrapper.find('relay-pulse-matrix-stub').exists()).toBe(true)
    expect(api.getMatrix).toHaveBeenCalledTimes(1)

    await wrapper.findAll('button').find((button) => button.text() === 'Group cards')!.trigger('click')
    await flushPromises()
    expect(wrapper.findAll('article')).toHaveLength(2)
    expect(api.getMatrix).toHaveBeenCalledTimes(2)
    expect(api.getMatrix).toHaveBeenLastCalledWith(expect.anything(), 'platform_group', false, expect.anything())
    expect(router.currentRoute.value.query).toMatchObject({ trend_view: 'cards', group_by: 'platform_model' })
  })

  it('keeps loading the filter catalog while switching to cards', async () => {
    let resolveCatalog!: (value: MonitorDimensions) => void
    vi.mocked(api.getDimensions).mockReturnValueOnce(
      new Promise((resolve) => { resolveCatalog = resolve })
    )
    const { wrapper } = await openMonitor('?trend_view=pulse&group_by=platform_model')
    const signal = vi.mocked(api.getDimensions).mock.calls[0][2]

    await wrapper.findAll('button').find((button) => button.text() === 'Group cards')!.trigger('click')
    expect(signal?.aborted).toBe(false)
    resolveCatalog({
      platforms: [{ value: 'openai', label: 'OpenAI', request_count: 0 }],
      groups: [{ id: 1, name: 'Pro', platform: 'openai', request_count: 0 }],
      models: [{ value: 'gpt-5', label: 'GPT-5', platform: 'openai', request_count: 0 }],
    })
    await flushPromises()

    expect(wrapper.findAll('article')).toHaveLength(2)
    expect(api.getDimensions).toHaveBeenCalledTimes(1)
    expect(wrapper.findAllComponents(FilterMultiSelect).map((picker) => picker.props('options'))).toEqual([
      [{ value: 'openai', label: 'OpenAI' }],
      [{ value: '1', label: 'openai / Pro' }],
      [{ value: 'gpt-5', label: 'openai / GPT-5' }],
    ])
  })

  it('ignores a stale filter catalog after the range changes', async () => {
    let resolveCatalog!: (value: MonitorDimensions) => void
    vi.mocked(api.getDimensions)
      .mockReturnValueOnce(new Promise((resolve) => { resolveCatalog = resolve }))
      .mockResolvedValueOnce({
        platforms: [{ value: 'grok', label: 'Grok', request_count: 0 }],
        groups: [],
        models: [],
      })
    const { wrapper } = await openMonitor()
    const signal = vi.mocked(api.getDimensions).mock.calls[0][2]

    await wrapper.findAll('button').find((button) => button.text() === '24h')!.trigger('click')
    await flushPromises()
    expect(signal?.aborted).toBe(true)
    expect(api.getDimensions).toHaveBeenLastCalledWith(
      { range: '24h', platforms: [], groupIds: [], models: [] }, false, expect.anything()
    )

    resolveCatalog({
      platforms: [{ value: 'openai', label: 'OpenAI', request_count: 0 }],
      groups: [],
      models: [],
    })
    await flushPromises()
    expect(wrapper.getComponent(FilterMultiSelect).props('options')).toEqual([{ value: 'grok', label: 'Grok' }])
  })

  it('distinguishes insufficient samples from no data in cards and platform summaries', async () => {
    const unknownHealth: MonitorHealth = { ...health, overall: 'unknown', error_rate: 'unknown', ttft: 'unknown' }
    vi.mocked(api.getMatrix).mockResolvedValueOnce({
      group_by: 'platform_group',
      coverage,
      items: [
        {
          platform: 'openai', group_id: 1, group_name: 'Pro', metrics, health: unknownHealth,
          buckets: [{ bucket_start: coverage.requested_start, metrics, health: unknownHealth }],
        },
        { platform: 'openai', group_id: 2, group_name: 'Team', metrics, health: unknownHealth, buckets: [] },
        { platform: 'grok', group_id: 3, group_name: 'Super', metrics, health: unknownHealth, buckets: [] },
      ],
    })

    const { wrapper } = await openMonitor()
    const cards = wrapper.findAll('article')
    expect(cards.map((card) => card.get('header > span').text())).toEqual([
      'Insufficient samples', 'No data', 'No data',
    ])
    expect(cards[0].get('dl').text()).toContain('94.0%')
    expect(cards[0].get('[role="img"]').attributes('title')).toContain('Insufficient samples')
    const platformButtons = wrapper.findAll('button[aria-controls]')
    expect(platformButtons[0].text()).toContain('Insufficient samples')
    expect(platformButtons[1].text()).toContain('No data')
  })

  it('shows empty state instead of blank container when switching to cards fails', async () => {
    const { wrapper } = await openMonitor('?trend_view=pulse&group_by=platform_model')
    expect(wrapper.find('relay-pulse-matrix-stub').exists()).toBe(true)

    vi.mocked(api.getMatrix).mockRejectedValueOnce(new Error('network error'))
    await wrapper.findAll('button').find((button) => button.text() === 'Group cards')!.trigger('click')
    await flushPromises()

    expect(wrapper.findAll('article')).toHaveLength(0)
    expect(wrapper.text()).toContain('No data to display')
  })
})
