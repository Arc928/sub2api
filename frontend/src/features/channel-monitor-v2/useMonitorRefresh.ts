import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import type { MonitorSnapshot } from '@/api/channelMonitorV2'

/** Keep one countdown, measured from the end of the latest automatic or manual refresh. */
export function useMonitorRefresh(
  refresh: () => Promise<void>,
  refreshing: Ref<boolean>,
  getSnapshot: () => MonitorSnapshot | null | undefined,
) {
  let timer: number | undefined
  let visible = false

  function onVisibilityChange() {
    const nextVisible = !document.hidden
    if (visible === nextVisible) return
    visible = nextVisible
    window.clearTimeout(timer)
    if (visible) void refresh()
  }

  watch(refreshing, (busy) => {
    window.clearTimeout(timer)
    if (busy || !visible) return
    const snapshot = getSnapshot()
    const seconds = snapshot?.coverage.bootstrap?.active
      ? 10
      : Math.max(60, snapshot?.config?.refresh_interval_seconds || 300)
    timer = window.setTimeout(() => {
      if (!document.hidden && !refreshing.value) void refresh()
    }, seconds * 1000)
  }, { flush: 'sync' })

  onMounted(() => {
    document.addEventListener('visibilitychange', onVisibilityChange)
    onVisibilityChange()
  })
  onBeforeUnmount(() => {
    window.clearTimeout(timer)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })
}
