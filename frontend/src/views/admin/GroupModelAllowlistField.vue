<template>
  <div class="overflow-hidden rounded-lg border border-gray-200 dark:border-dark-600">
    <div class="space-y-2 border-b border-gray-200 bg-gray-50 p-3 text-xs dark:border-dark-600 dark:bg-dark-800">
      <div class="flex flex-wrap items-center gap-3">
        <input
          v-model="query"
          data-model-search
          type="search"
          class="input min-w-0 flex-1 basis-44 py-1.5"
          :aria-label="t('admin.groups.modelAllowlist.search')"
          :placeholder="t('admin.groups.modelAllowlist.search')"
          @keydown.enter.prevent
        />
        <label class="flex cursor-pointer items-center gap-2">
          <input v-model="selectedOnly" type="checkbox" class="rounded text-primary-600" />
          {{ t('admin.groups.modelAllowlist.selectedOnly') }}
        </label>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span aria-live="polite" class="text-gray-600 dark:text-gray-300">
          {{ t('admin.groups.modelAllowlist.selectedSummary', { selected: selected.length, total: state.items.length }) }}
        </span>
        <div v-if="visible.length" class="flex flex-wrap gap-3 text-primary-700 dark:text-primary-400">
          <template v-if="!selectedOnly">
            <button type="button" @click="setChecked(visible, true)">
              {{ search ? t('admin.groups.modelAllowlist.selectMatches') : t('admin.groups.modelAllowlist.selectAll') }}
            </button>
            <button type="button" @click="invertModelAllowlistSelection(visible)">
              {{ search ? t('admin.groups.modelAllowlist.invertMatches') : t('admin.groups.modelAllowlist.invertSelection') }}
            </button>
          </template>
          <button type="button" @click="setChecked(visible, false)">
            {{ search ? t('admin.groups.modelAllowlist.clearMatches') : t('admin.groups.modelAllowlist.clear') }}
          </button>
        </div>
      </div>
      <p v-if="wildcards.length" class="break-all text-amber-700 dark:text-amber-300">
        {{ t('admin.groups.modelAllowlist.wildcardWarning', { rules: wildcards.join(', ') }) }}
      </p>
    </div>

    <div class="max-h-64 space-y-2 overflow-y-auto p-2 text-sm">
      <p v-if="loading" class="input-hint">{{ t('admin.groups.modelAllowlist.loading') }}</p>
      <p v-else-if="!state.items.length" class="input-hint">{{ t('admin.groups.modelAllowlist.empty') }}</p>
      <p v-else-if="!visible.length" class="input-hint">{{ t('admin.groups.modelAllowlist.noMatches') }}</p>
      <div v-for="row in rows" :key="row.key" class="rounded-md border border-gray-200 dark:border-dark-600">
        <div v-if="row.items.length > 1" class="flex items-center gap-2 px-3">
          <input
            type="checkbox"
            class="rounded text-primary-600"
            :aria-label="t('admin.groups.modelAllowlist.selectFamily', { name: row.key })"
            :checked="row.count === row.items.length"
            :indeterminate="row.count > 0 && row.count < row.items.length"
            @change="setChecked(row.items, ($event.target as HTMLInputElement).checked)"
          />
          <button
            type="button"
            class="flex min-w-0 flex-1 items-center gap-2 py-2 text-left"
            :aria-expanded="expanded.has(row.key)"
            @click="toggleFamily(row.key)"
          >
            <span class="min-w-0 flex-1 break-all font-medium">{{ row.key }}</span>
            <span class="text-xs tabular-nums text-gray-500 dark:text-gray-400">{{ row.count }} / {{ row.items.length }}</span>
            <Icon :name="expanded.has(row.key) ? 'chevronDown' : 'chevronRight'" size="sm" />
          </button>
        </div>
        <template v-if="row.items.length === 1 || expanded.has(row.key)">
          <div
            v-for="item in row.items"
            :key="item.id"
            class="flex items-center gap-2 px-3"
            :class="{ 'border-t border-gray-100 pl-8 dark:border-dark-700': row.items.length > 1 }"
          >
            <label class="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-2">
              <input v-model="item.selected" type="checkbox" :data-model-id="item.id" class="rounded text-primary-600" />
              <span class="break-all">{{ item.id }}</span>
              <span v-if="item.id.includes('*')" class="badge badge-primary shrink-0">
                {{ t('admin.groups.modelAllowlist.wildcardTag') }}
              </span>
            </label>
            <template v-if="selectedOnly && !search">
              <button
                v-for="direction in directions"
                :key="direction"
                type="button"
                class="p-1 text-gray-500 disabled:opacity-30 dark:text-gray-300"
                :aria-label="t(direction < 0 ? 'admin.groups.modelAllowlist.moveUp' : 'admin.groups.modelAllowlist.moveDown', { name: item.id })"
                :disabled="!selected[row.index + direction]"
                @click="moveSelected(row.index, direction)"
              >
                <Icon :name="direction < 0 ? 'arrowUp' : 'arrowDown'" size="sm" />
              </button>
            </template>
          </div>
        </template>
      </div>
    </div>
    <div class="border-t border-gray-200 p-3 dark:border-dark-600">
      <div class="flex items-center gap-2">
        <input
          v-model="custom"
          type="text"
          class="input min-w-0 flex-1 py-1.5"
          :aria-label="t('admin.groups.modelAllowlist.customPlaceholder')"
          :placeholder="t('admin.groups.modelAllowlist.customPlaceholder')"
          @input="error = null"
          @keydown.enter.prevent="addCustom"
        />
        <button type="button" class="btn btn-primary btn-sm" @click="addCustom">
          {{ t('admin.groups.modelAllowlist.addCustom') }}
        </button>
      </div>
      <p v-if="error" role="alert" class="mt-1 text-xs text-red-500">
        {{ t('admin.groups.modelAllowlist.errors.' + error) }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import type { GroupPlatform } from '@/types'
import {
  addCustomModelAllowlistItem,
  antigravityModelFamily,
  invertModelAllowlistSelection,
  moveModelAllowlistItem,
  setModelAllowlistSelection as setChecked,
  type ModelAllowlistAddError,
  type ModelAllowlistItem,
  type ModelAllowlistState
} from './groupModelAllowlist'

const props = defineProps<{ state: ModelAllowlistState; platform: GroupPlatform; loading: boolean }>()
const { t } = useI18n()
const query = ref('')
const selectedOnly = ref(false)
const expanded = ref(new Set<string>())
const custom = ref('')
const error = ref<ModelAllowlistAddError | null>(null)
const directions = [-1, 1]
const search = computed(() => query.value.trim().toLowerCase())
const selected = computed(() => props.state.items.filter(item => item.selected))
const wildcards = computed(() => selected.value.filter(item => item.id.includes('*')).map(item => item.id))
const visible = computed(() => {
  const source = selectedOnly.value ? selected.value : props.state.items
  return search.value ? source.filter(item => item.id.toLowerCase().includes(search.value)) : source
})

// 搜索时平铺匹配的请求 ID，已选视图按提交顺序显示，便于调整模型列表顺序。
const rows = computed(() => {
  const grouped = props.platform === 'antigravity' && !search.value && !selectedOnly.value
  const families = new Map<string, ModelAllowlistItem[]>()
  for (const item of visible.value) {
    const key = grouped ? antigravityModelFamily(item.id).toLowerCase() : item.id
    const family = families.get(key)
    if (family) family.push(item)
    else families.set(key, [item])
  }
  return Array.from(families, ([key, items], index) => ({
    key, items, index, count: items.filter(item => item.selected).length
  }))
})

function toggleFamily(key: string) {
  if (expanded.value.has(key)) expanded.value.delete(key)
  else expanded.value.add(key)
}

function moveSelected(index: number, direction: number) {
  const items = props.state.items
  moveModelAllowlistItem(props.state, items.indexOf(selected.value[index]), items.indexOf(selected.value[index + direction]))
}

function addCustom() {
  error.value = addCustomModelAllowlistItem(props.state, custom.value)
  if (!error.value) {
    custom.value = ''
    query.value = ''
  }
}
</script>
