import { ref, computed } from 'vue'
import { completeRedirectSignIn, subscribeAuth, signIn, signOutUser } from '@/services/authService'

const user = ref(null)
const ready = ref(false)
const authError = ref('')

completeRedirectSignIn().catch((e) => {
  console.error(e)
  authError.value = e.code || e.message
})

subscribeAuth((u) => {
  user.value = u
  ready.value = true
})

export function useAuth() {
  return {
    user,
    ready,
    authError,
    uid: computed(() => user.value?.uid),
    login: signIn,
    logout: signOutUser,
  }
}
