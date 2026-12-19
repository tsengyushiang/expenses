import Fuse from 'fuse.js'
import { displayValue } from './fields'

// Fuzzy index over everything a record shows: each text/dropdown field (as displayed, so labels
// not stored ids), the amount and the date. Notes weigh most, then category-like fields, then date.
export function buildSearchIndex(items, fields, t) {
  const searchable = fields.filter((f) => f.id !== 'amount' && f.id !== 'date')
  const docs = items.map((rec) => ({
    rec,
    f: Object.fromEntries(searchable.map((f) => [f.id, displayValue(f, rec, t)])),
    amount: String(rec.amount),
    date: rec.date ?? '',
  }))
  const keys = [
    ...searchable.map((f) => ({ name: `f.${f.id}`, weight: f.type === 'dropdown' ? 1.5 : 2 })),
    { name: 'amount', weight: 1.5 },
    { name: 'date', weight: 0.5 },
  ]
  return { docs, fuse: new Fuse(docs, { keys, threshold: 0.3, ignoreLocation: true, ignoreFieldNorm: true }) }
}

// A word made only of digits and date punctuation (8514, 33,000, 2026-12, 2026/12/04) is an amount or a
// date, where "close" is wrong (854 is not 8514), so it must match exactly as a substring.
const NUMERIC = /^[\d\-/.,]+$/
const normalizeNumeric = (w) => w.replace(/,/g, '').replace(/\//g, '-')

// Words are separated by spaces and ALL must match, and they may match different fields: "日常 房租"
// finds a 日常 record whose note says 房租. Text words are fuzzy (a typo away still matches). Best match
// first here; the page re-sorts the results newest first.
export function runSearch(index, query) {
  const words = query.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return []

  let acc = null // id -> { rec, score }
  for (const word of words) {
    const hits = new Map()
    if (NUMERIC.test(word)) {
      const w = normalizeNumeric(word)
      for (const d of index.docs) {
        if (d.amount.includes(w) || d.date.includes(w)) hits.set(d.rec.id, { rec: d.rec, score: 0 })
      }
    } else {
      for (const h of index.fuse.search(word)) hits.set(h.item.rec.id, { rec: h.item.rec, score: h.score })
    }
    acc = acc
      ? new Map([...acc].filter(([id]) => hits.has(id)).map(([id, a]) => [id, { rec: a.rec, score: a.score + hits.get(id).score }]))
      : hits
    if (!acc.size) return []
  }
  return [...acc.values()].sort((a, b) => a.score - b.score).map((a) => a.rec)
}

// Whether a record's date is inside the (inclusive) range; either end may be empty = open.
export const inRange = (rec, start, end) => {
  const d = rec.date ?? ''
  return (!start || d >= start) && (!end || d <= end)
}
