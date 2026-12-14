<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div :class="{ 'lg:hidden': embedded }">
        <h1 class="text-[32px] sm:text-[40px]">
          {{ t('modelPlaza.title') }}
        </h1>
        <p v-if="!isAuthenticated" class="mt-1.5 text-[13px] leading-5 text-gray-600 dark:text-dark-200">
          {{ t('modelPlaza.anonymousHint') }}
        </p>
      </div>
      <dl
        v-if="!loading && !error && allGroups.length"
        class="flex flex-wrap gap-y-1 text-[13px] text-gray-600 dark:text-dark-200"
        :aria-label="t('modelPlaza.summary.label')"
      >
        <div
          v-for="item in summaryItems"
          :key="item.label"
          class="flex items-baseline gap-1.5 border-l border-hairline px-3 first:border-0 first:pl-0 last:pr-0 dark:border-dark-600 sm:px-5"
        >
          <dt>{{ item.label }}</dt>
          <dd class="order-first font-sans text-2xl font-semibold leading-none tabular-nums text-ink dark:text-on-dark sm:text-3xl">
            {{ item.value }}
          </dd>
        </div>
      </dl>
    </header>

    <div
      v-if="descriptionHtml"
      class="plaza-description overflow-x-auto rounded-lg bg-surface-soft px-4 py-3 text-sm dark:bg-dark-800"
      v-html="descriptionHtml"
    ></div>

    <div v-if="loading" role="status">
      <span class="sr-only">{{ t('modelPlaza.loading') }}</span>
      <div aria-hidden="true" class="grid grid-cols-1 gap-4 motion-safe:animate-pulse sm:grid-cols-2 lg:grid-cols-3">
        <div class="col-span-full h-11 rounded-lg bg-gray-200 dark:bg-dark-800"></div>
        <div v-for="i in 3" :key="i" class="h-48 rounded-lg bg-gray-100 dark:bg-dark-900"></div>
      </div>
    </div>
    <div v-else-if="error" role="alert" class="plaza-empty">
      <Icon name="exclamationCircle" size="lg" aria-hidden="true" />
      {{ t('modelPlaza.loadFailed') }}
      <button type="button" class="btn btn-secondary" @click="$emit('retry')">
        <Icon name="refresh" size="sm" aria-hidden="true" />
        {{ t('modelPlaza.retry') }}
      </button>
    </div>
    <div v-else-if="!allGroups.length" class="plaza-empty" role="status">
      <Icon name="inbox" size="lg" aria-hidden="true" />
      {{ t('modelPlaza.empty') }}
    </div>

    <div v-else ref="catalog" class="grid scroll-mt-20 items-start gap-5 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-6">
      <PlazaFilterBar
        :groups="groupOptions"
        :rates="rates"
        :group-id="activeGroupId"
        :rate="selectedRate"
        :search="searchQuery"
        @update:group-id="selectGroup"
        @update:rate="selectRate"
        @update:search="updateSearch"
      />

      <div class="min-w-0 space-y-5">
        <div v-if="query" class="flex flex-wrap items-center justify-between gap-2">
          <p role="status" class="text-sm font-medium text-gray-700 dark:text-dark-100">
            {{ t('modelPlaza.results', { models: resultModelCount, groups: visibleGroups.length }) }}
          </p>
          <button type="button" class="btn btn-ghost btn-sm text-xs" @click="resetFilters">
            <Icon name="x" size="xs" aria-hidden="true" />
            {{ t('modelPlaza.filters.reset') }}
          </button>
        </div>
        <div v-if="visibleGroups.length" :class="compareGroups ? 'group-comparison' : 'group-list'">
          <PlazaGroupSection
            v-for="group in visibleGroups"
            :key="group.id"
            :group="group"
            :monitor-stats="monitorStats"
          />
        </div>
        <div v-else class="plaza-empty">
          <Icon name="search" size="lg" aria-hidden="true" />
          {{ t('modelPlaza.noSearchResult') }}
          <button
            v-if="selectedRate !== 'all' && matchingGroups.length"
            type="button"
            class="btn btn-secondary"
            @click="selectRate('all')"
          >
            {{ t('modelPlaza.filters.showAllRates') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import Icon from '@/components/icons/Icon.vue'
import PlazaFilterBar from './PlazaFilterBar.vue'
import PlazaGroupSection from './PlazaGroupSection.vue'
import { usePlazaMonitor } from './usePlazaMonitor'
import type { ModelPlazaGroup, ModelPlazaResponse } from '@/api/modelPlaza'
import { useAuthStore } from '@/stores/auth'

const props = defineProps<{
  response: ModelPlazaResponse | null
  loading: boolean
  error?: boolean
  embedded?: boolean
}>()
defineEmits<{ retry: [] }>()

const { t } = useI18n()
const authStore = useAuthStore()
const isAuthenticated = computed(() => authStore.isAuthenticated)

const descriptionHtml = computed(() => {
  const md = props.response?.description?.trim()
  if (!md) return ''
  return DOMPurify.sanitize(marked.parse(md) as string)
})

function effectiveRate(group: ModelPlazaGroup) {
  return group.user_rate_multiplier ?? group.rate_multiplier
}

// 同一平台的同名模型在不同分组只计一次，价格卡片仍分组展示。
function uniqueModelCount(groups: ModelPlazaGroup[]) {
  const keys = new Set<string>()
  for (const group of groups) {
    for (const model of group.models) keys.add(`${model.platform}:${model.name}`)
  }
  return keys.size
}

const allGroups = computed(() => props.response?.groups ?? [])
const monitorStats = usePlazaMonitor(allGroups, isAuthenticated)
const summaryItems = computed(() => [
  { label: t('modelPlaza.summary.platforms'), value: new Set(allGroups.value.map(g => g.platform)).size },
  { label: t('modelPlaza.summary.groups'), value: allGroups.value.length },
  { label: t('modelPlaza.summary.models'), value: uniqueModelCount(allGroups.value) }
])
const rates = computed(() => [...new Set(allGroups.value.map(effectiveRate))].sort((a, b) => a - b))

const catalog = ref<HTMLElement>()
const searchQuery = ref('')
const query = computed(() => searchQuery.value.trim().toLowerCase())
const selectedRate = ref<number | 'all'>('all')
const browseGroupId = ref<number>()
const searchGroupId = ref<number | 'all'>('all')

const matchingGroups = computed(() => {
  if (!query.value) return allGroups.value
  return allGroups.value.flatMap(group => {
    const models = group.models.filter(model => model.name.toLowerCase().includes(query.value))
    return models.length ? [{ ...group, models }] : []
  })
})

const groupOptions = computed(() => matchingGroups.value.map(group => ({
  id: group.id,
  name: group.name,
  platform: group.platform,
  rate: effectiveRate(group)
})))

const candidates = computed(() => selectedRate.value === 'all'
  ? matchingGroups.value
  : matchingGroups.value.filter(group => effectiveRate(group) === selectedRate.value)
)

// 搜索期间可单独聚焦命中分组，清空后回到原浏览位置。
const activeGroupId = computed(() => {
  const id = query.value ? searchGroupId.value : browseGroupId.value
  if (id !== undefined && candidates.value.some(group => group.id === id)) return id
  return query.value ? 'all' : candidates.value[0]?.id ?? 'all'
})
const visibleGroups = computed(() => activeGroupId.value === 'all'
  ? candidates.value
  : candidates.value.filter(group => group.id === activeGroupId.value)
)
const resultModelCount = computed(() => uniqueModelCount(visibleGroups.value))
// 同一模型在多个分组有报价时，并排对比，避免每个分组独占一行。
const compareGroups = computed(() => visibleGroups.value.length > 1 && resultModelCount.value === 1)

watch(rates, (values) => {
  if (selectedRate.value !== 'all' && !values.includes(selectedRate.value)) selectRate('all')
})

function selectGroup(id: number | 'all') {
  if (query.value) searchGroupId.value = id
  else if (id !== 'all') browseGroupId.value = id
  if (catalog.value && catalog.value.getBoundingClientRect().top < 0) {
    catalog.value.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
}

function selectRate(rate: number | 'all') {
  selectedRate.value = rate
  searchGroupId.value = 'all'
  if (!query.value && activeGroupId.value !== 'all') browseGroupId.value = activeGroupId.value
}

function updateSearch(value: string) {
  searchQuery.value = value
  searchGroupId.value = 'all'
}

function resetFilters() {
  updateSearch('')
  selectRate('all')
}
</script>

<style scoped>
.group-list > section + section {
  @apply mt-5 border-t border-hairline pt-5 dark:border-dark-600;
}

.group-comparison {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
  gap: 1.5rem 0.875rem;
}

.group-comparison > section {
  display: grid;
  grid-row: span 2;
  grid-template-rows: subgrid;
  row-gap: 0;
}

.plaza-empty {
  @apply flex flex-col items-center gap-3 rounded-lg bg-surface-soft px-5 py-12 text-center text-sm text-gray-600 dark:bg-dark-900 dark:text-dark-100;
}

.plaza-description {
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.plaza-description :deep(h1),
.plaza-description :deep(h2),
.plaza-description :deep(h3) {
  @apply mb-2 mt-3 font-semibold text-gray-900 first:mt-0 dark:text-white;
}

.plaza-description :deep(p) {
  @apply mb-2 text-gray-700 last:mb-0 dark:text-dark-200;
}

.plaza-description :deep(a) {
  @apply text-primary-700 underline underline-offset-4 hover:text-primary-800 dark:text-primary-300 dark:hover:text-primary-200;
}

.plaza-description :deep(ul) {
  @apply mb-2 list-disc pl-5;
}

.plaza-description :deep(ol) {
  @apply mb-2 list-decimal pl-5;
}

.plaza-description :deep(li) {
  @apply mb-0.5 text-gray-700 dark:text-dark-200;
}

.plaza-description :deep(code) {
  @apply rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs dark:bg-dark-800;
}

.plaza-description :deep(blockquote) {
  @apply my-2 border-l-4 border-gray-300 pl-3 text-gray-600 dark:border-dark-600 dark:text-dark-300;
}
</style>
