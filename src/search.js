import { ascii, since, span, t, text } from '@/i18n.svelte.js'
import { sideOf } from '@/ledger.js'

const folds = [
  [/[يىئ]/g, 'ی'],
  [/ك/g, 'ک'],
  [/[أإآ]/g, 'ا'],
  [/[ةۀ]/g, 'ه'],
  [/ؤ/g, 'و'],
  [/[\u200c\u0640]/g, ''],
  [/[\u064b-\u0652]/g, ''],
]
const norm = (s) => folds.reduce((v, [re, to]) => v.replace(re, to), ascii(s).toLowerCase()).trim()
const dist = (a, b) =>
  [...a]
    .reduce(
      (prev, ca) =>
        [...b].reduce(
          (row, cb, j) => {
            row.push(Math.min(row.at(-1) + 1, prev[j + 1] + 1, prev[j] + (ca === cb ? 0 : 1)))
            return row
          },
          [prev[0] + 1],
        ),
      [0, ...[...b].map((_, i) => i + 1)],
    )
    .at(-1)
const allow = (n) => +(n > 2) + +(n > 6)
const near = (w, s, n = norm(s), a = allow(w.length)) => n.includes(w) || n.split(/\s+/).some((p) => p && Math.abs(p.length - w.length) <= a && dist(w, p) <= a)
const bag = (r, d = '', side = sideOf(r)) => [r.party, d, `${r.kind} ${t[r.kind ?? '']} ${text(r.kind, 'fa')}`, t[side], text(side, 'fa')]

export const terms = (q) => norm(q).split(/\s+/).filter(Boolean)
export const seek = (q, s) => terms(q).every((w) => near(w, s))
export const hit = (ws, r, d) => ws.every((w) => bag(r, d).some((p) => near(w, p)))
export const match =
  ({ q = '', from, to, side, entity, days }, ws = terms(q)) =>
  (r) =>
    (!entity || r.entity_id === +entity) && (!side || sideOf(r) === side) && (!(+days > 0) || r.at >= since(+days)) && span(r.at, from, to) && (hit(ws, r) || r.descs.some((d) => hit(ws, r, d)))
