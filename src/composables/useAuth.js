import { ref, computed } from 'vue'
import { subscribeAuth, signIn, signOutUser } from '@/services/authService'

const user = ref(null)
const ready = ref(false)

subscribeAuth((u) => {
  user.value = u
  ready.value = true
})

export function useAuth() {
  return {
    user,
    ready,
    uid: computed(() => user.value?.uid),
    login: signIn,
    logout: signOutUser,
  }
}
