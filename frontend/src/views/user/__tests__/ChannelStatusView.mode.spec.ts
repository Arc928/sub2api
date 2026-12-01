import { describe, expect, it, vi, beforeEach } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'

const isV1 = vi.fn(() => false)

vi.mock('@/utils/featureFlags', () => ({
  isChannelMonitorV1Mode: () => isV1(),
}))

vi.mock('../ChannelStatusV1View.vue', () => ({
  default: defineComponent({ name: 'ChannelStatusV1View', setup: () => () => h('div', { 'data-testid': 'v1' }) }),
}))
vi.mock('../ChannelStatusV2View.vue', () => ({
  default: defineComponent({ name: 'ChannelStatusV2View', setup: () => () => h('div', { 'data-testid': 'v2' }) }),
}))

vi.mock('../ChannelStatusOverview.vue', () => ({
  default: defineComponent({ name: 'ChannelStatusOverview', setup: () => () => h('div', { 'data-testid': 'overview' }) }),
}))

import ChannelStatusView from '../ChannelStatusView.vue'

async function openMonitor(path = '/monitor') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/monitor', component: ChannelStatusView }],
  })
  await router.push(path)
  return mount(ChannelStatusView, { global: { plugins: [router] } })
}

describe('ChannelStatusView mode switch', () => {
  beforeEach(() => {
    isV1.mockReset()
  })

  it('renders the overview for the default V2 route and time-range links', async () => {
    isV1.mockReturnValue(false)
    const wrapper = await openMonitor('/monitor?range=24h')
    expect(wrapper.find('[data-testid="overview"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="v2"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps existing V2 detail links working', async () => {
    isV1.mockReturnValue(false)
    const wrapper = await openMonitor('/monitor?trend_view=pulse&group_by=platform_model')
    expect(wrapper.find('[data-testid="v2"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="overview"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders V1 when in v1 mode', async () => {
    isV1.mockReturnValue(true)
    const wrapper = await openMonitor()
    expect(wrapper.find('[data-testid="v1"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="overview"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
