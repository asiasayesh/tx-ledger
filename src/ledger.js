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
