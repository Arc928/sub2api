<template>
  <HomeBackground class="auth-sky fixed" :site-name="siteName" :hero-canvas="canvas" lightweight />
  <div class="constellation">
    <HomeOrbit class="auth-orbit">
      <canvas ref="canvas" data-auth-art :data-patterns="particlePatterns"></canvas>
      <img :src="logo" alt="" />
    </HomeOrbit>
    <div class="caption">
      <p>{{ t('home.heroSubtitle') }}</p>
      <span v-if="subtitle">{{ subtitle }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import HomeBackground from '@/components/home/HomeBackground.vue'
import HomeOrbit from '@/components/home/HomeOrbit.vue'

defineProps<{ siteName: string; logo: string; subtitle: string; particlePatterns: string }>()
const { t } = useI18n()
const canvas = ref<HTMLCanvasElement | null>(null)
</script>

<style scoped>
.auth-sky { --focus-x: 29%; }
.constellation {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  min-width: 0;
  pointer-events: none;
}
.constellation .auth-orbit { width: min(116%, 74svh, 650px); }
.caption {
  margin-top: clamp(1.4rem, 3vh, 2rem);
  text-align: center;
  overflow-wrap: anywhere;
}
.caption p {
  font-size: clamp(23px, 2vw, 30px);
  line-height: 1.45;
  font-weight: 600;
  letter-spacing: -.025em;
  background: linear-gradient(110deg, #fff 15%, #b5f5ff 68%, #9cc5ff);
  background-clip: text;
  color: transparent;
}
.caption span { display: block; margin-top: 10px; font-size: 14px; color: var(--muted); }
@media (max-width: 940px) {
  .auth-sky { --focus-x: 50%; }
  .constellation .auth-orbit { width: var(--art-width, clamp(178px, 100svh - 580px, 290px)); }
  .caption { display: none; }
}
@media (max-width: 940px) and (max-height: 650px) {
  .constellation { display: none; }
}
</style>
