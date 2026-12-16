<template>
  <div ref="card" class="routing-demo glass-panel" :class="{ stopped: !visible }">
    <div class="clients" role="group" :aria-label="t('home.guide.quickstart.client')">
      <button
        v-for="(item, i) in homeClients" :key="item.name" type="button"
        :aria-pressed="i === selected" :aria-label="item.name" :title="item.name" @click="select(i)"
      >
        <HomeClientIcon :icon="item.icon" />
        <span>{{ item.name }}</span>
      </button>
    </div>

    <div ref="stage" class="diagram" role="img" :aria-label="t('home.guide.routing.diagram')">
      <svg class="absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
        <path :d="inbound" class="active" />
        <path v-for="(path, i) in branches" :key="i" :d="path" :class="{ active: i === target }" />
      </svg>
      <span
        :key="`${selected}-${phase}`" class="packet" :class="phase" aria-hidden="true"
        :style="{ offsetPath: `path('${packetPath}')` }" @animationend="advance"
      ></span>
      <div class="node source" :class="{ tick: phase === 'request' }">
        <HomeClientIcon :icon="client.icon" />
        <strong>{{ client.name }}</strong>
      </div>
      <div class="node hub" :class="{ tick: phase === 'routing' }">
        <img :src="logo" alt="" />
        <strong>{{ t('home.guide.routing.gateway') }}</strong>
        <span class="badge">{{ t('home.guide.routing.' + phase) }}</span>
      </div>
      <ul>
        <li v-for="(model, i) in models" :key="model.platform" :class="{ active: i === target, tick: i === target && phase === 'response' }">
          <PlatformIcon :platform="model.platform" :data-platform="model.platform" size="md" />
          {{ model.name }}
        </li>
      </ul>
    </div>

    <p class="summary">{{ t('home.guide.routing.caption', { client: client.name, protocol: route.protocol, model: models[target].name }) }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useElementSize, useElementVisibility } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import HomeClientIcon from './HomeClientIcon.vue'
import { homeClients } from './homeClients'

defineProps<{ logo: string }>()
const { t } = useI18n()
const card = ref<HTMLElement>()
const stage = ref<HTMLElement>()
const visible = useElementVisibility(card)
const { width, height } = useElementSize(stage)
const models = [
  { platform: 'anthropic', name: 'Claude' },
  { platform: 'openai', name: 'GPT' },
  { platform: 'deepseek', name: 'DeepSeek' },
  { platform: 'grok', name: 'Grok' },
  { platform: 'gemini', name: 'Gemini' },
] as const
const examples = {
  'Claude Code': { protocol: 'Messages', platform: 'anthropic' },
  Codex: { protocol: 'Responses', platform: 'openai' },
  DSH: { protocol: 'Chat Completions', platform: 'deepseek' },
  Grok: { protocol: 'Responses', platform: 'grok' },
  OMP: { protocol: 'Responses', platform: 'openai' },
  OpenCode: { protocol: 'Gemini', platform: 'gemini' },
} as const
const selected = ref(0)
const client = computed(() => homeClients[selected.value])
const route = computed(() => examples[client.value.name])
const target = computed(() => models.findIndex(model => model.platform === route.value.platform))

// Match the two gaps in the grid. Pixel coordinates keep the packet round at any width.
const inbound = computed(() => `M${width.value * .22} ${height.value / 2} H${width.value * .34}`)
const branches = computed(() => models.map((_, i) => {
  const x = width.value * .62
  const y = (i + .5) * height.value / models.length
  return `M${width.value * .56} ${height.value / 2} C${x} ${height.value / 2} ${x} ${y} ${width.value * .68} ${y}`
}))
const phases = ['request', 'routing', 'response', 'returning', 'done'] as const
const step = ref(0)
const phase = computed(() => phases[step.value])
const packetPath = computed(() => phase.value === 'routing' || phase.value === 'response' ? branches.value[target.value] : inbound.value)

function select(index: number) {
  selected.value = index
  step.value = 0
}

function advance() {
  if (phase.value === 'done') {
    select((selected.value + 1) % homeClients.length)
    return
  }
  step.value++
}
</script>

<style scoped>
.routing-demo {
  --route-ink: #1a1918;
  container-type: inline-size;
  min-width: 0;
  padding: clamp(14px, 2vw, 24px);
  font-size: .875rem;
}
.clients, button, .node, li { display: flex; align-items: center; }
.clients {
  gap: 2px;
  padding: 4px;
  background: var(--glass-inset);
  border: 1px solid var(--glass-control-border);
  border-radius: 14px;
}
button {
  justify-content: center;
  border-radius: 10px;
  color: var(--muted);
  min-height: 36px;
  gap: 6px;
  white-space: nowrap;
}
.clients button { flex: 1 0 auto; font-size: .8rem; }
button:hover { background: var(--glass-hover); color: white; }
button[aria-pressed="true"] { background: #ffffff21; color: white; box-shadow: inset 0 0 0 1px #ffffff26; }
.diagram {
  display: grid;
  position: relative;
  grid-template-columns: 22% 22% 32%;
  column-gap: 12%;
  align-items: center;
  margin-block: 24px;
  font-size: clamp(.78rem, 2.65cqw, .94rem);
}
.node, li {
  position: relative;
  background: var(--glass-inset);
  border: 1px solid var(--glass-control-border);
  border-radius: 12px;
}
.node { flex-direction: column; padding: 18px 2px; gap: 9px; text-align: center; }
.node img, .source :deep(.client-icon) { width: 32px; height: 32px; object-fit: contain; }
strong { font-weight: 550; }
.hub, li.active {
  border-color: var(--accent);
  box-shadow: 0 0 0 4px var(--accent-soft), 0 0 20px var(--accent-soft);
}
.badge { color: var(--route-ink); background: var(--accent); font-size: .8em; padding: 3px 8px; border-radius: 20px; }
li {
  gap: 9px;
  margin-block: 8px;
  height: 42px;
  padding-inline: 10%;
  color: var(--copy);
  font-weight: 500;
  transition: border-color .25s, box-shadow .25s;
}
li:first-child { margin-top: 4px; }
li:last-child { margin-bottom: 4px; }
li::before {
  content: '';
  width: 8px;
  height: 8px;
  border: 1.5px solid var(--muted);
  border-radius: 50%;
  margin-right: 3px;
}
li.active { color: white; }
li.active::before { background: var(--success); border-color: var(--success); }
[data-platform="deepseek"] { color: #83abff; }
.diagram path { stroke: var(--glass-control-border); stroke-width: 1.5; }
.diagram path.active { stroke: var(--accent); stroke-dasharray: 3 5; animation: flow .7s linear infinite; }
.packet {
  position: absolute;
  top: 0;
  left: 0;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 9px var(--accent);
  animation: travel .38s ease-in-out both;
}
.packet.routing { animation-duration: .42s; animation-delay: .9s; }
.packet.response, .packet.returning {
  background: var(--route-ink);
  border: 2px solid var(--accent);
  animation-direction: reverse;
  animation-duration: .36s;
}
.packet.returning { animation-duration: .32s; }
.packet.done { opacity: 0; animation-duration: 1.2s; }
.tick { animation: tick .4s ease-out; }
.stopped .packet, .stopped .tick, .stopped path.active { animation-play-state: paused; }
@keyframes flow { to { stroke-dashoffset: -8; } }
@keyframes travel { from { offset-distance: 0%; } to { offset-distance: 100%; } }
@keyframes tick { 40% { transform: scale(1.04); } }
.summary {
  padding-top: 16px;
  border-top: 1px solid var(--line);
  line-height: 1.5;
  color: var(--copy);
  text-wrap: pretty;
}
@container (max-width: 510px) {
  .clients span { display: none; }
  .clients button { font-size: 1rem; }
  .summary { min-height: calc(3em + 17px); }
  li { padding-inline: 7%; gap: 5px; }
}
@container (max-width: 400px) {
  .node img, .source :deep(.client-icon) { width: 26px; height: 26px; }
  .node { font-size: .75rem; overflow-wrap: anywhere; }
  li { padding-inline: 3%; justify-content: center; font-size: .75rem; }
  li::before { display: none; }
  .badge { padding-inline: 3px; font-size: .625rem; }
}
@container (max-width: 290px) {
  li { font-size: .69rem; gap: 3px; }
  li svg { width: 13px; }
  .node { font-size: .69rem; }
  .badge { font-size: .56rem; }
}
@media (prefers-reduced-motion: reduce) {
  .diagram path.active, .tick { animation: none; }
  .packet, .badge { display: none; }
}
</style>
