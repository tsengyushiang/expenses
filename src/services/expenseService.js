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
  where,
} from 'firebase/firestore'
import { db } from '@/config/firebase'
import { monthRange } from '@/utils/month'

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

// Only the given month is read, so cost doesn't grow with the size of the history.
export function subscribeExpensesByMonth(uid, month, cb, onError) {
  const { start, end } = monthRange(month)
  const q = query(col(uid), where('date', '>=', start), where('date', '<=', end), orderBy('date', 'desc'))
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError)
}
