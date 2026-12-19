import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { auth, googleProvider } from '@/config/firebase'

export const subscribeAuth = (cb) => onAuthStateChanged(auth, cb)
export const signIn = () => signInWithPopup(auth, googleProvider)
export const signOutUser = () => signOut(auth)
