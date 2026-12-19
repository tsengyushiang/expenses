import { OTHER_COLOR, SERIES_COLORS } from '@/constants/chartColors'

// A pie reads badly past about six slices, so the smallest are folded into one "Other" slice.
export const MAX_SLICES = 6

// `rows` are { value, label, amount, count }, largest first. Only positive amounts can be a slice;
// negative ones (refunds) come back in `excluded`.
export function buildSlices(rows, otherLabel) {
  const positive = rows.filter((r) => r.amount > 0)
  const excluded = rows.filter((r) => r.amount <= 0)
  const total = positive.reduce((s, r) => s + r.amount, 0)

  let shown = positive
  if (positive.length > MAX_SLICES) {
    const tail = positive.slice(MAX_SLICES - 1)
    shown = [
      ...positive.slice(0, MAX_SLICES - 1),
      {
        value: '__other__',
        label: otherLabel,
        amount: tail.reduce((s, r) => s + r.amount, 0),
        count: tail.reduce((s, r) => s + r.count, 0),
        other: true,
        members: tail.map((r) => r.value),
      },
    ]
  }

  let acc = 0
  const slices = shown.map((r) => {
    const share = r.amount / total
    const slice = { ...r, share, start: acc, end: acc + share }
    acc += share
    return slice
  })
  return { slices, excluded, total }
}

// SVG path for one wedge. start/end are fractions of a full turn, from 12 o'clock, clockwise.
export function wedgePath(start, end, cx = 50, cy = 50, r = 48) {
  const point = (f) => {
    const a = f * 2 * Math.PI - Math.PI / 2
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  }
  const [x0, y0] = point(start)
  const [x1, y1] = point(end)
  const large = end - start > 0.5 ? 1 : 0
  return `M ${cx} ${cy} L ${x0.toFixed(3)} ${y0.toFixed(3)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(3)} ${y1.toFixed(3)} Z`
}

// value -> colour, shared by the pie and by anything that has to match it (e.g. the record list).
// Values folded into "Other" map to the neutral colour; values with no slice (refunds) aren't in the map.
export function sliceColors(slices) {
  const map = new Map()
  slices.forEach((s, i) => {
    if (s.other) s.members.forEach((v) => map.set(v, OTHER_COLOR))
    else map.set(s.value, SERIES_COLORS[i])
  })
  return map
}
