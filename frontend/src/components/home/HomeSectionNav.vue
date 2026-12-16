<template>
  <nav class="fixed right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col xl:flex" :aria-label="t('home.guide.nav')">
    <a
      v-for="id in sections" :key="id" :href="'#' + id" class="group relative flex h-7 w-10 items-center justify-end"
      :aria-current="active === id ? 'location' : undefined"
    >
      <span class="label pointer-events-none absolute right-full whitespace-nowrap px-3 py-2 text-xs opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
        {{ id === 'overview' ? t('home.heroTitleLine1') : t('home.guide.' + id + '.label') }}
      </span>
      <span class="marker"></span>
    </a>
  </nav>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const sections = ['overview', 'quickstart', 'routing', 'usage', 'capabilities', 'steps', 'finish']
defineProps<{ active: string }>()
const emit = defineEmits<{ change: [id: string] }>()
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) emit('change', entry.target.id)
    }
  }, { rootMargin: '-48% 0px -48% 0px' })
  for (const id of sections) {
    const section = document.getElementById(id)
    if (section) observer.observe(section)
  }
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
.label {
  color: var(--copy);
  background: var(--menu-surface);
  box-shadow: 0 8px 24px #0004;
  border: 1px solid var(--line);
  border-radius: 8px;
  transition: opacity .18s;
}
.marker {
  width: 12px;
  border-top: 2px solid rgb(255 255 255 / 32%);
  border-radius: 1px;
}
a:is(:hover, :focus-visible) .marker {
  width: 20px;
  border-color: var(--ink);
}
a[aria-current] .marker {
  width: 28px;
  border-color: var(--accent);
}
@media (prefers-reduced-motion: no-preference) {
  .marker { transition: width .2s, border-color .2s; }
}
</style>
