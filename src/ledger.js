import { day, span } from '@/i18n.svelte.js'

export const tally = (xs = [], k = 'total') => xs.reduce((s, x) => s + (x[k] || 0), 0)
export const sideOf = (r) => r?.side || 'sale'

const tilt = {
  buy: (sum, paid) => paid - sum,
  sale: (sum, paid) => sum - paid,
}
export const effect = (r, sum = r.sum, paid = r.paid) => (r.cancelled ? 0 : tilt[sideOf(r)](sum, paid))

export const net = (list = [], id, skip) => list.filter((r) => id && r.entity_id === id && r.id !== skip).reduce((s, r) => s + effect(r), 0)

export const balance = (list, r, sum, paid, base = r.base ?? 0, live = effect(r, sum, paid)) => ({
  debt: base + net(list, r.entity_id, r.id) + live,
  paid,
  prior:
    base +
    net(
      list.filter((x) => x.id < r.id),
      r.entity_id,
    ),
  rest: live,
})

export const figures = (r, list, entities = []) => {
  const sum = tally(r.items)
  const paid = tally(r.payments, 'amount')
  const base = r.base ?? entities.find((e) => e.id === r.entity_id)?.debt ?? 0
  return { sum, ...balance(list, r, sum, paid, base) }
}

const order = (a, b) => a.at - b.at || a.rank - b.rank || a.id - b.id || a.n - b.n
const legs = {
  buy: {
    cash: (n) => ({ credit: n, debit: 0, delta: n, kind: 'payFor' }),
    doc: (sum) => ({ credit: 0, debit: sum, delta: -sum, kind: 'buyFor' }),
  },
  sale: {
    cash: (n) => ({ credit: 0, debit: n, delta: -n, kind: 'recvFor' }),
    doc: (sum) => ({ credit: sum, debit: 0, delta: sum, kind: 'saleFor' }),
  },
}
const moves = (r) => {
  const leg = legs[sideOf(r)]
  const voided = r.cancelled ? { cancelled: 1, credit: 0, debit: 0, delta: 0 } : { cancelled: 0 }
  return [
    { at: r.at, id: r.id, n: 0, rank: 0, ...leg.doc(r.sum), ...voided },
    ...(r.payments ?? [])
      .filter((p) => +p.amount)
      .map((p, n) => ({
        at: p.stamp || r.at,
        id: r.id,
        n,
        rank: 1,
        ...leg.cash(+p.amount),
        ...voided,
      })),
  ]
}
const run = (opening, events) =>
  events.reduce((lines, e) => {
    lines.push({
      ...e,
      bal: (lines.at(-1)?.bal ?? opening) + e.delta,
      n: lines.length + 1,
    })
    return lines
  }, [])

export const open = (bal) => ({
  bal,
  credit: Math.max(bal, 0),
  debit: Math.max(-bal, 0),
  key: 'open',
  kind: 'prior',
  n: 0,
})

export const account = (debt, docs = [], from, to) => {
  const events = docs.filter(Boolean).flatMap(moves).toSorted(order)
  const opening = (debt || 0) + events.filter((e) => from && day(e.at) < from).reduce((s, e) => s + e.delta, 0)
  return {
    from: from || (events[0] && day(events[0].at)) || '',
    lines: run(
      opening,
      events.filter((e) => span(e.at, from, to)),
    ),
    opening,
    to: to || (events.at(-1) && day(events.at(-1).at)) || '',
  }
}
