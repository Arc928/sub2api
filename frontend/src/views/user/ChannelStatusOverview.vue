<template>
  <AppLayout>
    <div class="mx-auto max-w-[1600px] space-y-3">
      <div class="flex justify-end">
        <button type="button" class="btn btn-secondary btn-sm" :aria-pressed="desktopView" @click="desktopView = !desktopView">
          <Icon name="grid" size="sm" aria-hidden="true" />
          {{ t(desktopView ? 'channelMonitorV2.overview.responsiveView' : 'channelMonitorV2.overview.desktopView') }}
        </button>
      </div>

      <div :class="desktopView ? 'overflow-x-auto' : ''">
        <article class="space-y-5" :class="desktopView ? 'min-w-[72rem]' : ''">
          <header class="card flex flex-wrap items-center justify-between gap-4 !rounded-3xl px-5 py-4 sm:px-6">
            <h1 class="page-title flex items-center gap-2.5 text-xl font-black text-gray-900 dark:text-white">
              <span class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-500/10 text-primary-600 dark:bg-primary-500/15 dark:text-primary-300">
                <Icon name="chart" size="sm" aria-hidden="true" />
              </span>
              {{ t('channelMonitorV2.overview.title') }}
            </h1>
            <div class="flex flex-wrap items-center gap-2 text-sm">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                :aria-label="t('common.refresh')"
                :title="t('common.refresh')"
                :disabled="loading"
                @click="refresh()"
              >
                <Icon name="refresh" size="sm" aria-hidden="true" :class="loading ? 'animate-spin' : ''" />
                <span>
                  {{ t('channelMonitorV2.updatedTo', { time: updatedThrough }) }}
                  <span v-if="loading"> · {{ t('channelMonitorV2.updating') }}</span>
                </span>
              </button>
              <label class="flex flex-wrap items-center gap-2 text-gray-600 dark:text-dark-300">
                <span>{{ t('channelMonitorV2.timeRange') }}</span>
                <select class="input !h-9 !w-auto !py-1.5 text-sm" :aria-label="t('channelMonitorV2.timeRange')" :value="range" @change="changeRange">
                  <option v-for="item in ranges" :key="item" :value="item">
                    {{ t('channelMonitorV2.overview.ranges.' + item) }}
                  </option>
                </select>
                <span class="text-xs text-gray-500 dark:text-dark-400">
                  {{ t('channelMonitorV2.overview.bucket', { minutes: bucketMinutes }) }}
                </span>
              </label>
            </div>
          </header>

          <section
            class="grid gap-3"
            :class="desktopView ? 'grid-cols-4' : 'grid-cols-2 lg:grid-cols-4'"
            :aria-label="t('channelMonitorV2.summaryAria')"
          >
            <MetricCell v-for="item in summary" :key="item.label" :label="item.label" :value="item.value" detail="" />
          </section>

          <div v-if="!currentData && loading" class="card flex min-h-40 items-center justify-center gap-2 !rounded-3xl text-sm text-gray-500" role="status">
            <LoadingSpinner size="sm" />
            {{ t('common.loading') }}
          </div>
          <div v-else-if="loadError" class="card flex min-h-40 flex-col items-center justify-center gap-3 !rounded-3xl p-5 text-sm" role="alert">
            <p>{{ loadError }}</p>
            <button type="button" class="btn btn-secondary btn-sm" @click="refresh()">{{ t('common.refresh') }}</button>
          </div>
          <EmptyState
            v-else-if="!platforms.length"
            class="card !rounded-3xl"
            :title="t('channelMonitorV2.empty.title')"
            :description="t('channelMonitorV2.overview.empty')"
          />
          <template v-else>
            <section v-for="platform in platforms" :key="platform.id" :aria-label="platform.label" class="space-y-2">
              <h2 class="flex items-center gap-2.5 px-0.5">
                <span class="badge gap-2 !rounded-lg px-2.5 py-1.5 text-xs font-bold uppercase tracking-wide" :class="platformBadgeClass(platform.id)">
                  <PlatformIcon :platform="platform.id as GroupPlatform" size="xs" aria-hidden="true" />
                  {{ platform.label }}
                </span>
                <span class="text-xs font-medium text-gray-500 dark:text-dark-300">
                  {{ t('channelMonitorV2.cards.groupCount', platform.rows.length) }}
                </span>
              </h2>
              <div class="card overflow-x-auto !rounded-2xl">
                <table class="table min-w-[58rem] table-fixed tabular-nums" :aria-label="platform.label">
                  <colgroup>
                    <col class="w-1/4" />
                    <col class="w-[8%]" />
                    <col class="w-[13%]" />
                    <col class="w-[9%]" />
                    <col class="w-[10%]" />
                    <col class="w-[10%]" />
                    <col class="w-1/4" />
                  </colgroup>
                  <thead>
                    <tr class="text-xs leading-tight">
                      <th scope="col">{{ t('channelMonitorV2.overview.groupName') }}</th>
                      <th scope="col">{{ t('channelMonitorV2.overview.rate') }}</th>
                      <th scope="col">{{ t('channelMonitorV2.overview.currentStatus') }}</th>
                      <th scope="col">{{ t('channelMonitorV2.metrics.successRate') }}</th>
                      <th scope="col">{{ t('channelMonitorV2.overview.cacheHitRate') }}</th>
                      <th scope="col">{{ t('channelMonitorV2.overview.averageTtftShort') }}</th>
                      <th scope="col">{{ t('channelMonitorV2.overview.healthWindow', { range }) }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="entry in platform.rows" :key="entry.row.group_id">
                      <th scope="row" class="monitor-group-name break-words !bg-transparent font-semibold">
                        {{ entry.row.group_name || '#' + entry.row.group_id }}
                      </th>
                      <td>
                        <span v-if="entry.row.group_rate_multiplier != null" class="badge badge-primary whitespace-nowrap">
                          {{ t('channelMonitorV2.overview.multiplier', { value: rateFormatter.format(entry.row.group_rate_multiplier) }) }}
                        </span>
                        <span v-else>—</span>
                      </td>
                      <td>
                        <span class="badge whitespace-nowrap" :class="statusClasses[entry.status]">
                          <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true"></span>
                          {{ entry.statusLabel }}
                        </span>
                      </td>
                      <td>{{ entry.hasTraffic ? formatMonitorSuccessRateFromError(entry.row.metrics.error_rate) : '—' }}</td>
                      <td>{{ entry.hasTraffic ? formatMonitorPercent(entry.row.metrics.cache_rate) : '—' }}</td>
                      <td>{{ formatMonitorMs(entry.hasTraffic ? entry.row.metrics.ttft.avg_ms : null) }}</td>
                      <td>
                        <div
                          v-if="entry.slots.length"
                          class="flex gap-0.5"
                          role="group"
                          :aria-label="t('channelMonitorV2.cards.intervalCount', entry.slots.length)"
                        >
                          <span
                            v-for="slot in entry.slots"
                            :key="slot.start"
                            class="h-4 min-w-0 flex-1 cursor-help rounded-sm outline-offset-2 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-500"
                            :class="slot.color"
                            role="img"
                            tabindex="0"
                            :aria-label="slot.label"
                            @mouseenter="showTooltip($event, slot.lines)"
                            @mouseleave="hideTooltip"
                            @focus="showTooltip($event, slot.lines)"
                            @blur="hideTooltip"
                            @click="showTooltip($event, slot.lines)"
                            @keydown.esc="hideTooltip"
                          ></span>
                        </div>
                        <span v-else>—</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </template>

          <footer class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-gray-200 px-1 pt-3 text-xs text-gray-500 dark:border-dark-700 dark:text-dark-300">
            <RouterLink to="/dashboard" class="font-medium hover:text-primary-600 dark:hover:text-primary-300">
              {{ t('channelMonitorV2.overview.footer', { site: appStore.siteName }) }}
            </RouterLink>
            <ul class="flex flex-wrap gap-x-3 gap-y-1" :aria-label="t('channelMonitorV2.matrix.legendAria')">
              <li v-for="(color, status) in trendColors" :key="status" class="inline-flex items-center gap-1.5">
                <span class="h-2 w-2 rounded-sm" :class="color" aria-hidden="true"></span>
                {{ t('channelMonitorV2.cards.status.' + status) }}
              </li>
            </ul>
          </footer>
        </article>
      </div>
    </div>

    <Teleport to="body">
      <div
        v-if="tooltip"
        class="pointer-events-none fixed z-[9999] max-w-[min(22rem,calc(100vw-1rem))] -translate-x-1/2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs leading-relaxed text-gray-600 shadow-xl dark:border-dark-600 dark:bg-dark-900 dark:text-gray-200"
        :class="tooltip.above ? '-translate-y-full' : ''"
        :style="{ left: tooltip.x + 'px', top: tooltip.y + 'px' }"
        role="tooltip"
      >
        <span v-for="(line, index) in tooltip.lines" :key="index" class="block" :class="index === 0 ? 'font-semibold text-gray-900 dark:text-white' : ''">
          {{ line }}
        </span>
      </div>
    </Teleport>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useStorage } from '@vueuse/core'
import { getMatrix, getSnapshot } from '@/api/channelMonitorV2'
import type { HealthState, LatencyMetric, MonitorMatrixBucket, MonitorMatrixResponse, MonitorMatrixRow, MonitorRange, MonitorSnapshot } from '@/api/channelMonitorV2'
import EmptyState from '@/components/common/EmptyState.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import Icon from '@/components/icons/Icon.vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { platformDisplayName } from '@/constants/platformCatalog'
import MetricCell from '@/features/channel-monitor-v2/MetricCell.vue'
import {
  formatLatencyPrivacy,
  formatMonitorMs,
  formatMonitorPercent,
  formatMonitorSuccessRateFromError,
  monitorBucketStarts,
} from '@/features/channel-monitor-v2/monitorFormat'
import { useAppStore } from '@/stores/app'
import { useAuthStore } from '@/stores/auth'
import type { GroupPlatform } from '@/types'
import { extractApiErrorMessage } from '@/utils/apiError'
import { platformBadgeClass } from '@/utils/platformColors'

const appStore = useAppStore()
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const ranges: MonitorRange[] = ['90m', '24h', '7d', '30d']
const minutesPerBucket: Record<MonitorRange, number> = { '90m': 5, '24h': 60, '7d': 720, '30d': 1440 }
const range = computed(() => ranges.find((item) => item === route.query.range) ?? '90m')
const desktopView = useStorage('channel-monitor-desktop-view', false)
const data = shallowRef<{ range: MonitorRange; snapshot: MonitorSnapshot; matrix: MonitorMatrixResponse }>()
const currentData = computed(() => data.value?.range === range.value ? data.value : undefined)
const loading = ref(true)
const loadError = ref('')
const tooltip = shallowRef<{ cell: HTMLElement; lines: string[]; x: number; y: number; above: boolean }>()
let request: AbortController | undefined
let refreshTimer: number | undefined

const coverage = computed(() => currentData.value?.matrix.coverage)
const bucketMinutes = computed(() => (coverage.value?.bucket_seconds || minutesPerBucket[range.value] * 60) / 60)
const rateFormatter = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 4, useGrouping: false }))
const timeFormatter = computed(() => new Intl.DateTimeFormat(locale.value, {
  month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
}))
const updatedThrough = computed(() => {
  const through = Date.parse(coverage.value?.data_through ?? '')
  return through > 0 ? timeFormatter.value.format(through) : '—'
})

const intervals = computed(() => {
  if (!coverage.value) return []
  const step = coverage.value.bucket_seconds * 1000
  return monitorBucketStarts(coverage.value).map((start) => {
    const timestamp = Date.parse(start)
    const label = timeFormatter.value.format(timestamp) + ' – ' + timeFormatter.value.format(timestamp + step)
    return { timestamp, label }
  })
})
const trendColors: Record<HealthState, string> = {
  healthy: 'bg-emerald-500',
  warning: 'bg-amber-400',
  critical: 'bg-red-500',
  unknown: 'bg-gray-300 dark:bg-dark-600',
}
const statusClasses: Record<HealthState, string> = {
  healthy: 'badge-success',
  warning: 'badge-warning',
  critical: 'badge-danger',
  unknown: 'badge-gray',
}

const platforms = computed(() => {
  const grouped = new Map<string, MonitorMatrixRow[]>()
  for (const row of currentData.value?.matrix.items ?? []) {
    if ((row.group_id ?? 0) <= 0) continue
    const rows = grouped.get(row.platform) ?? []
    rows.push(row)
    grouped.set(row.platform, rows)
  }
  return [...grouped].map(([id, platformRows]) => ({
    id,
    label: platformDisplayName(id),
    rows: platformRows.map((row) => {
      const hasTraffic = row.buckets.length > 0
      const status = hasTraffic ? row.health.overall : 'unknown'
      const statusLabel = status === 'unknown'
        ? t(hasTraffic ? 'channelMonitorV2.cards.insufficientSamples' : 'channelMonitorV2.cards.noData')
        : t('channelMonitorV2.overview.status.' + status)
      const buckets = new Map(row.buckets.map((bucket) => [Date.parse(bucket.bucket_start), bucket]))
      const slots = intervals.value.map(({ timestamp, label }) => {
        const bucket = buckets.get(timestamp)
        const lines = [label, ...intervalDetails(timestamp, bucket)]
        return { start: timestamp, color: trendColors[bucket?.health.overall ?? 'unknown'], lines, label: lines.join('\n') }
      })
      return { row, status, statusLabel, hasTraffic, slots }
    }),
  }))
})

const summary = computed(() => {
  const rows = platforms.value.flatMap((platform) => platform.rows)
  const available = rows.filter((entry) => entry.status === 'healthy').length
  const snapshot = currentData.value?.snapshot
  const metrics = snapshot?.trend.length ? snapshot.metrics : undefined
  return [
    { label: t('channelMonitorV2.overview.availableGroups'), value: available + ' / ' + rows.length },
    { label: t('channelMonitorV2.overview.overallSuccess'), value: metrics ? formatMonitorSuccessRateFromError(metrics.error_rate) : '—' },
    { label: t('channelMonitorV2.overview.overallCache'), value: metrics ? formatMonitorPercent(metrics.cache_rate) : '—' },
    { label: t('channelMonitorV2.overview.averageTtft'), value: formatMonitorMs(metrics?.ttft.avg_ms) },
  ]
})

function intervalDetails(start: number, bucket?: MonitorMatrixBucket) {
  if (!bucket) {
    const startOfCoverage = Date.parse(coverage.value?.coverage_start ?? '')
    const dataThrough = Date.parse(coverage.value?.data_through ?? '')
    const end = start + (coverage.value?.bucket_seconds ?? 0) * 1000
    return [t(end > startOfCoverage && start < dataThrough
      ? 'channelMonitorV2.matrix.noTraffic'
      : 'channelMonitorV2.cards.noCoverage')]
  }
  const { health, metrics } = bucket
  return [
    t('channelMonitorV2.matrix.scoreLine', { score: health.score == null ? '—' : Math.round(health.score) }),
    t('channelMonitorV2.metrics.successRateValue', { value: formatMonitorSuccessRateFromError(metrics.error_rate) }),
    t('channelMonitorV2.metrics.ttftValue', { value: latencyDetails(metrics.ttft) }),
    t('channelMonitorV2.metrics.cacheRateValue', { value: formatMonitorPercent(metrics.cache_rate) }),
    t('channelMonitorV2.metrics.errorRateValue', { value: formatMonitorPercent(metrics.error_rate) }),
    t('channelMonitorV2.metrics.durationValue', { value: latencyDetails(metrics.duration) }),
  ]
}

function latencyDetails(metric: LatencyMetric) {
  return formatLatencyPrivacy(metric.p50_ms, metric.p90_ms, metric.avg_ms, metric.p95_ms)
}

function showTooltip(event: MouseEvent | FocusEvent, lines: string[]) {
  positionTooltip(event.currentTarget as HTMLElement, lines)
}

function positionTooltip(cell: HTMLElement, lines: string[]) {
  const rect = cell.getBoundingClientRect()
  const halfWidth = Math.min(176, (window.innerWidth - 16) / 2)
  const x = Math.min(window.innerWidth - halfWidth - 8, Math.max(halfWidth + 8, rect.left + rect.width / 2))
  const above = rect.top > 180 && rect.top > window.innerHeight / 2
  tooltip.value = { cell, lines, x, y: above ? rect.top - 8 : rect.bottom + 8, above }
}

function onScroll() {
  const activeTooltip = tooltip.value
  if (activeTooltip && document.activeElement === activeTooltip.cell) {
    positionTooltip(activeTooltip.cell, activeTooltip.lines)
  } else {
    hideTooltip()
  }
}

function hideTooltip() {
  tooltip.value = undefined
}

function changeRange(event: Event) {
  const next = (event.target as HTMLSelectElement).value
  void router.replace({ query: { ...route.query, range: next } })
}

async function refresh() {
  window.clearTimeout(refreshTimer)
  request?.abort()
  const controller = new AbortController()
  request = controller
  loading.value = true
  loadError.value = ''
  hideTooltip()
  const filter = { range: range.value, platforms: [], groupIds: [], models: [] }
  const admin = authStore.isAdmin
  try {
    const [snapshot, matrix] = await Promise.all([
      getSnapshot(filter, admin, controller.signal),
      getMatrix(filter, 'platform_group', admin, controller.signal),
    ])
    if (!controller.signal.aborted) data.value = { range: filter.range, snapshot, matrix }
  } catch (error) {
    if (!controller.signal.aborted && !currentData.value) {
      loadError.value = extractApiErrorMessage(error, t('channelMonitorV2.loadFailed'))
    } else if (!controller.signal.aborted) {
      appStore.showError(extractApiErrorMessage(error, t('channelMonitorV2.loadFailed')))
    }
  } finally {
    if (!controller.signal.aborted) {
      loading.value = false
      const configInterval = currentData.value?.snapshot.config?.refresh_interval_seconds || 300
      const nextRefresh = coverage.value?.bootstrap?.active ? 10 : Math.max(60, configInterval)
      refreshTimer = window.setTimeout(refresh, nextRefresh * 1000)
    }
  }
}

watch([range, () => authStore.isAdmin], () => void refresh())
onMounted(() => {
  void refresh()
  window.addEventListener('scroll', onScroll, { capture: true, passive: true })
  window.addEventListener('pointerdown', hideTooltip)
})
onBeforeUnmount(() => {
  request?.abort()
  window.clearTimeout(refreshTimer)
  window.removeEventListener('scroll', onScroll, true)
  window.removeEventListener('pointerdown', hideTooltip)
})
</script>

<style scoped>
.table tbody tr:last-child .monitor-group-name {
  border-bottom: 0;
}
</style>
