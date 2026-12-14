<template>
  <article class="model-card" data-testid="model-price-card">
    <header class="flex items-start gap-3">
      <span class="provider" :style="{ color: model.platform === 'anthropic' ? '#e57d57' : platformAccentColor(model.platform) }">
        <PlatformIcon :platform="model.platform as GroupPlatform" size="lg" class="!h-7 !w-7" aria-hidden="true" />
      </span>
      <div class="min-w-0 flex-1">
        <h3 class="model-id">{{ model.name }}</h3>
        <p class="provider-name">{{ provider }}</p>
      </div>
      <button
        type="button"
        class="copy-button"
        :title="t('modelPlaza.table.copyModelId', { model: model.name })"
        :aria-label="t('modelPlaza.table.copyModelId', { model: model.name })"
        @click="copyToClipboard(model.name)"
      >
        <Icon name="copy" size="md" aria-hidden="true" />
      </button>
    </header>

    <p v-if="description" class="model-description">{{ description }}</p>
    <p v-if="tags.length" class="mt-1 text-xs leading-5">
      {{ t('modelPlaza.card.tags') }} <span class="ml-1">{{ tags.join(' · ') }}</span>
    </p>

    <div class="mt-auto pt-3">
      <div v-if="model.pricing" class="price-summary" role="group" :aria-label="priceUnit">
        <p class="billing-label">{{ billingLabel }}</p>
        <div class="price-items" :class="{ 'long-prices': rows.some(row => row.summary.length > 8) }">
          <div v-for="row in rows" :key="row.key" class="price-item" :data-price-kind="row.kind">
            <div>{{ row.label }}</div>
            <div class="price-value">
              <strong class="summary-price">{{ row.summary }}</strong>
              <span v-if="row.summary !== '-'">{{ suffix }}</span>
            </div>
          </div>
        </div>
      </div>
      <p v-else class="pricing-unavailable">{{ t('modelPlaza.detail.noPricing') }}</p>

      <div class="model-routing">
        <span v-if="groupName" :title="groupName">
          {{ t('modelPlaza.card.group') }} <b class="truncate">{{ groupName }}</b>
        </span>
        <span :title="endpoints.join(', ')">
          {{ t('modelPlaza.card.endpoints') }}
          <b class="truncate">{{ endpoints[0] || '—' }}</b>
          <span v-if="endpoints.length > 1">+{{ endpoints.length - 1 }}</span>
        </span>
      </div>
      <footer class="card-footer-row">
        <div class="min-w-0 flex-1" :title="statusHint">
          <div class="flex items-center justify-between gap-1">
            <span class="status-label">{{ t('modelPlaza.card.status') }}</span>
            <strong>{{ stats?.successRate ?? '—' }}</strong>
          </div>
          <div class="health-bar" role="img" :aria-label="statusHint">
            <span v-for="i in 24" :key="i" :data-state="stats?.buckets[i - 1] ?? 'unknown'" />
          </div>
        </div>
        <div :title="t('modelPlaza.card.latencyHint')">
          {{ t('modelPlaza.card.latency') }}
          <strong>{{ stats?.latency ?? '—' }}</strong>
        </div>
        <div v-if="stats?.throughput !== null" :title="t('modelPlaza.card.throughputHint')">
          {{ t('modelPlaza.card.throughput') }}
          <strong>{{ stats?.throughput ?? '—' }}</strong>
        </div>
        <button
          type="button"
          class="details-toggle"
          :aria-expanded="expanded"
          :aria-controls="panelId"
          @click="expanded = !expanded"
        >
          {{ t('modelPlaza.card.details') }}
          <span class="sr-only">{{ model.name }}</span>
          <Icon name="chevronRight" size="sm" :class="{ 'rotate-90': expanded }" aria-hidden="true" />
        </button>
      </footer>
    </div>

    <div :id="panelId" :hidden="!expanded">
      <div v-if="expanded" class="card-details">
        <p v-if="groupName">{{ t('modelPlaza.card.group') }} · {{ groupName }}</p>
        <p v-if="endpoints.length">{{ t('modelPlaza.card.endpoints') }} · {{ endpoints.join(', ') }}</p>
        <template v-if="model.pricing">
          <div class="flex items-center justify-between gap-2 font-medium">
            {{ t('modelPlaza.table.details') }}
            <span>{{ t('modelPlaza.table.rate') }} <b class="model-rate">{{ displayRate }}x</b></span>
          </div>
          <table class="price-table" :aria-label="model.name">
            <thead>
              <tr>
                <th scope="col" class="text-left">{{ priceUnit }}</th>
                <th scope="col">{{ t('modelPlaza.table.originalPrice') }}</th>
                <th scope="col">{{ t('modelPlaza.table.paidPrice') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.key" class="price-row" :data-price-kind="row.kind">
                <th scope="row" class="text-left">{{ row.label }}</th>
                <td class="base-price">{{ row.original }}</td>
                <td class="paid-price">{{ row.paid }}</td>
              </tr>
            </tbody>
          </table>
          <div v-if="efforts.length" class="flex flex-wrap gap-1.5">
            <span
              v-for="[effort, multiplier] in efforts"
              :key="effort"
              class="badge bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
              :title="t('modelPlaza.table.reasoningMultiplierHint', { effort, multiplier })"
              :data-reasoning-effort="effort"
            >
              {{ t('modelPlaza.table.reasoningMultiplierBadge', { effort, multiplier }) }}
            </span>
          </div>
          <PlazaTokenPricingDetails
            v-if="mode === BILLING_MODE_TOKEN"
            :model="model"
            :pricing="model.pricing"
            :rate="rate"
            :peak-window="peakWindow"
            :peak-rate-multiplier="peakRateMultiplier"
          />
        </template>
        <p v-else>{{ t('modelPlaza.detail.noPricing') }}</p>
        <p class="text-gray-600 dark:text-dark-300">{{ statusHint }}</p>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import Icon from '@/components/icons/Icon.vue'
import { useClipboard } from '@/composables/useClipboard'
import { formatScaled } from '@/utils/pricing'
import { platformAccentColor, platformLabel } from '@/utils/platformColors'
import { BILLING_MODE_TOKEN, BILLING_MODE_IMAGE, BILLING_MODE_VIDEO, REASONING_EFFORT_LEVELS } from '@/constants/channel'
import type { GroupPlatform } from '@/types'
import type { PlazaModel } from '@/api/modelPlaza'
import type { PlazaMonitorStats } from './usePlazaMonitor'
import PlazaTokenPricingDetails from './PlazaTokenPricingDetails.vue'

const props = defineProps<{
  model: PlazaModel
  groupName?: string
  stats?: PlazaMonitorStats
  rate: number
  peakWindow?: string
  peakRateMultiplier?: number | null
}>()

const { t } = useI18n()
const { copyToClipboard } = useClipboard()
const expanded = ref(false)
const panelId = useId()
const provider = computed(() => platformLabel(props.model.platform))
const metadata = computed(() => props.model.metadata)
const endpoints = computed(() => metadata.value?.supported_endpoints ?? [])
const mode = computed(() => props.model.pricing?.billing_mode || BILLING_MODE_TOKEN)
const displayRate = computed(() => Math.round(props.rate * 1000) / 1000)
const statusHint = computed(() => props.stats && (props.stats.successRate !== '—' || props.stats.buckets.some(state => state !== 'unknown'))
  ? t('modelPlaza.card.statusHint')
  : t('modelPlaza.card.noMetrics'))

function tokenCount(value: number) {
  if (value >= 1_000_000 && value % 10_000 === 0) return `${value / 1_000_000}M`
  if (value >= 1000 && value % 1000 === 0) return `${value / 1000}K`
  return String(value)
}

const description = computed(() => {
  const meta = metadata.value
  const limits = []
  if (meta?.context_window) limits.push(t('modelPlaza.card.context', { n: tokenCount(meta.context_window) }))
  else if (meta?.max_input_tokens) limits.push(t('modelPlaza.card.inputLimit', { n: tokenCount(meta.max_input_tokens) }))
  if (meta?.max_output_tokens) limits.push(t('modelPlaza.card.outputLimit', { n: tokenCount(meta.max_output_tokens) }))
  if (limits.length) {
    return t('modelPlaza.card.description', { provider: provider.value, limits: limits.join(t('modelPlaza.card.separator')) })
  }
  if (mode.value === BILLING_MODE_IMAGE) return t('modelPlaza.card.imageDescription')
  if (mode.value === BILLING_MODE_VIDEO) return t('modelPlaza.card.videoDescription')
  if (props.model.pricing && mode.value === BILLING_MODE_TOKEN) return t('modelPlaza.card.tokenDescription')
  return ''
})

const tags = computed(() => {
  const meta = metadata.value
  const limit = meta?.context_window ?? meta?.max_input_tokens
  const labels = []
  if (limit) labels.push(tokenCount(limit))
  if (meta?.supports_reasoning) labels.push(t('modelPlaza.card.reasoning'))
  if (meta?.supports_vision) labels.push(t('modelPlaza.card.vision'))
  if (meta?.supports_function_calling) labels.push(t('modelPlaza.card.tools'))
  return labels
})

const efforts = computed(() => {
  const multipliers = props.model.pricing?.reasoning_effort_multipliers
  return REASONING_EFFORT_LEVELS.flatMap(effort => {
    const multiplier = multipliers?.[effort]
    return typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier > 0
      ? [[effort, multiplier] as const] : []
  })
})

const billingLabel = computed(() => {
  if (mode.value !== BILLING_MODE_TOKEN) {
    return mode.value === BILLING_MODE_IMAGE ? t('modelPlaza.table.perImage') : t('modelPlaza.table.perRequest')
  }
  const dynamic = props.model.time_pricing?.periods.length || props.model.pricing?.intervals?.length ||
    efforts.value.some(([, multiplier]) => multiplier !== 1) || (props.peakWindow && props.peakRateMultiplier != null && props.peakRateMultiplier !== 1)
  return dynamic ? t('modelPlaza.card.dynamic') : t('modelPlaza.card.tokenBilling')
})
const suffix = computed(() => {
  if (mode.value === BILLING_MODE_TOKEN) return '/ 1M'
  return mode.value === BILLING_MODE_IMAGE ? t('modelPlaza.card.imageUnit') : t('modelPlaza.card.requestUnit')
})
const priceUnit = computed(() => {
  if (mode.value === BILLING_MODE_TOKEN) return t('modelPlaza.table.unitPerMillion')
  return mode.value === BILLING_MODE_IMAGE ? t('modelPlaza.table.perUnitImage') : t('modelPlaza.table.perUnitRequest')
})

// One set of prices drives the compact summary and the base/paid breakdown.
const rows = computed(() => {
  const { pricing } = props.model
  if (!pricing) return []
  const scale = mode.value === BILLING_MODE_TOKEN ? 1_000_000 : 1
  const row = (kind: string, label: string, price: number | null, key = kind) => {
    const paid = price == null ? null : price * props.rate
    return {
      key, kind, label,
      original: formatScaled(price, scale, 2),
      paid: formatScaled(paid, scale, 2),
      summary: formatScaled(paid, scale)
    }
  }
  if (mode.value === BILLING_MODE_TOKEN) {
    return [
      row('input', t('modelPlaza.table.input'), pricing.input_price),
      row('output', t('modelPlaza.table.output'), pricing.output_price),
      row('cache-read', t('modelPlaza.table.cacheRead'), pricing.cache_read_price)
    ]
  }

  const label = mode.value === BILLING_MODE_IMAGE ? t('modelPlaza.table.perImage') : t('modelPlaza.table.perRequest')
  const intervals = (pricing.intervals ?? []).filter(interval => interval.per_request_price != null)
  if (!intervals.length) return [row('request', label, pricing.per_request_price)]
  return intervals.map((interval, index) =>
    row('request', interval.tier_label || label, interval.per_request_price, `${index}:${interval.tier_label}`)
  )
})
</script>

<style scoped>
.model-card {
  @apply flex min-w-0 flex-col rounded-xl border border-hairline bg-canvas p-4 text-[13px] leading-5 text-gray-600 transition-colors hover:border-hairline-strong dark:border-dark-600 dark:bg-dark-800 dark:text-dark-200 dark:hover:border-dark-500;
  overflow-wrap: anywhere;
  container-type: inline-size;
}

.provider {
  @apply flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-soft dark:bg-dark-700/50;
}

.model-card header .model-id {
  @apply text-[15px] leading-5 tracking-tight text-ink dark:text-on-dark;
  font-family: ui-monospace, 'SFMono-Regular', Menlo, Consolas, 'Liberation Mono', monospace;
  font-weight: 600;
}

.provider-name, .model-description, .model-routing {
  font-family: 'Noto Serif SC', 'Songti SC', 'Noto Serif CJK SC', Georgia, serif;
}

.provider-name {
  @apply mt-1 leading-4;
}

.copy-button {
  @apply -mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-800 hover:bg-surface-card dark:text-on-dark dark:hover:bg-dark-700;
}

.model-description {
  @apply mt-3;
  text-wrap: pretty;
}

.billing-label {
  @apply text-xs font-medium leading-5;
  color: #995706;
}

.dark .billing-label {
  color: #ffb448;
}

.price-items {
  @apply mt-1.5 grid grid-cols-3 gap-x-2 gap-y-3 text-xs;
}

.price-item:only-child {
  grid-column: 1 / -1;
}

.long-prices {
  @apply grid-cols-1 gap-y-1;
}

.long-prices .price-item {
  @apply flex items-baseline justify-between gap-2;
}

.long-prices .price-value {
  @apply mt-0 shrink-0;
}

.price-value {
  @apply mt-1 flex flex-wrap items-baseline gap-x-1 font-mono leading-5;
}

.summary-price {
  @apply text-[15px] font-bold tracking-tight text-ink dark:text-on-dark;
}

.model-routing {
  @apply mt-3 flex justify-between gap-3 text-xs leading-5;
}

.model-routing > span {
  @apply flex min-w-0 items-baseline gap-1.5 whitespace-nowrap;
  max-width: 55%;
}

.model-routing b {
  @apply font-medium text-ink dark:text-on-dark;
}

.card-footer-row {
  @apply mt-3 flex items-center justify-between gap-3 border-t border-hairline pt-2.5 text-[11px] leading-4 dark:border-dark-600;
}

.card-footer-row strong {
  @apply block font-mono text-xs font-semibold leading-4 text-ink dark:text-on-dark;
}

.card-footer-row > div:first-child {
  max-width: 36%;
}

.card-footer-row > div:first-child strong {
  @apply whitespace-nowrap text-[11px] text-gray-600 dark:text-dark-200;
}

.card-footer-row > div:not(:first-child) strong {
  @apply mt-1;
}

.health-bar {
  @apply mb-0.5 mt-1.5 flex h-3 gap-px;
}

.health-bar span {
  @apply flex-1 rounded-full;
  background: rgb(var(--ui-hairline-strong));
}

:where(.dark) .health-bar span { background: rgb(var(--ui-dark-500)); }
.health-bar span[data-state='healthy'] { background: #00b789; }
.health-bar span[data-state='degraded'] { background: #efa73c; }
.health-bar span[data-state='down'] { background: #f43d4c; }

.details-toggle {
  @apply inline-flex min-h-9 shrink-0 items-center gap-1 rounded-sm text-xs font-medium text-ink hover:text-primary-700 dark:text-on-dark dark:hover:text-primary-300;
}

.card-details {
  @apply mt-3 space-y-3 border-t border-hairline pt-3 text-xs text-gray-700 dark:border-dark-600 dark:text-dark-100;
}

.price-table {
  @apply w-full text-right;
}

.price-table :is(th, td) {
  @apply py-1 font-normal;
}

.price-table td {
  @apply pl-1 tabular-nums;
  white-space: nowrap;
}

@container (max-width: 300px) {
  .price-table td {
    font-size: 11px;
  }
}

.price-row {
  @apply border-t border-hairline dark:border-dark-600;
}

.price-table .paid-price {
  @apply font-semibold text-ink dark:text-on-dark;
}

@container (max-width: 285px) {
  .card-footer-row {
    gap: 0.5rem;
  }

  .status-label:lang(en) {
    @apply sr-only;
  }
}
</style>
