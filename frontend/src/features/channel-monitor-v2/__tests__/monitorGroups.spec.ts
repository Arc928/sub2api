import { describe, expect, it } from 'vitest'
import type { MonitorCoverage, MonitorMatrixRow } from '@/api/channelMonitorV2'
import { formatMetricLatency } from '../monitorFormat'
import { groupIntervals, groupMonitorRows, groupStatusKey, indexGroupBuckets } from '../monitorGroups'

const coverage: MonitorCoverage = {
  requested_start: '2026-12-01T06:35:00Z',
  requested_end: '2026-12-01T06:55:00Z',
  coverage_start: '2026-12-01T06:42:00Z',
  data_through: '2026-12-01T06:50:00Z',
  computed_at: '2026-12-01T06:51:00Z',
  coverage_complete: false,
  aggregation_lag_seconds: 60,
  bucket_seconds: 300,
}

const latency = { p50_ms: 2000, p90_ms: 4000, p95_ms: null, avg_ms: 2700, sample_count: 0 }
const metrics = {
  request_count: 0, success_requests: 0, error_requests: 0, token_count: 0, rpm: 0, tpm: 0,
  success_rate: 0, error_rate: 0.15, cache_rate: 0.88, cache_rate_numerator: 0, cache_rate_denominator: 0,
  ttft: latency, duration: latency,
}
const health = { overall: 'unknown', error_rate: 'unknown', ttft: 'unknown', minimum_sample: 50 } as const
const bucket = { bucket_start: '2026-12-01T14:40:00+08:00', metrics, health }
const row: MonitorMatrixRow = { platform: 'openai', group_id: 7, metrics, health, buckets: [bucket] }

describe('monitor group rows', () => {
  it('keeps platform and group order, excludes placeholders and distinguishes redacted traffic from idle rows', () => {
    const groups = groupMonitorRows([
      { ...row, platform: 'empty', group_id: 0 }, row,
      { ...row, platform: 'gemini' },
      { ...row, group_id: 2, group_name: 'Free', buckets: [] },
    ])
    expect([...groups.keys()]).toEqual(['openai', 'gemini'])
    expect(groups.get('openai')).toMatchObject([
      { id: 7, name: '#7', hasTraffic: true, status: 'unknown', successRate: '0.00%', cacheRate: '88.0%' },
      { id: 2, name: 'Free', hasTraffic: false, status: 'unknown', successRate: '—', cacheRate: '—' },
    ])
    expect(groupStatusKey('unknown', true, 'overview')).toBe('channelMonitorV2.cards.insufficientSamples')
    expect(groupStatusKey('unknown', false, 'cards')).toBe('channelMonitorV2.cards.noData')
    expect(groupStatusKey('warning', true, 'overview')).toBe('channelMonitorV2.overview.status.warning')
    expect(groupStatusKey('warning', true, 'cards')).toBe('channelMonitorV2.cards.status.warning')
    expect(formatMetricLatency(latency)).toBe('AVG 2.7s · P50 2.0s · P90 4.0s')
  })

  it('aligns offset timestamps with UTC cells and treats partially covered intervals as covered', () => {
    const intervals = groupIntervals(coverage, (start, end) => String(end - start))
    expect(intervals.map((interval) => interval.covered)).toEqual([false, true, true, false])
    expect(intervals[1].label).toBe('300000')
    expect(indexGroupBuckets(row.buckets).get(intervals[1].start)).toBe(bucket)
    expect(intervals[2].gapKey).toBe('channelMonitorV2.matrix.noTraffic')
    expect(intervals[3].gapKey).toBe('channelMonitorV2.cards.noCoverage')
  })
})
