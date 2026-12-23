import { balance, effect, figures, net, sideOf, tally } from '@/ledger.js'
import { date, digits, lang, mark, money, num, pole, sense, signed, t, toNum, tr, ts, words } from '@/i18n.js'
import { fields, fit, grids, link as linked } from '@/fields.js'
import { hit, match, terms } from '@/search.js'
import brand from '@/brand.js'

const byName = (a, b) => `${a.name ?? ''}`.localeCompare(`${b.name ?? ''}`, lang())
export const order = { col: 'name', dir: 1 }
export const rank = { col: '', dir: 1 }
export const look = { q: '' }
const dirs = { 1: 'ascending', [-1]: 'descending' }
export const ranked = (c) => dirs[order.col === c && order.dir] || 'none'
export const listed = (c) => dirs[rank.col === c && rank.dir] || 'none'
export const flip = (c) => ((order.dir = order.col === c ? -order.dir : 1), (order.col = c))
export const turn = (c) => ((rank.dir = rank.col === c ? -rank.dir : 1), (rank.col = c))
const keys = { name: (r) => `${r.party ?? ''}`, sum: (r) => r.sum || 0 }
export const byRank = (a, b) => rank.col && rank.dir * cmp(keys[rank.col](a), keys[rank.col](b))
const cmp = (a, b) => ([a, b].every((x) => typeof x === 'number') ? a - b : `${a}`.localeCompare(`${b}`, lang()))
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`)

const sn = (id) => digits(String(id).padStart(3, '0'))
const bits = (...xs) => xs.filter(Boolean).join(' · ')
const badge = (r) => (r.cancelled ? `<b data-label data-tone="cancel">${t.cancelled}</b>` : '')
const owe = (r, n = effect(r)) => !r.cancelled && r.paid > 0 && r.sum > r.paid && `<small data-sign="${pole(n)}" title="${sense(n)}">${money(n)}</small>`
const link = (r, title, sub, cur) => `<div class="item"${r.cancelled ? ' data-off' : ''}>
  <a href="#/${r.id}"${r.id === cur ? ' aria-current="page"' : ''}><b>${h(title)}</b><small>${badge(r)}<span>${sub}</span></small><span class="amt"><b data-tone="${sideOf(r) === 'buy' ? 'cost' : 'debit'}">${num(r.sum)}</b>${owe(r) || ''}</span></a>
  <button type="button" data-act="print" data-tone="out" data-id="${r.id}">${t.print}</button>
</div>`

const modes = {
  date: (rows, cur) =>
    Object.entries(Object.groupBy(rows, (r) => date(r.at)))
      .map(([d, rs]) => `<h3>${d}</h3>${rs.map((r) => link(r, r.party, bits(`#${sn(r.id)}`, t[sideOf(r)]), cur)).join('')}`)
      .join(''),
  desc: (rows, cur, q, ws = terms(q)) =>
    rows
      .flatMap((r) => (r.descs.length ? r.descs : ['']).map((d) => [d, r]))
      .filter(([d, r]) => hit(ws, r, d))
      .toSorted(([a], [b]) => a.localeCompare(b, lang()))
      .map(([d, r]) => link(r, d, bits(h(r.party), `#${sn(r.id)}`, t[sideOf(r)], date(r.at)), cur))
      .join(''),
}

const blank = (k) => `<p class="hint">${t[k]}</p>`
const listing = (html) => html || blank('none')

export const history = ({ list, filter, cur }) => listing(modes[filter.mode](list.filter(match(filter)), cur?.id, filter.q ?? ''))

const th = (k, c, side) => (k === 'entities' && `<th data-act="sort" data-col="${c}" tabindex="0" aria-sort="${ranked(c)}">${ts(side, c)}</th>`) || `<th>${ts(side, c)}</th>`
const thead = (k, extra = '', side = 'sale') => `<thead><tr>${grids[k].cols.map((c) => th(k, c, side)).join('')}${extra}</tr></thead>`
const plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
const cross = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>'
const adder = (k, side, tone) =>
  `<button type="button" class="add" data-act="row" data-of="${k}"${tone ? ` data-tone="${tone}"` : ''} aria-label="${ts(side, grids[k].add)}" title="${ts(side, grids[k].add)}">${plus}</button>`
const caption = (k, cap) =>
  ({
    entities: `<caption><span><span>${cap}</span><input type="search" form="x" placeholder="${h(t.find)}" autocomplete="off"></span></caption>`,
  })[k] ??
  (cap && `<caption>${cap}</caption>`)
const grid = (k, body, cap = '', side = 'sale', tone = grids[k].tone) =>
  `<table class="${k}"${tone ? ` data-tone="${tone}"` : ''}>${caption(k, cap) || ''}${thead(k, '<th></th>', side)}<tbody>${body}</tbody></table>${k === 'entities' ? '' : adder(k, side, tone)}`

const bit = (k, v) => v && `${t[k]} ${h(digits(v))}`
const motto = () => tr(brand.tagline) || t.sample
const line = (html) => html && `<p>${html}</p>`
const defs = (rows) =>
  rows
    .filter(([, v]) => v)
    .map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`)
    .join('')
const head = (r, serial, party, extra = '', meta) => `
  <header>
    <hgroup>
      ${tr(brand.name) ? `<h1>${h(tr(brand.name))}</h1>` : ''}
      ${[h(motto()), bits(bit('phone', brand.phone), bit('fax', brand.fax)), bit('mobile', brand.mobile)].map(line).filter(Boolean).join('')}
    </hgroup>
    <img src="${brand.logo}" alt="">
    ${extra}
    <dl>${defs(
      meta ?? [
        [t.serial, serial],
        [t.date, date(r.at)],
      ],
    )}</dl>
  </header>
  ${party}`

const spell = (n) => (lang() === 'fa' ? `<p class="words"><span>${t.words}</span><span>${words(n)} ${t.currency}</span></p>` : '')
const owedRow = (n) => (n == null ? '' : `<p class="owed"><span>${t.prior}</span><b>${num(n)} ${t.currency}</b></p>`)
const itemCols = grids.items.cols.filter((c) => c !== 'row')
const itemCell = {
  description: (it) => `<td><bdi>${h(it.description)}</bdi></td>`,
  qty: (it) => `<td>${num(toNum(it.qty))}</td>`,
  total: (it) => `<td>${num(it.total)}</td>`,
  unit: (it) => `<td>${num(it.unit)}</td>`,
}
const cells = (it) => `<tr><td></td>${itemCols.map((k) => itemCell[k](it)).join('')}</tr>`

export const paper = (r, acts = '', side = sideOf(r), owed = null, sum = tally(r.items), shut = '') => `
  <article class="doc">
    ${shut}
    ${head(r, `${sn(r.id)}${r.cancelled ? ` <b>${t.cancelled}</b>` : ''}`, `<p class="party">${ts(side, 'party')} ${t[r.kind ?? '']}: <b>${h(r.party)}</b></p>`)}
    <table>${thead('items', '', side)}<tbody>${r.items.map(cells).join('')}</tbody></table>
    <footer>
      <p><span>${t.sum}</span><b>${num(sum)} ${t.currency}</b></p>
      ${spell(sum)}
      ${owedRow(owed)}
      ${acts}
    </footer>
  </article>`

const isoDate = (iso) => iso && date(new Date(`${iso}T00:00:00`))
const about = (row) => [{ prior: t.prior }[row.kind] ?? `${t[row.kind]} ${sn(row.id)}`, row.cancelled && `<b data-label>${t.cancelled}</b>`].filter(Boolean).join(' ')
const cell = (n) => (n ? num(n) : '')
const posted = (row) =>
  `<tr><td>${row.n ? digits(row.n) : ''}</td><td>${row.at ? date(row.at) : ''}</td><td>${about(row)}</td><td>${cell(row.debit)}</td><td>${cell(row.credit)}</td><td>${mark(row.bal)}</td><td>${num(Math.abs(row.bal))}</td></tr>`
const open = (bal) => ({
  bal,
  credit: Math.max(bal, 0),
  debit: Math.max(-bal, 0),
  kind: 'prior',
})
const cols = ['row', 'date', 'detail', 'debit', 'credit', 'mark', 'balance']
const hold = (n) => `${mark(n)} ${num(Math.abs(n))} ${t.currency}`
export const statement = ({ name, from, to, opening, lines }, close = lines.at(-1)?.bal ?? opening) => `
  <article class="doc ledger">
    ${head({}, '', `<p class="party">${t.statement}: <b>${h(name)}</b></p>`, '', [
      [t.from, isoDate(from)],
      [t.to, isoDate(to)],
    ])}
    <table>
      <thead><tr>${cols.map((k) => `<th>${t[k]}</th>`).join('')}</tr></thead>
      <tbody>${[open(opening), ...lines].map(posted).join('')}</tbody>
    </table>
    <footer>
      <p><span>${t.prior}</span><b>${hold(opening)}</b></p>
      <p><span>${t.debit}</span><b>${num(tally(lines, 'debit'))} ${t.currency}</b></p>
      <p><span>${t.credit}</span><b>${num(tally(lines, 'credit'))} ${t.currency}</b></p>
      <p><span>${t.closing}</span><b>${hold(close)}</b></p>
    </footer>
  </article>`

const due = {
  paid: (k, v) => `<output name="${k}" data-tone="credit">${num(v)}</output>`,
  signed: (k, v) => `<output name="${k}" data-sign="${pole(v)}" title="${sense(v)}">${money(v)} <small>${sense(v)}</small></output>`,
}
const dues = (v, keys = Object.keys(v), side = 'sale') => keys.map((k) => `<p class="due"><span>${ts(side, k)}</span>${(due[k] ?? due.signed)(k, v[k])}</p>`).join('')

const bar = (r) =>
  [
    `<a class="btn" data-tone="edit" href="#/${r.id}/edit">${t.edit}</a>`,
    `<button type="button" data-act="cancel" data-tone="cancel" data-id="${r.id}" aria-pressed="${r.cancelled ? 'true' : 'false'}">${t.cancelled}</button>`,
    `<button type="button" data-act="remove" data-tone="del" data-id="${r.id}">${t.remove}</button>`,
    `<button type="button" data-act="print" data-tone="out">${t.print}</button>`,
  ]
    .filter(Boolean)
    .join('')
const doc = (r, list, side = sideOf(r)) =>
  paper(r, `${dues(balance(list, r, r.sum, r.paid), r.entity_id ? undefined : ['paid', 'rest'], side)}<nav class="acts">${bar(r)}</nav>`, side, null, undefined, closer)

const req = 'required aria-invalid="false"'
const attr = (name, extra = '') => {
  const f = fields[name] ?? {}
  return [
    f.type === 'number' ? `type="text" inputmode="numeric" data-num${String(extra).includes('min=') ? '' : ` min="${f.min ?? 0}"`}` : '',
    f.required ? req : '',
    f.read ? 'readonly tabindex="-1"' : '',
    extra,
  ]
    .filter(Boolean)
    .join(' ')
}
const show = (name, value) => (fields[name]?.type === 'number' && value !== '' && value != null ? num(toNum(value)) : value)
const input = (name, value = '', attrs = '') => `<input name="${name}" value="${h(show(name, value))}" dir="auto" ${attrs}>`
const control = (name, value, extra) => input(name, value ?? '', attr(name, extra))
const opts = (pairs, cur) => pairs.map(([v, l, sign]) => `<option value="${h(v)}"${sign ? ` data-sign="${sign}"` : ''}${`${v}` === `${cur ?? ''}` ? ' selected' : ''}>${h(l)}</option>`).join('')
const kindOpts = (cur, blank) => opts([...(blank ? [['', blank]] : []), ...fields.kind.options.map((k) => [k, t[k]])], cur)
const standing = (e, list) => (e.debt || 0) + net(list, e.id)
const tallyN = (e, list) => list.filter((r) => r.entity_id === e.id).length
const field = {
  balance: standing,
  kind: (e) => `${t[e.kind] ?? ''}`,
  name: (e) => `${e.name ?? ''}`,
  phone: (e) => `${e.phone ?? ''}`,
  records: tallyN,
  row: (e) => e.id || 0,
}
export const byOrder = (list) => (a, b) => order.dir * cmp(field[order.col](a, list), field[order.col](b, list))
const slot = {
  balance: (tr) => signed(tr.querySelector('[name=sign]')?.value, tr.querySelector('[name=debt]')?.value),
  kind: (tr) => tr.querySelector('[name=kind]')?.selectedOptions[0]?.textContent ?? '',
  name: (tr) => tr.querySelector('[name=party]')?.value ?? '',
  phone: (tr) => tr.querySelector('[name=phone]')?.value ?? '',
  records: (tr) => toNum(tr.cells[4]?.textContent),
  row: (tr) => toNum(tr.cells[0]?.textContent),
}
export const lined = (a, b) => order.dir * cmp(slot[order.col](a), slot[order.col](b))
export const entityOpts = (entities, kind, id, list = []) =>
  opts(
    [
      ['', t.pick],
      ...entities
        .filter((e) => kind == null || fit(e, kind))
        .toSorted(byName)
        .map((e) => {
          const n = standing(e, list)
          return [e.id, `${e.name || t.need} · ${t[e.kind] ?? ''} · ${money(n)}`, pole(n)]
        }),
    ],
    id ?? '',
  )
export const entitySelect = (entities, kind, side, id, list) =>
  `<select name="entity" aria-invalid="${kind && !id ? 'true' : 'false'}" aria-label="${ts(side, 'party')}"${kind ? ' required' : ''}>${entityOpts(entities, kind, id, list)}</select>`
const tools = (attrs = '') => `<td class="tools"><button type="button" data-act="del" data-tone="del" aria-label="${t.del}"${attrs}>×</button></td>`
const pick = (name, values, cur, act) =>
  `<fieldset class="switch">${values.map((v) => `<label${act ? ` data-act="${name}" data-${name}="${v}"` : ''}><input type="radio" name="${name}" value="${v}"${v === cur ? ' checked' : ''}><span>${t[v]}</span></label>`).join('')}</fieldset>`
const row = (it = {}) => `<tr><td></td>${itemCols.map((name) => `<td>${control(name, it[name] || '')}</td>`).join('')}${tools()}</tr>`
const pay = ({ stamp = Date.now(), note, amount } = {}) =>
  `<tr><td></td><td><input type="hidden" name="stamp" value="${stamp}">${control('note', note)}</td><td>${date(stamp)}</td><td>${control('amount', amount || '')}</td>${tools()}</tr>`
const signBtn = (sign, on, glyph, label) =>
  `<label><small>${label}</small><button type="button" data-act="sign" value="${sign}" aria-pressed="${on}" aria-label="${label}" title="${label}">${glyph}</button></label>`
const signMarks = [
  ['plus', '+', 'theyOwe'],
  ['minus', '−', 'weOwe'],
]
const signbox = (n, sign = n < 0 ? 'minus' : 'plus') =>
  `<span class="signbox" data-sign="${pole(n)}"><input type="hidden" name="sign" value="${sign}"><span>${signMarks.map(([s, glyph, label]) => signBtn(s, sign === s, glyph, t[label])).join('')}</span>${control('debt', Math.abs(n))}</span>`
const ent = (e = {}, list = [], n = list.filter((r) => r.entity_id === e.id).length, due = standing(e, list)) =>
  `<tr><td>${e.id ? sn(e.id) : ''}</td><td><input type="hidden" name="ref" value="${e.id ?? ''}">${control('party', e.name)}</td><td>${control('phone', e.phone, 'type="tel" inputmode="tel"')}</td><td><select name="kind" ${attr('kind')}>${kindOpts(e.kind || 'person')}</select></td><td>${digits(n)}</td><td>${signbox(due)}</td>${tools(n && e.name?.trim() && e.kind !== 'other' ? ' disabled' : '')}</tr>`

export const lines = { entities: ent, items: row, pays: pay }

const party = (
  r,
  entities,
  list,
  kind = r.kind ?? '',
  side = sideOf(r),
  { free, entity, name } = linked(entities, {
    entity_id: r.entity_id,
    kind,
    party: r.party,
  }),
  nameAttrs = [`placeholder="${ts(side, 'partyName')}"`, free && `aria-invalid="${!name}" title="${name ? '' : t.need}"`, free && !name && 'required', !free && 'disabled'].filter(Boolean).join(' '),
) =>
  `<fieldset class="party"><select name="kind" required aria-invalid="${kind ? 'false' : 'true'}" aria-label="${t.kind}">${kindOpts(kind, t.kind)}</select>${free ? '' : entitySelect(entities, kind, side, entity?.id, list)}${input('party', name, nameAttrs)}</fieldset>`

const closer = `<a href="#/" aria-label="${t.close}" title="${t.close}">${cross}</a>`
const exit = () => `<button type="button" commandfor="screen" command="close" aria-label="${t.close}" title="${t.close}">${cross}</button>`
const editor = (
  r,
  list,
  entities,
  side = sideOf(r),
  { sum, ...bal } = figures(r, list, entities),
  sideField = {
    false: { extra: '', hidden: `<input type="hidden" name="side" value="${side}">` },
    true: { extra: pick('side', ['sale', 'buy'], side), hidden: '' },
  }[!!r.fresh],
) => `
  ${exit()}
  <form id="editor" class="doc" novalidate>
    <input type="hidden" name="at" value="${r.at}">
    <input type="hidden" name="serial" value="${r.id}">
    <input type="hidden" name="fresh" value="${r.fresh ? 1 : ''}">
    ${sideField.hidden}
    ${head(r, sn(r.id), party(r, entities, list, r.kind ?? '', side), sideField.extra)}
    ${grid('items', r.items.map(row).join(''), ts(side, 'items'), side)}
    ${grid('pays', r.payments.map(pay).join(''), ts(side, 'payments'), side)}
    <footer>
      <p><span>${t.sum}</span><output name="sum" data-tone="debit">${num(sum)}</output></p>
      ${dues(bal, undefined, side)}
      <nav class="acts">
        <button type="button" data-act="print" data-tone="out">${t.print}</button>
        <a class="btn" data-tone="cancel" href="#/${r.fresh ? '' : r.id}">${t.cancel}</a>
        <button class="primary">${t.save}</button>
      </nav>
    </footer>
  </form>`

const entry = () => `
  <form id="born" class="doc" novalidate>
    <label><span>${t.kind}</span><select name="kind" ${attr('kind')}>${kindOpts('person')}</select></label>
    <label><span>${t.name}</span>${control('party', '', 'autofocus')}</label>
    <label><span>${t.phone}</span>${control('phone', '', 'type="tel" inputmode="tel"')}</label>
    <div class="field"><span>${t.balance}</span>${signbox(0)}</div>
    <nav class="acts"><a class="btn" data-tone="cancel" href="#/entities">${t.cancel}</a><button class="primary">${t.save}</button></nav>
  </form>`

const team = (entities, list) => `
  <form id="entities" class="doc" novalidate>
    ${grid(
      'entities',
      entities
        .toSorted(byOrder(list))
        .map((e) => ent(e, list))
        .join(''),
      t.entities,
    )}
    <nav class="acts"><button type="button" data-act="revert" data-tone="cancel">${t.cancel}</button><button class="primary">${t.save}</button></nav>
  </form>`

const meta = (r) => [`#${sn(r.id)}`, t[sideOf(r)], date(r.at)]
const face = (r) =>
  `<a href="#/${r.id}"><b><span>${h(r.party)}</span>${badge(r)}</b><small>${meta(r)
    .map((s) => `<span>${s}</span>`)
    .join('')}</small><b data-tone="debit">${num(r.sum)}</b></a>`
const tile = (r) =>
  `<div class="item" data-party="${h(r.party)}"${r.cancelled ? ' data-off' : ''}>${face(r)}<button type="button" data-act="print" data-tone="out" data-id="${r.id}">${t.print}</button><a class="btn" data-tone="edit" href="#/${r.id}/edit">${t.edit}</a></div>`
const sorts = new Set(['name', 'sum'])
const heads = () =>
  `<div class="head"><div>${['name', 'serial', 'side', 'date', 'sum'].map((k) => (sorts.has(k) && `<span data-act="sort" data-col="${k}" tabindex="0" aria-sort="${listed(k)}">${t[k]}</span>`) || `<span>${t[k]}</span>`).join('')}</div><span></span><span></span></div>`
const empty = ({ list, filter }, rows = list.filter(match(filter))) =>
  rows.length
    ? `<header><h2>${t.recent}</h2><input type="search" placeholder="${h(t.find)}" autocomplete="off" value="${h(look.q)}"></header><nav class="rows">${heads()}${(rank.col ? rows.toSorted(byRank) : rows).map(tile).join('')}</nav>`
    : blank(list.length ? 'none' : 'empty')
const stack = (rows) => rows.map((r) => paper(r)).join('<hr class="cut">') || blank('none')

const shown = [
  [(s) => s.roster, (s) => team(s.entities, s.list)],
  [(s) => s.cur, (s) => doc(s.cur, s.list)],
  [(s) => s.span, (s) => stack(s.span)],
  [() => true, empty],
]
const opened = [
  [(s) => s.edit, (s) => editor(s.edit, s.list, s.entities)],
  [(s) => s.born, () => entry()],
  [() => true, () => ''],
]
const take = (rows, s) => rows.find(([on]) => on(s))[1](s)
export const record = (s) => take(shown, s)
export const screen = (s) => take(opened, s)
