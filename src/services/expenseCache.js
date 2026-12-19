// In-memory cache of the whole expense history, so searching doesn't re-read every document each time.
// It lives for the page session; writes clear it, and it expires on its own in case another device edited.
const TTL_MS = 10 * 60 * 1000
let cache = null // { uid, items, at }

export const getCachedExpenses = (uid) =>
  cache && cache.uid === uid && Date.now() - cache.at < TTL_MS ? cache.items : null

export const setCachedExpenses = (uid, items) => {
  cache = { uid, items, at: Date.now() }
}

export const clearExpenseCache = () => {
  cache = null
}
