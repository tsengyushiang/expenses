// What a record really cost: its amount minus the 分帳 amounts recorded against it.
// `sums` maps expense id -> total of its split amounts (see useSplits). Every total (month, charts,
// search) uses this; lists still show the amount that was paid.
export const netAmount = (rec, sums) => Number(rec.amount) - (sums?.get(rec.id) || 0)
