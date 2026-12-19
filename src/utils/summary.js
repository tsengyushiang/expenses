import { fieldValue, optionLabel, resolveText } from './fields'

// Totals for a set of expenses, plus one ranked breakdown per dropdown field in the layout.
export function summarizeMonth(items, fields, t) {
  const total = items.reduce((s, r) => s + r.amount, 0)

  const groups = fields
    .filter((f) => f.type === 'dropdown')
    .map((f) => {
      const byValue = new Map()
      for (const r of items) {
        const v = fieldValue(r, f.id)
        if (v === '' || v == null) continue
        const g = byValue.get(v) ?? { value: v, label: optionLabel(f, v, t), amount: 0, count: 0 }
        g.amount += r.amount
        g.count += 1
        byValue.set(v, g)
      }
      return {
        id: f.id,
        label: resolveText(f, t),
        rows: [...byValue.values()].sort((a, b) => b.amount - a.amount),
      }
    })
    .filter((g) => g.rows.length)

  return { total, count: items.length, groups }
}
