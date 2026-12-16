<template>
  <img v-if="icon === 'codex'" src="@/assets/icons/codex.svg" class="client-icon invert" alt="" />
  <img v-else-if="icon === 'omp'" src="@/assets/icons/omp.svg" class="client-icon" alt="" />
  <PlatformIcon v-else :platform="icon" :data-platform="icon" class="client-icon" aria-hidden="true" />
</template>

<script setup lang="ts">
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import type { homeClients } from './homeClients'

defineProps<{ icon: typeof homeClients[number]['icon'] }>()
</script>

<style scoped>
.client-icon { width: 1.15em; height: 1.15em; flex: none; }
[data-platform="anthropic"] { color: var(--claude); }
[data-platform="deepseek"] { color: #83abff; }
</style>
