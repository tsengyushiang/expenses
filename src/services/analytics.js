import { initializeAnalytics, isSupported, logEvent } from 'firebase/analytics'
import { app, measurementId } from '@/config/firebase'

// Usage tracking with Firebase (Google) Analytics. It runs whenever a measurement id is configured, in the
// deployed app and under `npm run dev` too. Dev events are sent in debug mode, so they show up live in
// Firebase console → Analytics → DebugView (they are NOT kept out of the regular reports, see README).
//
// Privacy: events say WHAT was done ("expense_add"), never the content. No amounts, notes, categories,
// search words or user ids are ever sent.
const enabled = !!measurementId
const debug = import.meta.env.DEV

let analytics = null
let queue = []

if (enabled) {
  isSupported()
    .then((ok) => {
      if (!ok) return
      // send_page_view off: the app is a single page, so page views are sent by hand on each route change.
      analytics = initializeAnalytics(app, { config: { send_page_view: false, ...(debug ? { debug_mode: true } : {}) } })
      queue.forEach(([name, params]) => send(name, params))
    })
    .catch(() => {})
    .finally(() => (queue = []))
}

// In dev every event is also flagged debug_mode, which is what makes it appear in DebugView.
const send = (name, params) => logEvent(analytics, name, debug ? { ...params, debug_mode: true } : params)

export function track(name, params = {}) {
  if (!enabled) return
  if (analytics) send(name, params)
  else queue.push([name, params])
}
