import { ascii, grouped, lang, money, pole, signed, t, toNum } from '@/i18n.svelte.js'
import { net, sideOf } from '@/ledger.js'

export const spare = { fax: '555-0101', mobile: '555-0199', name: 'ACME', phone: '555-0100', tagline: '' }

const trim = (s) => `${s ?? ''}`.trim()
const show = (v) => (toNum(v) ? grouped(v) : '')
const otherNamed = (entities, name) => entities.filter((e) => e.kind === 'other' && trim(e.name) === name).toSorted((a, b) => a.id - b.id)[0]
const resolve = {
  linked: ({ kind, entity_id }, entities) => {
    const found = entities.find((e) => e.id === +entity_id && e.kind === kind)
    return { entity: found ?? null, free: false, name: found?.name || '' }
  },
  other: ({ party }, entities) => {
    const name = trim(party)
    return { entity: (name && otherNamed(entities, name)) || null, free: true, name }
  },
}

export const link = (entities, row = {}) => resolve[row.kind === 'other' ? 'other' : 'linked'](row, entities)

export const item = ({ description = '', qty = '', unit = '' } = {}) => ({ description: description ?? '', key: crypto.randomUUID(), qty: show(qty), unit: show(unit) })
export const pay = ({ amount = '', note = '', stamp = Date.now() } = {}) => ({ amount: show(amount), key: crypto.randomUUID(), note: note ?? '', stamp })
export const line = (it) => toNum(it.qty) * toNum(it.unit)

export const blank = (id) => ({ at: Date.now(), entity_id: null, fresh: true, id, items: [], kind: '', party: '', payments: [], side: 'sale' })

export const draft = (r) => ({
  at: r.at,
  cancelled: r.cancelled,
  entity_id: r.entity_id ?? null,
  fresh: false,
  id: r.id,
  items: (r.items ?? []).map(item),
  kind: r.kind ?? '',
  party: r.party ?? '',
  payments: (r.payments ?? []).map(pay),
  side: sideOf(r),
})

export const live = (d, entities, hit = link(entities, d)) => ({
  ...d,
  base: hit.entity?.debt ?? 0,
  entity_id: hit.entity?.id ?? null,
  items: d.items.map((it) => ({ ...it, total: line(it) })),
  party: hit.free ? d.party : hit.name,
  payments: d.payments.map((p) => ({ ...p, amount: toNum(p.amount) })),
})

export const payload = (d, entities, hit = link(entities, d)) => ({
  at: +d.at,
  entity_id: hit.entity?.id ?? null,
  id: +d.id,
  items: d.items.map((it) => ({ description: trim(it.description), qty: `${toNum(it.qty)}`, total: line(it), unit: toNum(it.unit) })).filter((it) => it.description || it.total),
  kind: d.kind,
  party: hit.name,
  payments: d.payments.map((p) => ({ amount: toNum(p.amount), note: trim(p.note), stamp: +p.stamp })).filter((p) => p.amount),
  side: sideOf(d),
})

export const snap = (d, entities) => JSON.stringify(payload(d, entities))

export const paper = (d, entities, r = payload(d, entities)) => ({
  ...r,
  base: link(entities, d).entity?.debt ?? 0,
  cancelled: d.cancelled || 0,
  items: r.items.map((it, n) => ({ ...it, n })),
})

const standing = (e, list) => (e.debt || 0) + net(list, e.id)
const byName = (a, b) => `${a.name ?? ''}`.localeCompare(`${b.name ?? ''}`, lang())

export const picks = (entities, list, kind) => {
  const tally = list.reduce((m, r) => (r.entity_id ? m.set(r.entity_id, (m.get(r.entity_id) ?? 0) + 1) : m), new Map())
  return entities
    .filter((e) => kind == null || e.kind === kind)
    .toSorted(byName)
    .map((e) => {
      const due = standing(e, list)
      return { id: `${e.id}`, label: `${e.name || t.need} · ${t[e.kind] ?? ''} · ${money(due)}`, n: tally.get(e.id) ?? 0, sign: pole(due) }
    })
}

const member = (e, list) => {
  const due = standing(e, list)
  return { debt: grouped(Math.abs(due)), key: e.id, kind: e.kind || 'person', party: e.name ?? '', phone: e.phone ?? '', ref: e.id, sign: due < 0 ? 'minus' : 'plus' }
}

export const crew = (entities, list) => entities.map((e) => member(e, list))

export const folkOf = (e, list) => ({ debt: signed(e.sign, e.debt) - net(list, e.ref), kind: e.kind, party: trim(e.party), phone: trim(e.phone), ref: e.ref })

const folk = (rows, list) => rows.filter((e) => trim(e.party)).map((e) => folkOf(e, list))

export const born = () => ({ debt: grouped(0), kind: 'person', party: '', phone: '', sign: 'plus' })

export const putOf = (e) => ({ debt: signed(e.sign, e.debt), kind: e.kind, name: trim(e.party), phone: trim(e.phone) })

export const crewSnap = (rows, list) => JSON.stringify(folk(rows, list))
export const stale = (row, entities, list) =>
  crewSnap([row], list) !==
  crewSnap(
    crew(
      entities.filter((e) => e.id === row.ref),
      list,
    ),
    list,
  )
export const bornSnap = (e) => JSON.stringify(putOf(e))

export const locked = (e, list) => !!trim(e.party) && e.kind !== 'other' && list.some((r) => r.entity_id === e.ref)

export const tels = (v) => {
  const raw = trim(v)
  if (!raw || raw === '0') return []
  const rows = raw
    .split(/\s*(?:[,،;/|\n]|\s-\s)\s*/)
    .map(trim)
    .filter(Boolean)
  return rows.length > 1 ? rows : [raw]
}

const digit = /[\d۰-۹٠-٩٫.]/
export const beforeDigits = (e) => e.data && !/delete|history/i.test(e.inputType) && ![...e.data].some((c) => digit.test(c)) && e.preventDefault()

export const mask = (el, next = grouped(el.value)) => {
  if (next === el.value) return next
  const keep = ascii(el.value.slice(0, el.selectionStart ?? 0)).replace(/\D/g, '').length
  const seen = { n: 0 }
  const at = [...next].findIndex((c) => /\d/.test(ascii(c)) && ++seen.n === keep)
  const caret = !keep ? 0 : at < 0 ? next.length : at + 1
  el.value = next
  el.setSelectionRange(caret, caret)
  return next
}

const bad = (i) => {
  if (!i.matches('[data-num]')) return !i.value.trim()
  if (i.dataset.num === 'zero') return !i.value.trim()
  return !(toNum(i.value) > 0)
}
export const hint = (i) => {
  const off = i.required && !i.disabled && bad(i)
  i.setCustomValidity(off ? t.need : '')
  i.ariaInvalid = `${!i.validity.valid}`
  i.title = i.validity.valid ? '' : t.need
  return i.validity.valid
}

export const gate = (form) => {
  const els = [...form.querySelectorAll('input:not([type=hidden], [type=radio]):not([readonly]), select')].map((i) => [i, hint(i)])
  const miss = els.find(([, ok]) => !ok)?.[0]
  miss?.reportValidity()
  return !miss
}
