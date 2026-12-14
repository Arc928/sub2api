import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PlazaFilterBar from '../PlazaFilterBar.vue'

vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual<typeof import('vue-i18n')>('vue-i18n')
  return {
    ...actual,
    useI18n: () => ({ t: (key: string) => key })
  }
})

const groups = [
  { id: 1, name: 'OpenAI Plus', platform: 'openai', rate: 0.5 },
  { id: 2, name: 'OpenAI Pro', platform: 'openai', rate: 1 },
  { id: 3, name: 'Claude Max', platform: 'anthropic', rate: 0.5 }
]

function mountFilter(rate: number | 'all' = 'all') {
  return mount(PlazaFilterBar, {
    props: { groups, rates: [0.5, 1], groupId: 1, rate, search: '' },
    global: { stubs: { Icon: true, PlatformIcon: true } }
  })
}

describe('PlazaFilterBar', () => {
  it('桌面目录和移动选择器均按平台归类，标记当前项', () => {
    const wrapper = mountFilter()
    expect(wrapper.get('[aria-label="OpenAI"]').text()).toContain('OpenAI Plus')
    expect(wrapper.get('[aria-label="OpenAI"]').text()).toContain('OpenAI Pro')
    expect(wrapper.get('[aria-label="Anthropic"]').text()).toContain('Claude Max')
    expect(wrapper.findAll('[aria-pressed="true"]')).toHaveLength(1)
    expect(wrapper.get('[aria-pressed="true"]').text()).toContain('OpenAI Plus')
    expect(wrapper.findAll('optgroup').map(group => group.attributes('label'))).toEqual(['OpenAI', 'Anthropic'])
  })

  it('倍率筛选禁用不匹配的分组，移动选择器保留数字类型', async () => {
    const wrapper = mountFilter(0.5)
    const buttons = wrapper.findAll('.group-tab')
    expect(buttons[1].attributes('disabled')).toBeDefined()
    expect(buttons[2].attributes('disabled')).toBeUndefined()
    expect(wrapper.get('optgroup option[value="2"]').attributes('disabled')).toBeDefined()
    await buttons[2].trigger('click')
    await wrapper.get('select').setValue('1')
    await wrapper.findAll('select')[1].setValue('1')
    expect(wrapper.emitted('update:groupId')).toEqual([[3], [1]])
    expect(wrapper.emitted('update:rate')).toEqual([[1]])
  })

  it('可用键盘或有名称的按钮清空搜索', async () => {
    const wrapper = mountFilter()
    const input = wrapper.get('input[type="search"]')
    expect(input.attributes('aria-label')).toBe('modelPlaza.filters.searchPlaceholder')
    await input.setValue('beta')
    await input.trigger('keydown.esc')
    await input.setValue('alpha')
    await wrapper.get('button[aria-label="modelPlaza.filters.clearSearch"]').trigger('click')
    expect(wrapper.emitted('update:search')).toEqual([['beta'], [''], ['alpha'], ['']])
  })
})
