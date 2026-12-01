const text = { type: 'text', required: true }
const num = { type: 'number', min: 0, required: true, gt: true }

export const fields = {
  description: text,
  qty: num,
  unit: num,
  total: { type: 'number', min: 0, read: true },
  note: text,
  amount: num,
  party: text,
  kind: { required: true, options: ['person', 'company', 'other'] },
  debt: { type: 'number', min: 0, required: true },
  stamp: { type: 'number' },
  ref: { type: 'number' },
}

export const grids = {
  items: {
    add: 'addRow',
    tone: 'debit',
    cols: ['row', 'description', 'qty', 'unit', 'total'],
  },
  pays: {
    add: 'addPay',
    tone: 'credit',
    cols: ['row', 'note', 'date', 'amount'],
  },
  entities: {
    add: 'addEntity',
    cols: ['row', 'name', 'kind', 'records', 'balance'],
  },
}

export const fit = (e, kind) => !!e && e.kind === kind

const trim = (s) => `${s ?? ''}`.trim()
const otherNamed = (entities, name) =>
  entities
    .filter((e) => e.kind === 'other' && trim(e.name) === name)
    .toSorted((a, b) => a.id - b.id)[0]
export const link = (entities, { kind, entity_id, party } = {}) => {
  const free = kind === 'other'
  const typed = trim(party)
  const found = free
    ? typed && otherNamed(entities, typed)
    : entities.find((e) => e.id === +entity_id)
  const entity = found && (free || fit(found, kind)) ? found : null
  return { free, entity, name: free ? typed : entity?.name || '' }
}
