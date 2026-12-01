<template>
  <EmptyState
    v-if="!platforms.length"
    class="card rounded-2xl"
    :title="t('channelMonitorV2.empty.title')"
    :description="t('channelMonitorV2.empty.description')"
  />
  <section v-else class="space-y-4" :aria-label="t('channelMonitorV2.trendView.cards')">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p class="text-xs text-gray-500 dark:text-gray-400">
        {{ t('channelMonitorV2.cards.description') }}
      </p>
      <div class="flex gap-2">
        <button type="button" class="btn btn-secondary btn-sm" @click="setAllExpanded(true)">
          {{ t('channelMonitorV2.cards.expandAll') }}
        </button>
        <button type="button" class="btn btn-secondary btn-sm" @click="setAllExpanded(false)">
          {{ t('channelMonitorV2.cards.collapseAll') }}
        </button>
      </div>
    </div>

    <section
      v-for="platform in platforms"
      :key="platform.id"
      class="card overflow-hidden rounded-2xl"
    >
      <h2>
        <button
          type="button"
          class="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-dark-700/50"
          :aria-expanded="!collapsed.has(platform.id)"
          :aria-controls="id + '-' + platform.id"
          @click="togglePlatform(platform.id)"
        >
          <Icon
            name="chevronDown"
            size="sm"
            class="shrink-0 text-gray-500"
            :class="{ '-rotate-90': collapsed.has(platform.id) }"
            aria-hidden="true"
          />
          <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" :class="platform.badge">
            <PlatformIcon :platform="platform.id as GroupPlatform" size="sm" aria-hidden="true" />
          </span>
          <span class="text-sm font-semibold text-gray-900 dark:text-white">{{ platform.label }}</span>
          <span class="text-xs font-normal text-gray-500 dark:text-gray-400">
            {{ t('channelMonitorV2.cards.groupCount', platform.rows.length) }}
          </span>
        </button>
      </h2>
      <div
        v-show="!collapsed.has(platform.id)"
        :id="id + '-' + platform.id"
        class="group-grid grid gap-3 border-t border-gray-100 bg-gray-50/60 p-3 dark:border-dark-700 dark:bg-dark-900/30 sm:gap-4 sm:p-4"
      >
        <article
          v-for="row in platform.rows"
          :key="row.group_id"
          class="card flex min-w-0 flex-col rounded-2xl p-4"
        >
          <header class="flex min-w-0 items-center gap-2.5">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" :class="platform.badge">
              <PlatformIcon :platform="platform.id as GroupPlatform" size="sm" aria-hidden="true" />
            </span>
            <h3 class="min-w-0 break-words text-base font-semibold text-gray-900 dark:text-white">
              {{ row.group_name || '#' + row.group_id }}
            </h3>
          </header>

          <dl class="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
            <div
              v-for="metric in cardMetrics(row)"
              :key="metric.label"
              class="flex min-w-0 flex-col justify-between gap-2 rounded-xl border border-gray-100 bg-gray-50 px-2 py-2.5 dark:border-dark-700 dark:bg-dark-900/25"
            >
              <dt class="text-xs leading-tight text-gray-500 dark:text-gray-400">{{ metric.label }}</dt>
              <dd class="text-sm font-semibold tabular-nums text-gray-900 dark:text-white sm:text-base">{{ metric.value }}</dd>
            </div>
          </dl>

          <div v-if="intervals.length" class="mt-auto pt-4">
            <div class="mb-2 flex flex-wrap justify-between gap-x-2 gap-y-1 text-[11px] tabular-nums text-gray-500 dark:text-gray-400">
              <span>{{ t('channelMonitorV2.cards.intervalCount', intervals.length) }}</span>
              <span>{{ bucketLabel }}</span>
            </div>
            <div class="flex" :class="intervals.length > 36 ? 'gap-px' : 'gap-[3px]'">
              <span
                v-for="slot in cardTimeline(row)"
                :key="slot.start"
                role="img"
                class="h-6 min-w-0 flex-1 cursor-help rounded-sm hover:opacity-75"
                :class="colors[slot.state]"
                :aria-label="slot.label"
                :title="slot.label"
              ></span>
            </div>
            <div class="mt-1.5 flex justify-between gap-2 text-[11px] tabular-nums text-gray-500 dark:text-gray-400">
              <span>{{ intervals[0].label }}</span>
              <span>{{ intervals[intervals.length - 1].label }}</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <ul class="flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500 dark:text-gray-400" :aria-label="t('channelMonitorV2.matrix.legendAria')">
      <li v-for="(color, state) in colors" :key="state" class="inline-flex items-center gap-1.5">
        <span class="h-2 w-2 rounded-full" :class="color" aria-hidden="true"></span>
        {{ t('channelMonitorV2.cards.status.' + state) }}
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import type { HealthState, MonitorCoverage, MonitorMatrixRow } from '@/api/channelMonitorV2'
import EmptyState from '@/components/common/EmptyState.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import Icon from '@/components/icons/Icon.vue'
import { platformDisplayName } from '@/constants/platformCatalog'
import type { GroupPlatform } from '@/types'
import { platformBadgeClass } from '@/utils/platformColors'
import {
  formatMonitorMs,
  formatMonitorPercent,
  formatMonitorSuccessRateFromError,
  monitorBucketStarts,
} from './monitorFormat'

const props = defineProps<{ rows: MonitorMatrixRow[]; coverage: MonitorCoverage }>()
const { t, locale } = useI18n()
const id = useId()
const collapsed = ref(new Set<string>())
const colors: Record<HealthState, string> = {
  healthy: 'bg-emerald-600 dark:bg-emerald-500',
  warning: 'bg-amber-500 dark:bg-amber-400',
  critical: 'bg-red-600 dark:bg-red-500',
  unknown: 'bg-gray-300 dark:bg-dark-600',
}

const platforms = computed(() => {
  const groups = new Map<string, MonitorMatrixRow[]>()
  for (const row of props.rows) {
    if (!row.group_id) continue
    const rows = groups.get(row.platform) ?? []
    rows.push(row)
    groups.set(row.platform, rows)
  }
  return Array.from(groups, ([id, rows]) => ({
    id,
    label: platformDisplayName(id),
    badge: platformBadgeClass(id),
    rows,
  }))
})

const intervals = computed(() => {
  const formatter = new Intl.DateTimeFormat(locale.value || undefined, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  return monitorBucketStarts(props.coverage).map((start) => ({
    start: Date.parse(start),
    label: formatter.format(new Date(start)),
  }))
})
const coverageStart = computed(() => Date.parse(props.coverage.coverage_start))
const dataThrough = computed(() => Date.parse(props.coverage.data_through))
const bucketLabel = computed(() => {
  const seconds = props.coverage.bucket_seconds
  if (seconds >= 86400) return t('channelMonitorV2.bucket.days', { count: seconds / 86400 })
  if (seconds >= 3600) return t('channelMonitorV2.bucket.hours', { count: seconds / 3600 })
  return t('channelMonitorV2.bucket.minutes', { count: seconds / 60 })
})

function setAllExpanded(expanded: boolean) {
  collapsed.value = new Set(expanded ? [] : platforms.value.map(({ id }) => id))
}

function togglePlatform(platform: string) {
  if (collapsed.value.has(platform)) collapsed.value.delete(platform)
  else collapsed.value.add(platform)
}

function cardMetrics(row: MonitorMatrixRow) {
  const { metrics, buckets } = row
  // Public responses redact request counts, including when traffic is present.
  const hasTraffic = buckets.length > 0
  return [
    { label: t('channelMonitorV2.metrics.cacheRate'), value: hasTraffic ? formatMonitorPercent(metrics.cache_rate) : '—' },
    { label: t('channelMonitorV2.metrics.successRate'), value: hasTraffic ? formatMonitorSuccessRateFromError(metrics.error_rate) : '—' },
    { label: t('channelMonitorV2.metrics.ttftP50'), value: formatMonitorMs(metrics.ttft.p50_ms) },
  ]
}

function cardTimeline(row: MonitorMatrixRow) {
  const buckets = new Map(row.buckets.map((bucket) => [Date.parse(bucket.bucket_start), bucket]))
  return intervals.value.map(({ start, label }) => {
    const bucket = buckets.get(start)
    if (!bucket) {
      const covered = start + props.coverage.bucket_seconds * 1000 > coverageStart.value && start < dataThrough.value
      const reason = covered ? 'channelMonitorV2.matrix.noTraffic' : 'channelMonitorV2.cards.noCoverage'
      return { start, state: 'unknown' as const, label: [label, t(reason)].join(' · ') }
    }

    const { health, metrics } = bucket
    return {
      start,
      state: health.overall,
      label: [
        label,
        t('channelMonitorV2.cards.status.' + health.overall),
        t('channelMonitorV2.metrics.successRateValue', { value: formatMonitorSuccessRateFromError(metrics.error_rate) }),
        t('channelMonitorV2.metrics.cacheRateValue', { value: formatMonitorPercent(metrics.cache_rate) }),
        t('channelMonitorV2.metrics.ttftValue', { value: formatMonitorMs(metrics.ttft.p50_ms) }),
      ].join(' · '),
    }
  })
}
</script>

<style scoped>
.group-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
}
</style>
