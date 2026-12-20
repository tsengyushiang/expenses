<script setup>
import { computed, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuth } from '@/composables/useAuth'
import { useAction } from '@/composables/useAction'
import { useFormLayout } from '@/composables/useFormLayout'
import { deleteExpense, getExpense, updateExpense } from '@/services/expenseService'
import { formatDateTime, formatNTD } from '@/utils/format'
import { useSplits } from '@/composables/useSplits'
import { track } from '@/services/analytics'
import { displayValue, resolveText } from '@/utils/fields'
import ExpenseForm from '@/components/expense/ExpenseForm.vue'
import SplitControls from '@/components/expense/SplitControls.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const props = defineProps({ id: { type: String, required: true } })
const { t } = useI18n()
const { uid } = useAuth()
const route = useRoute()
const router = useRouter()
const { fields, loaded: layoutLoaded } = useFormLayout()

const { sums } = useSplits()
const deducted = computed(() => sums.value.get(props.id) || 0)

const expense = ref(null)
const missing = ref(false)
// Back goes to the search we came from, otherwise to the month the record belongs to.
const backTo = computed(() => {
  if (route.query.from === 'split') return { name: 'split' }
  if (route.query.from === 'search') {
    const query = {}
    for (const k of ['q', 'start', 'end']) if (typeof route.query[k] === 'string' && route.query[k]) query[k] = route.query[k]
    return { name: 'records', query }
  }
  return { name: 'records', query: expense.value?.date ? { m: expense.value.date.slice(0, 7) } : {} }
})
const editing = ref(false)

const save = useAction((values, pending) => updateExpense(uid.value, props.id, values, pending))
const remove = useAction(() => deleteExpense(uid.value, props.id))
const load = useAction(async () => {
  expense.value = await getExpense(uid.value, props.id)
  missing.value = !expense.value
})

onMounted(load.run)

const refresh = async () => (expense.value = await getExpense(uid.value, props.id))

async function onSave(values, pending) {
  if (await save.run(values, pending)) {
    track('expense_edit')
    expense.value = await getExpense(uid.value, props.id)
    editing.value = false
  }
}

// Back is the previous page, like the browser's back button, so the list comes back as it was left.
// Opened directly (no previous page in the app), it goes to backTo instead.
function goBack() {
  if (router.options.history.state.back) router.back()
  else router.replace(backTo.value)
}

async function onDelete() {
  if (!confirm(t('message.confirmDelete'))) return
  if (await remove.run()) {
    track('expense_delete')
    router.replace(backTo.value)
  }
}
</script>

<template>
  <button type="button" class="cursor-pointer text-sm text-blue-600 hover:underline" @click="goBack">
    ← {{ t('action.back') }}
  </button>
  <StatusMessage class="mt-3 block" :status="load.status.value === 'error' ? 'error' : null" :error="load.error.value" />
  <p v-if="missing" class="mt-3 text-sm text-slate-400">{{ t('message.notFound') }}</p>

  <div v-else-if="expense && layoutLoaded" class="mt-3 rounded-xl bg-white p-4 shadow-sm">
    <ExpenseForm
      v-if="editing"
      :fields="fields"
      :record="expense"
      :saving="save.pending.value"
      cancellable
      @submit="onSave"
      @cancel="editing = false"
    >
      <template #status><StatusMessage :status="save.status.value" :error="save.error.value" /></template>
    </ExpenseForm>
    <template v-else>
      <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 sm:gap-x-8">
        <template v-for="f in fields" :key="f.id">
          <dt class="text-slate-400">{{ resolveText(f, t) }}</dt>
          <dd class="whitespace-pre-wrap" :class="f.id === 'amount' ? 'font-semibold tabular-nums' : ''">
            <template v-if="f.id === 'amount' && deducted">
              {{ formatNTD(expense.amount - deducted) }}
              <span class="block text-xs font-normal text-slate-400">
                {{ t('split.original', { amount: formatNTD(expense.amount), deducted: formatNTD(deducted) }) }}
              </span>
            </template>
            <template v-else>{{ displayValue(f, expense, t) || '—' }}</template>
          </dd>
        </template>
        <dt class="text-slate-400">{{ t('field.createdAt') }}</dt>
        <dd>{{ expense.createdAt ? formatDateTime(expense.createdAt.toDate()) : '—' }}</dd>
      </dl>
      <div class="mt-4 border-t border-slate-100 pt-4">
        <SplitControls :expense="expense" @changed="refresh" />
      </div>
      <div class="mt-4 flex items-center gap-2">
        <BaseButton @click="editing = true">{{ t('action.edit') }}</BaseButton>
        <BaseButton variant="danger" :disabled="remove.pending.value" @click="onDelete">{{ t('action.delete') }}</BaseButton>
        <StatusMessage :status="remove.status.value === 'error' ? 'error' : null" :error="remove.error.value" />
      </div>
    </template>
  </div>
</template>
