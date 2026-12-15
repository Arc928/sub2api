<template>
  <div class="guide home-width">
    <section
      v-for="(section, index) in sections" :id="section" :key="section"
      class="stage split"
      :aria-labelledby="section + '-title'"
    >
      <div class="section-copy">
        <p class="eyebrow">0{{ index + 1 }} <span>/</span> {{ t('home.guide.' + section + '.label') }}</p>
        <h2 :id="section + '-title'">
          {{ t('home.guide.' + section + '.title') }}
          <span class="block ice-text">{{ t('home.guide.' + section + '.accent') }}</span>
        </h2>
        <p class="intro">{{ t('home.guide.' + section + '.intro') }}</p>
        <ul class="benefits">
          <li v-for="item in ['one','two','three']" :key="item" class="flex items-start gap-3">
            <Icon name="check" size="sm" :stroke-width="2" class="shrink-0" />
            {{ t('home.guide.' + section + '.' + item) }}
          </li>
        </ul>
        <router-link v-if="section === 'usage'" to="/key-usage" class="usage-link inline-flex items-center gap-2">
          {{ t('home.guide.usage.details') }} <Icon name="arrowRight" size="sm" />
        </router-link>
      </div>
      <HomeQuickstart v-if="section === 'quickstart'" :endpoint="endpoint" />
      <div v-else-if="section === 'routing'" class="routing" role="img" :aria-label="t('home.guide.routing.diagram')">
        <svg class="absolute inset-0 h-full w-full" viewBox="0 0 500 300" fill="none" preserveAspectRatio="none" aria-hidden="true">
          <g v-for="(path, i) in routes" :key="path">
            <path :d="path" stroke="#85bafc" stroke-opacity=".48" vector-effect="non-scaling-stroke" />
            <path :d="path" class="pulse" pathLength="100" :style="{ animationDelay: -i * .85 + 's' }" />
          </g>
        </svg>
        <div class="nodes">
          <span v-for="client in clients" :key="client.name">
            <PlatformIcon v-if="client.platform" :platform="client.platform" :data-platform="client.platform" />
            <Icon v-else name="terminal" size="sm" />
            {{ client.name }}
          </span>
        </div>
        <div class="hub">
          <img :src="logo" alt="" class="h-3/4 w-3/4 rounded-full object-contain" />
          <span>{{ t('home.guide.routing.gateway') }}</span>
        </div>
        <div class="nodes">
          <span v-for="model in models" :key="model.name">
            <PlatformIcon :platform="model.platform" :data-platform="model.platform" size="md" />{{ model.name }}
          </span>
        </div>
      </div>
      <HomeUsageDemo v-else />
    </section>

    <section id="capabilities" class="stage centered" aria-labelledby="capabilities-title">
      <p class="eyebrow">04 <span>/</span> {{ t('home.guide.capabilities.label') }}</p>
      <h2 id="capabilities-title">{{ t('home.guide.capabilities.title') }}</h2>
      <ul class="features glass-panel">
        <li v-for="item in features" :key="item.key">
          <span class="feature-icon"><Icon :name="item.icon" size="lg" /></span>
          <h3>{{ t('home.guide.capabilities.' + item.key) }}</h3>
          <p>{{ t('home.guide.capabilities.' + item.key + 'Text') }}</p>
        </li>
      </ul>
    </section>

    <section id="steps" class="stage centered" aria-labelledby="steps-title">
      <p class="eyebrow">05 <span>/</span> {{ t('home.guide.steps.label') }}</p>
      <h2 id="steps-title">{{ t('home.guide.steps.title') }}</h2>
      <ol class="steps">
        <li v-for="(step, i) in steps" :key="step">
          <span class="step-number">0{{ i + 1 }}</span>
          <h3>{{ t('home.guide.steps.' + step) }}</h3>
          <p>{{ t('home.guide.steps.' + step + 'Text') }}</p>
        </li>
      </ol>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import { FeatureFlags, isFeatureFlagEnabled } from '@/utils/featureFlags'
import HomeQuickstart from './HomeQuickstart.vue'
import HomeUsageDemo from './HomeUsageDemo.vue'

const props = defineProps<{ endpoint: string; logo: string; registration: boolean }>()
const { t } = useI18n()
const sections = ['quickstart', 'routing', 'usage']
const clients = [
  { platform: 'anthropic', name: 'Claude Code' },
  { platform: 'openai', name: 'Codex' },
  { platform: 'gemini', name: 'Gemini CLI' },
  { platform: null, name: 'OpenAI SDK' },
] as const
// The paths meet at the gateway. Rows are evenly spaced in a 500 × 300 viewBox.
const routes = [
  'M125 37.5 H145 C196 37.5 181 150 250 150',
  'M125 112.5 H145 C196 112.5 181 150 250 150',
  'M125 187.5 H145 C196 187.5 181 150 250 150',
  'M125 262.5 H145 C196 262.5 181 150 250 150',
  'M250 150 C319 150 304 50 355 50 H375',
  'M250 150 H375',
  'M250 150 C319 150 304 250 355 250 H375',
]
const models = [
  { platform: 'anthropic', name: 'Claude' },
  { platform: 'openai', name: 'GPT' },
  { platform: 'gemini', name: 'Gemini' },
] as const
const payment = computed(() => isFeatureFlagEnabled(FeatureFlags.payment))
const features = computed(() => [
  { key: 'availability', icon: 'server' },
  { key: 'pricing', icon: 'calculator' },
  { key: 'protocol', icon: 'terminal' },
  { key: payment.value ? 'payments' : 'billing', icon: 'creditCard' },
  { key: 'logs', icon: 'chartBar' },
  { key: 'control', icon: 'key' },
] as const)
const steps = computed(() => [props.registration ? 'account' : 'login', payment.value ? 'fund' : 'key', 'connect'])
</script>

<style scoped>
.guide :deep([data-platform="anthropic"]) { color: var(--claude); }
.guide :deep([data-platform="gemini"]) { color: var(--gemini); }
.guide :deep([data-platform="openai"]) { color: var(--openai); }
.stage {
  padding-block: clamp(5rem, 9vw, 8.75rem);
  border-top: 1px solid var(--line);
  scroll-margin-top: var(--bar);
}
.split {
  display: grid;
  grid-template-columns: minmax(0, .88fr) minmax(0, 1.12fr);
  align-items: center;
  gap: clamp(48px, 6vw, 96px);
}
#routing { grid-template-columns: minmax(0, 1.12fr) minmax(0, .88fr); }
#routing .section-copy { order: 1; }
.eyebrow {
  display: flex;
  align-items: center;
  gap: .75rem;
  font-size: .8rem;
  font-weight: 550;
  color: var(--ice);
  letter-spacing: .1em;
  margin-bottom: 1.3rem;
  font-variant-numeric: tabular-nums;
}
.eyebrow span {
  width: 32px;
  height: 1px;
  background: linear-gradient(90deg, #86edffbf, #79bcff42);
  font-size: 0;
}
h2 {
  font-size: clamp(2.125rem, 3.46vw, 3.15rem);
  font-weight: 620;
  line-height: 1.22;
  letter-spacing: -.04em;
  text-wrap: balance;
  color: #f5faff;
}
.intro, .benefits, h3 + p { line-height: 1.8; text-wrap: pretty; }
.intro {
  max-width: 27em;
  color: var(--copy);
  font-size: 1.05rem;
  margin-block: 1.4rem 1.65rem;
}
.benefits { font-size: .935rem; display: grid; gap: 12px; color: #dce9fc; }
.benefits svg {
  margin-top: .23em;
  color: var(--ice);
  width: 20px;
  height: 20px;
  padding: 3px;
  border-radius: 50%;
  background: #5cceff14;
  box-shadow: inset 0 0 0 1px #8cdeff1f;
}
.usage-link {
  color: var(--ice);
  font-size: .94rem;
  font-weight: 550;
  margin-top: 1.2rem;
  min-height: 40px;
}
.usage-link:hover { color: white; }
.centered h2 { text-align: center; }
.centered .eyebrow { justify-content: center; }
h3 { font-size: 1.18rem; font-weight: 600; letter-spacing: -.025em; color: #f5faff; }
h3 + p { color: var(--copy); font-size: .94rem; margin-top: .6rem; }
.features {
  margin-top: 3.25rem;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  overflow: hidden;
}
.features li {
  padding: clamp(1.8rem, 3vw, 2.7rem);
  box-shadow: 1px 0 var(--line), 0 1px var(--line);
  transition: background-color .25s;
}
.features li:hover { background: #7cc4ff0c; }
.feature-icon, .step-number {
  display: grid;
  place-items: center;
  color: #c1f3ff;
  background: linear-gradient(145deg, #71d4ff21, #4a96ff0c);
  border: 1px solid #96d9ff35;
  box-shadow: inset 0 1px 0 #edfcff17, 0 6px 22px -10px #258fff4d;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  margin-bottom: 22px;
}
.steps {
  --node-size: 60px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 3.6rem;
  text-align: center;
}
.steps li { position: relative; padding-inline: 8%; }
.step-number {
  margin-inline: auto;
  border-radius: 50%;
  height: var(--node-size);
  width: var(--node-size);
  font-size: 1.15rem;
  font-weight: 550;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 0 0 6px #76caff0a, 0 0 0 7px #93d1ff25, inset 0 1px 8px #b4e2ff23, 0 0 28px #55aaff20;
}
.steps li:not(:last-child)::after {
  position: absolute;
  content: '';
  top: calc(var(--node-size) / 2);
  height: 1px;
  left: calc(50% + 37px);
  width: calc(100% - 74px);
  background: linear-gradient(90deg, #73c6ff33, #85e7ff88, #73c6ff33);
}
.routing {
  display: flex;
  position: relative;
  justify-content: space-between;
  align-items: center;
  height: clamp(18rem, 27vw, 23rem);
  font-size: clamp(.8rem, 1.1vw, .9rem);
  font-weight: 500;
}
.routing::before {
  content: '';
  position: absolute;
  inset: -8% 0;
  background: radial-gradient(#8cd4ff36 .8px, transparent 1px) center / 16px 16px;
  mask-image: radial-gradient(ellipse, black 12%, transparent 72%);
}
.nodes {
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  height: 100%;
  position: relative;
  width: 27%;
}
.nodes > span, .hub {
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #a5d6ff40;
  background: linear-gradient(120deg, #152943, #0b1629);
  box-shadow: inset 0 1px 0 #ffffff0f, 0 8px 26px -12px #010716bf;
}
.nodes > span {
  gap: .6rem;
  border-radius: 14px;
  min-height: 3.25rem;
  position: relative;
}
.nodes > span::after {
  content: '';
  position: absolute;
  width: 6px;
  height: 6px;
  right: -3px;
  border-radius: 50%;
  background: #c0faff;
  box-shadow: 0 0 0 3px #83ddff21, 0 0 10px #40d6ff;
}
.nodes:last-child > span::after { right: auto; left: -3px; }
.hub {
  position: relative;
  border-radius: 50%;
  width: 16%;
  max-width: 94px;
  aspect-ratio: 1;
  border-color: #91dbffbd;
  background: radial-gradient(circle, #0b1f3e 48%, #1c4665);
  box-shadow: 0 0 0 7px #89efff0d, 0 0 0 8px #9aeaff33, 0 0 60px #389ffc66, inset 0 0 10px #92ddff33;
}
.hub::before {
  content: '';
  position: absolute;
  inset: -19%;
  border: 1px dashed #abedff57;
  border-radius: 50%;
}
.hub span {
  position: absolute;
  top: 125%;
  color: #d4eeff;
  white-space: nowrap;
}
.pulse {
  stroke: #b9f5ff;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-dasharray: 7 93;
  filter: drop-shadow(0 0 3px #58d8ff);
}
@media (prefers-reduced-motion: no-preference) {
  .pulse { animation: flow 3.8s linear infinite; }
  .usage-link svg { transition: transform .22s; }
  .usage-link:hover svg { transform: translateX(4px); }
}
@keyframes flow { to { stroke-dashoffset: -100; } }
@media (max-width: 1023px) {
  .split, #routing { grid-template-columns: minmax(0, 1fr); gap: 40px; }
  #routing .section-copy { order: 0; }
  .split > * { width: min(100%, 640px); margin-inline: auto; }
  .intro { max-width: none; }
  .features { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .routing { font-size: .875rem; height: 20rem; }
}
@media (max-width: 767px) {
  .stage { padding-block: 3.75rem; }
  .split, #routing { gap: 32px; }
  .eyebrow { margin-bottom: 1rem; }
  .intro { font-size: 1rem; margin-block: 1rem 1.25rem; }
  .benefits { gap: 10px; font-size: .9rem; }
  .features { grid-template-columns: minmax(0, 1fr); margin-top: 2.25rem; }
  .features li { display: grid; grid-template-columns: auto 1fr; column-gap: 1rem; padding: 24px 20px; }
  .feature-icon { grid-row: span 2; width: 40px; height: 40px; border-radius: 12px; margin: 0; }
  h3 + p { margin-top: .35rem; font-size: .89rem; }
  .steps {
    --node-size: 44px;
    --gap: 2.35rem;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--gap);
    text-align: left;
    margin-top: 2.5rem;
  }
  .steps li { padding: 0 0 0 76px; }
  .step-number { position: absolute; left: 8px; top: 4px; font-size: 1rem; }
  .steps li:not(:last-child)::after {
    top: calc(var(--node-size) + 11px);
    left: calc(var(--node-size) / 2 + 8px);
    width: 1px;
    height: calc(100% + var(--gap) - var(--node-size) - 14px);
  }
}
@media (max-width: 560px) {
  .nodes { width: 30%; }
  .nodes > span { gap: 5px; min-height: 2.75rem; border-radius: 10px; }
  .routing { font-size: clamp(.75rem, 3.2vw, .875rem); height: 16rem; }
}
@media (max-width: 440px) {
  .nodes:first-of-type svg { display: none; }
}
</style>
