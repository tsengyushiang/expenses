import { ref } from 'vue'
import { getAllExpenses } from '@/services/expenseService'
import { useAuth } from './useAuth'

// The whole history as a snapshot (not a live listener), used for searching. Nothing is read until
// `load()` is called, so merely opening the page costs no reads; the service caches the result.
export function useAllExpenses() {
  const { uid } = useAuth()
  const items = ref([])
  const loading = ref(false)
  const error = ref('')
  let latest = 0

  async function load() {
    const mine = ++latest
    loading.value = true
    error.value = ''
    try {
      const list = await getAllExpenses(uid.value)
      if (mine === latest) items.value = list
    } catch (e) {
      console.error(e)
      if (mine === latest) error.value = e.code || e.message
    } finally {
      if (mine === latest) loading.value = false
    }
  }

  return { items, loading, error, load }
}
