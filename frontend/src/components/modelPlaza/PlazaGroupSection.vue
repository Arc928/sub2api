<template>
  <section
    class="min-w-0"
    :aria-labelledby="`plaza-group-${group.id}`"
  >
    <header class="mb-4 space-y-2">
      <div class="flex flex-wrap items-center gap-2">
        <h2 :id="`plaza-group-${group.id}`" class="flex min-w-0 items-center gap-2 text-2xl">
          <PlatformIcon :platform="group.platform as GroupPlatform" class="shrink-0" size="lg" aria-hidden="true" />
          <span class="[overflow-wrap:anywhere]">{{ group.name }}</span>
        </h2>
        <span class="text-xs text-gray-600 dark:text-dark-100">
          {{ t('modelPlaza.detail.modelCount', { count: group.models.length }) }}
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="badge badge-gray">{{ platformLabel(group.platform) }}</span>
          <span class="badge badge-primary tabular-nums">
            <span v-if="hasCustomRate" class="mr-1 text-gray-600 line-through dark:text-dark-100">{{ group.rate_multiplier }}x</span>
            {{ effectiveRate }}x
          </span>
        </span>
        <span v-if="group.is_exclusive" class="badge badge-gray gap-1">
          <Icon name="shield" size="xs" class="h-3 w-3" />
          {{ t('modelPlaza.badges.exclusive') }}
        </span>
        <span v-if="group.subscription_type === 'subscription'" class="badge badge-gray">
          {{ t('modelPlaza.badges.subscription') }}
        </span>
      </div>
      <p v-if="group.description" class="max-w-3xl text-sm leading-6 text-gray-600 [overflow-wrap:anywhere] dark:text-dark-100">
        {{ group.description }}
      </p>
      <p v-if="peakNote" class="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
        <Icon name="clock" size="xs" class="shrink-0" />
        {{ peakNote }}
      </p>
      <p v-if="longContextNote" class="flex items-start gap-1 text-xs leading-5 text-gray-600 dark:text-dark-100">
        <Icon name="infoCircle" size="xs" class="mt-0.5 shrink-0" />
        {{ longContextNote }}
      </p>
    </header>

    <div>
      <PlazaModelPricingTable
        v-if="group.models.length > 0"
        :models="group.models"
        :group-id="group.id"
        :group-name="group.name"
        :monitor-stats="monitorStats"
        :rate-multiplier="group.rate_multiplier"
        :user-rate-multiplier="group.user_rate_multiplier ?? null"
        :image-rate-independent="group.image_rate_independent"
        :image-rate-multiplier="group.image_rate_multiplier"
        :video-rate-independent="group.video_rate_independent"
        :video-rate-multiplier="group.video_rate_multiplier"
        :peak-window="peakWindow"
        :peak-rate-multiplier="group.peak_rate_multiplier"
      />
      <p v-else class="rounded-lg bg-surface-soft px-5 py-4 text-center text-sm text-gray-600 dark:bg-dark-900 dark:text-dark-200">
        {{ t('modelPlaza.detail.noModels') }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Icon from '@/components/icons/Icon.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import PlazaModelPricingTable from './PlazaModelPricingTable.vue'
import type { usePlazaMonitor } from './usePlazaMonitor'
import type { ModelPlazaGroup } from '@/api/modelPlaza'
import type { GroupPlatform } from '@/types'
import { hasPeakRate, formatPeakRateWindow, serverTimezoneLabel } from '@/utils/peak-rate'
import { platformLabel } from '@/utils/platformColors'
import { useAppStore } from '@/stores/app'

const props = defineProps<{
  group: ModelPlazaGroup
  monitorStats?: ReturnType<typeof usePlazaMonitor>
}>()

const { t } = useI18n()
const appStore = useAppStore()

const effectiveRate = computed(() => props.group.user_rate_multiplier ?? props.group.rate_multiplier)
const hasCustomRate = computed(
  () => props.group.user_rate_multiplier != null && props.group.user_rate_multiplier !== props.group.rate_multiplier
)

/** 高峰窗口描述(含倍率与服务器时区标注);分组未启用高峰为空串。 */
const peakWindow = computed(() => {
  if (props.group.subscription_type !== 'subscription' || !hasPeakRate(props.group)) return ''
  return formatPeakRateWindow(
    props.group,
    serverTimezoneLabel(appStore.cachedPublicSettings?.server_utc_offset)
  )
})

const peakNote = computed(() => {
  if (!peakWindow.value) return ''
  return t('modelPlaza.detail.peakNote', { window: peakWindow.value })
})

/**
 * 分组关闭了长上下文阶梯、但组内有模型官方带阶梯时提示:实付列只展示基础档,
 * 官方阶梯仅供参考。字段缺失(旧后端)不提示。
 */
const longContextNote = computed(() => {
  if (props.group.long_context_pricing_enabled !== false) return ''
  const hasOfficialLadder = props.group.models.some(
    (m) => (m.official_pricing?.intervals?.length ?? 0) > 1
  )
  return hasOfficialLadder ? t('modelPlaza.detail.longContextDisabledNote') : ''
})
</script>
