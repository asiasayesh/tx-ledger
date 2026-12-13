import { ascii, grouped, money, num, pole, sense, signed, t, toNum } from '@/i18n.js'
import { balance, sideOf as recordSide } from '@/ledger.js'
import { entityOpts, entitySelect } from '@/view.js'
import { fields, link } from '@/fields.js'

const origin = {}
const snap = (i) => (i.type === 'radio' ? `${i.name}:${i.value}:${i.checked}` : `${i.name}=${fields[i.name]?.type === 'number' && i.value.trim() ? toNum(i.value) : i.value}`)
const live = (form) => JSON.stringify([...form.querySelectorAll('input:not([name=side]), select')].map(snap))
export const dirty = (form) => form?.querySelector('button.primary')?.toggleAttribute('data-dirty', live(form) !== origin[form.id]?.json)
export const forget = (id) => (origin[id] = null)
export const pin = (form) => {
  const key = form.id === 'editor' && `e:${form.serial.value}:${form.fresh.value}`
  if (!key || origin[form.id]?.key !== key) origin[form.id] = { json: live(form), key }
  dirty(form)
}

const cell = (tr, name) => tr.querySelector(`[name=${name}]`)
const rows = (form, k) => [...form.querySelectorAll(`.${k} tbody tr`)]
const cast = (name, v) => (fields[name]?.type === 'number' ? toNum(v) : v)
const item = (tr) => Object.fromEntries([...tr.querySelectorAll('input, select')].map((i) => [i.name, cast(i.name, i.value.trim())]))
export const entries = (form, k) => rows(form, k).map(item)
const sideOf = (form) => recordSide({ side: form.side?.value })
const tied = (form, entities) =>
  link(entities, {
    entity_id: toNum(form.entity?.value),
    kind: form.kind.value,
    party: form.party.value,
  })

export const read = (form, { entities }, kind = form.kind.value, side = sideOf(form), hit = tied(form, entities)) => ({
  at: +form.at.value,
  entity_id: hit.entity?.id ?? null,
  fresh: !!form.fresh.value,
  id: toNum(form.serial.value),
  items: entries(form, 'items').filter((i) => i.description || i.total),
  kind,
  party: hit.name,
  payments: entries(form, 'pays').filter((p) => p.amount),
  side,
})

const auto = (tr, n = toNum(cell(tr, 'qty').value) * toNum(cell(tr, 'unit').value)) => (cell(tr, 'total').value = n ? num(n) : '')
const sumOf = (form, k, name) => rows(form, k).reduce((s, tr) => s + toNum(cell(tr, name).value), 0)
const plain = (out, v) => {
  out.value = num(v)
}
const stamp = (out, v) => {
  const cap = document.createElement('small')
  cap.textContent = sense(v)
  out.dataset.sign = pole(v)
  out.title = cap.textContent
  out.replaceChildren(document.createTextNode(`${money(v)} `), cap)
}
const writers = { paid: plain, sum: plain }
const put = (out, v) => (writers[out.name] ?? stamp)(out, v)
const paintSign = (box) => {
  if (!box) return
  box.dataset.sign = pole(signed(box.querySelector('[name=sign]').value, box.querySelector('[name=debt]').value))
}
export const recalc = (form, { list, entities }, sum = sumOf(form, 'items', 'total'), paid = sumOf(form, 'pays', 'amount'), hit = tied(form, entities)) => {
  Object.entries({
    sum,
    ...balance(
      list,
      {
        entity_id: hit.entity?.id ?? null,
        id: toNum(form.serial.value),
        side: sideOf(form),
      },
      sum,
      paid,
      hit.entity?.debt,
    ),
  }).map(([k, v]) => put(form[k], v))
}

export const controls = (root) => [...root.querySelectorAll('input:not([type=hidden]):not([readonly]), select')]
const empty = (i) => (fields[i.name]?.gt ? !(toNum(i.value) > 0) : !i.value.trim())
const outOf = (i, n = toNum(i.value)) => (i.max !== '' && n > +i.max) || (i.min !== '' && n < +i.min)
const span = (i) => i.matches?.('[data-num]') && i.value !== '' && outOf(i)
export const hint = (i) => {
  if (!i?.setCustomValidity) return
  i.setCustomValidity((i.required && empty(i)) || span(i) ? t.need : '')
  i.ariaInvalid = `${!i.validity.valid}`
  i.title = i.validity.valid ? '' : t.need
}
export const gate = (root) => {
  const els = controls(root)
  els.map(hint)
  return els.every((i) => i.validity.valid || i.reportValidity())
}
const relax = (el) => ['editor', 'entities', 'born'].includes(el.form?.id) && hint(el)

const slot = (form, state, kind, side, id) => {
  if (!form.entity) return form.kind.insertAdjacentHTML('afterend', entitySelect(state.entities, kind, side, id, state.list))
  form.entity.innerHTML = entityOpts(state.entities, kind, id, state.list)
  form.entity.required = !!kind
}

const bindParty = {
  free(form) {
    form.entity?.remove()
    return { disabled: false, required: true }
  },
  tied(form, state, kind, side, hit) {
    slot(form, state, kind, side, hit.entity?.id ?? '')
    return { disabled: true, required: false, value: hit.name }
  },
}
const tune = (form, state, kind = form.kind.value, side = sideOf(form), hit = tied(form, state.entities)) => {
  const bind = hit.free ? bindParty.free : bindParty.tied
  Object.assign(form.party, bind(form, state, kind, side, hit))
  ;[form.entity, form.party].map(hint)
}

const steps = {
  line: (target) => auto(target.closest('tr')),
  sum: (target, state) => recalc(target.form, state),
  swap: (target, state) => (state.edit = read(target.form, state)),
  tune: (target, state) => tune(target.form, state),
}
const edits = {
  entity: ['tune', 'sum'],
  kind: ['tune', 'sum'],
  qty: ['line', 'sum'],
  side: ['tune', 'swap'],
  unit: ['line', 'sum'],
}
const edit = ({ target }, state) => (edits[target.name] ?? ['sum']).map((k) => steps[k](target, state))

const place = (
  el,
  next,
  keep = ascii(el.value.slice(0, el.selectionStart ?? 0)).replace(/\D/g, '').length,
  seen = { n: 0 },
  at = [...next].findIndex((c) => /\d/.test(ascii(c)) && ++seen.n === keep),
) => {
  const caret = keep ? (at < 0 ? next.length : at + 1) : 0
  el.value = next
  el.selectionStart = caret
  el.selectionEnd = caret
}
const mask = (el) => el.matches?.('input[data-num]:not([readonly])') && grouped(el.value) !== el.value && place(el, grouped(el.value))
export const beforeDigits = (e) =>
  e.target.matches?.('input[data-num]:not([readonly])') && e.data && !/delete|history/i.test(e.inputType) && ![...e.data].some((c) => /[\d۰-۹٠-٩٫.]/.test(c)) && e.preventDefault()
const onType = [
  (e) => mask(e.target),
  (e, state) => e.target.form?.id === 'editor' && edit(e, state),
  (e) => e.target.name === 'debt' && paintSign(e.target.closest('.signbox')),
  (e) => relax(e.target),
  (e) => dirty(e.target.form),
]
export const typed = (e, state) => onType.map((fn) => fn(e, state))
