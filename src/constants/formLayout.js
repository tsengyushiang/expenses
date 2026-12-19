export const FIELD_TYPES = ['text', 'number', 'textarea', 'date', 'dropdown']

// Amount and date drive the list totals and ordering, so they can't be removed or retyped.
export const LOCKED_FIELD_IDS = ['amount', 'date']

// An option's stored value is its own label, which is also how records imported from the old sheet
// are stored, so they line up with these options without any mapping.
const options = (labels) => labels.map((label) => ({ value: label, label }))

// Used until the user saves a custom layout (and again after "Reset to default"). It follows the old
// Google Sheet's form: a date (defaults to today) first, then 消費金額, 消費項目, 消費方式, 備註.
// `labelKey` entries are translated at render time.
export const DEFAULT_FIELDS = [
  { id: 'date', type: 'date', labelKey: 'field.date', required: true },
  { id: 'amount', type: 'number', labelKey: 'field.amount', required: true },
  {
    id: 'category',
    type: 'dropdown',
    labelKey: 'field.category',
    required: true,
    options: options(['吃的', '日常', '娛樂', '貓咪', '租車']),
  },
  {
    id: 'payment',
    type: 'dropdown',
    labelKey: 'field.payment',
    required: true,
    options: options(['現金', '刷卡', '轉帳']),
  },
  { id: 'note', type: 'textarea', labelKey: 'field.note', required: false },
]
