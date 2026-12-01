<template>
  <EmptyState
    v-if="!platforms.length"
    class="card rounded-2xl"
    :title="t('channelMonitorV2.empty.title')"
    :description="t('channelMonitorV2.empty.description')"
  />
  <section v-else class="space-y-4" :aria-label="t('channelMonitorV2.trendView.cards')">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-0.5">
      <p class="text-xs text-gray-500 dark:text-dark-300">
        {{ t('channelMonitorV2.cards.description') }}
      </p>
      <div class="monitor-cards-actions inline-flex items-center gap-0.5 rounded-lg p-0.5">
        <button
          type="button"
          class="monitor-cards-action-btn rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
          @click="setAllExpanded(true)"
        >
          {{ t('channelMonitorV2.cards.expandAll') }}
        </button>
        <button
          type="button"
          class="monitor-cards-action-btn rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
          @click="setAllExpanded(false)"
        >
          {{ t('channelMonitorV2.cards.collapseAll') }}
        </button>
      </div>
    </div>

    <section
      v-for="platform in platforms"
      :key="platform.id"
      class="card overflow-hidden !rounded-2xl shadow-sm ring-1 ring-gray-900/5 dark:ring-dark-700"
    >
      <h2>
        <button
          type="button"
          class="platform-header-btn flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
          :aria-expanded="!collapsed.has(platform.id)"
          :aria-controls="id + '-' + platform.id"
          @click="togglePlatform(platform.id)"
        >
          <Icon
            name="chevronDown"
            size="sm"
            class="shrink-0 text-gray-400 transition-transform duration-200 dark:text-dark-300"
            :class="{ '-rotate-90': collapsed.has(platform.id) }"
            aria-hidden="true"
          />
          <span
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-black/5 dark:ring-white/10"
            :class="platform.badge"
          >
            <PlatformIcon :platform="platform.id as GroupPlatform" size="sm" aria-hidden="true" />
          </span>
          <span class="min-w-0 truncate text-sm font-semibold tracking-tight text-gray-900 dark:text-white">
            {{ platform.label }}
          </span>
          <span class="monitor-count-chip shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums">
            {{ t('channelMonitorV2.cards.groupCount', platform.cards.length) }}
          </span>
          <span
            class="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
            :class="statusPillClass(platform.status)"
          >
            <span class="h-1.5 w-1.5 rounded-full" :class="statusDotClass(platform.status)" aria-hidden="true"></span>
            {{ platform.statusLabel }}
          </span>
        </button>
      </h2>
      <div
        v-show="!collapsed.has(platform.id)"
        :id="id + '-' + platform.id"
        class="group-grid monitor-card-tray grid gap-3.5 border-t border-gray-200/70 p-3.5 dark:border-dark-700 sm:gap-4 sm:p-4"
      >
        <article
          v-for="card in platform.cards"
          :key="card.id"
          class="monitor-group-card relative flex min-w-0 flex-col overflow-hidden rounded-2xl"
        >
          <div class="h-[3px] w-full shrink-0" :class="platform.accentBar" aria-hidden="true"></div>
          <div class="flex flex-1 flex-col p-4">
            <header class="flex min-w-0 items-center justify-between gap-2.5">
              <div class="flex min-w-0 items-center gap-2.5">
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-black/5 dark:ring-white/10"
                  :class="platform.badge"
                >
                  <PlatformIcon :platform="platform.id as GroupPlatform" size="sm" aria-hidden="true" />
                </span>
                <h3 class="min-w-0 break-words text-[15px] font-semibold leading-snug tracking-tight text-gray-900 dark:text-white">
                  {{ card.name }}
                </h3>
              </div>
              <span
                class="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium"
                :class="statusPillClass(card.status)"
              >
                <span class="h-1.5 w-1.5 rounded-full" :class="statusDotClass(card.status)" aria-hidden="true"></span>
                {{ card.statusLabel }}
              </span>
            </header>

            <dl class="mt-4 grid grid-cols-3 gap-2">
              <div
                v-for="metric in card.metrics"
                :key="metric.label"
                class="monitor-metric-tile flex min-w-0 flex-col justify-between gap-1.5 rounded-xl px-2.5 py-2.5"
              >
                <dt class="text-[11px] font-medium leading-tight text-gray-500 dark:text-dark-300">
                  {{ metric.label }}
                </dt>
                <dd
                  class="text-sm font-semibold tabular-nums tracking-tight sm:text-base"
                  :class="metric.valueClass"
                >
                  {{ metric.value }}
                </dd>
              </div>
            </dl>

            <div v-if="intervals.length" class="mt-auto pt-3.5">
              <div class="border-t border-gray-200/60 pt-3 dark:border-dark-700/70">
                <div class="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] tabular-nums text-gray-500 dark:text-dark-300">
                  <span>{{ t('channelMonitorV2.cards.intervalCount', intervals.length) }}</span>
                  <span class="rounded-md bg-gray-100/90 px-1.5 py-0.5 text-[10px] font-medium text-gray-500 dark:bg-dark-700/70 dark:text-dark-300">
                    {{ bucketLabel }}
                  </span>
                </div>
                <div class="flex" :class="intervals.length > 36 ? 'gap-px' : 'gap-[3px]'">
                  <span
                    v-for="slot in card.timeline"
                    :key="slot.start"
                    tabindex="0"
                    role="img"
                    class="h-7 min-w-0 flex-1 cursor-help rounded-[4px] transition-all duration-150 hover:scale-y-110 hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-500"
                    :class="slot.swatchClass"
                    :aria-label="slot.label"
                    :title="slot.label"
                    @mouseenter="showTooltip($event, slot.lines)"
                    @mousemove="moveTooltip($event)"
                    @mouseleave="hideTooltip"
                    @focus="showTooltip($event, slot.lines)"
                    @blur="hideTooltip"
                    @click="showTooltip($event, slot.lines)"
                  ></span>
                </div>
                <div class="mt-1.5 flex justify-between gap-2 text-[10px] tabular-nums text-gray-400 dark:text-dark-400">
                  <span>{{ intervals[0].label }}</span>
                  <span>{{ intervals[intervals.length - 1].label }}</span>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>

    <ul
      class="monitor-legend-bar flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl px-4 py-2.5 text-xs text-gray-500 dark:text-dark-300"
      :aria-label="t('channelMonitorV2.matrix.legendAria')"
    >
      <li v-for="(color, state) in colors" :key="state" class="inline-flex items-center gap-2">
        <span class="h-2.5 w-2.5 rounded-[3px]" :class="color" aria-hidden="true"></span>
        {{ t('channelMonitorV2.cards.status.' + state) }}
      </li>
    </ul>

    <Teleport to="body">
      <div
        v-if="tooltip.visible"
        role="tooltip"
        class="pointer-events-none fixed z-[9999] min-w-[11.5rem] max-w-[min(18rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl border border-gray-200/90 bg-white/95 px-3 py-2 text-[11px] leading-snug text-gray-600 shadow-xl backdrop-blur-sm dark:border-dark-600 dark:bg-dark-900/95 dark:text-gray-200"
        :style="{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }"
      >
        <span
          v-for="(line, index) in tooltip.lines"
          :key="`${index}:${line}`"
          class="block"
          :class="index === 0 ? 'mb-1 font-semibold text-gray-900 dark:text-gray-100' : ''"
        >
          {{ line }}
        </span>
      </div>
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { HealthState, MonitorCoverage, MonitorMatrixRow } from '@/api/channelMonitorV2'
import EmptyState from '@/components/common/EmptyState.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import Icon from '@/components/icons/Icon.vue'
import { platformDisplayName } from '@/constants/platformCatalog'
import type { GroupPlatform } from '@/types'
import { platformAccentBarClass, platformBadgeClass } from '@/utils/platformColors'
import {
  formatMonitorMs,
  formatMonitorPercent,
  formatMonitorSuccessRateFromError,
  monitorBucketStarts,
  ttftDisplayState,
} from './monitorFormat'

const props = defineProps<{ rows: MonitorMatrixRow[]; coverage: MonitorCoverage }>()
const { t, locale } = useI18n()
const id = useId()
const collapsed = ref(new Set<string>())
const tooltip = reactive({
  visible: false,
  x: 0,
  y: 0,
  lines: [] as string[],
})
const colors: Record<HealthState, string> = {
  healthy: 'bg-emerald-500 dark:bg-emerald-500',
  warning: 'bg-amber-400 dark:bg-amber-400',
  critical: 'bg-red-500 dark:bg-red-500',
  unknown: 'bg-gray-300/90 dark:bg-dark-600',
}

const pillClasses: Record<HealthState, string> = {
  healthy:
    'bg-emerald-500/10 text-emerald-700 ring-1 ring-inset ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
  warning:
    'bg-amber-500/10 text-amber-700 ring-1 ring-inset ring-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
  critical:
    'bg-red-500/10 text-red-700 ring-1 ring-inset ring-red-500/20 dark:bg-red-500/15 dark:text-red-300 dark:ring-red-500/30',
  unknown:
    'bg-gray-500/10 text-gray-600 ring-1 ring-inset ring-gray-500/15 dark:bg-dark-700/80 dark:text-dark-300 dark:ring-dark-500/40',
}

const dotClasses: Record<HealthState, string> = {
  healthy: 'bg-emerald-500',
  warning: 'bg-amber-500',
  critical: 'bg-red-500',
  unknown: 'bg-gray-400 dark:bg-dark-400',
}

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

const platforms = computed(() => {
  const groups = new Map<string, MonitorMatrixRow[]>()
  for (const row of props.rows) {
    if (!row.group_id || row.group_id <= 0) continue
    const rows = groups.get(row.platform) ?? []
    rows.push(row)
    groups.set(row.platform, rows)
  }
  return Array.from(groups, ([id, rows]) => {
    const cards = rows.map((row) => {
      // Public responses redact request counts, including when traffic is present.
      const hasTraffic = row.buckets.length > 0
      const status: HealthState = hasTraffic ? row.health.overall : 'unknown'
      return {
        id: row.group_id!,
        name: row.group_name || '#' + row.group_id,
        hasTraffic,
        status,
        statusLabel: compactStatusLabel(status, hasTraffic),
        metrics: cardMetrics(row, hasTraffic),
        timeline: cardTimeline(row),
      }
    })
    const status = aggregateStatus(cards.map((card) => card.status))
    return {
      id,
      label: platformDisplayName(id),
      badge: platformBadgeClass(id),
      accentBar: platformAccentBarClass(id),
      status,
      statusLabel: compactStatusLabel(status, cards.some((card) => card.hasTraffic)),
      cards,
    }
  })
})

watch(() => props.rows, hideTooltip)
onBeforeUnmount(hideTooltip)

function compactStatusLabel(status: HealthState, hasTraffic: boolean): string {
  if (status === 'unknown') {
    return t(hasTraffic ? 'channelMonitorV2.cards.insufficientSamples' : 'channelMonitorV2.cards.noData')
  }
  return t('channelMonitorV2.cards.status.' + status)
}

function aggregateStatus(states: HealthState[]): HealthState {
  if (states.includes('critical')) return 'critical'
  if (states.includes('warning')) return 'warning'
  if (states.includes('healthy')) return 'healthy'
  return 'unknown'
}

function statusPillClass(status: HealthState): string {
  return pillClasses[status]
}

function statusDotClass(status: HealthState): string {
  return dotClasses[status]
}

function semanticMetricClass(
  state: HealthState | undefined,
  hasValue: boolean,
  highlightHealthy = false,
): string {
  if (!hasValue) return 'text-gray-400 dark:text-dark-400'
  if (state === 'critical') return 'text-red-600 dark:text-red-400'
  if (state === 'warning') return 'text-amber-600 dark:text-amber-400'
  if (highlightHealthy && state === 'healthy') return 'text-emerald-600 dark:text-emerald-400'
  return 'text-gray-900 dark:text-white'
}

function setAllExpanded(expanded: boolean) {
  collapsed.value = new Set(expanded ? [] : platforms.value.map(({ id }) => id))
}

function togglePlatform(platform: string) {
  if (collapsed.value.has(platform)) collapsed.value.delete(platform)
  else collapsed.value.add(platform)
}

function showTooltip(event: MouseEvent | FocusEvent, lines: string[]) {
  tooltip.lines = lines
  tooltip.visible = true
  positionTooltip(event)
}

function moveTooltip(event: MouseEvent) {
  if (!tooltip.visible) return
  positionTooltip(event)
}

function hideTooltip() {
  tooltip.visible = false
}

function positionTooltip(event: MouseEvent | FocusEvent) {
  if ('clientX' in event && (event.clientX !== 0 || event.clientY !== 0)) {
    tooltip.x = Math.min(window.innerWidth - 12, Math.max(12, event.clientX))
    tooltip.y = Math.min(window.innerHeight - 12, Math.max(12, event.clientY)) - 12
    return
  }
  const target = (event.currentTarget || event.target) as HTMLElement | null
  const rect = target?.getBoundingClientRect()
  if (!rect) return
  tooltip.x = rect.left + rect.width / 2
  tooltip.y = rect.top - 10
}

function cardMetrics(row: MonitorMatrixRow, hasTraffic: boolean) {
  const { metrics, health } = row
  const hasTtft = hasTraffic && metrics.ttft.p50_ms != null
  const ttft = hasTtft ? formatMonitorMs(metrics.ttft.p50_ms) : '—'
  return [
    {
      label: t('channelMonitorV2.metrics.cacheRate'),
      value: hasTraffic ? formatMonitorPercent(metrics.cache_rate) : '—',
      valueClass: semanticMetricClass(health.cache, hasTraffic),
    },
    {
      label: t('channelMonitorV2.metrics.successRate'),
      value: hasTraffic ? formatMonitorSuccessRateFromError(metrics.error_rate) : '—',
      valueClass: semanticMetricClass(health.error_rate, hasTraffic, true),
    },
    {
      label: t('channelMonitorV2.metrics.ttftP50'),
      value: ttft,
      valueClass: semanticMetricClass(ttftDisplayState(health.ttft, metrics.ttft), hasTtft),
    },
  ]
}

function cardTimeline(row: MonitorMatrixRow) {
  const buckets = new Map(row.buckets.map((bucket) => [Date.parse(bucket.bucket_start), bucket]))
  return intervals.value.map(({ start, label }) => {
    const bucket = buckets.get(start)
    if (!bucket) {
      const covered = start + props.coverage.bucket_seconds * 1000 > coverageStart.value && start < dataThrough.value
      const reason = covered ? 'channelMonitorV2.matrix.noTraffic' : 'channelMonitorV2.cards.noCoverage'
      const lines = [label, t(reason)]
      return {
        start,
        state: 'unknown' as const,
        swatchClass: covered ? colors.unknown : 'bg-gray-200/75 dark:bg-dark-700/60',
        lines,
        label: lines.join(' · '),
      }
    }

    const { health, metrics } = bucket
    const ttft = metrics.ttft.p50_ms != null ? formatMonitorMs(metrics.ttft.p50_ms) : '—'
    const lines = [
      label,
      compactStatusLabel(health.overall, true),
      t('channelMonitorV2.metrics.successRateValue', { value: formatMonitorSuccessRateFromError(metrics.error_rate) }),
      t('channelMonitorV2.metrics.cacheRateValue', { value: formatMonitorPercent(metrics.cache_rate) }),
      t('channelMonitorV2.metrics.ttftValue', { value: ttft }),
    ]
    return {
      start,
      state: health.overall,
      swatchClass: colors[health.overall],
      lines,
      label: lines.join(' · '),
    }
  })
}
</script>

<style scoped>
.group-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18.5rem), 1fr));
}

.platform-header-btn {
  font-family: var(--ui-font-sans, inherit);
}

.monitor-cards-actions {
  border: 1px solid rgb(var(--ui-border, 229 231 235));
  background: rgb(var(--ui-panel, 243 244 246));
}

.monitor-cards-action-btn {
  color: rgb(var(--ui-muted, 107 114 128));
}

.monitor-cards-action-btn:hover {
  background: rgb(var(--ui-field, 255 255 255));
  color: rgb(var(--ui-title, 17 24 39));
}

.monitor-count-chip {
  background: rgb(var(--ui-selected, 229 231 235) / 0.75);
  color: rgb(var(--ui-muted, 107 114 128));
}

.monitor-card-tray {
  background: rgb(var(--ui-surface-soft, 249 250 251) / 0.7);
}

.monitor-group-card {
  border: 1px solid rgb(var(--ui-border, 229 231 235));
  background: rgb(var(--ui-field, 255 255 255));
  box-shadow: 0 1px 2px rgb(20 20 19 / 0.04);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.monitor-group-card:hover {
  transform: translateY(-2px);
  border-color: rgb(var(--ui-hairline-strong, 209 213 219));
  box-shadow: 0 10px 24px -12px rgb(20 20 19 / 0.14);
}

.monitor-metric-tile {
  border: 1px solid rgb(var(--ui-border, 229 231 235) / 0.75);
  background: rgb(var(--ui-surface-soft, 249 250 251));
}

.monitor-legend-bar {
  border: 1px solid rgb(var(--ui-border, 229 231 235));
  background: rgb(var(--ui-panel, 249 250 251) / 0.65);
}
</style>

<style>
/* Keep dark-mode overrides unscoped: Vue's scoped-CSS compiler drops
   selectors following `:global(.dark)`. */
:root.dark .monitor-cards-actions {
  border-color: rgb(var(--ui-border, 55 65 81));
  background: rgb(var(--ui-dark-950, 17 24 39) / 0.7);
}

:root.dark .monitor-cards-action-btn:hover {
  background: rgb(var(--ui-selected, 51 47 42));
  color: rgb(var(--ui-title, 255 255 255));
}

:root.dark .monitor-card-tray {
  background: rgb(var(--ui-dark-950, 17 24 39) / 0.65);
}

:root.dark .monitor-group-card {
  border-color: rgb(var(--ui-border, 55 65 81));
  background: rgb(var(--ui-panel, 31 41 55));
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.28);
}

:root.dark .monitor-group-card:hover {
  border-color: rgb(var(--ui-dark-500, 75 85 99));
  box-shadow: 0 10px 24px -12px rgb(0 0 0 / 0.5);
}

:root.dark .monitor-metric-tile {
  border-color: rgb(var(--ui-border, 55 65 81) / 0.8);
  background: rgb(var(--ui-field, 17 24 39) / 0.9);
}

:root.dark .monitor-legend-bar {
  border-color: rgb(var(--ui-border, 55 65 81));
  background: rgb(var(--ui-panel, 31 41 55) / 0.75);
}
</style>
