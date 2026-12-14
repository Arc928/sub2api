import { onBeforeUnmount, watch } from 'vue'
import { useRoute, type RouteLocationNormalizedLoaded } from 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    uiTheme?: 'claude-console' | 'default'
  }
}

export function isConsoleRoute(
  route: Pick<RouteLocationNormalizedLoaded, 'meta' | 'name'>,
): boolean {
  if (route.meta.uiTheme != null) return route.meta.uiTheme === 'claude-console'
  switch (route.name) {
    case 'MCP':
    case 'MCPOAuthAuthorize':
      return false
    case 'ModelPlaza':
    case 'PaymentResult':
    case 'StripePayment':
    case 'AirwallexPayment':
    case 'StripePopup':
      return true
    default:
      // Only explicitly protected pages inherit the console theme.
      return route.meta.requiresAuth === true
  }
}

/** Apply the route's theme above both app content and body-level Teleports. */
export function useConsoleTheme() {
  const route = useRoute()
  const root = document.documentElement
  const previousTheme = root.getAttribute('data-ui-theme')

  const stop = watch(
    () => isConsoleRoute(route),
    (enabled) => {
      if (enabled) root.setAttribute('data-ui-theme', 'claude-console')
      else root.removeAttribute('data-ui-theme')
    },
    { immediate: true, flush: 'sync' },
  )

  onBeforeUnmount(() => {
    stop()
    if (previousTheme === null) root.removeAttribute('data-ui-theme')
    else root.setAttribute('data-ui-theme', previousTheme)
  })
}
