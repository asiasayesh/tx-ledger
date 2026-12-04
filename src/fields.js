const text = { required: true, type: 'text' }
const num = { gt: true, min: 0, required: true, type: 'number' }

export const fields = {
  amount: num,
  debt: { min: 0, required: true, type: 'number' },
  description: text,
  kind: { options: ['person', 'company', 'other'], required: true },
  note: text,
  party: text,
  qty: num,
  ref: { type: 'number' },
  stamp: { type: 'number' },
  total: { min: 0, read: true, type: 'number' },
  unit: num,
}

export const grids = {
  entities: {
    add: 'addEntity',
    cols: ['row', 'name', 'kind', 'records', 'balance'],
  },
  items: {
    add: 'addRow',
    cols: ['row', 'description', 'qty', 'unit', 'total'],
    tone: 'debit',
  },
  pays: {
    add: 'addPay',
    cols: ['row', 'note', 'date', 'amount'],
    tone: 'credit',
  },
}

export const fit = (e, kind) => !!e && e.kind === kind

const trim = (s) => `${s ?? ''}`.trim()
const otherNamed = (entities, name) => entities.filter((e) => e.kind === 'other' && trim(e.name) === name).toSorted((a, b) => a.id - b.id)[0]
export const link = (entities, { kind, entity_id, party } = {}) => {
  const free = kind === 'other'
  const typed = trim(party)
  const found = free ? typed && otherNamed(entities, typed) : entities.find((e) => e.id === +entity_id)
  const entity = found && (free || fit(found, kind)) ? found : null
  return { entity, free, name: free ? typed : entity?.name || '' }
}
