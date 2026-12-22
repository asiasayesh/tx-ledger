import { clash, draft, peek, prune, snap } from '@/remote.js'

const later = 30_000
const q = { ask: null, busy: false, flight: null, hold: false, more: false, ok: null, send: null, ship: null, take: null, timer: 0 }
const settle = 2000
const denied = Object.assign(new Error('remoteDenied'), { code: 'remoteDenied' })
const held = Object.assign(new Error('clash'), { code: 'clash' })

const due = (ms) => {
  clearTimeout(q.timer)
  q.timer = setTimeout(run, ms)
}

const finish = (sent) => {
  q.busy = false
  const follow = q.more
  q.more = false
  if (sent && !follow) delete localStorage.out
  if (localStorage.remote !== 'on') return
  if (q.hold) return
  if (!sent) return navigator.onLine && q.ok && due(later)
  if (follow) due(0)
}

const fail = (e) => {
  if (e?.code === 'clash') q.hold = true
  if (e?.code === 'remoteDenied') {
    q.ok = false
    dispatchEvent(new Event('sync'))
  }
  finish(false)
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

const upload = async (again) => {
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
    return upload(true)
  }
  if (sent.status === 409) return Promise.reject(held)
  if (!sent.ok) {
    if (!sent.status) return Promise.reject(new Error('offline'))
    return Promise.reject(denied)
  }
  localStorage.sha = sent.sha ?? (await peek())
  const day = await sendPath(snap())
  if (day.status === 409) await sendPath(snap())
  await prune()
  return true
}

const go = () => {
  q.busy = true
  q.more = false
  q.flight = Promise.try(upload).then(
    (ok) => {
      q.flight = null
      finish(ok)
      return ok
    },
    (e) => {
      q.flight = null
      fail(e)
      return false
    },
  )
  return q.flight
}

const armed = () => q.ok && q.ship && q.send && localStorage.remote === 'on' && localStorage.out === '1' && navigator.onLine
const run = () => (q.busy ? (q.more = true) : armed() && !q.hold && go())

export const bind = (io) => Object.assign(q, io)

export const flush = () => {
  q.hold = false
  if (localStorage.remote !== 'on' || !q.ship) return Promise.resolve(false)
  if (q.flight) return q.flight.then(() => flush())
  return go()
}

export const mark = (ms = settle) => {
  localStorage.out = '1'
  if (localStorage.remote !== 'on' || localStorage.auto !== 'on' || !q.ok || !navigator.onLine) return
  if (q.busy) return (q.more = true)
  due(ms)
}

export const arm = (ok) => {
  q.ok = ok
  if (ok && localStorage.out === '1') mark(0)
}

export const mode = (on = localStorage.remote === 'on') => {
  if (!on) return ''
  if (navigator.onLine && q.ok) return 'live'
  if (!navigator.onLine) return 'wait'
  return 'bad'
}

addEventListener('online', () => {
  q.hold = false
  if (localStorage.out === '1' && q.ok) mark(0)
})
