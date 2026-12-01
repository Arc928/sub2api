import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { MonitorCoverage, MonitorHealth, MonitorMetric } from '@/api/channelMonitorV2'
import * as api from '@/api/channelMonitorV2'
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
  error_rate: 0.06,
  cache_rate: 0.88,
  cache_rate_numerator: 0,
  cache_rate_denominator: 0,
  ttft: { p50_ms: 2700, avg_ms: 3000, sample_count: 0 },
  duration: { p50_ms: null, avg_ms: null, sample_count: 0 },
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

  afterEach(() => wrapper?.unmount())

  it('opens cards by default and shows traffic even when public request counts are redacted', async () => {
    const { wrapper } = await openMonitor()
    const cards = wrapper.findAll('article')

    expect(api.getMatrix).toHaveBeenCalledWith(expect.anything(), 'platform_group', false, expect.anything())
    expect(cards).toHaveLength(2)
    expect(cards[0].text()).toContain('94.0%')
    expect(cards[0].text()).toContain('88.0%')
    expect(cards[0].text()).toContain('2.7s')
    expect(cards[1].findAll('dd').slice(0, 2).map((metric) => metric.text())).toEqual(['—', '—'])
    const intervals = cards[0].findAll('[role="img"][title]')
    expect(intervals).toHaveLength(3)
    expect(intervals[0].attributes('title')).toContain('Success rate 94.0%')
    expect(intervals[1].attributes('title')).toContain('No traffic')
    expect(intervals[2].attributes('title')).toContain('No statistics')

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

  it('retains a linked matrix dimension and fetches platform groups when switching to cards', async () => {
    const { wrapper, router } = await openMonitor('?trend_view=pulse&group_by=platform_model')
    expect(wrapper.find('relay-pulse-matrix-stub').exists()).toBe(true)
    expect(api.getMatrix).toHaveBeenCalledWith(expect.anything(), 'platform_model', false, expect.anything())

    await wrapper.findAll('button').find((button) => button.text() === 'Group cards')!.trigger('click')
    await flushPromises()
    expect(wrapper.findAll('article')).toHaveLength(2)
    expect(api.getMatrix).toHaveBeenLastCalledWith(expect.anything(), 'platform_group', false, expect.anything())
    expect(router.currentRoute.value.query).toMatchObject({ trend_view: 'cards', group_by: 'platform_model' })
  })
})
