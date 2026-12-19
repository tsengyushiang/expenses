// A record's date has no time of day, so same-day records tie on it. The time lives in createdAt.
// A write that hasn't reached the server yet has no createdAt, and it is the newest thing there is.
const createdMillis = (rec) => rec.createdAt?.toMillis?.() ?? Number.POSITIVE_INFINITY

// Newest first: by date, then by time created, then by id so the order is always the same.
export function compareExpenses(a, b) {
  const da = a.date ?? ''
  const db = b.date ?? ''
  if (da !== db) return da < db ? 1 : -1
  const ma = createdMillis(a)
  const mb = createdMillis(b)
  if (ma !== mb) return mb > ma ? 1 : -1
  return a.id < b.id ? 1 : a.id > b.id ? -1 : 0
}
