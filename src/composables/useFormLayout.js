import { ref, onUnmounted } from 'vue'
import { DEFAULT_FIELDS } from '@/constants/formLayout'
import { subscribeLayout } from '@/services/layoutService'
import { useAuth } from './useAuth'

export function useFormLayout() {
  const { uid } = useAuth()
  const fields = ref(DEFAULT_FIELDS)
  const loaded = ref(false)
  const error = ref('')

  const stop = subscribeLayout(
    uid.value,
    (saved) => {
      fields.value = saved?.length ? saved : DEFAULT_FIELDS
      error.value = ''
      loaded.value = true
    },
    (e) => {
      console.error(e)
      error.value = e.code || e.message
    },
  )
  onUnmounted(stop)

  return { fields, loaded, error }
}
