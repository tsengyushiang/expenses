<script setup>
import { useI18n } from 'vue-i18n'
import { formatNTD } from '@/utils/format'
import PieBreakdown from './PieBreakdown.vue'

defineProps({ summary: { type: Object, required: true } })
const { t } = useI18n()
</script>

<template>
  <section class="rounded-xl bg-white p-4 shadow-sm sm:p-6">
    <p class="text-sm text-slate-500">{{ t('message.total') }}</p>
    <p class="text-5xl font-semibold leading-tight text-slate-900">{{ formatNTD(summary.total) }}</p>
    <p class="mt-1 text-sm text-slate-500">{{ t('summary.records', { n: summary.count }) }}</p>

    <div v-for="g in summary.groups" :key="g.id" class="mt-6">
      <h2 class="mb-3 text-sm font-medium text-slate-500">{{ g.label }}</h2>
      <PieBreakdown :group="g" />
    </div>
  </section>
</template>
