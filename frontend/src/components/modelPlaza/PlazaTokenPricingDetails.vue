<template>
  <div v-if="badges.length" class="border-t border-gray-200 bg-gray-50 text-xs text-gray-600 dark:border-dark-600 dark:bg-dark-800 dark:text-dark-200">
    <button
      type="button"
      class="flex w-full flex-wrap items-center gap-1.5 px-5 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500"
      :aria-expanded="expanded"
      :aria-controls="panelId"
      @click="expanded = !expanded"
    >
      <span class="sr-only">{{ model.name }}</span>
      <span v-for="badge in badges" :key="badge" class="rounded bg-gray-200/60 px-1.5 py-1 dark:bg-dark-700">
        {{ badge }}
      </span>
      <span class="ml-auto inline-flex items-center gap-1 font-semibold text-gray-900 dark:text-gray-100">
        {{ t('modelPlaza.table.details') }}
        <Icon name="chevronDown" size="xs" :class="{ 'rotate-180': expanded }" aria-hidden="true" />
      </span>
    </button>

    <div :id="panelId" :hidden="!expanded">
      <div v-if="expanded" class="space-y-3 px-5 pb-4 leading-relaxed">
        <p v-if="intervals.length">
          {{ t(model.long_context_basis === 'marginal' ? 'modelPlaza.table.tierHintMarginal' : 'modelPlaza.table.tierHint') }}
        </p>
        <label v-if="periods.length" class="block">
          {{ t('modelPlaza.table.previewPeriod') }} · {{ model.time_pricing?.timezone }}
          <span v-if="model.time_pricing?.weekdays_only"> · {{ t('modelPlaza.table.timePricingWeekdays') }}</span>
          <select v-model="periodIndex" class="input mt-1 w-full !py-1.5 !text-xs">
            <option :value="-1">{{ t('modelPlaza.table.standardPeriod') }}</option>
            <option v-for="(period, index) in periods" :key="period.start_time" :value="index">
              {{ clock(period.start_time) }}–{{ clock(period.end_time) }} ×{{ period.multiplier }}
            </option>
          </select>
        </label>
        <label v-if="hasPeak" class="flex items-start gap-2">
          <input v-model="includePeak" type="checkbox" class="mt-0.5" />
          <span>{{ t('modelPlaza.table.previewPeak') }} · {{ peakWindow }}</span>
        </label>
        <p v-if="periods.length && hasPeak">{{ t('modelPlaza.table.peakOverlap') }}</p>
        <p class="flex flex-wrap items-center justify-between gap-1 font-semibold" aria-live="polite">
          <span>{{ t('modelPlaza.table.unitPerMillion') }}</span>
          <span>{{ t('modelPlaza.table.rate') }} ×{{ Number(previewRate.toPrecision(10)) }}</span>
        </p>
        <div v-for="tier in tiers" :key="tier.min" class="border-t border-gray-200 pt-2 dark:border-dark-600">
          <p v-if="tier.label" class="mb-1 break-words font-semibold text-gray-900 dark:text-gray-100">{{ tier.label }}</p>
          <dl class="space-y-1">
            <div v-for="row in tier.rows" :key="row.field" class="flex flex-wrap justify-between gap-1">
              <dt>{{ row.label }}</dt>
              <dd class="font-mono font-semibold text-gray-900 dark:text-gray-100">{{ row.price }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import type { UserPricingInterval, UserSupportedModelPricing } from '@/api/channels'
import type { PlazaModel } from '@/api/modelPlaza'
import Icon from '@/components/icons/Icon.vue'
import { formatScaled, resolveIntervalPrices } from '@/utils/pricing'

const props = defineProps<{
  model: PlazaModel
  pricing: UserSupportedModelPricing
  rate: number
  peakWindow?: string
  peakRateMultiplier?: number | null
}>()

const { t } = useI18n()
const panelId = useId()
const expanded = ref(false)
const periodIndex = ref(-1)
const includePeak = ref(false)
const intervals = computed(() => props.pricing.intervals ?? [])
const periods = computed(() => props.model.time_pricing?.periods ?? [])
const hasPeak = computed(() => !!props.peakWindow && props.peakRateMultiplier != null && props.peakRateMultiplier !== 1)
const previewRate = computed(() => {
  const period = periods.value[periodIndex.value]?.multiplier ?? 1
  const peak = hasPeak.value && includePeak.value ? props.peakRateMultiplier ?? 1 : 1
  return props.rate * period * peak
})

// The generic cache write is OpenAI's 30m bucket, or the 5m bucket on Anthropic.
const writeFields = computed(() => props.model.platform === 'openai' ? [
  ['cache_write_price', 'modelPlaza.table.cacheWrite30m'],
  ['cache_write_12h_price', 'availableChannels.pricing.cacheWrite12hPrice']
] as const : [
  ['cache_write_price', 'availableChannels.pricing.cacheWrite5mPrice'],
  ['cache_write_1h_price', 'availableChannels.pricing.cacheWrite1hPrice']
] as const)
const badges = computed(() => {
  const labels = []
  if (intervals.value.length) labels.push(t('modelPlaza.table.tiers'))
  if (periods.value.length) labels.push(t('modelPlaza.table.periods'))
  if (hasPeak.value) labels.push(t('modelPlaza.table.peak'))
  if ([props.pricing, ...intervals.value].some(price => writeFields.value.some(([field]) => price[field] != null))) {
    labels.push(t('availableChannels.pricing.cacheWritePrice'))
  }
  return labels
})

function clock(time: string) {
  return time.replace(/^(\d{2}:\d{2}):00$/, '$1')
}

function tierLabel(interval: UserPricingInterval) {
  if (interval.tier_label) return interval.tier_label
  const { min_tokens: min, max_tokens: max } = interval
  if (max == null) return `>${min}`
  return min ? `(${min}, ${max}]` : `≤${max}`
}

const tiers = computed(() => {
  const mainFields = [
    ['input_price', 'modelPlaza.table.input'],
    ['output_price', 'modelPlaza.table.output'],
    ['cache_read_price', 'modelPlaza.table.cacheRead']
  ] as const
  const showAll = intervals.value.length || periods.value.length || hasPeak.value
  const fields = [...(showAll ? mainFields : []), ...writeFields.value]
  const rows = (prices: UserSupportedModelPricing | UserPricingInterval) => fields.flatMap(([field, label]) => {
    const price = prices[field]
    if (price == null) return []
    return [{ field, label: t(label), price: formatScaled(price * previewRate.value, 1_000_000, 2) }]
  })
  if (!intervals.value.length) return [{ min: 0, label: '', rows: rows(props.pricing) }]
  return [...intervals.value].sort((a, b) => a.min_tokens - b.min_tokens).map(interval => ({
    min: interval.min_tokens,
    label: tierLabel(interval),
    rows: rows(resolveIntervalPrices(interval, props.pricing))
  }))
})
</script>
