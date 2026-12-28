import { clash, draft, peek } from '@/remote.js'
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
  copy().then(() => {
    halt()
    return call(
      'tx',
      ['payments', 'items', 'records', 'entities'].map((k) => [`DELETE FROM ${k}`]),
    ).then((value) => {
      localStorage.wiped = '1'
      delete localStorage.out
      delete localStorage.sha
      return value
    })
  })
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

const later = 30_000
const q = { ask: null, busy: false, flight: null, gen: 0, hold: false, more: false, ok: null, send: null, ship: null, take: null, timer: 0, vacant: null }
const settle = 2000
const denied = Object.assign(new Error('remoteDenied'), { code: 'remoteDenied' })
const held = Object.assign(new Error('clash'), { code: 'clash' })
const rate = Object.assign(new Error('remoteBusy'), { code: 'remoteBusy' })
const down = Object.assign(new Error('offline'), { code: 'offline' })

const due = (ms) => {
  clearTimeout(q.timer)
  q.timer = setTimeout(run, ms)
}

const stale = (gen) => gen !== q.gen

const finish = (sent, gen) => {
  q.busy = false
  const follow = q.more
  q.more = false
  if (stale(gen)) return follow && due(0)
  if (sent && !follow) delete localStorage.out
  if (localStorage.remote !== 'on') return
  if (q.hold) return
  if (!sent) return
  if (follow) due(0)
}

const fail = (e, gen) => {
  if (stale(gen)) return finish(false, gen)
  if (e?.code === 'clash') q.hold = true
  if (e?.code === 'remoteDenied') {
    q.ok = false
    dispatchEvent(new Event('sync'))
  }
  if (e?.code === 'remoteBusy') due(later)
  finish(false, gen)
}

const blocked = async (gen) => stale(gen) || wiped() || !!(await q.vacant?.())
const stop = () => up.postMessage({ op: 'halt' })

const sendDb = async (gen) => {
  const body = await draft()
  if (!body) return { ok: false, status: 0 }
  if (await blocked(gen)) return { skip: true }
  await q.ship()
  if (await blocked(gen)) return (stop(), { skip: true })
  return q.send(body)
}

const allow = async () => {
  const pick = await q.ask?.()
  if (pick === 'ok') return 'go'
  if (pick === 'pull') return (await q.take?.()) ? 'pulled' : 'stop'
  return 'stop'
}

const bad = (sent) => {
  if (sent.limit || sent.status === 429) return rate
  if (sent.status === 422) return Object.assign(new Error('badDb'), { code: 'badDb' })
  return sent.status ? denied : down
}

const upload = async (again, gen) => {
  if (await blocked(gen)) return false
  if (!again && (await clash())) {
    if (await blocked(gen)) return false
    const next = await allow()
    if (await blocked(gen)) return false
    if (next === 'pulled') return true
    if (next !== 'go') return Promise.reject(held)
  }
  const sent = await sendDb(gen)
  if (sent.skip || (await blocked(gen))) return false
  if (sent.status === 409 && !again) {
    const next = await allow()
    if (await blocked(gen)) return false
    if (next === 'pulled') return true
    if (next !== 'go') return Promise.reject(held)
    return upload(true, gen)
  }
  if (sent.status === 409) return Promise.reject(held)
  if (!sent.ok) return Promise.reject(bad(sent))
  if (await blocked(gen)) return false
  const sha = sent.sha || (await peek())
  if (await blocked(gen)) return false
  localStorage.sha = sha
  return true
}

const go = () => {
  const gen = q.gen
  q.busy = true
  q.more = false
  q.flight = Promise.try(() => upload(false, gen)).then(
    (ok) => {
      q.flight = null
      finish(ok, gen)
      return ok
    },
    (e) => {
      q.flight = null
      fail(e, gen)
      return false
    },
  )
  return q.flight
}

const wiped = () => localStorage.wiped === '1'
const enabled = () => localStorage.remote === 'on' && !wiped()
const live = () => enabled() && q.ok && q.ship && q.send
const armed = () => live() && localStorage.out === '1'
const run = () => (q.busy ? (q.more = true) : armed() && !q.hold && go())

export const bind = (io) => Object.assign(q, io)

export const halt = () => {
  q.gen++
  q.more = false
  q.hold = false
  clearTimeout(q.timer)
  stop()
}

export const flush = () => {
  q.hold = false
  if (!enabled() || !q.ship) return Promise.resolve(false)
  if (q.flight) return q.flight.then(() => flush())
  return go()
}

export const catchup = (ms = 0) => {
  if (!armed() || q.hold) return
  if (q.busy) return (q.more = true)
  due(ms)
}

const mark = (ms = settle, ledger = true) => {
  if (ledger) delete localStorage.wiped
  if (wiped()) return
  localStorage.out = '1'
  if (localStorage.auto === 'on') catchup(ms)
}

export const arm = (ok) => {
  q.ok = ok
}

export const mode = (on = localStorage.remote === 'on') => {
  if (!on) return ''
  if (!navigator.onLine) return 'wait'
  if (q.ok) return 'live'
  return 'bad'
}

addEventListener('online', () => {
  q.hold = false
})
