<template>
  <div
    class="pointer-events-none inset-0 overflow-hidden"
    :class="heroCanvas === undefined ? 'absolute z-0' : 'landing-backdrop -z-10'"
    aria-hidden="true"
  >
    <template v-if="heroCanvas === undefined">
      <!-- Sky gradient background -->
      <div
        class="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#e8f1ff_0%,#f4f9ff_45%,#ffffff_100%)] dark:bg-[linear-gradient(180deg,#0b1220_0%,#0f172a_60%,#111827_100%)]"
        aria-hidden="true"
      ></div>
      <!-- Soft cloud-like blobs (pure CSS, no external assets) -->
      <div
        class="pointer-events-none absolute -left-32 top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(125,178,255,0.35),transparent_70%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(56,89,170,0.35),transparent_70%)]"
        aria-hidden="true"
      ></div>
      <div
        class="pointer-events-none absolute right-[-10%] top-1/3 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(167,196,255,0.28),transparent_70%)] blur-3xl dark:bg-[radial-gradient(circle,rgba(40,80,160,0.28),transparent_70%)]"
        aria-hidden="true"
      ></div>
    </template>
    <!-- Blurred brand wordmark top-right -->
    <div
      aria-hidden="true"
      class="sky-wordmark pointer-events-none absolute -right-12 -top-12 select-none font-black leading-none tracking-tight text-sky-700/25 dark:text-sky-300/20"
    >
      {{ siteName }}
    </div>
    <!-- Fluid backdrop fades out independently of the foreground particles. -->
    <div
      aria-hidden="true"
      class="fluid-hero-bg pointer-events-none absolute inset-x-0 top-0 h-screen overflow-hidden"
    >
      <div class="hero-fluid">
        <canvas ref="fluidCanvas" class="fluid-bg"></canvas>
      </div>
    </div>

    <HomeFooterBackdrop />

    <div v-if="heroCanvas === undefined" class="home-particles pointer-events-none absolute inset-x-0 top-0 z-[1] h-screen" aria-hidden="true">
      <canvas ref="particleCanvas" class="particle-bg" :data-patterns="particlePatterns"></canvas>
    </div>

  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import HomeFooterBackdrop from './HomeFooterBackdrop.vue'
import { useHomeEffects } from '@/composables/useHomeEffects'

const props = defineProps<{
  siteName: string
  lightweight?: boolean
  particlePatterns?: string
  heroCanvas?: HTMLCanvasElement | null
}>()

const fluidCanvas = ref<HTMLCanvasElement | null>(null)
const particleCanvas = ref<HTMLCanvasElement | null>(null)
const particles = computed(() => props.heroCanvas === undefined ? particleCanvas.value : props.heroCanvas)
useHomeEffects(fluidCanvas, particles, props.lightweight)
</script>

<style scoped>
.landing-backdrop { background: #040916; }
.overview-sky { --focus-x: 74%; }
.overview-sky .home-footer-backdrop {
  z-index: 1;
  height: 86%;
  bottom: 8%;
  mask-image:
    linear-gradient(transparent, black 18% 76%, transparent),
    radial-gradient(ellipse 64% 63% at 50% 54%, black 38%, transparent);
  mask-composite: intersect;
}
.overview-sky :deep(.grid-node) { display: none; }
.landing-backdrop .fluid-hero-bg {
  height: 100%;
  background: radial-gradient(ellipse 45% 66% at var(--focus-x) 32%, #0b2750, transparent);
}
.landing-backdrop .hero-fluid {
  opacity: .66;
  mask-image: linear-gradient(#0008, #000 40%, #0001 91%);
  mix-blend-mode: screen;
}
.landing-backdrop::before, .auth-sky::after {
  content: '';
  position: absolute;
  inset: 0;
}
.landing-backdrop::before {
  z-index: 1;
  background:
    linear-gradient(115deg, #03102899 28%, #1254c455 78%, #06153480),
    radial-gradient(ellipse 44% 48% at var(--focus-x) 38%, transparent, #02071780 85%),
    linear-gradient(180deg, #02091550, transparent 38%, #040918ad 97%);
}
.auth-sky::after {
  z-index: 1;
  background:
    radial-gradient(1px 1px at 13% 41%, #9fdfff, transparent) 0 0 / 123px 157px,
    radial-gradient(1.4px 1.4px at 79% 73%, #bfeaff, transparent) 0 0 / 269px 207px,
    radial-gradient(1px 1px at 37% 21%, #8fc8ff, transparent) 0 0 / 86px 93px,
    radial-gradient(1.6px 1.6px at 55% 91%, #a7ecff, transparent) 0 0 / 371px 263px;
  mask-image: radial-gradient(ellipse 80% 78% at var(--focus-x) 36%, #0009, transparent 100%);
}

@media (max-width: 767px) {
  .overview-sky { --focus-x: 50%; }
  .landing-backdrop .hero-fluid { opacity: .4; }
}

.landing-backdrop .sky-wordmark { opacity: .35; }
.sky-wordmark {
  font-size: clamp(140px, 22vw, 280px);
  filter: blur(56px);
  letter-spacing: -0.05em;
  white-space: nowrap;
}

/* ============ Fluid hero background (1:1 replica) ============
 * Structure mirrors deepseek.com/harness (and the reference site):
 *   .fluid-hero-bg  — viewport-height container, fluid fades out toward the
 *                     bottom via the mask on .hero-fluid
 *   .fluid-bg       — WebGL 3D simplex domain-warped noise field
 *   .home-particles — separate, unmasked pattern layer above the background */
.hero-fluid {
  position: absolute;
  inset: 0;
  -webkit-mask-image: linear-gradient(#000000fc 0%, #000000e8 8.98%, transparent 100%);
  mask-image: linear-gradient(#000000fc 0%, #000000e8 8.98%, transparent 100%);
}

.fluid-bg,
.particle-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  pointer-events: none;
}

.fluid-bg {
  z-index: 0;
}

.particle-bg {
  z-index: 1;
}

@media (prefers-reduced-motion: reduce) {
  .fluid-bg,
  .particle-bg {
    visibility: hidden;
  }
}

</style>
