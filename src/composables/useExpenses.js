import { ref, computed, onUnmounted } from 'vue'
import { subscribeExpenses } from '@/services/expenseService'
import { useAuth } from './useAuth'

export function useExpenses() {
  const { uid } = useAuth()
  const items = ref([])
  const loaded = ref(false)
  const error = ref('')

  const stop = subscribeExpenses(
    uid.value,
    (list) => {
      items.value = list
      error.value = ''
      loaded.value = true
    },
    (e) => {
      console.error(e)
      error.value = e.code || e.message
    },
  )
  onUnmounted(stop)

  const total = computed(() => items.value.reduce((sum, i) => sum + i.amount, 0))
  return { items, loaded, error, total }
}
