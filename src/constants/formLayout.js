import { CATEGORIES } from './categories'

export const FIELD_TYPES = ['text', 'number', 'textarea', 'date', 'dropdown']

// Amount and date drive the list totals and ordering, so they can't be removed or retyped.
export const LOCKED_FIELD_IDS = ['amount', 'date']

// Used until the user saves a custom layout. `labelKey` entries are translated at render time.
export const DEFAULT_FIELDS = [
  { id: 'amount', type: 'number', labelKey: 'field.amount', required: true },
  {
    id: 'category',
    type: 'dropdown',
    labelKey: 'field.category',
    required: true,
    options: CATEGORIES.map((c) => ({ value: c, labelKey: `category.${c}` })),
  },
  { id: 'date', type: 'date', labelKey: 'field.date', required: true },
  { id: 'note', type: 'textarea', labelKey: 'field.note', required: false },
]
