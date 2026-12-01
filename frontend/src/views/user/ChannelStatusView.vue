<template>
  <ChannelStatusV1View v-if="isV1" />
  <ChannelStatusV2View v-else-if="hasDetailedViewQuery" />
  <ChannelStatusOverview v-else />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { isChannelMonitorV1Mode } from '@/utils/featureFlags'
import ChannelStatusOverview from './ChannelStatusOverview.vue'
import ChannelStatusV1View from './ChannelStatusV1View.vue'
import ChannelStatusV2View from './ChannelStatusV2View.vue'

const isV1 = computed(() => isChannelMonitorV1Mode())
const route = useRoute()
const hasDetailedViewQuery = computed(() =>
  ['trend_view', 'group_by', 'health_mode', 'platform', 'group', 'model', 'tab'].some((key) => route.query[key])
)
</script>
