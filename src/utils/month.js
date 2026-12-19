// Months are 'YYYY-MM' strings, the same shape <input type="month"> uses.
const pad = (n) => String(n).padStart(2, '0')

export const isMonth = (m) => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m)

export const currentMonth = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export function shiftMonth(m, delta) {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(y, mo - 1 + delta, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

// Expense dates are 'YYYY-MM-DD' strings, so a month is a string range (any day sorts <= '-31').
export const monthRange = (m) => ({ start: `${m}-01`, end: `${m}-31` })
