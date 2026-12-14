const text = { required: true, type: 'text' }
const num = { gt: true, min: 0, required: true, type: 'number' }

export const fields = {
  amount: num,
  debt: { min: 0, required: true, type: 'number' },
  description: text,
  kind: { options: ['person', 'company', 'other'], required: true },
  note: text,
  party: text,
  phone: { type: 'text' },
  qty: num,
  ref: { type: 'number' },
  stamp: { type: 'number' },
  total: { min: 0, read: true, type: 'number' },
  unit: num,
}

export const grids = {
  entities: {
    add: 'addEntity',
    cols: ['row', 'name', 'phone', 'kind', 'records', 'balance'],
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
const resolve = {
  linked: ({ kind, entity_id }, entities) => {
    const found = entities.find((e) => e.id === +entity_id)
    const entity = fit(found, kind) ? found : null
    return { entity, free: false, name: entity?.name || '' }
  },
  other: ({ party }, entities) => {
    const name = trim(party)
    const found = name && otherNamed(entities, name)
    return { entity: found || null, free: true, name }
  },
}
export const link = (entities, row = {}) => resolve[row.kind === 'other' ? 'other' : 'linked'](row, entities)
