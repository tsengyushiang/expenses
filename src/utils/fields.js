import { formatNTD, todayISO } from './format'

// Built-in fields carry a translation key; user-created ones carry a literal label.
export const resolveText = (item, t) => (item.labelKey ? t(item.labelKey) : (item.label ?? ''))

export const newId = () => Math.random().toString(36).slice(2, 10)

// Records store answers in `values`; older records kept category/note at the top level.
export const fieldValue = (rec, id) => rec.values?.[id] ?? rec[id] ?? ''

export function defaultValue(field) {
  if (field.type === 'date') return todayISO()
  if (field.type === 'dropdown' && field.required) return field.options?.[0]?.value ?? ''
  return ''
}

export function optionLabel(field, value, t) {
  const option = field.options?.find((o) => o.value === value)
  return option ? resolveText(option, t) : String(value)
}

export function displayValue(field, rec, t) {
  const v = fieldValue(rec, field.id)
  if (v === '' || v == null) return ''
  if (field.id === 'amount') return formatNTD(v)
  if (field.type === 'dropdown') return optionLabel(field, v, t)
  return String(v)
}

// Title and subtitle for a list row. The title is what the money was for: the first filled-in free-text
// field (the note). With no note it falls back to the first filled-in dropdown (the category), and
// failing that to the date. The subtitle is the date plus every other filled-in field.
export function summarize(fields, rec, t) {
  const rest = fields.filter((f) => f.id !== 'amount' && f.type !== 'date')
  const filled = (f) => displayValue(f, rec, t) !== ''
  const titleField =
    rest.find((f) => (f.type === 'text' || f.type === 'textarea') && filled(f)) ??
    rest.find((f) => f.type === 'dropdown' && filled(f)) ??
    null

  const parts = rest
    .filter((f) => f !== titleField)
    .map((f) => displayValue(f, rec, t))
    .filter(Boolean)

  if (!titleField) return { title: rec.date, subtitle: parts.join(' · ') }
  return {
    title: displayValue(titleField, rec, t),
    subtitle: [rec.date, ...parts].filter(Boolean).join(' · '),
  }
}
