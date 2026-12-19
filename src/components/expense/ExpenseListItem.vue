<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatNTD } from '@/utils/format'
import { summarize } from '@/utils/fields'

const props = defineProps({
  expense: { type: Object, required: true },
  fields: { type: Array, required: true },
  dotColor: { type: String, default: null }, // matches the record's slice in the pie chart
  showDot: { type: Boolean, default: true },
  linkQuery: { type: Object, default: () => ({}) }, // extra query on the detail link (e.g. where we came from)
})
const { t } = useI18n()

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
    <span class="font-semibold tabular-nums">{{ formatNTD(expense.amount) }}</span>
  </router-link>
</template>
