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
  writeBatch,
} from 'firebase/firestore'
import { db } from '@/config/firebase'
import { monthRange } from '@/utils/month'
import { compareExpenses } from '@/utils/sort'
import { clearExpenseCache, getCachedExpenses, setCachedExpenses } from './expenseCache'

const col = (uid) => collection(db, 'users', uid, 'expenses')
const splitCol = (uid) => collection(db, 'users', uid, 'splits')
const docRef = (uid, id) => doc(db, 'users', uid, 'expenses', id)

// `values` maps field id -> answer. amount and date are also stored at the top level
// because the list sorts by date and totals the amount.
// `pending` is the 待分帳 flag. The split amounts themselves are in their own collection (see addSplit).
function toDoc(values, pending) {
  const clean = {}
  for (const [id, v] of Object.entries(values)) clean[id] = typeof v === 'string' ? v.trim() : v
  const doc = { amount: Number(clean.amount), date: clean.date, values: clean }
  if (pending !== undefined) doc.splitPending = !!pending
  return doc
}

// Every write clears the cached history so the next search sees it.
export async function createExpense(uid, values, pending) {
  const ref = await addDoc(col(uid), { ...toDoc(values, pending), createdAt: serverTimestamp() })
  clearExpenseCache()
  return ref
}

export async function updateExpense(uid, id, values, pending) {
  await updateDoc(docRef(uid, id), toDoc(values, pending))
  clearExpenseCache()
}

export async function setSplitPending(uid, id, pending) {
  await updateDoc(docRef(uid, id), { splitPending: !!pending })
  clearExpenseCache()
}

// A split amount is its own document, pointing at the expense it belongs to; an expense can have any number.
export async function addSplit(uid, expenseId, amount) {
  await addDoc(splitCol(uid), { expenseId, amount: Number(amount), createdAt: serverTimestamp() })
}

export async function deleteSplit(uid, id) {
  await deleteDoc(doc(db, 'users', uid, 'splits', id))
}

// Deleting an expense deletes its split amounts with it, in one batch.
export async function deleteExpense(uid, id) {
  const related = await getDocs(query(splitCol(uid), where('expenseId', '==', id)))
  const batch = writeBatch(db)
  related.docs.forEach((d) => batch.delete(d.ref))
  batch.delete(docRef(uid, id))
  await batch.commit()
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

// Records flagged 待分帳. A single equality filter, so no index is needed.
export function subscribeSplitPending(uid, cb, onError) {
  const q = query(col(uid), where('splitPending', '==', true))
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(compareExpenses)), onError)
}

// Every split amount, oldest first. Small, so one live listener covers the session.
export function subscribeSplits(uid, cb, onError) {
  return onSnapshot(
    splitCol(uid),
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      const ms = (x) => x.createdAt?.toMillis?.() ?? Number.POSITIVE_INFINITY
      cb(list.sort((a, b) => ms(a) - ms(b) || (a.id < b.id ? -1 : 1)))
    },
    onError,
  )
}
