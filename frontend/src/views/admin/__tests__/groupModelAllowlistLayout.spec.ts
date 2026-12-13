import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import GroupModelAllowlistField from '../GroupModelAllowlistField.vue'
import { hydrateModelAllowlistState, buildModelAllowlistConfig, setModelAllowlistCandidates } from '../groupModelAllowlist'

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))

function mountAllowlist(models: string[] = []) {
  const state = reactive(hydrateModelAllowlistState({ enabled: true, models }, [
    'gemini-4-argon-high', 'gemini-4-carbon', 'gemini-4-argon-low', 'gemini-4-argon'
  ]))
  const wrapper = mount(GroupModelAllowlistField, {
    props: { state, platform: 'antigravity', loading: false }
  })
  const selected = () => buildModelAllowlistConfig(state).models
  return { wrapper, state, selected }
}

const currentDir = dirname(fileURLToPath(import.meta.url));
const groupsViewSource = readFileSync(
  resolve(currentDir, "../GroupsView.vue"),
  "utf8",
);

describe("groups model allowlist layout", () => {
  it("keeps the toolbar outside of the scrolling list content", () => {
    const { wrapper } = mountAllowlist()
    expect(wrapper.get('input[type="search"]').element.closest('.overflow-y-auto')).toBeNull()
    expect(wrapper.get('.overflow-y-auto').find('input[data-model-id]').exists()).toBe(true)
  })

  it('selects and disables current family members without adding a wildcard or future tiers', async () => {
    const { wrapper, state, selected } = mountAllowlist(['gemini-4-carbon', 'gemini-4-argon-high'])
    const family = wrapper.get<HTMLInputElement>('input[aria-label="admin.groups.modelAllowlist.selectFamily"]')
    expect(family.element.indeterminate).toBe(true)
    await family.setValue(true)
    expect(selected()).toEqual(['gemini-4-carbon', 'gemini-4-argon-high', 'gemini-4-argon-low', 'gemini-4-argon'])
    setModelAllowlistCandidates(state, ['gemini-4-argon-medium'])
    await wrapper.get('button[aria-expanded="false"]').trigger('click')
    expect(wrapper.get<HTMLInputElement>('[data-model-id="gemini-4-argon-medium"]').element.checked).toBe(false)
    await family.setValue(true)
    await family.setValue(false)
    expect(selected()).toEqual(['gemini-4-carbon'])
  })

  it('limits bulk edits to matches and keeps wildcard rules visible in a warning', async () => {
    const { wrapper, selected } = mountAllowlist(['gemini-4-carbon', 'claude-*'])
    await wrapper.get('[data-model-search]').setValue('ARGON')
    const action = (key: string) => wrapper.findAll('button').find(button =>
      button.text() === 'admin.groups.modelAllowlist.' + key)!
    await action('selectMatches').trigger('click')
    expect(selected()).toHaveLength(5)
    await action('clearMatches').trigger('click')
    expect(selected()).toEqual(['gemini-4-carbon', 'claude-*'])
    expect(wrapper.text()).toContain('admin.groups.modelAllowlist.wildcardWarning')
  })

  it('leaves other platforms flat and preserves explicit IDs while the candidate list loads', async () => {
    const { wrapper, selected } = mountAllowlist(['gemini-4-carbon'])
    await wrapper.setProps({ platform: 'gemini', loading: true })
    expect(wrapper.find('button[aria-expanded]').exists()).toBe(false)
    await wrapper.get('input[type="text"]').setValue('my-custom-id')
    await wrapper.get('input[type="text"]').trigger('keydown.enter')
    expect(selected()).toEqual(['gemini-4-carbon', 'my-custom-id'])
    await wrapper.get('input[type="text"]').setValue('MY-CUSTOM-ID')
    await wrapper.get('input[type="text"]').trigger('keydown.enter')
    expect(wrapper.get('[role="alert"]').text()).toContain('errors.duplicate')
  })

  it('lets admins sort only the allowed IDs even when other candidates lie between them', async () => {
    const { wrapper, selected } = mountAllowlist()
    await wrapper.get('[data-model-id="gemini-4-carbon"]').setValue(true)
    await wrapper.get('button[aria-expanded="false"]').trigger('click')
    await wrapper.get('[data-model-id="gemini-4-argon"]').setValue(true)
    await wrapper.get('label input[type="checkbox"]').setValue(true)
    expect(wrapper.findAll('input[data-model-id]')).toHaveLength(2)
    await wrapper.get('button[aria-label="admin.groups.modelAllowlist.moveDown"]').trigger('click')
    expect(selected()).toEqual(['gemini-4-argon', 'gemini-4-carbon'])
  });

  it("uses a wide dialog and keeps model pricing controls responsive", () => {
    expect(groupsViewSource).toContain('width="wide"');
    expect(groupsViewSource).toContain(
      "btn btn-secondary shrink-0 whitespace-nowrap",
    );
  });
});
