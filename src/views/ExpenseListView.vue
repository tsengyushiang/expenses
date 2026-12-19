<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useFormLayout } from '@/composables/useFormLayout'
import { useMonthlyExpenses } from '@/composables/useMonthlyExpenses'
import { currentMonth, isMonth, shiftMonth } from '@/utils/month'
import { fieldValue } from '@/utils/fields'
import { buildSlices, sliceColors } from '@/utils/pie'
import { summarizeMonth } from '@/utils/summary'
import { useSplits } from '@/composables/useSplits'
import ExpenseListItem from '@/components/expense/ExpenseListItem.vue'
import { formatNTD } from '@/utils/format'
import SummaryDialog from '@/components/expense/SummaryDialog.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { fields } = useFormLayout()

// The month lives in the URL (?m=2026-11) so it survives reloads and coming back from a record.
const month = computed(() => (isMonth(route.query.m) ? route.query.m : currentMonth()))
const setMonth = (m) => isMonth(m) && router.replace({ query: { m } })
const isCurrentMonth = computed(() => month.value === currentMonth())

const { items, loading, error } = useMonthlyExpenses(month)
const { sums } = useSplits()
const summary = computed(() => summarizeMonth(items.value, fields.value, t, sums.value))

// Each row carries the colour of its slice in the first pie (the first dropdown field, usually the category).
const colorField = computed(() => fields.value.find((f) => f.type === 'dropdown'))
const colors = computed(() => {
  const group = summary.value.groups.find((g) => g.id === colorField.value?.id)
  return group ? sliceColors(buildSlices(group.rows, '').slices) : new Map()
})
const dotColor = (expense) => (colorField.value ? colors.value.get(fieldValue(expense, colorField.value.id)) ?? null : null)

const navBtn =
  'flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
</script>

<template>
  <div class="flex items-center justify-center gap-2">
    <button type="button" :class="navBtn" :aria-label="t('month.prev')" @click="setMonth(shiftMonth(month, -1))">‹</button>
    <input
      type="month"
      :value="month"
      :aria-label="t('month.pick')"
      class="min-w-0 px-1 text-center"
      @change="setMonth($event.target.value)"
    />
    <button type="button" :class="navBtn" :aria-label="t('month.next')" @click="setMonth(shiftMonth(month, 1))">›</button>
    <button
      type="button"
      class="h-10 shrink-0 cursor-pointer rounded-md border border-slate-300 bg-white px-3 text-sm text-blue-600 hover:bg-slate-50 disabled:cursor-default disabled:text-slate-300 disabled:hover:bg-white"
      :disabled="isCurrentMonth"
      @click="setMonth(currentMonth())"
    >
      {{ t('month.current') }}
    </button>
  </div>

  <StatusMessage class="mt-3 block" :status="error ? 'error' : null" :error="error" />

  <div class="mt-4 grid gap-4 transition-opacity" :class="loading ? 'opacity-60' : ''">
    <div v-if="items.length" class="flex items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm">
      <div class="min-w-0">
        <p class="text-sm text-slate-500">{{ t('message.total') }} · {{ t('summary.records', { n: summary.count }) }}</p>
        <p class="truncate text-3xl font-semibold leading-tight text-slate-900">{{ formatNTD(summary.total) }}</p>
      </div>
      <SummaryDialog :summary="summary" />
    </div>
    <p v-else-if="!loading" class="text-center text-sm text-slate-400">{{ t('message.empty') }}</p>

    <div class="grid gap-2">
      <ExpenseListItem
        v-for="e in items"
        :key="e.id"
        :expense="e"
        :fields="fields"
        :dot-color="dotColor(e)"
      />
    </div>
  </div>
</template>
