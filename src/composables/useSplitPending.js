import { computed, ref } from 'vue'
import { subscribeSplitPending } from '@/services/expenseService'
import { useAuth } from './useAuth'

// The records flagged 待分帳, newest first. One live listener for the session, shared by the
// 待分帳 page and the count on its tab.
const items = ref([])
const loading = ref(true)
const error = ref('')
let currentUid = null
let stop = () => {}

function ensure(uid) {
  if (uid === currentUid) return
  stop()
  currentUid = uid
  items.value = []
  loading.value = true
  if (!uid) return
  stop = subscribeSplitPending(
    uid,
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
}

export function useSplitPending() {
  ensure(useAuth().uid.value)
  return { items, loading, error, count: computed(() => items.value.length) }
}

