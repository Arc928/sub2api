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
          <span class="block">{{ t('home.guide.' + section + '.accent') }}</span>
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
      <HomeRoutingDemo v-else-if="section === 'routing'" :logo="logo" />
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
          <HomeStepArt class="step-art" :step="step" />
          <span v-if="i < steps.length - 1" class="step-link" aria-hidden="true">
            <Icon name="chevronRight" size="sm" />
          </span>
          <div>
            <h3><span aria-hidden="true">0{{ i + 1 }}</span>{{ t('home.guide.steps.' + step) }}</h3>
            <p>{{ t('home.guide.steps.' + step + 'Text') }}</p>
          </div>
        </li>
      </ol>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import { FeatureFlags, isFeatureFlagEnabled } from '@/utils/featureFlags'
import HomeQuickstart from './HomeQuickstart.vue'
import HomeRoutingDemo from './HomeRoutingDemo.vue'
import HomeStepArt from './HomeStepArt.vue'
import HomeUsageDemo from './HomeUsageDemo.vue'

const props = defineProps<{ endpoint: string; logo: string; registration: boolean }>()
const { t } = useI18n()
const sections = ['quickstart', 'routing', 'usage']
const payment = computed(() => isFeatureFlagEnabled(FeatureFlags.payment))
const features = computed(() => [
  { key: 'availability', icon: 'server' },
  { key: 'pricing', icon: 'calculator' },
  { key: 'protocol', icon: 'terminal' },
  { key: payment.value ? 'payments' : 'billing', icon: 'creditCard' },
  { key: 'logs', icon: 'chartBar' },
  { key: 'control', icon: 'key' },
] as const)
const steps = computed(() => [props.registration ? 'account' : 'login', payment.value ? 'fund' : 'key', 'connect'] as const)
</script>

<style scoped>
.guide :deep([data-platform="anthropic"]) { color: var(--claude); }
.guide :deep([data-platform="gemini"]) { color: var(--gemini); }
.guide :deep([data-platform="openai"]) { color: var(--openai); }
.stage {
  padding-block: clamp(5rem, 9vw, 8.75rem);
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
@media (min-width: 1024px) {
  #usage {
    grid-template-columns: minmax(0, .78fr) minmax(0, 1.22fr);
    gap: min(5vw, 72px);
  }
}
.eyebrow {
  display: flex;
  align-items: center;
  gap: .75rem;
  font-size: .8rem;
  font-weight: 550;
  color: var(--accent);
  letter-spacing: .1em;
  margin-bottom: 1.3rem;
  font-variant-numeric: tabular-nums;
}
.eyebrow span {
  width: 32px;
  height: 1px;
  background: linear-gradient(90deg, var(--accent-line), var(--line));
  font-size: 0;
}
h2 {
  font-size: clamp(2.125rem, 3.46vw, 3.15rem);
  font-weight: 600;
  line-height: 1.22;
  letter-spacing: -.025em;
  text-wrap: balance;
  color: var(--ink);
}
.intro, .benefits, h3 + p { line-height: 1.8; text-wrap: pretty; }
.intro {
  max-width: 27em;
  color: var(--copy);
  font-size: 1.05rem;
  margin-block: 1.4rem 1.65rem;
}
.benefits { font-size: .935rem; display: grid; gap: 12px; color: var(--copy); }
.benefits svg {
  margin-top: .23em;
  color: var(--accent);
  width: 20px;
  height: 20px;
  padding: 3px;
  border-radius: 50%;
  background: var(--accent-soft);
  box-shadow: inset 0 0 0 1px var(--accent-line);
}
.usage-link {
  color: var(--accent);
  font-size: .94rem;
  font-weight: 550;
  margin-top: 1.2rem;
  min-height: 40px;
}
.usage-link:hover { color: white; }
.centered h2 { text-align: center; }
.centered .eyebrow { justify-content: center; }
h3 { font-size: 1.18rem; font-weight: 600; letter-spacing: -.025em; color: var(--ink); }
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
.features li:hover { background: var(--glass-control); }
.feature-icon {
  display: grid;
  place-items: center;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  width: 46px;
  height: 46px;
  border-radius: 14px;
  margin-bottom: 22px;
}
.steps {
  --art-width: clamp(124px, 12vw, 168px);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: clamp(2.25rem, 4vw, 3.5rem);
  text-align: center;
}
.steps li { position: relative; }
.step-art { width: var(--art-width); margin: 0 auto 24px; }
.step-link {
  position: absolute;
  top: calc(var(--art-width) * .375);
  left: calc(50% + var(--art-width) / 2);
  width: calc(100% - var(--art-width));
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--accent);
}
.step-link::before, .step-link::after {
  content: '';
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--accent-line));
}
.step-link::after { transform: scaleX(-1); }
.steps h3 {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 10px;
  font-size: clamp(1.2rem, 1.6vw, 1.4rem);
}
.steps h3 span {
  color: var(--accent);
  font-size: .7em;
  font-weight: 500;
  letter-spacing: .04em;
  font-variant-numeric: tabular-nums;
}
.steps p {
  max-width: min(86%, 20em);
  margin: .65rem auto 0;
  text-wrap: balance;
}
@media (prefers-reduced-motion: no-preference) {
  .usage-link svg { transition: transform .22s; }
  .usage-link:hover svg { transform: translateX(4px); }
}
@media (max-width: 1023px) {
  .split, #routing { grid-template-columns: minmax(0, 1fr); gap: 40px; }
  #routing .section-copy { order: 0; }
  .split > * { width: min(100%, 640px); margin-inline: auto; }
  .intro { max-width: none; }
  .features { grid-template-columns: repeat(2, minmax(0, 1fr)); }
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
    --art-width: clamp(78px, 24vw, 118px);
    grid-template-columns: 1fr;
    max-width: 30rem;
    margin: 1.5rem auto 0;
    text-align: left;
  }
  .steps li {
    display: grid;
    grid-template-columns: var(--art-width) 1fr;
    align-items: center;
    gap: 4vw;
    padding-block: 22px;
  }
  .steps li + li { border-top: 1px solid var(--line); }
  .step-art { margin: 0; }
  .step-link { display: none; }
  .steps h3 { justify-content: flex-start; font-size: 1.1rem; gap: 8px; }
  .steps p { max-width: none; margin: .35rem 0 0; text-wrap: pretty; }
}
</style>
