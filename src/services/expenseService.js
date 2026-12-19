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

const normalize = (data) => ({
  amount: Number(data.amount),
  category: data.category,
  date: data.date,
  note: (data.note || '').trim(),
})

export const createExpense = (uid, data) =>
  addDoc(col(uid), { ...normalize(data), createdAt: serverTimestamp() })

export const updateExpense = (uid, id, data) => updateDoc(docRef(uid, id), normalize(data))

export const deleteExpense = (uid, id) => deleteDoc(docRef(uid, id))

export async function getExpense(uid, id) {
  const snap = await getDoc(docRef(uid, id))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export function subscribeExpenses(uid, cb, onError) {
  const q = query(col(uid), orderBy('date', 'desc'))
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onError)
}
