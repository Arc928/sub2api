<template>
  <svg viewBox="0 0 160 120" fill="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <linearGradient :id="`${id}-glass`" x2=".65" y2="1">
        <stop stop-color="#639ee2" stop-opacity=".85" />
        <stop offset=".48" stop-color="#234e88" stop-opacity=".9" />
        <stop offset="1" stop-color="#102b56" />
      </linearGradient>
      <linearGradient :id="`${id}-edge`" x2=".35" y2="1">
        <stop stop-color="#e3f5ff" />
        <stop offset=".5" stop-color="#95d5ff" stop-opacity=".55" />
        <stop offset="1" stop-color="#568fdd" stop-opacity=".35" />
      </linearGradient>
      <linearGradient :id="`${id}-ice`" x2=".32" y2="1">
        <stop stop-color="#fff" />
        <stop offset=".55" stop-color="#d3edff" />
        <stop offset="1" stop-color="#81bcff" />
      </linearGradient>
      <linearGradient v-if="!isKey" :id="`${id}-badge`" x2=".3" y2="1">
        <stop :stop-color="isAgent ? '#85f5dc' : '#70caff'" />
        <stop offset="1" :stop-color="isAgent ? '#10a980' : '#0868ed'" />
      </linearGradient>
    </defs>

    <g v-if="isKey">
      <rect x="23" y="57" width="114" height="44" rx="15" :fill="glass" :stroke="edge" />
      <g v-if="step === 'fund'" :fill="ice">
        <rect x="94" y="67" width="29" height="5" rx="2.5" />
        <rect x="74" y="83" width="49" height="4" rx="2" opacity=".6" />
      </g>
      <g v-else :fill="ice">
        <circle v-for="i in 6" :key="i" :cx="59 + i * 11" cy="79" r="2.75" />
      </g>
      <g transform="translate(0 -5) rotate(-38 80 54)">
        <path
          fill-rule="evenodd" :fill="ice" :stroke="edge" stroke-width="1.5"
          d="M81 46H35l-9 8 9 8h8v-7h7v7h10v-7h7v7h14a24 24 0 1 0 0-16Zm31 1a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z"
          class="key"
        />
        <path d="M37 50h41" stroke="#5792ce" stroke-width="2" opacity=".55" />
      </g>
    </g>

    <g v-else>
      <g :transform="isAgent ? 'rotate(6 80 60)' : 'rotate(-8 80 60)'">
        <rect x="24" y="25" width="108" height="76" rx="16" fill="#082042" />
        <rect x="24" y="21" width="108" height="76" rx="16" :fill="glass" :stroke="edge" />
        <g v-if="isAgent">
          <path d="M25 42h106" stroke="#ceebff" stroke-opacity=".22" />
          <circle cx="38" cy="32" r="3" fill="#ff5f57" />
          <circle cx="48" cy="32" r="3" fill="#febc2e" />
          <circle cx="58" cy="32" r="3" fill="#28c840" />
          <path d="m45 57 12 10-12 10m22 0h17" :stroke="ice" stroke-width="5" />
        </g>
        <g v-else :fill="ice">
          <circle cx="54" cy="50" r="10" />
          <path d="M36 75c0-8 8-13 18-13s18 5 18 13a3 3 0 0 1-3 3H39a3 3 0 0 1-3-3Z" />
          <rect x="82" y="46" width="34" height="6" rx="3" />
          <rect x="82" y="60" width="24" height="5" rx="2.5" opacity=".55" />
        </g>
      </g>
      <circle cx="120" cy="85" r="21" fill="#051937" fill-opacity=".55" />
      <circle cx="120" cy="82" r="19" :fill="`url(#${id}-badge)`" :stroke="edge" />
      <g stroke="white" stroke-width="3.5">
        <path v-if="isAgent" d="m111 82 6 6 12-13" />
        <path v-else-if="step === 'login'" d="M111 82h17m-7-7 7 7-7 7" />
        <path v-else d="M112 82h16m-8-8v16" />
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'

const props = defineProps<{ step: 'account' | 'login' | 'key' | 'fund' | 'connect' }>()
const isKey = computed(() => props.step === 'key' || props.step === 'fund')
const isAgent = computed(() => props.step === 'connect')
const id = useId()
const glass = `url(#${id}-glass)`
const edge = `url(#${id}-edge)`
const ice = `url(#${id}-ice)`
</script>

<style scoped>
svg {
  background: radial-gradient(closest-side, rgb(35 134 255 / 24%), transparent);
  filter: drop-shadow(0 10px 13px rgb(0 11 35 / 32%));
}
.key { filter: drop-shadow(0 3px 0 #3977bc) drop-shadow(0 4px 4px rgb(2 17 42 / 50%)); }
</style>
