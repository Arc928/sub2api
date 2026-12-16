<template>
  <div class="harnesses">
    <p>{{ t('home.guide.supported') }}</p>
    <div class="marquee">
      <!-- The stationary masks reveal brand colors as the same logos pass through the center. -->
      <div v-for="layer in ['muted', 'color']" :key="layer" :class="layer" :aria-hidden="layer === 'color'">
        <div class="track">
          <ul v-for="copy in 2" :key="copy" :aria-hidden="copy === 2">
            <li v-for="tool in harnesses" :key="tool.name" :title="tool.name">
              <img :src="tool.logo" :alt="tool.name" :class="{ invert: tool.invert }" width="24" height="24" />
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import claudeCode from '@/assets/icons/harnesses/claudecode-color.svg'
import codex from '@/assets/icons/codex.svg'
import geminiCli from '@/assets/icons/harnesses/geminicli-color.svg'
import cursor from '@/assets/icons/harnesses/cursor.svg'
import openCode from '@/assets/icons/harnesses/opencode.svg'
import cline from '@/assets/icons/harnesses/cline.svg'
import deepSeek from '@/assets/icons/harnesses/deepseek-color.svg'
import pi from '@/assets/icons/harnesses/pi.svg'
import omp from '@/assets/icons/omp.svg'
import kilo from '@/assets/icons/harnesses/kilocode.svg'
import grok from '@/assets/icons/harnesses/grok.svg'
import kiro from '@/assets/icons/harnesses/kiro-color.svg'
import goose from '@/assets/icons/harnesses/goose.svg'
import amp from '@/assets/icons/harnesses/amp-color.svg'

const { t } = useI18n()
const harnesses = [
  { name: 'Claude Code', logo: claudeCode },
  { name: 'Codex', logo: codex, invert: true },
  { name: 'Gemini CLI', logo: geminiCli },
  { name: 'Cursor', logo: cursor, invert: true },
  { name: 'OpenCode', logo: openCode, invert: true },
  { name: 'Cline', logo: cline, invert: true },
  { name: 'DeepSeek Harness', logo: deepSeek },
  { name: 'Pi', logo: pi, invert: true },
  { name: 'OMP', logo: omp },
  { name: 'Kilo Code', logo: kilo, invert: true },
  { name: 'Grok', logo: grok, invert: true },
  { name: 'Kiro', logo: kiro },
  { name: 'Goose', logo: goose, invert: true },
  { name: 'Amp', logo: amp },
]
</script>

<style scoped>
.harnesses {
  width: min(100%, 46rem);
  margin-inline: auto;
  padding-block: 1rem clamp(1.75rem, 4vh, 3rem);
}
p {
  margin-bottom: 12px;
  color: var(--muted);
  font-size: .6875rem;
  letter-spacing: .22em;
  text-transform: uppercase;
}
.marquee {
  position: relative;
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent, black 10% 90%, transparent);
}
.muted { filter: grayscale(1) brightness(1.25); opacity: .5; }
.color {
  position: absolute;
  inset: 0;
  pointer-events: none;
  mask-image: linear-gradient(90deg, transparent 22%, black 46% 54%, transparent 78%);
}
.track, ul { display: flex; width: max-content; }
li { display: grid; place-items: center; width: 4rem; height: 28px; }
@media (prefers-reduced-motion: no-preference) {
  .track { animation: drift 40s linear -30s infinite; }
  .marquee:hover .track { animation-play-state: paused; }
}
@keyframes drift { to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) {
  .color, ul[aria-hidden="true"] { display: none; }
  .marquee { mask-image: none; }
  .muted { opacity: 1; filter: none; }
  .track, ul { width: 100%; }
  ul { flex-wrap: wrap; justify-content: center; row-gap: 14px; }
  li { width: max(14.285%, 36px); }
}
</style>
