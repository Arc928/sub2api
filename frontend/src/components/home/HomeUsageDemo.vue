<template>
  <figure ref="panel" class="glass-panel usage-demo min-w-0">
    <figcaption>
      <span class="traffic-lights" aria-hidden="true"></span>
      <button
        type="button" class="live" :class="{ paused: !playing }" :disabled="expanded"
        :title="expanded ? undefined : t(playing ? 'home.guide.usage.pause' : 'home.guide.usage.resume')"
        @click="paused = !paused"
      >
        {{ t(playing ? 'home.guide.usage.live' : 'home.guide.usage.paused') }}
        <Icon v-if="paused && !expanded" name="play" size="xs" aria-hidden="true" />
        <span v-else-if="playing" class="pause-icon" aria-hidden="true"></span>
      </button>
      <span>{{ t('home.guide.usage.sample') }}</span>
    </figcaption>

    <div class="columns headings" aria-hidden="true">
      <span class="time">{{ t('usage.time') }}</span>
      <span class="model">{{ t('usage.model') }}</span>
      <span>Tokens</span>
      <span>{{ t('usage.cost') }}</span>
      <span class="timing">{{ t('usage.latencyFirstToken') }} / {{ t('usage.latencyDuration') }}</span>
    </div>

    <TransitionGroup tag="div" name="feed" class="feed">
      <details v-for="row in requests" :key="row.id" class="group" @toggle="checkExpanded">
        <summary class="columns">
          <time class="time">{{ row.time }}</time>
          <span class="model">
            {{ row.model }}
            <small><span class="sr-only">{{ t('dashboard.group') }}: </span>{{ row.group }}</small>
          </span>
          <span>
            {{ formatTokensK(row.tokens) }}<span class="sr-only"> tokens</span>
            <small class="breakdown" aria-hidden="true">
              <span :title="t('home.guide.usage.input')">
                <Icon name="arrowUp" size="xs" class="token-input" />{{ formatTokensK(row.input) }}
              </span>
              <span :title="t('home.guide.usage.output')">
                <Icon name="arrowDown" size="xs" class="token-output" />{{ formatTokensK(row.output) }}
              </span>
              <span :title="t('dashboard.cache')">
                <Icon name="database" size="xs" class="token-cache" />{{ formatTokensK(row.write + row.read) }}
              </span>
            </small>
          </span>
          <span>${{ formatCostFixed(row.cost) }}</span>
          <span class="timing" :title="t('home.guide.usage.latency') + ' / ' + t('usage.duration')">
            <span class="dot" :class="row.latency >= 4000 ? 'slow' : row.latency >= 2000 ? 'medium' : ''"></span>
            {{ (row.latency / 1000).toFixed(1) }}s / {{ row.duration }}s
          </span>
          <Icon name="chevronDown" size="xs" class="chevron motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <dl>
          <div v-for="metric in metrics" :key="metric">
            <dt>{{ t('home.guide.usage.' + metric) }}</dt>
            <dd>{{ row[metric].toLocaleString() }}</dd>
          </div>
          <div><dt>{{ t('home.guide.usage.latency') }}</dt><dd>{{ row.latency }} ms</dd></div>
          <div><dt>{{ t('usage.duration') }}</dt><dd>{{ row.duration }} s</dd></div>
          <div class="detail-time"><dt>{{ t('usage.time') }}</dt><dd>{{ row.time }}</dd></div>
        </dl>
      </details>
    </TransitionGroup>

    <div class="totals">
      <span class="mr-auto">{{ t('home.guide.usage.recent') }}</span>
      <span>{{ formatTokensK(totalTokens) }} tokens</span>
      <span class="total-cost">${{ formatCostFixed(totalCost) }}</span>
    </div>
  </figure>
</template>

<script setup lang="ts">
import { computed, ref, shallowReactive, watch } from 'vue'
import { useDocumentVisibility, useElementVisibility, useIntervalFn, usePreferredReducedMotion } from '@vueuse/core'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import { formatCostFixed, formatTime, formatTokensK } from '@/utils/format'

const { t } = useI18n()
const metrics = ['input', 'output', 'write', 'read'] as const
const samples = [
  { model: 'Claude Sonnet 5.5', group: 'team-shared', input: 5200, output: 3100, write: 12000, read: 163000, latency: 461, duration: 24, cost: 0.3780 },
  { model: 'GPT-6.3 Astra', group: 'ci-runner', input: 7100, output: 2400, write: 0, read: 109000, latency: 2340, duration: 38, cost: 0.2096 },
  { model: 'Gemini 4 Carbon', group: 'dev-tools', input: 3600, output: 1700, write: 0, read: 52400, latency: 287, duration: 9, cost: 0.1284 },
  { model: 'Claude Opus 5.5', group: 'team-shared', input: 9200, output: 4100, write: 18000, read: 134100, latency: 4650, duration: 53, cost: 0.6982 },
  { model: 'Kimi K3.1 Pro', group: 'dev-tools', input: 7400, output: 2800, write: 0, read: 86000, latency: 381, duration: 18, cost: 0.1846 },
  { model: 'DeepSeek V4.1 Flash', group: 'ci-runner', input: 9600, output: 1700, write: 0, read: 22400, latency: 632, duration: 11, cost: 0.0058 },
  { model: 'GLM-5.4', group: 'dev-tools', input: 4200, output: 600, write: 0, read: 3800, latency: 412, duration: 7, cost: 0.0031 },
]

const interval = 4000
const now = Date.now()
function request(index: number, timestamp: number) {
  const sample = samples[index]
  return {
    ...sample, id: timestamp, time: formatTime(new Date(timestamp)),
    tokens: sample.input + sample.output + sample.write + sample.read,
  }
}
const requests = shallowReactive(Array.from({ length: 5 }, (_, i) => request(i, now - i * interval)))
const totalTokens = computed(() => requests.reduce((sum, row) => sum + row.tokens, 0))
const totalCost = computed(() => requests.reduce((sum, row) => sum + row.cost, 0))

const panel = ref<HTMLElement>()
const visible = useElementVisibility(panel)
const visibility = useDocumentVisibility()
const motion = usePreferredReducedMotion()
const paused = ref(motion.value === 'reduce')
const expanded = ref(false)
const playing = computed(() => !paused.value && !expanded.value)
function checkExpanded() {
  expanded.value = !!panel.value?.querySelector('details[open]')
}

let next = samples.length - 1
const { pause, resume } = useIntervalFn(() => {
  requests.pop()
  requests.unshift(request(next, Date.now()))
  next = (next + samples.length - 1) % samples.length
}, interval, { immediate: false })
watch(motion, value => { paused.value = value === 'reduce' })
watch(
  () => visible.value && visibility.value === 'visible' && playing.value,
  active => active ? resume() : pause(),
)
</script>

<style scoped>
.usage-demo {
  container-type: inline-size;
  overflow: hidden;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
}
.usage-demo :is(figcaption, .columns, dl, .totals) {
  padding-inline: clamp(14px, 3cqi, 22px);
}
figcaption, .totals, .live, .breakdown, .breakdown > span, .timing {
  display: flex;
  align-items: center;
}
figcaption, .totals, .headings, small, dt, .time, .chevron {
  color: var(--muted);
}
figcaption, .totals {
  justify-content: space-between;
  gap: 1.25rem;
  min-height: 44px;
  font-size: .8rem;
}
figcaption { gap: 14px; }
.live { gap: 8px; margin-right: auto; min-height: 36px; color: var(--ink); }
.live.paused { color: var(--muted); }
.pause-icon { width: 6px; height: 9px; border-inline: 2px solid; opacity: .65; }
.live:hover .pause-icon { opacity: 1; }
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--success);
  flex-shrink: 0;
}
.medium { background: #ffd080; }
.slow { background: #ff968f; }
.columns {
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr) min(10.5rem, 25cqi) 4rem 6.25rem 12px;
  align-items: center;
  gap: 1.3cqi;
  text-align: right;
  white-space: nowrap;
}
.time, .model { text-align: left; }
.timing { justify-content: flex-end; gap: 7px; }
.headings, .totals {
  background: var(--glass-control);
  border-top: 1px solid var(--line);
}
.headings { min-height: 36px; font-size: .78rem; }
.feed { position: relative; overflow: hidden; }
details { border-top: 1px solid var(--line); }
summary {
  min-height: 64px;
  cursor: pointer;
  font-size: clamp(.8rem, 2cqi, .875rem);
}
summary::-webkit-details-marker { display: none; }
summary:focus-visible { outline-offset: -3px; }
summary:hover, details[open] summary { background: var(--glass-control); }
summary:hover .chevron, details[open] .chevron { color: var(--accent); }
summary .model, .total-cost { font-weight: 500; color: var(--ink); }
.model { white-space: normal; }
small { display: block; margin-top: 3px; font-size: .725rem; font-weight: 400; line-height: 1.4; }
.breakdown { gap: 8px; justify-content: flex-end; }
.breakdown > span { gap: 2px; }
.token-input { color: var(--accent); }
.token-output { color: #ffc6a0; }
.token-cache { color: var(--success); }
dl {
  display: grid;
  grid-template-columns: repeat(6, auto);
  gap: 12px;
  padding-block: 14px;
  background: var(--glass-inset);
  font-size: .78rem;
}
dt { margin-bottom: 2px; }
.detail-time { display: none; }
@media (prefers-reduced-motion: no-preference) {
  .feed-move, .feed-enter-active, .feed-leave-active { transition: transform .32s ease, opacity .32s ease; }
  .feed-enter-from { transform: translateY(-100%); opacity: 0; }
  .feed-leave-active { position: absolute; inset: auto 0 0; pointer-events: none; }
  .feed-leave-to { transform: translateY(100%); opacity: 0; }
  summary { transition: background-color .18s; }
}
@container (max-width: 599px) {
  .columns { grid-template-columns: 4rem minmax(0, 1fr) 4rem 4rem 6.25rem 12px; }
  .breakdown { display: none; }
  dl { grid-template-columns: repeat(3, 1fr); }
}
@container (max-width: 509px) {
  .columns { grid-template-columns: minmax(0, 1fr) 3.8rem 4.25rem 12px; gap: 2cqi; }
  .time, .timing { display: none; }
  .detail-time { display: flex; gap: 8px; grid-column: 1 / -1; order: -1; }
  .totals { gap: 12px; font-size: .75rem; }
  summary { min-height: 60px; }
}
@container (max-width: 320px) {
  .columns { gap: 4px; grid-template-columns: minmax(0, 1fr) 3rem 3.7rem 12px; }
  .totals { gap: 7px; font-size: .7rem; }
  summary { font-size: .75rem; }
}
</style>
