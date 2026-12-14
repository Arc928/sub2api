import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ModelPlazaContent from '../ModelPlazaContent.vue'
import PlazaFilterBar from '../PlazaFilterBar.vue'
import PlazaGroupSection from '../PlazaGroupSection.vue'
import type { ModelPlazaGroup, ModelPlazaResponse, PlazaModel } from '@/api/modelPlaza'

vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual<typeof import('vue-i18n')>('vue-i18n')
  return {
    ...actual,
    useI18n: () => ({
      t: (key: string, params?: Record<string, number>) =>
        key === 'modelPlaza.results' ? `${params?.models} models / ${params?.groups} groups` : key
    })
  }
})

vi.mock('@/stores/auth', () => ({
  useAuthStore: () => ({ isAuthenticated: false })
}))

function model(name: string, platform: string): PlazaModel {
  return { name, platform, pricing: null, official_pricing: null }
}

function group(id: number, name: string, platform: string, rate: number, models: PlazaModel[]): ModelPlazaGroup {
  return {
    id,
    name,
    description: '',
    platform,
    subscription_type: 'standard',
    rate_multiplier: rate,
    peak_rate_enabled: false,
    peak_start: '',
    peak_end: '',
    peak_rate_multiplier: 1,
    is_exclusive: false,
    image_rate_independent: false,
    image_rate_multiplier: 1,
    video_rate_independent: false,
    video_rate_multiplier: 1,
    long_context_pricing_enabled: true,
    models
  }
}

const response: ModelPlazaResponse = {
  description: '',
  groups: [
    group(1, 'OpenAI Plus', 'openai', 0.5, [model('gpt-alpha', 'openai'), model('gpt-beta', 'openai')]),
    group(2, 'Claude Max', 'anthropic', 1, [model('claude-alpha', 'anthropic')]),
    {
      ...group(3, 'Mix', 'composite', 1, [model('gpt-alpha', 'openai'), model('gpt-alpha', 'gemini')]),
      user_rate_multiplier: 0
    }
  ]
}

function mountContent() {
  const wrapper = mount(ModelPlazaContent, {
    props: { response, loading: false },
    global: {
      stubs: { Icon: true, PlatformIcon: true, PlazaGroupSection: true }
    }
  })
  const groups = () => wrapper.findAllComponents(PlazaGroupSection).map(section => section.props('group'))
  const ids = () => groups().map(group => group.id)
  const search = (q: string) => wrapper.get('input[type="search"]').setValue(q)
  const [groupSelect, rateSelect] = wrapper.findAll('select')
  return { wrapper, groups, ids, search, groupSelect, rateSelect }
}

describe('ModelPlazaContent', () => {
  it('默认聚焦首个分组，切换时只渲染选中分组，概览按平台和模型名去重', async () => {
    const { wrapper, ids, groupSelect } = mountContent()
    expect(ids()).toEqual([1])
    expect(wrapper.findAll('dd').map(item => item.text())).toEqual(['3', '3', '4'])
    await groupSelect.setValue('2')
    expect(ids()).toEqual([2])
    expect(wrapper.get('.group-tab-active').text()).toContain('Claude Max')
  })

  it('跨组搜索时忽略大小写及首尾空格，仅展示命中模型，清空后还原分组', async () => {
    const { wrapper, groups, ids, search } = mountContent()
    await wrapper.findAll('.group-tab')[1].trigger('click')
    expect(ids()).toEqual([2])
    await search('  GPT-ALPHA  ')
    expect(ids()).toEqual([1, 3])
    expect(groups()[0].models.map(m => m.name)).toEqual(['gpt-alpha'])
    expect(wrapper.get('[role="status"]').text()).toBe('2 models / 2 groups')
    await wrapper.get('[aria-label="modelPlaza.filters.clearSearch"]').trigger('click')
    expect(ids()).toEqual([2])
    expect(response.groups[0].models).toHaveLength(2)
  })

  it('搜索期间可单独查看分组、恢复全部命中，修改关键词后重新跨组查找', async () => {
    const { wrapper, ids, search, groupSelect } = mountContent()
    await search('alpha')
    expect(ids()).toEqual([1, 2, 3])
    await groupSelect.setValue('3')
    expect(ids()).toEqual([3])
    expect(wrapper.get('[role="status"]').text()).toBe('2 models / 1 groups')
    await wrapper.get('.group-tab').trigger('click')
    expect(ids()).toEqual([1, 2, 3])
    await groupSelect.setValue('2')
    await search('beta')
    expect(ids()).toEqual([1])
    await search('  ')
    expect(ids()).toEqual([1])
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
  })

  it('同平台同一模型命中多个分组时保留每组报价并排展示', async () => {
    const { wrapper, search, ids } = mountContent()
    const other = group(4, 'OpenAI Pro', 'openai', 1, [model('gpt-beta', 'openai')])
    await wrapper.setProps({ response: { description: '', groups: [...response.groups, other] } })
    await search('gpt-beta')
    expect(ids()).toEqual([1, 4])
    expect(wrapper.get('[role="status"]').text()).toBe('1 models / 2 groups')
    expect(wrapper.get('.group-comparison').findAllComponents(PlazaGroupSection)).toHaveLength(2)
    await search('gpt-alpha')
    expect(wrapper.find('.group-comparison').exists()).toBe(false)
  })

  it('按用户实际分组倍率过滤，支持零倍率和解除倍率限制后继续搜索', async () => {
    const { wrapper, ids, search, rateSelect } = mountContent()
    expect(wrapper.getComponent(PlazaFilterBar).props('rates')).toEqual([0, 0.5, 1])
    await rateSelect.setValue('0')
    expect(ids()).toEqual([3])
    await search('alpha')
    expect(ids()).toEqual([3])
    await search('claude')
    expect(ids()).toEqual([])
    expect(wrapper.text()).toContain('modelPlaza.noSearchResult')
    await wrapper.findAll('button').find(button => button.text() === 'modelPlaza.filters.showAllRates')!.trigger('click')
    expect(ids()).toEqual([2])
    expect(wrapper.getComponent(PlazaFilterBar).props('search')).toBe('claude')
    await search('')
    expect(ids()).toEqual([3])
  })

  it('没有命中时可一键重置，清空搜索和倍率', async () => {
    const { wrapper, ids, search, rateSelect } = mountContent()
    await rateSelect.setValue('1')
    await search('missing')
    expect(wrapper.get('[role="status"]').text()).toBe('0 models / 0 groups')
    expect(wrapper.text()).not.toContain('modelPlaza.filters.showAllRates')
    await wrapper.findAll('button').find(button => button.text() === 'modelPlaza.filters.reset')!.trigger('click')
    expect(wrapper.getComponent(PlazaFilterBar).props()).toMatchObject({ rate: 'all', search: '' })
    expect(ids()).toEqual([2])
  })

  it('刷新后倍率或分组不再可见时选择有效分组，空目录不显示筛选栏', async () => {
    const { wrapper, ids, rateSelect } = mountContent()
    await rateSelect.setValue('0')
    await wrapper.setProps({ response: { description: '', groups: [response.groups[1]] } })
    expect(ids()).toEqual([2])
    expect(wrapper.getComponent(PlazaFilterBar).props()).toMatchObject({ groupId: 2, rate: 'all' })
    await wrapper.setProps({ response: { description: '', groups: [] } })
    expect(wrapper.text()).toContain('modelPlaza.empty')
    expect(wrapper.findComponent(PlazaFilterBar).exists()).toBe(false)
  })

  it('加载与失败状态隐藏筛选和模型，并支持重试', async () => {
    const { wrapper, ids } = mountContent()
    await wrapper.setProps({ response: null, loading: true })
    expect(wrapper.get('[role="status"]').text()).toContain('modelPlaza.loading')
    expect(wrapper.findComponent(PlazaFilterBar).exists()).toBe(false)
    await wrapper.setProps({ loading: false, error: true })
    expect(ids()).toEqual([])
    expect(wrapper.get('[role="alert"]').text()).toContain('modelPlaza.loadFailed')
    await wrapper.get('[role="alert"] button').trigger('click')
    expect(wrapper.emitted('retry')).toEqual([[]])
  })
})
