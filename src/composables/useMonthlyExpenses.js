import { ref, watch, onUnmounted } from 'vue'
import { subscribeExpensesByMonth } from '@/services/expenseService'
import { useAuth } from './useAuth'

// Live expenses for one month. Switching month keeps showing the previous month's items
// (with `loading` true) until the new ones arrive, so the page doesn't flash empty.
// A falsy month (while searching) closes the listener, so nothing is read.
export function useMonthlyExpenses(month) {
  const { uid } = useAuth()
  const items = ref([])
  const loading = ref(true)
  const error = ref('')
  let stop = () => {}

  watch(
    month,
    (m) => {
      stop()
      stop = () => {}
      if (!m) {
        items.value = []
        loading.value = false
        return
      }
      loading.value = true
      stop = subscribeExpensesByMonth(
        uid.value,
        m,
        (list) => {
          items.value = list
          error.value = ''
          loading.value = false
        },
        (e) => {
          console.error(e)
          error.value = e.code || e.message
          loading.value = false
        },
      )
    },
    { immediate: true },
  )
  onUnmounted(() => stop())

  return { items, loading, error }
}
