import { watchEffect } from 'vue'

// The animated background and dialogs also use the document theme.
export function useDarkPage(enabled: () => boolean = () => true) {
  watchEffect((onCleanup) => {
    const classes = document.documentElement.classList
    if (!enabled() || classes.contains('dark')) return

    classes.add('dark')
    onCleanup(() => classes.remove('dark'))
  })
}
