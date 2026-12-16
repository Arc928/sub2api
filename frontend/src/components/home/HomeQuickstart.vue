<template>
  <div class="source glass-panel min-w-0">
    <div class="toolbar">
      <span class="traffic-lights" aria-hidden="true"></span>
      <span class="window-title">
        <Icon name="terminal" size="md" aria-hidden="true" />
        terminal
      </span>
      <button type="button" class="copy" :class="{ copied }" @click="copyToClipboard(currentCode, t('home.endpointCard.copied'))">
        <Icon :name="copied ? 'check' : 'copy'" size="sm" />
        {{ t(copied ? 'home.endpointCard.copied' : 'home.endpointCard.copy') }}
      </button>
    </div>
    <div
      ref="tabs" class="client-tabs" role="tablist" :aria-label="t('home.guide.quickstart.client')"
      @keydown.left.prevent="focusTab(selected - 1)" @keydown.right.prevent="focusTab(selected + 1)"
      @keydown.home.prevent="focusTab(0)" @keydown.end.prevent="focusTab(homeClients.length - 1)"
    >
      <button
        v-for="(client, i) in homeClients" :id="`client-tab-${i}`" :key="client.name"
        type="button" role="tab" aria-controls="client-example" :aria-label="client.name"
        :aria-selected="selected === i" :tabindex="selected === i ? 0 : -1"
        @click="selected = i; copied = false"
      >
        <HomeClientIcon :icon="client.icon" />
        {{ client.name }}
      </button>
    </div>
    <div
      id="client-example" ref="panel" role="tabpanel" tabindex="0" :aria-labelledby="`client-tab-${selected}`"
      class="buffer font-mono" :class="{ inserting }" @click="finishTyping" @keydown.enter="finishTyping"
    >
      <code>
        <template v-for="(line, index) in lines" :key="index">
          <template v-if="index <= cursorLine">
            {{ index ? '\n' : '' }}<span class="line" :class="{ active: index === cursorLine }" :data-line="index + 1">
              <template v-for="part in line.parts" :key="part.start">
                <span v-if="part.start < typed" :class="part.kind"><wbr v-if="part.kind === 'string'"/>{{ part.text.slice(0, typed - part.start) }}</span>
              </template>
            </span>
          </template>
        </template>
      </code>
      <div class="empty-rows" aria-hidden="true"></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import HomeClientIcon from './HomeClientIcon.vue'
import { homeClients } from './homeClients'
import Icon from '@/components/icons/Icon.vue'
import { useClipboard } from '@/composables/useClipboard'

const props = defineProps<{ endpoint: string }>()
const { t } = useI18n()
const { copyToClipboard, copied } = useClipboard()
const selected = ref(0)

const base = computed(() => {
  const url = new URL(props.endpoint)
  url.search = ''
  url.hash = ''
  return url.href.replace(/\/+$/, '').replace(/\/v1$/, '')
})
const currentCode = computed(() => homeClients[selected.value].example(base.value))

const tabs = ref<HTMLElement>()
function focusTab(index: number) {
  const count = homeClients.length
  const tab = tabs.value?.querySelectorAll('button')[(index + count) % count]
  tab?.focus()
  tab?.click()
}

// Tokenize once so partial words and strings keep their final highlighting.
const lines = computed(() => {
  let offset = 0
  const code = currentCode.value
  return code.split('\n').map(line => {
    const parts = line.split(/("[^"]*"|'[^']*'|\bexport\b|\b[\w.-]+(?=\s*[:=])|\b\d+\b)/g)
      .map((text, i) => {
        const from = offset
        offset += text.length
        let kind = ''
        if (i % 2) {
          if (text === 'export') kind = 'keyword'
          else if (/^\d/.test(text)) kind = 'number'
          else if (/^['"]/.test(text) && code[offset] !== ':') kind = 'string'
          else kind = 'key'
        }
        return { text, start: from, kind }
      })
      .filter(part => part.text)
    offset++ // Newline between buffer rows.
    return { end: offset - 1, parts }
  })
})

const panel = ref<HTMLElement>()
const typed = ref(0)
const inserting = computed(() => typed.value < currentCode.value.length)
const cursorLine = computed(() => lines.value.findIndex(row => typed.value <= row.end))
const typingDuration = 820
let hasEntered = false
function finishTyping() {
  typed.value = currentCode.value.length
}

watch([panel, currentCode], ([element, code], _, onCleanup) => {
  if (!element || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches ||
      typeof IntersectionObserver === 'undefined') {
    finishTyping()
    return
  }

  typed.value = 0
  let timer: number
  let observer: IntersectionObserver | undefined

  function startTyping() {
    const start = performance.now()
    function tick() {
      if (typed.value >= code.length) return
      const progress = Math.min(1, (performance.now() - start) / typingDuration)
      typed.value = Math.ceil(progress * code.length)
      if (progress < 1) timer = window.setTimeout(tick, 16)
    }
    tick()
  }

  if (hasEntered) {
    startTyping()
  } else {
    observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer?.disconnect()
      hasEntered = true
      startTyping()
    })
    observer.observe(element)
  }
  onCleanup(() => {
    observer?.disconnect()
    window.clearTimeout(timer)
  })
})
</script>

<style scoped>
.source {
  container-type: inline-size;
  overflow: hidden;
  color: var(--copy);
}
.client-tabs {
  display: grid;
  grid-template-columns: repeat(6, auto);
  background: var(--glass-inset);
  font-size: clamp(.75rem, 2.15cqi, .86rem);
  line-height: 1.5;
}
.client-tabs button {
  display: flex;
  align-items: center;
  gap: .6ch;
  padding-inline: .8ch;
  min-height: 33px;
  white-space: nowrap;
  color: var(--muted);
}
.client-tabs button:hover { color: white; }
.client-tabs button:focus-visible { outline-offset: -2px; }
.client-tabs button[aria-selected="true"] {
  background: var(--glass-hover);
  box-shadow: inset 0 2px var(--accent);
  color: white;
  font-weight: 600;
}
@container (max-width: 510px) {
  .client-tabs { grid-template-columns: 1.3fr .85fr 1.1fr; font-size: clamp(.69rem, 3.5cqi, .81rem); }
  .client-tabs button { padding-inline: .6ch; min-height: 34px; }
}
@container (max-width: 286px) {
  .client-tabs { grid-template-columns: 1fr 1fr; }
}
.toolbar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;
  padding: 9px 20px;
  font-size: .8rem;
}
.window-title { display: flex; align-items: center; gap: 5px; font-weight: 600; overflow-wrap: anywhere; }
.window-title svg { flex-shrink: 0; }
.copy {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
  justify-self: end;
  padding-inline: 7px;
  min-height: 28px;
  border-radius: 6px;
  font-size: .76rem;
}
.copy:hover { background: var(--glass-hover); color: white; }
.copied { color: var(--success); }
.buffer {
  background: rgb(4 9 22 / 38%);
  color: var(--ink);
  font-size: .86rem;
  line-height: 1.8;
  display: flex;
  flex-direction: column;
  min-height: calc(10lh + 24px);
  padding-block: 12px;
}
.line {
  display: block;
  position: relative;
  padding-inline: 5ch 1.5ch;
  min-height: 1lh;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.line::before, .empty-rows::before {
  position: absolute;
  left: 0;
  width: 3ch;
  text-align: right;
  color: var(--muted);
  user-select: none;
}
.line::before { content: attr(data-line); }
.empty-rows { position: relative; flex: 1; overflow: hidden; }
.empty-rows::before { content: '~\A~\A~\A~\A~\A~\A~\A~\A~'; white-space: pre; opacity: .5; }
.active { background: var(--glass-control); }
.active::before { color: var(--ink); }
.active::after {
  content: '';
  position: absolute;
  margin: .25em 0 0 -1ch;
  width: 1ch;
  height: 1.3em;
  background: var(--ink);
  mix-blend-mode: difference;
}
.inserting .active::after { margin-left: 0; mix-blend-mode: normal; }
@media (prefers-reduced-motion: no-preference) {
  [role="tabpanel"]:not(.inserting) .active::after { animation: cursor-blink 1.1s step-end infinite; }
}
@keyframes cursor-blink {
  50% { opacity: 0; }
}
.string { color: #ebb49c; }
.keyword { color: var(--accent); }
.key { color: var(--ink); }
.number { color: #dfbd81; }
@container (max-width: 510px) {
  [role="tabpanel"] { font-size: .78rem; }
  .line { padding-inline: 4ch 1ch; }
  .line::before, .empty-rows::before { width: 2.5ch; }
}
@media (max-width: 579px) {
  .toolbar { padding: 6px 16px; font-size: .75rem; }
  .copy { min-height: 32px; gap: 5px; }
}
</style>
