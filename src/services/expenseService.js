import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from '@/config/firebase'

const col = (uid) => collection(db, 'users', uid, 'expenses')
const docRef = (uid, id) => doc(db, 'users', uid, 'expenses', id)

// `values` maps field id -> answer. amount and date are also stored at the top level
// because the list sorts by date and totals the amount.
function toDoc(values) {
  const clean = {}
  for (const [id, v] of Object.entries(values)) clean[id] = typeof v === 'string' ? v.trim() : v
  return { amount: Number(clean.amount), date: clean.date, values: clean }
}

export const createExpense = (uid, values) => addDoc(col(uid), { ...toDoc(values), createdAt: serverTimestamp() })

export const updateExpense = (uid, id, values) => updateDoc(docRef(uid, id), toDoc(values))

export const deleteExpense = (uid, id) => deleteDoc(docRef(uid, id))

export async function getExpense(uid, id) {
  const snap = await getDoc(docRef(uid, id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export function subscribeExpenses(uid, cb, onError) {
  const q = query(col(uid), orderBy('date', 'desc'))
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError)
}
