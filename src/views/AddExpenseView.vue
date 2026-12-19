<script setup>
import { ref } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { useAction } from '@/composables/useAction'
import { useFormLayout } from '@/composables/useFormLayout'
import { createExpense } from '@/services/expenseService'
import { track } from '@/services/analytics'
import ExpenseForm from '@/components/expense/ExpenseForm.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const { uid } = useAuth()
const { fields, loaded, error: layoutError } = useFormLayout()

const formRef = ref(null)
const add = useAction((values, pending) => createExpense(uid.value, values, pending))

async function onSubmit(values, pending) {
  if (await add.run(values, pending)) {
    track('expense_add', { pending_split: !!pending })
    formRef.value.reset()
  }
}
</script>

<template>
  <div class="rounded-xl bg-white p-4 shadow-sm">
    <StatusMessage :status="layoutError ? 'error' : null" :error="layoutError" />
    <p v-if="!loaded && !layoutError" class="text-slate-400">…</p>

    <template v-else-if="loaded">
      <ExpenseForm ref="formRef" :fields="fields" :saving="add.pending.value" @submit="onSubmit">
        <template #status>
          <StatusMessage :status="add.status.value" :error="add.error.value" />
        </template>
      </ExpenseForm>
    </template>
  </div>
</template>
