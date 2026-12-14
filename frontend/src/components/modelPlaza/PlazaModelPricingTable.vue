<template>
  <div class="model-card-grid tabular-nums">
    <PlazaModelCard
      v-for="model in sortedModels"
      :key="`${model.platform}:${model.name}`"
      :model="model"
      :group-name="groupName"
      :stats="groupId == null ? undefined : monitorStats?.(groupId, model.platform, model.name)"
      :rate="rateForModel(model)"
      :peak-window="peakWindow"
      :peak-rate-multiplier="peakRateMultiplier"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { BILLING_MODE_TOKEN, BILLING_MODE_IMAGE, BILLING_MODE_VIDEO } from '@/constants/channel'
import type { PlazaModel } from '@/api/modelPlaza'
import type { usePlazaMonitor } from './usePlazaMonitor'
import PlazaModelCard from './PlazaModelCard.vue'

const props = defineProps<{
  models: PlazaModel[]
  groupId?: number
  groupName?: string
  monitorStats?: ReturnType<typeof usePlazaMonitor>
  rateMultiplier: number
  userRateMultiplier?: number | null
  imageRateIndependent?: boolean
  imageRateMultiplier?: number | null
  videoRateIndependent?: boolean
  videoRateMultiplier?: number | null
  peakWindow?: string
  peakRateMultiplier?: number | null
}>()

const effectiveRate = computed(() => props.userRateMultiplier ?? props.rateMultiplier)

/** Token 模型优先；同类模型沿用原有的官方输出价和名称排序。 */
const sortedModels = computed(() => {
  return [...props.models].sort((a, b) => {
    const aIsToken = billingMode(a) === BILLING_MODE_TOKEN
    const bIsToken = billingMode(b) === BILLING_MODE_TOKEN
    if (aIsToken !== bIsToken) return aIsToken ? -1 : 1
    const aPrice = a.official_pricing?.output_price ?? null
    const bPrice = b.official_pricing?.output_price ?? null
    if (aPrice != null && bPrice != null && aPrice !== bPrice) return bPrice - aPrice
    if (aPrice != null && bPrice == null) return -1
    if (aPrice == null && bPrice != null) return 1
    return b.name.localeCompare(a.name)
  })
})

function billingMode(model: PlazaModel) {
  return model.pricing?.billing_mode || BILLING_MODE_TOKEN
}

function rateForModel(model: PlazaModel): number {
  if (billingMode(model) === BILLING_MODE_VIDEO && props.videoRateIndependent === true) {
    return Math.max(0, props.videoRateMultiplier ?? 1)
  }
  if (billingMode(model) === BILLING_MODE_IMAGE && props.imageRateIndependent) {
    return props.imageRateMultiplier ?? 1
  }
  return effectiveRate.value
}
</script>

<style scoped>
.model-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
  gap: 0.875rem;
}

.model-card-grid:has([aria-expanded="true"]) {
  align-items: start;
}
</style>
