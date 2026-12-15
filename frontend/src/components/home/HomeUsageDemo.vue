<template>
  <div class="glass-panel usage-demo min-w-0">
    <div class="flex items-center justify-between gap-2">
      <h3 class="flex items-center gap-2 text-sm font-medium"><Icon name="chartBar" />{{ t('home.guide.usage.recent') }}</h3>
      <span class="sample">{{ t('home.guide.usage.sample') }}</span>
    </div>
    <div class="totals">
      <span>{{ (totalTokens / 1000).toFixed(1) }}K <small>tokens</small></span>
      <span class="amount"><small>$</small>{{ totalCost.toFixed(4) }}</span>
    </div>
    <details v-for="request in requests" :key="request.id" class="group">
      <summary>
        <PlatformIcon :platform="request.platform" :data-platform="request.platform" size="md" />
        <span>{{ request.model }}</span>
        <span class="bar" aria-hidden="true">
          <i :style="{ width: (100 * tokens(request) / maxTokens) + '%' }"></i>
        </span>
        <span class="count">{{ (tokens(request) / 1000).toFixed(1) }}K</span>
        <span class="amount">${{ request.cost.toFixed(4) }}</span>
        <Icon name="chevronDown" size="sm" class="chevron motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <dl class="grid gap-3 text-xs">
        <div v-for="metric in metrics" :key="metric">
          <dt class="mb-1">{{ t('home.guide.usage.' + metric) }}</dt>
          <dd>{{ request[metric] }}{{ metric === 'latency' ? ' ms' : '' }}</dd>
        </div>
      </dl>
    </details>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import Icon from '@/components/icons/Icon.vue'

const { t } = useI18n()
const metrics = ['input', 'output', 'write', 'read', 'latency'] as const
const requests = [
  { id: 1, platform: 'anthropic', model: 'Claude Sonnet', input: 5200, output: 3100, write: 12000, read: 163000, latency: 461, cost: 0.3780 },
  { id: 2, platform: 'openai', model: 'GPT-5', input: 7100, output: 2400, write: 0, read: 109000, latency: 320, cost: 0.2096 },
  { id: 3, platform: 'gemini', model: 'Gemini Pro', input: 3600, output: 1700, write: 0, read: 52400, latency: 287, cost: 0.1284 },
  { id: 4, platform: 'anthropic', model: 'Claude Opus', input: 9200, output: 5100, write: 10100, read: 141000, latency: 562, cost: 0.6982 },
  { id: 5, platform: 'openai', model: 'GPT-5 Codex', input: 7400, output: 2800, write: 0, read: 86000, latency: 381, cost: 0.1846 }
] as const
const tokens = (row: typeof requests[number]) => row.input + row.output + row.write + row.read
const maxTokens = Math.max(...requests.map(tokens))
const totalTokens = requests.reduce((sum, row) => sum + tokens(row), 0)
const totalCost = requests.reduce((sum, row) => sum + row.cost, 0)
</script>

<style scoped>
.usage-demo { padding: 24px 26px 10px; font-variant-numeric: tabular-nums; }
h3 svg { color: var(--ice); }
.sample {
  color: var(--copy);
  background: #a0d3ff0d;
  border: 1px solid var(--line);
  padding: 3px 9px;
  border-radius: 8px;
  font-size: .75rem;
  white-space: nowrap;
}
.totals {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: .5rem 1.5rem;
  font-size: clamp(1.55rem, 2.1vw, 2rem);
  line-height: 1.3;
  font-weight: 600;
  letter-spacing: -.04em;
  margin-block: 1.2rem 1.6rem;
}
small { color: var(--muted); font-size: .9rem; font-weight: 400; letter-spacing: 0; }
.amount { color: #99ead6; }
.totals .amount { border-left: 1px solid var(--line); padding-left: 1.5rem; }
.amount small { margin-right: 3px; color: inherit; font-size: .75em; }
details { border-top: 1px solid var(--line); }
summary {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) 20% 4rem 4.5rem auto;
  align-items: center;
  gap: 12px;
  padding: 16px 0;
  font-size: .875rem;
  cursor: pointer;
  transition: color .2s;
}
summary::-webkit-details-marker { display: none; }
summary:hover, details[open] summary { color: var(--ice); }
summary .count, summary .amount { text-align: right; }
.count { color: var(--copy); }
.chevron { color: var(--muted); }
.bar { height: 5px; border-radius: 9px; background: #bbdcff17; }
.bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #609bfa, #91eaff);
  box-shadow: 0 0 10px #62c8ff22;
}
dl {
  grid-template-columns: .85fr .85fr 1.2fr 1.1fr 1fr;
  padding: 15px;
  background: #01081657;
  border: 1px solid #b0d8ff14;
  border-radius: 12px;
  margin-bottom: 14px;
}
dt { color: var(--muted); }
@media (max-width: 579px) {
  .usage-demo { padding: 18px 16px 5px; }
  .totals { gap: .5rem .9rem; }
  .totals .amount { padding-left: .9rem; }
  summary {
    grid-template-columns: auto 1fr max-content max-content auto;
    gap: 10px;
    font-size: .81rem;
  }
  .bar { grid-row: 2; grid-column: 2 / 5; height: 3px; }
  dl { grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 12px; }
}
@media (max-width: 370px) {
  .usage-demo { padding-inline: 12px; }
  .totals { font-size: 1.35rem; }
  small { font-size: .775rem; }
  summary { gap: 9px 6px; font-size: .75rem; }
  .sample { padding-inline: 6px; font-size: .7rem; }
}
</style>
