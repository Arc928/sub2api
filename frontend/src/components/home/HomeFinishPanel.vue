<template>
  <div ref="panel" class="finish-panel" :class="{ animated: ready }">
    <canvas
      ref="screen" aria-hidden="true"
      @webglcontextlost.prevent="contextLost" @webglcontextrestored="lost = false"
    ></canvas>
    <img ref="atlas" hidden src="@/assets/home/gateway-poses.png" alt="" @load="loaded = true" />
    <slot />
    <button
      ref="agent" class="agent" type="button" :aria-label="t('home.guide.finish.greet')"
      @pointerenter="listening = true" @pointerleave="listening = false" @click="greet"
    >
      <img src="@/assets/home/gateway-agent.webp" width="720" height="686" alt="" loading="lazy" />
      <span v-if="words.length" class="speech" aria-hidden="true">
        {{ words.slice(0, typed).join('') }}<span v-if="typed < words.length" class="remaining">{{ words.slice(typed).join('') }}</span>
      </span>
    </button>
    <span class="sr-only" aria-live="polite">{{ words.join('') }}</span>
  </div>
</template>

<script setup lang="ts">
import { onUnmounted, ref, watchEffect } from 'vue'
import { useDocumentVisibility, useElementVisibility, usePreferredReducedMotion } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import { createFinishScene } from './finishScene'

const props = defineProps<{ siteName: string }>()
const { t } = useI18n()
const panel = ref<HTMLElement>()
const screen = ref<HTMLCanvasElement>()
const agent = ref<HTMLButtonElement>()
const atlas = ref<HTMLImageElement>()
const visible = useElementVisibility(panel)
const visibility = useDocumentVisibility()
const motion = usePreferredReducedMotion()
const ready = ref(false)
const loaded = ref(false)
const lost = ref(false)
const listening = ref(false)
let scene: ReturnType<typeof createFinishScene>

const messages = ['welcome', 'found', 'tip']
const words = ref<string[]>([])
const typed = ref(0)
let lastMessage = -1
let typing: number | undefined
let dismiss: number | undefined

function greet() {
  window.clearInterval(typing)
  window.clearTimeout(dismiss)
  const choices = lastMessage < 0 ? messages.length : messages.length - 1
  lastMessage = (lastMessage + 1 + Math.floor(Math.random() * choices)) % messages.length
  words.value = Array.from(t(`home.guide.finish.${messages[lastMessage]}`, { site: props.siteName }))
  typed.value = motion.value === 'reduce' ? words.value.length : 0
  if (typed.value < words.value.length) {
    scene?.greet()
    typing = window.setInterval(() => {
      if (++typed.value >= words.value.length) window.clearInterval(typing)
    }, 42)
  }
  dismiss = window.setTimeout(() => {
    window.clearInterval(typing)
    words.value = []
  }, 4200)
}

function contextLost() {
  lost.value = true
  scene = undefined
}

watchEffect(onCleanup => {
  if (motion.value === 'reduce') {
    window.clearInterval(typing)
    typed.value = words.value.length
  }
  if (motion.value === 'reduce' || lost.value) {
    ready.value = false
    return
  }
  const canvas = screen.value, button = agent.value
  if (!canvas || !button || !atlas.value || !loaded.value || !visible.value || visibility.value !== 'visible') return
  const renderer = scene ??= createFinishScene(canvas, atlas.value)
  if (!renderer) return

  let pointer: PointerEvent | undefined
  function move(event: PointerEvent) { pointer = event }
  const reset = () => {
    pointer = undefined
    renderer.look(0, 0)
  }
  const resize = new ResizeObserver(() => renderer.resize(button))
  resize.observe(canvas)
  resize.observe(button)
  renderer.resize(button)
  window.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('pointerleave', reset)
  let last = performance.now()
  const draw = (now: number) => {
    if (pointer) {
      const rect = button.getBoundingClientRect()
      renderer.look(pointer.clientX - rect.left - rect.width / 2, pointer.clientY - rect.top - rect.height * .4)
      pointer = undefined
    }
    renderer.draw(Math.max(0, now - last) / 1000, listening.value, typed.value < words.value.length)
    ready.value = true
    last = now
    frame = requestAnimationFrame(draw)
  }
  let frame = requestAnimationFrame(draw)
  onCleanup(() => {
    cancelAnimationFrame(frame)
    resize.disconnect()
    window.removeEventListener('pointermove', move)
    document.removeEventListener('pointerleave', reset)
    reset()
  })
})

onUnmounted(() => {
  window.clearInterval(typing)
  window.clearTimeout(dismiss)
  scene?.dispose()
})
</script>

<style scoped>
.finish-panel {
  --glass-surface: rgb(255 255 255 / 8%);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  grid-template-columns: 55% 45%;
  align-items: center;
  min-height: clamp(300px, 30.8vw, 420px);
  border-radius: var(--ui-radius-lg);
  border: 1px solid var(--glass-control-border);
  background: #091425;
}
canvas, .finish-panel::before {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  pointer-events: none;
}
.finish-panel:not(.animated)::before {
  content: '';
  background: #3c80d6;
  mask: url('@/assets/home/gateway-grid.webp') center / 100% 100% no-repeat;
}
.finish-panel:not(.animated) canvas, .animated .agent img { visibility: hidden; }
.agent {
  position: relative;
  place-self: end center;
  width: 67%;
  margin-bottom: 10px;
  border-radius: var(--ui-radius-lg);
  cursor: pointer;
  touch-action: manipulation;
}
.agent img { display: block; width: 100%; height: auto; }
.speech {
  position: absolute;
  top: 10%;
  right: 75%;
  width: max-content;
  max-width: 13rem;
  padding: 9px 14px;
  border: 1px solid var(--glass-control-border);
  border-radius: 16px 16px 3px 16px;
  background: #102441;
  color: var(--ink);
  font-size: .875rem;
  text-align: left;
  overflow-wrap: anywhere;
  pointer-events: none;
}
.remaining { visibility: hidden; }
.remaining::before {
  content: '';
  position: absolute;
  visibility: visible;
  width: 2px;
  height: 1.25em;
  background: var(--accent);
}
@media (max-width: 767px) {
  .finish-panel { grid-template-columns: minmax(0, 1fr); text-align: center; }
  .finish-panel:not(.animated)::before { mask-size: cover; mask-position: 64% center; opacity: .55; }
  .agent { width: min(68%, clamp(156px, 26svh, 260px)); margin-bottom: 6px; }
  .speech { top: -18px; right: 50%; transform: translateX(50%); }
}
</style>
