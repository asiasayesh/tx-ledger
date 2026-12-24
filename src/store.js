import { halt, mark } from '@/sync.js'
import { sideOf } from '@/ledger.js'

const worker = new Worker(new URL('./db.js', import.meta.url), {
  type: 'module',
})
const up = new Worker(new URL('./push.js', import.meta.url), { type: 'module' })
const pipe = new MessageChannel()
worker.postMessage({ op: 'port', port: pipe.port1 }, [pipe.port1])
up.postMessage({ port: pipe.port2 }, [pipe.port2])
const seen = () => {
  const on = document.visibilityState === 'visible'
  worker.postMessage({ on, op: 'seen' })
  if (on) worker.postMessage({ op: 'resume' })
}
const life = [
  ['pagehide', () => (worker.postMessage({ on: false, op: 'seen' }), worker.postMessage({ op: 'pause' }))],
  ['pageshow', seen],
  ['visibilitychange', seen],
]
life.map(([ev, fn]) => addEventListener(ev, fn))
seen()
const pending = new Map()
const ups = new Map()
up.onmessage = ({ data: { id, limit, ok, sha, status } }) => {
  ups.get(id)?.({ limit, ok, sha, status })
  ups.delete(id)
}

worker.onmessage = ({ data: { id, value, error } }) => {
  const wait = pending.get(id)
  if (!wait) return
  wait[error ? 1 : 0](error ? new Error(error) : value)
  pending.delete(id)
}

const call = (op, ...args) => {
  const id = crypto.randomUUID()
  const { promise, resolve, reject } = Promise.withResolvers()
  pending.set(id, [resolve, reject])
  worker.postMessage({ args, id, op })
  return promise
}

const exec = (sql, ...bind) => call('exec', sql, bind)
export const copy = () => call('copy')
const snap = () => {
  clearTimeout(snap.id)
  snap.id = setTimeout(copy, 2000)
}
const magic = [0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6f, 0x72, 0x6d, 0x61, 0x74, 0x20, 0x33, 0]
export const sound = (bytes) => bytes?.length > 16 && magic.every((b, i) => bytes[i] === b)
const wrote = (job, keep, ledger = true) =>
  job.then((value) => {
    mark(undefined, ledger)
    if (!keep) snap()
    return value
  })
const num = (v) => Number(v) || 0
const row = (r) => ({
  ...r,
  base: num(r.base),
  entity_id: r.entity_id == null ? null : Number(r.entity_id),
  id: num(r.id),
  paid: num(r.paid),
  sum: num(r.sum),
})

const ledger = `SELECT r.*, coalesce(e.name, r.party) party, coalesce(e.kind, 'other') kind, coalesce(e.debt, 0) base,
  (SELECT coalesce(sum(total), 0) FROM items WHERE record_id = r.id) sum,
  (SELECT coalesce(sum(amount), 0) FROM payments WHERE record_id = r.id) paid,
  (SELECT group_concat(description, char(31)) FROM items WHERE record_id = r.id) descs
  FROM records r LEFT JOIN entities e ON e.id = r.entity_id`

export const list = () =>
  exec(`${ledger} ORDER BY r.at DESC`).then((rows) =>
    rows.map((r) => ({
      ...row(r),
      descs: (r.descs ?? '').split('\x1f').filter(Boolean),
    })),
  )

export const get = async (id) => {
  const [r] = await exec(`${ledger} WHERE r.id = ?`, id)
  return (
    r && {
      ...row(r),
      items: await exec('SELECT * FROM items WHERE record_id = ? ORDER BY n', id),
      payments: await exec('SELECT amount, at stamp, note FROM payments WHERE record_id = ? ORDER BY n', id),
    }
  )
}

export const next = () => exec('SELECT coalesce(max(id), 0) + 1 id FROM records').then(([r]) => num(r.id))
export const touch = (id) => exec('UPDATE records SET opened = ? WHERE id = ?', Date.now(), id)

const kept = 'ON CONFLICT (id) DO UPDATE SET entity_id = excluded.entity_id, party = excluded.party, side = excluded.side'
const otherOf = `kind = 'other' AND trim(name) = trim(?)`
const recordSql = `INSERT INTO records (id, entity_id, party, at, side) VALUES (?, ?, ?, ?, ?) ${kept}`
const otherSql = `INSERT INTO records (id, entity_id, party, at, side) VALUES (?, (SELECT id FROM entities WHERE ${otherOf} ORDER BY id LIMIT 1), trim(?), ?, ?) ${kept}`
const ensureSql = `INSERT INTO entities (name, kind, debt) SELECT trim(?), 'other', 0 WHERE NOT EXISTS (SELECT 1 FROM entities WHERE ${otherOf})`
const detach = (where) => `UPDATE records SET party = coalesce(nullif(party, ''), (SELECT name FROM entities WHERE id = records.entity_id)), entity_id = NULL WHERE ${where}`

const named = (r, side) => [
  [ensureSql, [r.party, r.party]],
  [otherSql, [r.id, r.party, r.party, r.at, side]],
]
const linked = (r, side) =>
  [[recordSql, [r.id, r.entity_id, r.party || null, r.at, side]], r.entity_id && r.party && ['UPDATE entities SET name = ? WHERE id = ?', [r.party, r.entity_id]]].filter(Boolean)
const recordOf = (r, side = sideOf(r)) => (r.kind === 'other' && r.party ? named : linked)(r, side)
const linesOf = (r) => [
  ...['items', 'payments'].map((k) => [`DELETE FROM ${k} WHERE record_id = ?`, [r.id]]),
  ...r.items.map((it, n) => ['INSERT INTO items VALUES (?, ?, ?, ?, ?, ?)', [r.id, n, it.description, it.qty, it.unit, it.total]]),
  ...r.payments.map((p, n) => ['INSERT INTO payments VALUES (?, ?, ?, ?, ?)', [r.id, n, p.amount, p.stamp, p.note]]),
]
export const save = (r) => wrote(call('tx', [...recordOf(r), ...linesOf(r)]))

export const cancel = (id) => wrote(exec('UPDATE records SET cancelled = NOT ifnull(cancelled, 0) WHERE id = ?', id))
export const remove = (id) =>
  wrote(
    call('tx', [
      ['DELETE FROM payments WHERE record_id = ?', [id]],
      ['DELETE FROM items WHERE record_id = ?', [id]],
      ['DELETE FROM records WHERE id = ?', [id]],
    ]),
  )

const tel = (v) => `${v ?? ''}`.trim()
export const entities = () =>
  exec(`SELECT id, name, kind, ifnull(debt, 0) debt, ifnull(nullif(phone, '0'), '') phone FROM entities`).then((rows) => rows.map((e) => ({ ...e, debt: num(e.debt), id: num(e.id) })))
export const vacant = () => exec('SELECT (SELECT count(*) FROM records) + (SELECT count(*) FROM entities) n').then(([r]) => !num(r.n))
export const patch = (e) => wrote(exec('UPDATE entities SET name = ?, kind = ?, debt = ?, phone = ? WHERE id = ?', e.party, e.kind, e.debt, tel(e.phone), e.ref))
export const put = (e) => wrote(exec('INSERT INTO entities (name, kind, debt, phone) VALUES (?, ?, ?, ?)', e.name, e.kind, e.debt ?? 0, tel(e.phone)))
export const wipe = () =>
  copy().then(() =>
    call(
      'tx',
      ['payments', 'items', 'records', 'entities'].map((k) => [`DELETE FROM ${k}`]),
    ).then((value) => {
      halt()
      localStorage.wiped = '1'
      delete localStorage.out
      delete localStorage.sha
      return value
    }),
  )
export const drop = (id) =>
  wrote(
    call('tx', [
      [detach('entity_id = ?'), [id]],
      [`DELETE FROM entities WHERE id = ?`, [id]],
    ]),
  )

export const dump = () => call('dump')
export const ship = () => call('ship')
export const send = (body) => {
  const id = crypto.randomUUID()
  const { promise, resolve } = Promise.withResolvers()
  ups.set(id, resolve)
  up.postMessage({ ...body, id })
  return promise
}
export const load = (bytes) => (sound(bytes) ? (halt(), copy().then(() => wrote(call('load', bytes), true))) : Promise.reject(Object.assign(new Error('badDb'), { code: 'badDb' })))

const brandSql = `INSERT INTO brand (id, name, tagline, phone, fax, mobile, logo, mime) VALUES (1, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT (id) DO UPDATE SET name = excluded.name, tagline = excluded.tagline, phone = excluded.phone, fax = excluded.fax, mobile = excluded.mobile,
  logo = coalesce(excluded.logo, brand.logo), mime = coalesce(excluded.mime, brand.mime)`

export const brand = () => exec('SELECT name, tagline, phone, fax, mobile, logo, mime FROM brand WHERE id = 1').then(([row]) => row)
export const saveBrand = (row) => wrote(exec(brandSql, row.name, row.tagline, row.phone, row.fax, row.mobile, row.logo, row.mime), false, false)
export const clearLogo = () => wrote(exec('UPDATE brand SET logo = NULL, mime = NULL WHERE id = 1'), false, false)
