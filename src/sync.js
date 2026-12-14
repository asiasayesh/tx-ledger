import { draft } from '@/remote.js'

const later = 30_000
const q = { busy: false, flight: null, more: false, ok: null, send: null, ship: null, timer: 0 }
const settle = 2000
const denied = Object.assign(new Error('remoteDenied'), { code: 'remoteDenied' })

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
  if (!sent) return navigator.onLine && q.ok && due(later)
  if (follow) due(0)
}

const fail = (e) => {
  if (e?.code === 'remoteDenied') {
    q.ok = false
    dispatchEvent(new Event('sync'))
  }
  finish(false)
}

const upload = async () => {
  const body = await draft()
  if (!body) return false
  await q.ship()
  const sent = await q.send(body)
  const next = sent.status === 409 && (await draft())
  const again = next ? await q.send(next) : sent
  if (again.ok) return true
  if (!again.status) return Promise.reject(new Error('offline'))
  return Promise.reject(denied)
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
const run = () => (q.busy ? (q.more = true) : armed() && go())

export const bind = (io) => Object.assign(q, io)

export const flush = () => {
  if (localStorage.remote !== 'on' || !q.ship) return Promise.resolve(false)
  if (q.flight) return q.flight.then(() => flush())
  return go()
}

export const mark = (ms = settle) => {
  if (localStorage.remote !== 'on') return
  localStorage.out = '1'
  if (localStorage.auto !== 'on' || !q.ok || !navigator.onLine) return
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

addEventListener('online', () => localStorage.out === '1' && q.ok && mark(0))
