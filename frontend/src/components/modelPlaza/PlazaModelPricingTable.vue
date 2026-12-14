<template>
  <div class="model-card-grid tabular-nums" :style="accentStyle">
    <article
      v-for="m in sortedModels"
      :key="`${m.platform}:${m.name}`"
      class="model-card"
      data-testid="model-price-card"
    >
      <header class="model-card-head">
        <div class="min-w-0">
          <div class="flex min-w-0 flex-wrap items-center gap-1.5">
            <div class="flex min-w-0 items-center gap-1">
              <h3 class="min-w-0 text-[15px] font-semibold leading-5 text-gray-950 dark:text-white">
                {{ m.name }}
              </h3>
              <button
                type="button"
                class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-dark-300 dark:hover:bg-dark-700 dark:hover:text-primary-400"
                :title="t('modelPlaza.table.copyModelId', { model: m.name })"
                :aria-label="t('modelPlaza.table.copyModelId', { model: m.name })"
                @click="copyToClipboard(m.name)"
              >
                <Icon name="copy" size="sm" aria-hidden="true" />
              </button>
            </div>
            <span
              v-if="platform && m.platform !== platform"
              :class="[
                'inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium',
                platformBadgeLightClass(m.platform)
              ]"
            >
              {{ platformLabel(m.platform) }}
            </span>
          </div>
          <div v-if="reasoningEffortMultipliers(m).length" class="mt-2 flex flex-wrap gap-1.5">
            <span
              v-for="[effort, multiplier] in reasoningEffortMultipliers(m)"
              :key="effort"
              class="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/20 dark:text-amber-300"
              :title="t('modelPlaza.table.reasoningMultiplierHint', { effort, multiplier })"
              :data-reasoning-effort="effort"
            >
              {{ t('modelPlaza.table.reasoningMultiplierBadge', { effort, multiplier }) }}
            </span>
          </div>
        </div>

        <span
          v-if="m.pricing"
          class="model-rate"
          :class="platformDiscountClass(m.platform)"
          :title="t('modelPlaza.table.rate')"
        >
          {{ formatRate(rateForModel(m)) }}x
        </span>
      </header>

      <div v-if="!m.pricing" class="pricing-unavailable">
        {{ t('modelPlaza.detail.noPricing') }}
      </div>

      <div v-else class="px-4 pb-1">
        <table class="price-table" :aria-label="m.name">
          <thead>
            <tr>
              <th scope="col" class="text-left">{{ priceUnit(m) }}</th>
              <th scope="col" class="text-right">{{ t('modelPlaza.table.originalPrice') }}</th>
              <th scope="col" class="text-right">{{ t('modelPlaza.table.paidPrice') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in priceRows(m)" :key="row.key" class="price-row" :data-price-kind="row.kind">
              <th scope="row" class="text-left font-medium">{{ row.label }}</th>
              <td class="base-price">{{ row.original }}</td>
              <td class="paid-price">{{ row.paid }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <PlazaTokenPricingDetails
        v-if="m.pricing && billingMode(m) === BILLING_MODE_TOKEN"
        :model="m"
        :pricing="m.pricing"
        :rate="effectiveRate"
        :peak-window="peakWindow"
        :peak-rate-multiplier="peakRateMultiplier"
      />
    </article>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import PlazaTokenPricingDetails from './PlazaTokenPricingDetails.vue'
import { useClipboard } from '@/composables/useClipboard'
import { formatScaled } from '@/utils/pricing'
import { platformAccentColor, platformBadgeLightClass, platformDiscountClass, platformLabel } from '@/utils/platformColors'
import {
  BILLING_MODE_TOKEN,
  BILLING_MODE_IMAGE,
  BILLING_MODE_VIDEO,
  REASONING_EFFORT_LEVELS,
  type BillingMode
} from '@/constants/channel'
import type { PlazaModel } from '@/api/modelPlaza'

function reasoningEffortMultipliers(model: PlazaModel): [string, number][] {
  const multipliers = model.pricing?.reasoning_effort_multipliers
  return REASONING_EFFORT_LEVELS.flatMap(effort => {
    const multiplier = multipliers?.[effort]
    return typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier > 0
      ? [[effort, multiplier] as [string, number]]
      : []
  })
}

const props = defineProps<{
  models: PlazaModel[]
  platform?: string
  rateMultiplier: number
  userRateMultiplier?: number | null
  imageRateIndependent?: boolean
  imageRateMultiplier?: number | null
  videoRateIndependent?: boolean
  videoRateMultiplier?: number | null
  peakWindow?: string
  peakRateMultiplier?: number | null
}>()

const { t } = useI18n()
const { copyToClipboard } = useClipboard()
const PER_MILLION = 1_000_000
const MIN_DECIMALS = 2

const accentStyle = computed(() => ({ '--plaza-accent': platformAccentColor(props.platform ?? '') }))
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

function billingMode(model: PlazaModel): BillingMode {
  return (model.pricing?.billing_mode || BILLING_MODE_TOKEN) as BillingMode
}

function formatRate(rate: number): string {
  return String(Math.round(rate * 1000) / 1000)
}

function usesIndependentImageRate(model: PlazaModel): boolean {
  return billingMode(model) === BILLING_MODE_IMAGE && props.imageRateIndependent === true
}

function requestRate(model: PlazaModel): number {
  if (billingMode(model) === BILLING_MODE_VIDEO && props.videoRateIndependent === true) {
    return Math.max(0, props.videoRateMultiplier ?? 1)
  }
  return usesIndependentImageRate(model) ? (props.imageRateMultiplier ?? 1) : effectiveRate.value
}

function rateForModel(model: PlazaModel): number {
  return billingMode(model) === BILLING_MODE_TOKEN ? effectiveRate.value : requestRate(model)
}

function priceUnit(model: PlazaModel): string {
  if (billingMode(model) === BILLING_MODE_TOKEN) return t('modelPlaza.table.unitPerMillion')
  return billingMode(model) === BILLING_MODE_IMAGE
    ? t('modelPlaza.table.perUnitImage')
    : t('modelPlaza.table.perUnitRequest')
}

function priceRows(model: PlazaModel) {
  const { pricing } = model
  if (!pricing) return []

  const mode = billingMode(model)
  const scale = mode === BILLING_MODE_TOKEN ? PER_MILLION : 1
  const rate = rateForModel(model)
  const row = (kind: string, label: string, price: number | null, key = kind) => ({
    key,
    kind,
    label,
    original: formatScaled(price, scale, MIN_DECIMALS),
    paid: formatScaled(price == null ? null : price * rate, scale, MIN_DECIMALS)
  })
  if (mode === BILLING_MODE_TOKEN) {
    return [
      row('input', t('modelPlaza.table.input'), pricing.input_price),
      row('output', t('modelPlaza.table.output'), pricing.output_price),
      row('cache-read', t('modelPlaza.table.cacheRead'), pricing.cache_read_price)
    ]
  }

  const label = mode === BILLING_MODE_IMAGE ? t('modelPlaza.table.perImage') : t('modelPlaza.table.perRequest')
  const intervals = (pricing.intervals ?? []).filter(interval => interval.per_request_price != null)
  if (!intervals.length) return [row('request', label, pricing.per_request_price)]
  return intervals.map((interval, index) =>
    row('request', interval.tier_label || label, interval.per_request_price, `${index}:${interval.tier_label}`)
  )
}
</script>

<style scoped>
.model-card-grid {
  display: grid;
  align-items: start;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
  gap: 0.875rem;
  width: 100%;
}

.model-card {
  @apply min-w-0 overflow-hidden rounded-xl border border-gray-300 bg-white transition-colors dark:border-dark-500 dark:bg-dark-900;
  overflow-wrap: anywhere;
}

.model-card:hover {
  border-color: color-mix(in srgb, var(--plaza-accent) 60%, #9ca3af);
}

.model-card-head {
  @apply flex min-h-14 items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 dark:border-dark-700;
}

.model-rate {
  @apply max-w-[35%] shrink-0 rounded-md px-2 py-1 font-mono text-xs font-semibold;
}

.price-table {
  @apply w-full table-fixed text-right text-[13px] text-gray-700 dark:text-dark-100;
}

.price-table thead th {
  @apply pb-1 pt-3 text-xs font-medium leading-4 text-gray-600 dark:text-dark-200;
}

.price-table td {
  @apply pl-1 font-mono;
}

.price-row th,
.price-row td {
  @apply py-2 leading-5;
}

.price-row + .price-row {
  @apply border-t border-gray-100 dark:border-dark-700;
}

.paid-price {
  @apply text-[15px] font-bold text-gray-950 dark:text-white;
}

.pricing-unavailable {
  @apply px-5 py-6 text-center text-sm text-gray-600 dark:text-dark-100;
}
</style>
