import { absorb, adoptOthers, linkOthers, read, rows } from './merge.js'
import init from '@sqlite.org/sqlite-wasm'

const file = '/registry.sqlite3'
const keep = 7
const schema = `
  CREATE TABLE IF NOT EXISTS entities (id INTEGER PRIMARY KEY, name TEXT, kind TEXT, debt REAL DEFAULT 0);
  CREATE TABLE IF NOT EXISTS records (id INTEGER PRIMARY KEY, entity_id INTEGER, party TEXT, at INTEGER, opened INTEGER, cancelled INTEGER, side TEXT DEFAULT 'sale');
  CREATE TABLE IF NOT EXISTS items (record_id INTEGER, n INTEGER, description TEXT, qty TEXT, unit REAL, total REAL);
  CREATE TABLE IF NOT EXISTS payments (record_id INTEGER, n INTEGER, amount REAL, at INTEGER, note TEXT);
  CREATE INDEX IF NOT EXISTS items_record ON items (record_id);
  CREATE INDEX IF NOT EXISTS payments_record ON payments (record_id);
  CREATE TABLE IF NOT EXISTS brand (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT, tagline TEXT, phone TEXT, fax TEXT, mobile TEXT,
    logo BLOB, mime TEXT);`

const migrations = [
  ['records', 'cancelled', 'ALTER TABLE records ADD COLUMN cancelled INTEGER'],
  [
    'records',
    'entity_id',
    `
    ALTER TABLE records ADD COLUMN entity_id INTEGER;
    INSERT INTO entities (name, kind) SELECT DISTINCT party, kind FROM records;
    UPDATE records SET entity_id = (SELECT id FROM entities WHERE name IS records.party AND kind IS records.kind), party = NULL;
    ALTER TABLE records DROP COLUMN kind;`,
  ],
  ['records', 'party', 'ALTER TABLE records ADD COLUMN party TEXT'],
  ['entities', 'debt', 'ALTER TABLE entities ADD COLUMN debt REAL DEFAULT 0'],
  ['records', 'side', `ALTER TABLE records ADD COLUMN side TEXT DEFAULT 'sale'`],
]

const wipeAged = `
  DROP TABLE IF EXISTS payments;
  DROP TABLE IF EXISTS items;
  DROP TABLE IF EXISTS records;
  DROP TABLE IF EXISTS entities;`

const migrate = (db) => {
  const cols = (table) => rows(db, `PRAGMA table_info(${table})`).map((c) => c.name)
  if (cols('entities').includes('role')) db.exec(wipeAged)
  db.exec(schema)
  migrations.filter(([table, col]) => !cols(table).includes(col)).map(([, , sql]) => db.transaction((tx) => tx.exec(sql)))
  db.transaction((tx) => linkOthers(tx))
  if (!rows(db, 'PRAGMA user_version')[0].user_version)
    db.transaction((tx) => {
      adoptOthers(tx)
      tx.exec('PRAGMA user_version = 1')
    })
}

const backup = async (pool) => {
  const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('backups', { create: true })
  const names = await Array.fromAsync(dir.keys())
  const name = `${new Date().toLocaleDateString('sv')}.sqlite3`
  if (names.includes(name)) return
  const out = await (await dir.getFileHandle(name, { create: true })).createWritable()
  await out.write(pool.exportFile(file))
  await out.close()
  await Promise.all(
    [...names, name]
      .toSorted()
      .slice(0, -keep)
      .map((n) => dir.removeEntry(n)),
  )
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const locked = (e) => e?.name === 'NoModificationAllowedError'
const channel = new BroadcastChannel('registry')
const gate = { asked: false, live: false, on: false, port: null, shown: true }
const slow = (op) => op === 'copy' || op === 'dump' || op === 'ship'
const install = (sqlite3, n = 0) =>
  sqlite3
    .installOpfsSAHPoolVfs({
      forceReinitIfPreviouslyFailed: !!n,
      name: 'registry',
      preserveOnInitFailure: true,
    })
    .catch((e) => {
      if (locked(e) && n < 5) {
        channel.postMessage('release')
        return wait(150 * (n + 1)).then(() => install(sqlite3, n + 1))
      }
      return Promise.reject(locked(e) ? new Error('registry file is still locked') : e)
    })

const boot = async () => {
  const sqlite3 = await init()
  const error = sqlite3.config.error
  sqlite3.config.error = () => {}
  const pool = await install(sqlite3).finally(() => (sqlite3.config.error = error))
  const open = () => {
    const db = new pool.OpfsSAHPoolDb(file)
    migrate(db)
    return db
  }
  const ctx = { db: open(), open, pool, sqlite3 }
  gate.live = true
  return ctx
}

const ready = boot()
const drop = (ctx) => {
  if (ctx.pool.isPaused()) return
  ctx.db.close()
  ctx.pool.pauseVfs()
}
const incoming = (sqlite3, bytes) => {
  const p = sqlite3.wasm.allocFromTypedArray(bytes)
  const db = new sqlite3.oo1.DB()
  const rc = sqlite3.capi.sqlite3_deserialize(db.pointer, 'main', p, bytes.byteLength, bytes.byteLength, sqlite3.capi.SQLITE_DESERIALIZE_FREEONCLOSE | sqlite3.capi.SQLITE_DESERIALIZE_RESIZEABLE)
  if (rc) {
    sqlite3.wasm.dealloc(p)
    db.close()
  }
  return db.checkRc(rc)
}

const replace = async (ctx, bytes) => {
  ctx.db.close()
  await Promise.try(() => ctx.pool.importDb(file, bytes)).finally(() => {
    ctx.db = ctx.open()
  })
}
const merge = (ctx, bytes) => {
  const src = incoming(ctx.sqlite3, bytes)
  return Promise.try(() => {
    migrate(src)
    return ctx.db.transaction((db) => absorb(db, read(src)))
  }).finally(() => src.close())
}

const loads = { merge, replace }
const ops = {
  copy: (ctx) => backup(ctx.pool).catch(console.warn),
  dump: (ctx) => ctx.pool.exportFile(file),
  exec: (ctx, sql, bind) => rows(ctx.db, sql, bind),
  load: (ctx, bytes, mode) => (loads[mode] ?? merge)(ctx, bytes).then(() => true),
  pause: drop,
  resume: async (ctx) => {
    if (!ctx.pool.isPaused()) return
    await ctx.pool.unpauseVfs()
    ctx.db = ctx.open()
  },
  ship: (ctx, bytes = ctx.pool.exportFile(file)) => (gate.port.postMessage(bytes, [bytes.buffer]), true),
  tx: (ctx, stmts) => ctx.db.transaction((db) => stmts.map(([sql, bind]) => rows(db, sql, bind))),
}

const waitq = []
const kick = () => {
  if (gate.on) return
  const i = waitq.findIndex((m) => !slow(m.op))
  const msg = i < 0 ? waitq.shift() : waitq.splice(i, 1)[0]
  if (!msg) return
  gate.on = true
  ready
    .then((ctx) => ops[msg.op](ctx, ...(msg.args ?? [])))
    .then(
      (value) => ({ id: msg.id, value }),
      (e) => ({ error: e.message, id: msg.id }),
    )
    .then((out) => {
      gate.on = false
      if (out.id) postMessage(out)
      kick()
    })
}
const enqueue = (op) => (waitq.push({ op }), kick())
self.onmessage = ({ data }) => {
  if (data.op === 'port') return (gate.port = data.port)
  if (data.op === 'seen') return ((gate.shown = data.on), !data.on && gate.asked && enqueue('pause'))
  waitq.push(data)
  kick()
}
channel.onmessage = () => ((gate.asked = true), gate.shown || !gate.live || enqueue('pause'))
ready.then(() => enqueue('copy'))
