import { describe, expect, it, vi } from 'vitest'
import { mount, type DOMWrapper } from '@vue/test-utils'
import PlazaModelPricingTable from '../PlazaModelPricingTable.vue'
import type { PlazaModel } from '@/api/modelPlaza'

const { copyToClipboard } = vi.hoisted(() => ({
  copyToClipboard: vi.fn().mockResolvedValue(true)
}))

vi.mock('@/composables/useClipboard', () => ({
  useClipboard: () => ({ copyToClipboard })
}))

vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual<typeof import('vue-i18n')>('vue-i18n')
  return {
    ...actual,
    useI18n: () => ({ t: (key: string) => key })
  }
})

function tokenModel(overrides: Partial<PlazaModel> = {}): PlazaModel {
  return {
    name: 'gpt-5.6-sol',
    platform: 'openai',
    pricing: {
      billing_mode: 'token',
      input_price: 5e-6,
      output_price: 30e-6,
      cache_write_price: 6.25e-6,
      cache_write_1h_price: 12.5e-6,
      cache_read_price: 0.5e-6,
      image_input_price: null,
      image_output_price: null,
      per_request_price: null,
      intervals: []
    },
    official_pricing: {
      input_price: 5e-6,
      output_price: 30e-6,
      cache_write_price: 6.25e-6,
      cache_write_1h_price: 12.5e-6,
      cache_read_price: 0.5e-6
    },
    ...overrides
  }
}

function mountTable(
  models: PlazaModel[],
  rateMultiplier = 1,
  userRateMultiplier?: number | null,
  extraProps: Record<string, unknown> = {}
) {
  return mount(PlazaModelPricingTable, {
    props: { models, rateMultiplier, userRateMultiplier: userRateMultiplier ?? null, ...extraProps }
  })
}

async function openDetails(card: Pick<DOMWrapper<Element>, 'get'>) {
  const button = card.get('button[aria-expanded="false"]')
  await button.trigger('click')
  expect(button.attributes('aria-expanded')).toBe('true')
  return card.get(`[id="${button.attributes('aria-controls')}"]`)
}

describe('PlazaModelPricingTable compact cards', () => {
  it('displays only known model capabilities, group and public endpoints', async () => {
    const model = tokenModel({
      metadata: {
        max_input_tokens: 200000, max_output_tokens: 64000,
        supports_reasoning: true, supports_vision: false,
        supported_endpoints: ['/v1/messages', '/v1/responses']
      }
    })
    const wrapper = mountTable([model], 1, null, { groupName: 'Team' })
    expect(wrapper.text()).toContain('200K')
    expect(wrapper.text()).toContain('modelPlaza.card.reasoning')
    expect(wrapper.text()).not.toContain('modelPlaza.card.vision')
    expect(wrapper.get('.model-routing').text()).toContain('Team')
    expect(wrapper.get('.model-routing').text()).toContain('/v1/messages')
    expect(wrapper.get('.model-routing').text()).toContain('+1')
    expect(wrapper.findAll('[data-state="unknown"]')).toHaveLength(24)
    const details = await openDetails(wrapper.get('article'))
    expect(details.text()).toContain('/v1/messages, /v1/responses')
  })

  it('respects hidden throughput and distinguishes partial health coverage', () => {
    const monitorStats = () => ({
      successRate: '97.5%', latency: '2.40s', throughput: null,
      buckets: ['healthy', 'degraded', 'down']
    })
    const card = mountTable([tokenModel()], 1, null, { groupId: 2, monitorStats }).get('article')
    expect(card.get('footer').text()).toContain('2.40s')
    expect(card.get('footer').text()).not.toContain('modelPlaza.card.throughput')
    expect(card.findAll('[data-state="unknown"]')).toHaveLength(21)
    expect(card.findAll('[data-state="down"]')).toHaveLength(1)
  })

  it('shows an explicit unavailable state when pricing is missing', async () => {
    const card = mountTable([{ name: 'unpriced-model', platform: 'openai', pricing: null, official_pricing: null }])
      .get('[data-testid="model-price-card"]')

    expect(card.get('.pricing-unavailable').text()).toBe('modelPlaza.detail.noPricing')
    expect(card.find('.summary-price').exists()).toBe(false)
    await openDetails(card)
    expect(card.find('table').exists()).toBe(false)
    expect(card.find('.model-rate').exists()).toBe(false)
    expect(card.find('button[aria-label="modelPlaza.table.copyModelId"]').exists()).toBe(true)
  })

  it('copies the exact model ID from the clicked pricing card', async () => {
    const model = tokenModel({ name: 'provider/Model-v2' })
    const wrapper = mountTable([tokenModel(), model])
    try {
      const card = wrapper.findAll('[data-testid="model-price-card"]')
        .find(card => card.get('h3').text() === model.name)!
      await card.get('button[aria-label="modelPlaza.table.copyModelId"]').trigger('click')

      expect(copyToClipboard.mock.calls).toEqual([[model.name]])
    } finally {
      wrapper.unmount()
    }
  })

  it.each([
    { enabled: true, multiplier: 1, userRate: 0.05, expected: 1 },
    { enabled: true, multiplier: 0.5, userRate: null, expected: 0.5 },
    { enabled: true, multiplier: 0, userRate: 0.05, expected: 0 },
    { enabled: true, multiplier: -1, userRate: null, expected: 0 },
    { enabled: true, multiplier: null, userRate: 0.05, expected: 1 },
    { enabled: false, multiplier: 1, userRate: 0.05, expected: 0.05 },
    { enabled: false, multiplier: 1, userRate: null, expected: 0.15 }
  ])('uses the video billing multiplier $expected when independent=$enabled', async (tc) => {
    const model = tokenModel({ name: 'video-test', official_pricing: null })
    model.pricing!.billing_mode = 'video'
    model.pricing!.per_request_price = 2
    const wrapper = mountTable([model], 0.15, tc.userRate, {
      imageRateIndependent: true,
      imageRateMultiplier: 9,
      videoRateIndependent: tc.enabled,
      videoRateMultiplier: tc.multiplier
    })
    try {
      const card = wrapper.get('[data-testid="model-price-card"]')
      expect(card.get('.summary-price').text()).toBe(`$${2 * tc.expected}`)
      await openDetails(card)
      expect(card.get('thead th').text()).toBe('modelPlaza.table.perUnitRequest')
      expect(card.get('.base-price').text()).toBe('$2.00')
      expect(card.get('.paid-price').text()).toBe(`$${(2 * tc.expected).toFixed(2)}`)
      expect(card.get('.model-rate').text()).toBe(`${tc.expected}x`)
    } finally {
      wrapper.unmount()
    }
  })

  it('applies video independent rates to resolution tiers', async () => {
    const model = tokenModel({ name: 'video-tier-test', official_pricing: null })
    model.pricing!.billing_mode = 'video'
    model.pricing!.intervals = [{
      min_tokens: 0, max_tokens: null, tier_label: '720p',
      input_price: null, output_price: null, cache_write_price: null,
      cache_read_price: null, per_request_price: 2
    }]
    const wrapper = mountTable([model], 0.15, 0.05, {
      videoRateIndependent: true, videoRateMultiplier: 0.5
    })
    try {
      const card = wrapper.get('[data-testid="model-price-card"]')
      expect(card.get('.summary-price').text()).toBe('$1')
      await openDetails(card)
      expect(card.text()).toContain('720p')
      expect(card.get('.paid-price').text()).toContain('$1.00')
      expect(card.get('.model-rate').text()).toBe('0.5x')
    } finally {
      wrapper.unmount()
    }
  })

  it('summarizes token prices in one strip and expands the base and paid price table', async () => {
    const card = mountTable([tokenModel()], 0.09).get('[data-testid="model-price-card"]')
    const items = card.get('.price-summary').findAll('.price-item[data-price-kind]')
    expect(items.map(item => [item.attributes('data-price-kind'), item.get('.summary-price').text()])).toEqual([
      ['input', '$0.45'],
      ['output', '$2.7'],
      ['cache-read', '$0.045']
    ])
    expect(card.find('table').exists()).toBe(false)
    expect(card.text()).not.toContain('$6.25')
    expect(card.text()).not.toContain('$12.50')
    const panel = await openDetails(card)
    const rows = panel.findAll('.price-row')

    expect(card.findAll('thead th[scope="col"]').map(cell => cell.text())).toEqual([
      'modelPlaza.table.unitPerMillion',
      'modelPlaza.table.originalPrice',
      'modelPlaza.table.paidPrice'
    ])
    expect(rows.map((row) => row.attributes('data-price-kind'))).toEqual([
      'input',
      'output',
      'cache-read'
    ])
    expect(rows.map(row => row.findAll('th[scope="row"], td').map(cell => cell.text()))).toEqual([
      ['modelPlaza.table.input', '$5.00', '$0.45'],
      ['modelPlaza.table.output', '$30.00', '$2.70'],
      ['modelPlaza.table.cacheRead', '$0.50', '$0.045']
    ])
  })

  it('applies the personal rate to the summary and shows the multiplier in details', async () => {
    const card = mountTable([tokenModel()], 1, 0.8).get('[data-testid="model-price-card"]')

    expect(card.find('.model-rate').exists()).toBe(false)
    expect(card.get('[data-price-kind="input"] .summary-price').text()).toBe('$4')
    const panel = await openDetails(card)
    expect(panel.get('.model-rate').text()).toBe('0.8x')
    expect(panel.get('table').text()).not.toContain('0.8x')
    expect(panel.get('[data-price-kind="input"] .base-price').text()).toBe('$5.00')
    expect(panel.get('[data-price-kind="input"] .paid-price').text()).toBe('$4.00')
  })

  it('distinguishes unavailable, zero and high-precision prices', async () => {
    const model = tokenModel()
    model.pricing!.input_price = null
    model.pricing!.output_price = 0
    model.pricing!.cache_read_price = 1.23456789e-8
    const card = mountTable([model], 2).get('[data-testid="model-price-card"]')
    expect(card.findAll('.summary-price').map(cell => cell.text())).toEqual(['-', '$0', '$0.0246913578'])
    await openDetails(card)
    expect(card.findAll('.base-price').map(cell => cell.text())).toEqual(['-', '$0.00', '$0.0123456789'])
    expect(card.findAll('.paid-price').map(cell => cell.text())).toEqual(['-', '$0.00', '$0.0246913578'])
  })

  it('shows configured reasoning multipliers in level order in details', async () => {
    const model = tokenModel({ name: 'gpt-6.3-astra' })
    model.pricing!.reasoning_effort_multipliers = {
      max: 3, xhigh: 2, high: 1.5, medium: 1, low: 0.8, minimal: 0.7, none: 0.5
    }
    const card = mountTable([model]).get('[data-testid="model-price-card"]')
    expect(card.find('[data-reasoning-effort]').exists()).toBe(false)
    const panel = await openDetails(card)
    const badges = panel.findAll('[data-reasoning-effort]')

    expect(badges.map(badge => badge.attributes('data-reasoning-effort'))).toEqual([
      'none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'
    ])
    expect(badges.every(badge => badge.attributes('title') === 'modelPlaza.table.reasoningMultiplierHint')).toBe(true)
    expect(card.text()).toContain('modelPlaza.table.reasoningMultiplierBadge')
  })

  it('does not show unconfigured reasoning charges for Fable models', async () => {
    const card = mountTable([tokenModel({ name: 'claude-fable-5-1' })]).get('[data-testid="model-price-card"]')
    await openDetails(card)
    expect(card.find('[data-reasoning-effort]').exists()).toBe(false)
  })

  it('omits invalid or unsupported reasoning multipliers', async () => {
    const model = tokenModel()
    model.pricing!.reasoning_effort_multipliers = { max: 0, high: Infinity, unknown: 2, low: 1, ultra: 4, persistent: 5 }
    const panel = await openDetails(mountTable([model]).get('[data-testid="model-price-card"]'))
    const badges = panel.findAll('[data-reasoning-effort]')
    expect(badges.map(badge => badge.attributes('data-reasoning-effort'))).toEqual(['low'])
  })

  it('keeps tier and schedule details collapsed and previews paid prices for the selected period', async () => {
    const model = tokenModel({
      pricing: {
        ...tokenModel().pricing!,
        intervals: [{
          min_tokens: 272000,
          max_tokens: null,
          tier_label: '>272K',
          input_price: 10e-6,
          output_price: 45e-6,
          cache_write_price: 12.5e-6,
          cache_write_12h_price: 25e-6,
          cache_read_price: 1e-6,
          per_request_price: null
        }]
      },
      time_pricing: {
        timezone: 'Asia/Shanghai',
        weekdays_only: true,
        periods: [{ start_time: '00:30:00', end_time: '08:30:15', multiplier: 0.5 }]
      }
    })
    const wrapper = mountTable([model], 0.09, 0.2, {
      peakWindow: '06:00-10:00 ×1.5 (UTC+08:00)',
      peakRateMultiplier: 1.5
    })

    expect(wrapper.findAll('[data-testid="model-price-card"]')).toHaveLength(1)
    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('modelPlaza.table.tiers')
    expect(wrapper.text()).not.toContain('modelPlaza.table.periods')
    expect(wrapper.text()).not.toContain('>272K')
    expect(wrapper.text()).not.toContain('00:30')
    const button = wrapper.get('button[aria-expanded="false"]')
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    const panel = wrapper.get(`[id="${button.attributes('aria-controls')}"]`)
    expect(panel.text()).toContain('modelPlaza.table.tiers')
    expect(panel.text()).toContain('modelPlaza.table.periods')
    expect(panel.text()).toContain('>272K')
    expect(panel.text()).toContain('modelPlaza.table.tierHint')
    expect(panel.text()).toContain('Asia/Shanghai')
    expect(panel.text()).toContain('modelPlaza.table.timePricingWeekdays')
    expect(panel.text()).toContain('00:30–08:30:15')
    expect(panel.text()).toContain('UTC+08:00')
    expect(panel.text()).toContain('modelPlaza.table.peakOverlap')
    expect(panel.text()).toContain('modelPlaza.table.cacheWrite30m')
    expect(panel.text()).toContain('availableChannels.pricing.cacheWrite12hPrice')
    expect(panel.text()).not.toContain('availableChannels.pricing.cacheWrite1hPrice')
    const prices = () => panel.findAll('dd').map(row => row.text())
    expect(prices()).toEqual(['$2.00', '$9.00', '$0.20', '$2.50', '$5.00'])
    await panel.get('select').setValue('0')
    expect(prices()).toEqual(['$1.00', '$4.50', '$0.10', '$1.25', '$2.50'])
    await panel.get('input[type="checkbox"]').setValue(true)
    expect(prices()).toEqual(['$1.50', '$6.75', '$0.15', '$1.875', '$3.75'])
    expect(wrapper.findAll('.price-row')).toHaveLength(3)
    await button.trigger('click')
    expect(wrapper.find('select').exists()).toBe(false)
    expect(wrapper.find('table').exists()).toBe(false)
    expect(button.attributes('aria-expanded')).toBe('false')
  })

  it('resolves relative tiers, respects free prices and shows the legacy marginal basis', async () => {
    const model = tokenModel({ platform: 'anthropic', long_context_basis: 'marginal' })
    model.pricing!.intervals = [{
      min_tokens: 0, max_tokens: 1000, input_price: null, input_multiplier: 2,
      output_price: null, cache_read_price: 0, cache_write_price: null, cache_write_multiplier: 2,
      per_request_price: null
    }]
    const wrapper = mountTable([model], 0.5)
    await wrapper.get('button[aria-expanded]').trigger('click')
    expect(wrapper.text()).toContain('modelPlaza.table.tierHintMarginal')
    expect(wrapper.text()).toContain('≤1000')
    expect(wrapper.text()).toContain('availableChannels.pricing.cacheWrite5mPrice')
    expect(wrapper.text()).toContain('availableChannels.pricing.cacheWrite1hPrice')
    expect(wrapper.findAll('dd').map(row => row.text())).toEqual(['$5.00', '$15.00', '$0.00', '$6.25', '$12.50'])
  })

  it('shows only extra cache prices when there is no schedule or tier', async () => {
    const wrapper = mountTable([tokenModel()], 1, 0)
    await wrapper.get('button[aria-expanded]').trigger('click')
    expect(wrapper.findAll('dd').map(row => row.text())).toEqual(['$0.00'])
  })

  it('expands simple prices without extra tiers and preserves a zero peak multiplier', async () => {
    const model = tokenModel()
    model.pricing!.cache_write_price = null
    model.pricing!.cache_write_1h_price = null
    const wrapper = mountTable([model, tokenModel({ name: 'no-pricing', pricing: null })])
    const cards = wrapper.findAll('[data-testid="model-price-card"]')
    expect(wrapper.findAll('button[aria-expanded="false"]')).toHaveLength(2)
    const card = cards.find(candidate => candidate.get('h3').text() === model.name)!
    const panel = await openDetails(card)
    expect(panel.findAll('.price-row')).toHaveLength(3)
    expect(panel.find('dd').exists()).toBe(false)
    expect(panel.find('input[type="checkbox"]').exists()).toBe(false)
    expect(wrapper.findAll('button[aria-expanded="false"]')).toHaveLength(1)
    await wrapper.setProps({ peakWindow: '14:00-18:00 ×0', peakRateMultiplier: 0 })
    await panel.get('input[type="checkbox"]').setValue(true)
    expect(panel.findAll('dd').map(row => row.text())).toEqual(['$0.00', '$0.00', '$0.00'])
  })

  it('keeps token models first and preserves output-price sorting', () => {
    const cheap = tokenModel({
      name: 'gpt-5.6-luna',
      official_pricing: { ...tokenModel().official_pricing!, output_price: 6e-6 }
    })
    const request = tokenModel({
      name: 'search-tool',
      pricing: {
        ...tokenModel().pricing!,
        billing_mode: 'per_request',
        per_request_price: 0.04
      },
      official_pricing: null
    })
    const cards = mountTable([request, cheap, tokenModel()]).findAll('[data-testid="model-price-card"]')

    expect(cards.map((card) => card.get('h3').text())).toEqual([
      'gpt-5.6-sol',
      'gpt-5.6-luna',
      'search-tool'
    ])
  })

  it('shows per-request pricing with original price and effective rate', async () => {
    const model = tokenModel({
      name: 'search-tool',
      pricing: {
        ...tokenModel().pricing!,
        billing_mode: 'per_request',
        per_request_price: 0.04,
        intervals: []
      },
      official_pricing: null
    })
    const card = mountTable([model], 0.5).get('[data-testid="model-price-card"]')

    expect(card.get('.price-summary .summary-price').text()).toBe('$0.02')
    await openDetails(card)
    expect(card.findAll('.price-row')).toHaveLength(1)
    expect(card.get('thead th').text()).toBe('modelPlaza.table.perUnitRequest')
    expect(card.get('.paid-price').text()).toBe('$0.02')
    expect(card.get('.base-price').text()).toBe('$0.04')
    expect(card.get('.model-rate').text()).toBe('0.5x')
  })

  it('keeps image tiers and uses the independent image rate', async () => {
    const model = tokenModel({
      name: 'gpt-image-2',
      pricing: {
        ...tokenModel().pricing!,
        billing_mode: 'image',
        per_request_price: null,
        intervals: [
          { min_tokens: 0, max_tokens: null, tier_label: '1K', input_price: null, output_price: null, cache_write_price: null, cache_read_price: null, per_request_price: 0.02 },
          { min_tokens: 0, max_tokens: null, tier_label: '2K', input_price: null, output_price: null, cache_write_price: null, cache_read_price: null, per_request_price: 0.04 }
        ]
      },
      official_pricing: null
    })
    const card = mountTable([model], 0.1, null, {
      imageRateIndependent: true,
      imageRateMultiplier: 1
    }).get('[data-testid="model-price-card"]')

    await openDetails(card)
    expect(card.get('thead th').text()).toBe('modelPlaza.table.perUnitImage')
    expect(card.findAll('.price-row')).toHaveLength(2)
    expect(card.text()).toContain('1K')
    expect(card.text()).toContain('2K')
    expect(card.text()).toContain('$0.02')
    expect(card.text()).toContain('$0.04')
    expect(card.get('.model-rate').text()).toBe('1x')
  })

  it('uses the concrete platform for same-name model labels and monitor lookups in composite groups', () => {
    const anthropic = tokenModel({ name: 'shared-model', platform: 'anthropic' })
    const openai = tokenModel({ name: 'shared-model', platform: 'openai' })
    const monitorStats = vi.fn((_: number, platform: string) => ({
      successRate: platform === 'openai' ? '97.1%' : '98.2%',
      latency: '0.21s',
      throughput: '25 tok/s',
      buckets: Array(24).fill('healthy')
    }))
    const wrapper = mountTable([anthropic, openai], 1, null, {
      groupId: 42, groupName: 'Multi-provider', monitorStats
    })

    const cards = wrapper.findAll('[data-testid="model-price-card"]')
    expect(cards).toHaveLength(2)
    expect(monitorStats).toHaveBeenCalledWith(42, 'anthropic', 'shared-model')
    expect(monitorStats).toHaveBeenCalledWith(42, 'openai', 'shared-model')
    expect(cards.find(card => card.text().includes('Anthropic'))?.text()).toContain('98.2%')
    expect(cards.find(card => card.text().includes('OpenAI'))?.text()).toContain('97.1%')
  })
})
