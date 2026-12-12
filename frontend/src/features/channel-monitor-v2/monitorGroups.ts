import type { HealthState, MonitorCoverage, MonitorMatrixRow } from '@/api/channelMonitorV2'
import { formatMetricSuccessRate, formatMonitorPercent, monitorBucketStarts } from './monitorFormat'

export interface GroupEntry {
  id: number
  name: string
  row: MonitorMatrixRow
  status: HealthState
  hasTraffic: boolean
  successRate: string
  cacheRate: string
}

/** Platform placeholders have no group. Keep server ordering within each platform. */
export function groupMonitorRows(rows: MonitorMatrixRow[]) {
  const groups = new Map<string, GroupEntry[]>()
  for (const row of rows) {
    const id = row.group_id
    if (!id || id <= 0) continue
    const entries = groups.get(row.platform) ?? []
    // Public responses can redact all counts and throughput even when there is traffic.
    const hasTraffic = row.buckets.length > 0
    entries.push({
      id,
      name: row.group_name || '#' + id,
      row,
      status: hasTraffic ? row.health.overall : 'unknown',
      hasTraffic,
      successRate: hasTraffic ? formatMetricSuccessRate(row.metrics) : '—',
      cacheRate: hasTraffic ? formatMonitorPercent(row.metrics.cache_rate) : '—',
    })
    groups.set(row.platform, entries)
  }
  return groups
}

export function groupStatusKey(status: HealthState, hasTraffic: boolean, view: 'overview' | 'cards') {
  if (status === 'unknown') {
    return hasTraffic ? 'channelMonitorV2.cards.insufficientSamples' : 'channelMonitorV2.cards.noData'
  }
  return `channelMonitorV2.${view}.status.${status}`
}

/** All groups share one time axis. A partial overlap still counts as covered. */
export function groupIntervals(coverage: MonitorCoverage, label: (start: number, end: number) => string) {
  const coverageStart = Date.parse(coverage.coverage_start)
  const dataThrough = Date.parse(coverage.data_through)
  return monitorBucketStarts(coverage).map((iso) => {
    const start = Date.parse(iso)
    const end = start + coverage.bucket_seconds * 1000
    const covered = end > coverageStart && start < dataThrough
    return {
      start,
      covered,
      label: label(start, end),
      gapKey: covered ? 'channelMonitorV2.matrix.noTraffic' : 'channelMonitorV2.cards.noCoverage',
    }
  })
}

/** Compare instants so UTC and offset timestamps point to the same cell. */
export function indexGroupBuckets(buckets: MonitorMatrixRow['buckets']) {
  return new Map(buckets.map((bucket) => [Date.parse(bucket.bucket_start), bucket]))
}
