export const tally = (xs = [], k = 'total') =>
  xs.reduce((s, x) => s + (x[k] || 0), 0)

const tilt = {
  buy: (sum, paid) => paid - sum,
  sale: (sum, paid) => sum - paid,
}
export const effect = (r, sum = r.sum, paid = r.paid) =>
  r.cancelled ? 0 : (tilt[r.side] ?? tilt.sale)(sum, paid)

export const net = (list = [], id, skip) =>
  list
    .filter((r) => id && r.entity_id === id && r.id !== skip)
    .reduce((s, r) => s + effect(r), 0)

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
const legs = {
  sale: {
    doc: (sum) => ({ kind: 'saleFor', debit: 0, credit: sum, delta: sum }),
    cash: (n) => ({ kind: 'recvFor', debit: n, credit: 0, delta: -n }),
  },
  buy: {
    doc: (sum) => ({ kind: 'buyFor', debit: sum, credit: 0, delta: -sum }),
    cash: (n) => ({ kind: 'payFor', debit: 0, credit: n, delta: n }),
  },
}
const moves = (r) => {
  const leg = legs[r.side] ?? legs.sale
  return [
    { at: r.at, rank: 0, id: r.id, n: 0, ...leg.doc(r.sum) },
    ...(r.payments ?? [])
      .filter((p) => +p.amount)
      .map((p, n) => ({
        at: p.stamp || r.at,
        rank: 1,
        id: r.id,
        n,
        ...leg.cash(+p.amount),
      })),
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
    from: from || (events[0] && day(events[0].at)) || '',
    to: to || (events.at(-1) && day(events.at(-1).at)) || '',
  }
}
