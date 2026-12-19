import { ref } from 'vue'

const TIMEOUT_MS = 10000

// Wraps an async action with pending / success / error state.
// Firestore writes never settle if the database isn't created or the client is
// offline, so a timeout turns that silent hang into a visible error.
export function useAction(fn) {
  const pending = ref(false)
  const status = ref(null) // null | 'success' | 'error'
  const error = ref('')
  let timer

  async function run(...args) {
    pending.value = true
    status.value = null
    error.value = ''
    try {
      await Promise.race([
        fn(...args),
        new Promise((_, reject) =>
          setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'timeout' })), TIMEOUT_MS),
        ),
      ])
      status.value = 'success'
      clearTimeout(timer)
      timer = setTimeout(() => (status.value = null), 3000)
      return true
    } catch (e) {
      console.error(e)
      status.value = 'error'
      error.value = e.code || e.message
      return false
    } finally {
      pending.value = false
    }
  }

  return { run, pending, status, error }
}
