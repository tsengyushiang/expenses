import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth'
import { auth, googleProvider } from '@/config/firebase'

// Popups are blocked or unsupported in some environments (notably iOS home-screen apps),
// so fall back to a full-page redirect there.
const REDIRECT_FALLBACK_CODES = ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment']

export const subscribeAuth = (cb) => onAuthStateChanged(auth, cb)
export const signOutUser = () => signOut(auth)

export async function signIn() {
  try {
    return await signInWithPopup(auth, googleProvider)
  } catch (e) {
    if (REDIRECT_FALLBACK_CODES.includes(e.code)) return signInWithRedirect(auth, googleProvider)
    throw e
  }
}

// Call once on startup to complete a redirect sign-in; resolves null if there was none.
export const completeRedirectSignIn = () => getRedirectResult(auth)
