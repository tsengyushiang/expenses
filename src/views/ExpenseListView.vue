<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuth } from '@/composables/useAuth'
import { useAction } from '@/composables/useAction'
import { useExpenses } from '@/composables/useExpenses'
import { useFormLayout } from '@/composables/useFormLayout'
import { deleteExpense } from '@/services/expenseService'
import { formatNTD } from '@/utils/format'
import ExpenseListItem from '@/components/expense/ExpenseListItem.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const { t } = useI18n()
const { uid } = useAuth()
const { items, loaded, error, total } = useExpenses()
const { fields } = useFormLayout()

const deletingId = ref(null)
const remove = useAction((id) => deleteExpense(uid.value, id))

async function onDelete(expense) {
  if (!confirm(t('message.confirmDelete'))) return
  deletingId.value = expense.id
  await remove.run(expense.id)
  deletingId.value = null
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h1 class="font-semibold">{{ t('nav.records') }}</h1>
    <span class="text-sm">
      {{ t('message.total') }}: <span class="font-semibold tabular-nums">{{ formatNTD(total) }}</span>
    </span>
  </div>
  <StatusMessage class="mt-3 block" :status="error ? 'error' : null" :error="error" />
  <StatusMessage class="mt-3 block" :status="remove.status.value === 'error' ? 'error' : null" :error="remove.error.value" />
  <p v-if="loaded && !items.length" class="mt-3 text-sm text-slate-400">{{ t('message.empty') }}</p>
  <div class="mt-3 grid gap-2">
    <ExpenseListItem
      v-for="e in items"
      :key="e.id"
      :expense="e"
      :fields="fields"
      :deleting="deletingId === e.id"
      @delete="onDelete"
    />
  </div>
</template>
