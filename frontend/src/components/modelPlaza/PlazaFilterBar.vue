<template>
  <section class="contents" :aria-label="t('modelPlaza.filters.catalogLabel')">
    <div class="col-span-full grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex sm:gap-3">
      <div class="relative col-span-full min-w-0 flex-1">
        <Icon
          name="search"
          size="md"
          aria-hidden="true"
          class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-dark-100"
        />
        <input
          ref="searchInput"
          v-model="search"
          type="search"
          :aria-label="t('modelPlaza.filters.searchPlaceholder')"
          :placeholder="t('modelPlaza.filters.searchPlaceholder')"
          class="input h-11 rounded-lg border-gray-300 bg-white pl-11 pr-11 text-base placeholder:text-gray-500 dark:placeholder:text-dark-200 sm:text-sm"
          autocomplete="off"
          spellcheck="false"
          @keydown.esc="clearSearch"
        />
        <button
          v-if="search"
          type="button"
          class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-gray-600 hover:text-gray-950 dark:text-dark-100 dark:hover:text-white"
          :aria-label="t('modelPlaza.filters.clearSearch')"
          @click="clearSearch"
        >
          <Icon name="x" size="sm" aria-hidden="true" />
        </button>
      </div>

      <label class="relative min-w-0 sm:w-52 lg:hidden">
        <span class="sr-only">{{ t('modelPlaza.filters.groupLabel') }}</span>
        <select v-model="groupId" class="plaza-select pl-3" :disabled="!groups.length">
          <option v-if="search.trim()" value="all">{{ t('modelPlaza.filters.allMatches') }}</option>
          <optgroup v-for="entry in platformGroups" :key="entry.platform" :label="platformLabel(entry.platform)">
            <option v-for="g in entry.groups" :key="g.id" :value="g.id" :disabled="!groupEnabled(g)">
              {{ g.name }} · {{ g.rate }}x
            </option>
          </optgroup>
        </select>
        <Icon name="chevronDown" size="sm" class="select-caret" aria-hidden="true" />
      </label>

      <label class="relative min-w-0">
        <span class="sr-only">{{ t('modelPlaza.filters.rateLabel') }}</span>
        <Icon name="filter" size="sm" class="pointer-events-none absolute left-3 top-1/2 hidden -translate-y-1/2 sm:block" aria-hidden="true" />
        <select v-model="rate" class="plaza-select pl-3 sm:pl-9" :class="{ 'font-bold': rate !== 'all' }">
          <option value="all">{{ t('modelPlaza.filters.allRates') }}</option>
          <option v-for="r in rates" :key="r" :value="r">{{ r }}x</option>
        </select>
        <Icon name="chevronDown" size="sm" class="select-caret" aria-hidden="true" />
      </label>
    </div>

    <div class="sticky top-20 hidden max-h-[calc(100dvh-6rem)] min-w-0 space-y-4 overflow-y-auto border-r border-gray-300 pr-4 dark:border-dark-600 lg:block">
      <button
        v-if="search.trim()"
        type="button"
        class="group-tab"
        :class="{ 'group-tab-active': groupId === 'all' }"
        :aria-pressed="groupId === 'all'"
        @click="groupId = 'all'"
      >
        <Icon name="grid" size="sm" aria-hidden="true" />
        {{ t('modelPlaza.filters.allMatches') }}
      </button>
      <section
        v-for="entry in platformGroups"
        :key="entry.platform"
        :aria-label="platformLabel(entry.platform)"
        class="space-y-1"
      >
        <h2 class="flex min-w-0 items-center gap-2 px-2.5 pb-1 text-sm font-semibold">
          <PlatformIcon
            :platform="entry.platform as GroupPlatform"
            :class="platformTextClass(entry.platform)"
            size="md"
            aria-hidden="true"
          />
          <span class="break-words">{{ platformLabel(entry.platform) }}</span>
        </h2>
        <button
          v-for="g in entry.groups"
          :key="g.id"
          type="button"
          class="group-tab"
          :class="{ 'group-tab-active': groupId === g.id }"
          :disabled="!groupEnabled(g)"
          :aria-pressed="groupId === g.id"
          @click="groupId = g.id"
        >
          <span class="min-w-0 flex-1 break-words">{{ g.name }}</span>
          <span class="shrink-0 font-mono text-xs opacity-80">{{ g.rate }}x</span>
        </button>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import { platformLabel, platformTextClass } from '@/utils/platformColors'
import type { GroupPlatform } from '@/types'

const props = defineProps<{
  groups: Array<{ id: number; name: string; platform: string; rate: number }>
  rates: number[]
}>()
const groupId = defineModel<number | 'all'>('groupId', { required: true })
const rate = defineModel<number | 'all'>('rate', { required: true })
const search = defineModel<string>('search', { required: true })

const { t } = useI18n()
const searchInput = ref<HTMLInputElement>()

function clearSearch() {
  search.value = ''
  searchInput.value?.focus()
}

const platformGroups = computed(() => {
  const grouped = new Map<string, typeof props.groups>()
  props.groups.forEach((group) => {
    const list = grouped.get(group.platform) ?? []
    list.push(group)
    grouped.set(group.platform, list)
  })
  return [...grouped].map(([platform, groups]) => ({ platform, groups }))
})

function groupEnabled(group: { rate: number }) {
  return rate.value === 'all' || group.rate === rate.value
}
</script>

<style scoped>
input[type='search']::-webkit-search-cancel-button {
  appearance: none;
}

.plaza-select {
  @apply h-11 w-full min-w-0 appearance-none truncate rounded-lg border border-gray-300 bg-white py-2 pr-9 text-sm text-gray-900 focus-visible:outline-accent-500 dark:border-dark-500 dark:bg-dark-800 dark:text-gray-100;
}

.select-caret {
  @apply pointer-events-none absolute right-3 top-1/2 -translate-y-1/2;
}

.group-tab {
  @apply flex min-h-10 w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-gray-700 transition-colors enabled:hover:bg-gray-100 focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-accent-500 disabled:cursor-not-allowed disabled:opacity-40 dark:text-dark-100 dark:enabled:hover:bg-dark-700;
}

.group-tab-active {
  @apply bg-gray-900 font-semibold text-white enabled:hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-950 dark:enabled:hover:bg-white;
}
</style>
