import { ref } from 'vue'
import { getAllExpenses } from '@/services/expenseService'
import { useAuth } from './useAuth'

// The whole history, loaded once (a snapshot, not a live listener). Used for searching.
export function useAllExpenses() {
  const { uid } = useAuth()
  const items = ref([])
  const loading = ref(true)
  const error = ref('')

  getAllExpenses(uid.value)
    .then((list) => (items.value = list))
    .catch((e) => {
      console.error(e)
      error.value = e.code || e.message
    })
    .finally(() => (loading.value = false))

  return { items, loading, error }
}
