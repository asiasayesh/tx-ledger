import { clash, draft, peek, prune, snap } from '@/remote.js'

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
  if (stale(gen)) return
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

const sendPath = async (path) => {
  const body = await draft(path)
  if (!body) return { ok: false, status: 0 }
  await q.ship()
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
  if (stale(gen) || localStorage.wiped === '1' || (await q.vacant?.())) return false
  if (!again && (await clash())) {
    const next = await allow()
    if (next === 'pulled') return true
    if (next !== 'go') return Promise.reject(held)
  }
  const sent = await sendPath('db.sqlite')
  if (sent.status === 409 && !again) {
    const next = await allow()
    if (next === 'pulled') return true
    if (next !== 'go') return Promise.reject(held)
    return upload(true, gen)
  }
  if (sent.status === 409) return Promise.reject(held)
  if (!sent.ok) return Promise.reject(bad(sent))
  if (stale(gen)) return false
  localStorage.sha = sent.sha ?? (await peek())
  const day = await sendPath(snap())
  if (day.limit || day.status === 429) return Promise.reject(rate)
  if (day.status === 409) await sendPath(snap())
  await prune()
  return !stale(gen)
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

const armed = () => q.ok && q.ship && q.send && localStorage.remote === 'on' && localStorage.out === '1' && localStorage.wiped !== '1'
const run = () => (q.busy ? (q.more = true) : armed() && !q.hold && go())

export const bind = (io) => Object.assign(q, io)

export const halt = () => {
  q.gen++
  q.more = false
  q.hold = false
  clearTimeout(q.timer)
}

export const flush = () => {
  q.hold = false
  if (localStorage.remote !== 'on' || !q.ship || localStorage.wiped === '1') return Promise.resolve(false)
  if (q.flight) return q.flight.then(() => flush())
  return go()
}

export const catchup = (ms = 0) => {
  if (!armed() || q.hold) return
  if (q.busy) return (q.more = true)
  due(ms)
}

export const mark = (ms = settle, ledger = true) => {
  if (ledger) delete localStorage.wiped
  if (localStorage.wiped === '1') return
  localStorage.out = '1'
  if (localStorage.remote !== 'on' || localStorage.auto !== 'on' || !q.ok) return
  catchup(ms)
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
