<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuth } from '@/composables/useAuth'
import { useAction } from '@/composables/useAction'
import { useFormLayout } from '@/composables/useFormLayout'
import { useMonthlyExpenses } from '@/composables/useMonthlyExpenses'
import { deleteExpense } from '@/services/expenseService'
import { currentMonth, isMonth, shiftMonth } from '@/utils/month'
import { summarizeMonth } from '@/utils/summary'
import ExpenseListItem from '@/components/expense/ExpenseListItem.vue'
import MonthSummary from '@/components/expense/MonthSummary.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { uid } = useAuth()
const { fields } = useFormLayout()

// The month lives in the URL (?m=2026-11) so it survives reloads and coming back from a record.
const month = computed(() => (isMonth(route.query.m) ? route.query.m : currentMonth()))
const setMonth = (m) => isMonth(m) && router.replace({ query: { m } })

const { items, loading, error } = useMonthlyExpenses(month)
const summary = computed(() => summarizeMonth(items.value, fields.value, t))

const deletingId = ref(null)
const remove = useAction((id) => deleteExpense(uid.value, id))

async function onDelete(expense) {
  if (!confirm(t('message.confirmDelete'))) return
  deletingId.value = expense.id
  await remove.run(expense.id)
  deletingId.value = null
}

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
      class="min-w-0 text-center"
      @change="setMonth($event.target.value)"
    />
    <button type="button" :class="navBtn" :aria-label="t('month.next')" @click="setMonth(shiftMonth(month, 1))">›</button>
  </div>

  <StatusMessage class="mt-3 block" :status="error ? 'error' : null" :error="error" />
  <StatusMessage class="mt-3 block" :status="remove.status.value === 'error' ? 'error' : null" :error="remove.error.value" />

  <div class="mt-4 grid gap-4 transition-opacity" :class="loading ? 'opacity-60' : ''">
    <MonthSummary v-if="items.length" :summary="summary" />
    <p v-else-if="!loading" class="text-center text-sm text-slate-400">{{ t('message.empty') }}</p>

    <div class="grid gap-2">
      <ExpenseListItem
        v-for="e in items"
        :key="e.id"
        :expense="e"
        :fields="fields"
        :deleting="deletingId === e.id"
        @delete="onDelete"
      />
    </div>
  </div>
</template>
