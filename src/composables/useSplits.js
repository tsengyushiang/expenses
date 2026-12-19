import { computed, ref } from 'vue'
import { subscribeSplits } from '@/services/expenseService'
import { useAuth } from './useAuth'

// The 分帳 amounts, kept in their own collection and linked to a record by `expenseId`.
// One live listener for the whole session (the collection is small), shared by every page.
const splits = ref([]) // [{ id, expenseId, amount, createdAt }], oldest first
const ready = ref(false)
const error = ref('')
let currentUid = null
let stop = () => {}

function ensure(uid) {
  if (uid === currentUid) return
  stop()
  currentUid = uid
  splits.value = []
  ready.value = false
  if (!uid) return
  stop = subscribeSplits(
    uid,
    (list) => {
      splits.value = list
      error.value = ''
      ready.value = true
    },
    (e) => {
      console.error(e)
      error.value = e.code || e.message
      ready.value = true
    },
  )
}

const sums = computed(() => {
  const m = new Map()
  for (const s of splits.value) m.set(s.expenseId, (m.get(s.expenseId) || 0) + s.amount)
  return m
})

export function useSplits() {
  ensure(useAuth().uid.value)
  const splitsFor = (expenseId) => splits.value.filter((s) => s.expenseId === expenseId)
  return { splits, sums, ready, error, splitsFor }
}
