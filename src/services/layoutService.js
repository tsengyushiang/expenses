import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '@/config/firebase'

const layoutRef = (uid) => doc(db, 'users', uid, 'settings', 'formLayout')

// Calls back with the saved fields array, or null when the user hasn't customised the form.
export const subscribeLayout = (uid, cb, onError) =>
  onSnapshot(layoutRef(uid), (snap) => cb(snap.exists() ? snap.data().fields : null), onError)

// Firestore rejects `undefined` values, so drop them before writing.
const stripUndefined = (v) => JSON.parse(JSON.stringify(v))

export const saveLayout = (uid, fields) =>
  setDoc(layoutRef(uid), { fields: stripUndefined(fields), updatedAt: serverTimestamp() })

export const resetLayout = (uid) => deleteDoc(layoutRef(uid))
