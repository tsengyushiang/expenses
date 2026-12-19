<script setup>
import { ref } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { useAction } from '@/composables/useAction'
import { createExpense } from '@/services/expenseService'
import ExpenseForm from '@/components/expense/ExpenseForm.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const { uid } = useAuth()
const formRef = ref(null)
const { run, pending, status, error } = useAction((data) => createExpense(uid.value, data))

async function onSubmit(data) {
  if (await run(data)) formRef.value.reset()
}
</script>

<template>
  <div class="rounded-xl bg-white p-4 shadow-sm">
    <ExpenseForm ref="formRef" :saving="pending" @submit="onSubmit">
      <template #status>
        <StatusMessage :status="status" :error="error" />
      </template>
    </ExpenseForm>
  </div>
</template>
