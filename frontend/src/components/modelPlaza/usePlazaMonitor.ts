import { computed, shallowRef, watch, type Ref } from 'vue'
import { useDocumentVisibility } from '@vueuse/core'
import { getPlazaMatrix, type HealthState, type MonitorMatrixResponse } from '@/api/channelMonitorV2'
import type { ModelPlazaGroup } from '@/api/modelPlaza'
import {
  formatMetricSuccessRate,
  formatMonitorTokensPerSecond,
  monitorBucketStarts
} from '@/features/channel-monitor-v2/monitorFormat'
import { indexGroupBuckets } from '@/features/channel-monitor-v2/monitorGroups'
import { isChannelMonitorThroughputHidden, isChannelMonitorV2Mode } from '@/utils/featureFlags'

export interface PlazaMonitorStats {
  successRate: string
  latency: string
  throughput: string | null
  buckets: ('healthy' | 'degraded' | 'down' | 'unknown')[]
}

const states: Record<HealthState, PlazaMonitorStats['buckets'][number]> = {
  healthy: 'healthy',
  warning: 'degraded',
  critical: 'down',
  unknown: 'unknown'
}

const hiddenPlaceholder: PlazaMonitorStats = {
  successRate: '—',
  latency: '—',
  throughput: null,
  buckets: Array(24).fill('unknown')
}

function key(groupId: number, platform: string, name: string) {
  return JSON.stringify([groupId, platform, name])
}

function indexStats(matrix: MonitorMatrixResponse, hidden: boolean) {
  const stats = new Map<string, PlazaMonitorStats>()
  const starts = monitorBucketStarts(matrix.coverage).map(Date.parse)
  for (const row of matrix.items) {
    // User responses redact absolute counts. Only non-empty buckets indicate traffic.
    if (!row.group_id || !row.model || row.model === '__other__' || !row.buckets.length) continue
    const byHour = indexGroupBuckets(row.buckets)
    const metrics = row.metrics
    const ttft = row.ttft_90m_avg_ms
    stats.set(key(row.group_id, row.platform, row.model), {
      successRate: Number.isFinite(metrics.success_rate ?? metrics.error_rate) ? formatMetricSuccessRate(metrics) : '—',
      latency: ttft == null ? '—' : `${(Math.round(ttft / 10) / 100).toFixed(2)}s`,
      throughput: hidden ? null : Number.isFinite(metrics.tpm) ? `${formatMonitorTokensPerSecond(metrics.tpm)} tok/s` : '—',
      buckets: Array.from({ length: 24 }, (_, i) => states[byHour.get(starts[i])?.health.overall ?? 'unknown'])
    })
  }
  return stats
}

/** Share one user-scoped matrix across all cards, independent of search and pricing. */
export function usePlazaMonitor(groups: Ref<ModelPlazaGroup[]>, isAuthenticated: Ref<boolean>) {
  const stats = shallowRef<Map<string, PlazaMonitorStats>>()
  const hidden = computed(() => isChannelMonitorThroughputHidden())

  const visibility = useDocumentVisibility()
  const scope = computed(() => {
    if (!isAuthenticated.value || !groups.value.length || !isChannelMonitorV2Mode()) return
    return { hideThroughput: hidden.value }
  })

  watch([scope, visibility], ([current, visible], [previous], onCleanup) => {
    if (current !== previous) stats.value = undefined
    if (!current || visible !== 'visible') return

    const controller = new AbortController()
    let timer: number | undefined
    onCleanup(() => {
      window.clearTimeout(timer)
      controller.abort()
    })

    const refresh = async () => {
      try {
        const matrix = await getPlazaMatrix(controller.signal)
        if (!controller.signal.aborted) stats.value = indexStats(matrix, current.hideThroughput)
      } catch {
        // A failed refresh should not blank the last successful card data.
      }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, 5 * 60_000)
    }
    void refresh()
  }, { immediate: true })

  return (groupId: number, platform: string, name: string): PlazaMonitorStats | undefined =>
    stats.value?.get(key(groupId, platform, name)) ?? (hidden.value ? hiddenPlaceholder : undefined)
}
