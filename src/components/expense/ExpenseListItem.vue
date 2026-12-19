<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatNTD } from '@/utils/format'
import { summarize } from '@/utils/fields'
import { useSplits } from '@/composables/useSplits'

const props = defineProps({
  expense: { type: Object, required: true },
  fields: { type: Array, required: true },
  dotColor: { type: String, default: null }, // matches the record's slice in the pie chart
  showDot: { type: Boolean, default: true },
  linkQuery: { type: Object, default: () => ({}) }, // extra query on the detail link (e.g. where we came from)
})
const { t } = useI18n()

const { sums } = useSplits()
const deducted = computed(() => sums.value.get(props.expense.id) || 0)
const summary = computed(() => summarize(props.fields, props.expense, t))
</script>

<template>
  <router-link
    :to="{ name: 'record-detail', params: { id: expense.id }, query: linkQuery }"
    class="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 shadow-sm transition hover:shadow"
  >
    <span class="flex min-w-0 items-start gap-2.5">
      <span
        v-if="showDot"
        class="mt-1.5 h-3 w-3 shrink-0 rounded-sm"
        :class="dotColor ? '' : 'border border-slate-300'"
        :style="dotColor ? { background: dotColor } : null"
        aria-hidden="true"
      />
      <span class="min-w-0">
        {{ summary.title }}
        <span v-if="summary.subtitle" class="block truncate text-xs text-slate-400">{{ summary.subtitle }}</span>
      </span>
    </span>
    <span class="shrink-0 text-right">
      <span class="block font-semibold tabular-nums">{{ formatNTD(expense.amount - deducted) }}</span>
      <span v-if="deducted" class="block text-xs tabular-nums text-slate-400">
        {{ t('split.original', { amount: formatNTD(expense.amount), deducted: formatNTD(deducted) }) }}
      </span>
      <span v-if="expense.splitPending" class="mt-0.5 inline-block rounded bg-amber-100 px-1.5 text-xs text-amber-700">{{ t('split.label') }}</span>
    </span>
  </router-link>
</template>
