export const tally = (xs = [], k = 'total') =>
  xs.reduce((s, x) => s + (x[k] || 0), 0)

export const effect = (r, sum = r.sum, paid = r.paid) =>
  r.cancelled ? 0 : (r.side || 'sale') === 'buy' ? paid - sum : sum - paid

export const net = (list = [], id, skip) =>
  !id
    ? 0
    : list.reduce(
        (s, r) => (r.entity_id === id && r.id !== skip ? s + effect(r) : s),
        0,
      )

export const balance = (
  list,
  r,
  sum,
  paid,
  base = r.base ?? 0,
  live = effect(r, sum, paid),
) => ({
  paid,
  rest: live,
  prior:
    base +
    net(
      list.filter((x) => x.id < r.id),
      r.entity_id,
    ),
  debt: base + net(list, r.entity_id, r.id) + live,
})

const day = (ms) => new Date(ms).toLocaleDateString('sv')
const span = (ms, from, to) =>
  (!from || day(ms) >= from) && (!to || day(ms) <= to)
const order = (a, b) =>
  a.at - b.at || a.rank - b.rank || a.id - b.id || a.n - b.n
const pay = (buy, id, at) => (p, n) => ({
  at: p.stamp || at,
  rank: 1,
  id,
  n,
  kind: buy ? 'payFor' : 'recvFor',
  debit: buy ? 0 : +p.amount,
  credit: buy ? +p.amount : 0,
  delta: (buy ? 1 : -1) * +p.amount,
})
const moves = (r) => {
  const buy = (r.side || 'sale') === 'buy'
  return [
    {
      at: r.at,
      rank: 0,
      id: r.id,
      n: 0,
      kind: buy ? 'buyFor' : 'saleFor',
      debit: buy ? r.sum : 0,
      credit: buy ? 0 : r.sum,
      delta: buy ? -r.sum : r.sum,
    },
    ...(r.payments ?? []).filter((p) => +p.amount).map(pay(buy, r.id, r.at)),
  ]
}
const run = (opening, events) =>
  events.reduce((lines, e) => {
    lines.push({
      ...e,
      n: lines.length + 1,
      bal: (lines.at(-1)?.bal ?? opening) + e.delta,
    })
    return lines
  }, [])

export const account = (debt, docs = [], from, to) => {
  const events = docs
    .filter((r) => r && !r.cancelled)
    .flatMap(moves)
    .toSorted(order)
  const opening =
    (debt || 0) +
    events
      .filter((e) => from && day(e.at) < from)
      .reduce((s, e) => s + e.delta, 0)
  return {
    opening,
    lines: run(
      opening,
      events.filter((e) => span(e.at, from, to)),
    ),
  }
}
