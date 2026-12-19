import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '@/config/firebase'
import { monthRange } from '@/utils/month'
import { compareExpenses } from '@/utils/sort'
import { clearExpenseCache, getCachedExpenses, setCachedExpenses } from './expenseCache'

const col = (uid) => collection(db, 'users', uid, 'expenses')
const docRef = (uid, id) => doc(db, 'users', uid, 'expenses', id)

// `values` maps field id -> answer. amount and date are also stored at the top level
// because the list sorts by date and totals the amount.
function toDoc(values) {
  const clean = {}
  for (const [id, v] of Object.entries(values)) clean[id] = typeof v === 'string' ? v.trim() : v
  return { amount: Number(clean.amount), date: clean.date, values: clean }
}

// Every write clears the cached history so the next search sees it.
export async function createExpense(uid, values) {
  const ref = await addDoc(col(uid), { ...toDoc(values), createdAt: serverTimestamp() })
  clearExpenseCache()
  return ref
}

export async function updateExpense(uid, id, values) {
  await updateDoc(docRef(uid, id), toDoc(values))
  clearExpenseCache()
}

export async function deleteExpense(uid, id) {
  await deleteDoc(docRef(uid, id))
  clearExpenseCache()
}

// The full history, newest first (date, then time created). One read per document, so it is cached (see expenseCache.js).
export async function getAllExpenses(uid) {
  const cached = getCachedExpenses(uid)
  if (cached) return cached
  const snap = await getDocs(query(col(uid), orderBy('date', 'desc')))
  const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(compareExpenses)
  setCachedExpenses(uid, items)
  return items
}

export async function getExpense(uid, id) {
  const snap = await getDoc(docRef(uid, id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

// Only the given month is read, so cost doesn't grow with the size of the history.
export function subscribeExpensesByMonth(uid, month, cb, onError) {
  const { start, end } = monthRange(month)
  const q = query(col(uid), where('date', '>=', start), where('date', '<=', end), orderBy('date', 'desc'))
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(compareExpenses)), onError)
}
