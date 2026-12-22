import '@/cal.js'
import '@/doc.css'
import '@/print.css'
import '@/style.css'
import * as db from '@/store.js'
import { act, askClash, bootTheme, preview, restore, submit, takeRemote, toast } from '@/cmd.js'
import { apply, letter, logoPreview } from '@/brand.js'
import { arm, bind, mark, mode } from '@/sync.js'
import { beforeDigits, controls, forget, hint, pin, sift, telDrop, typed } from '@/form.js'
import { busy, hold } from '@/spin.js'
import { entityOpts, history, record, screen } from '@/view.js'
import { lang, setLang, t } from '@/i18n.js'
import { check } from '@/remote.js'
import { version } from '../package.json'

const $ = (s) => document.querySelector(s)
const regions = { list: history, record, screen }
const cache = {}
const screenLabel = [
  [(s) => s.born, () => t.addEntity],
  [(s) => s.edit?.fresh, () => t.new],
  [() => true, () => t.edit],
]
const dialog = {
  false: (el) => {
    forget('editor')
    if (el.open) el.close()
  },
  true: (el, form) => {
    if (el.open) return
    el.showModal()
    ;(form?.querySelector('[autofocus]') ?? form?.querySelector('[name=kind]'))?.focus()
  },
}
const mounted = {
  record: () => sift(),
  screen: (el, html, form) => {
    el.ariaLabel = screenLabel.find(([on]) => on(state))[1]()
    dialog[!!html](el, form)
  },
}
const mount = (id, html) => {
  const el = $(`#${id}`)
  el.innerHTML = html
  cache[id] = html
  const form = el.querySelector('#editor, #entities, #born')
  mounted[id]?.(el, html, form)
  if (!form) return
  pin(form)
  controls(form).map(hint)
}
const fillEntities = (sel = $('#filters [name=entity]'), html = entityOpts(state.entities, null, state.filter.entity ?? '', state.list)) => {
  if (!sel || html === fillEntities.html) return
  fillEntities.html = html
  sel.innerHTML = html
}
const tail = () => (tail.on = true)
const paint = () => {
  telDrop()
  fillEntities()
  $('#filters [data-act=ledger]').hidden = !state.filter.entity
  Object.entries(regions)
    .map(([id, view]) => [id, view(state)])
    .filter(([id, html]) => cache[id] !== html)
    .map(([id, html]) => mount(id, html))
  if (!(tail.on && state.roster && !state.born)) return
  tail.on = false
  $('#record').scrollTop = $('#record').scrollHeight
  scrollTo(0, document.documentElement.scrollHeight)
}
const schedule = () => (schedule.id ||= requestAnimationFrame(() => ((schedule.id = 0), paint())))
const ticket = { n: 0 }
const from = (n) => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - n + 1)
  return d.getTime()
}
const docs = (days, mine = ++ticket.n) => Promise.all(state.list.filter((r) => +days > 0 && r.at >= from(+days)).map((r) => db.get(r.id))).then((rows) => mine === ticket.n && rows.filter(Boolean))
const show = async () => {
  if (location.hash !== '#/span') return
  const rows = await docs(state.filter.days)
  if (location.hash === '#/span' && rows) state.span = rows
}
const state = new Proxy(
  {
    cur: null,
    edit: null,
    entities: [],
    filter: { days: '7', mode: 'date' },
    list: [],
    roster: false,
  },
  {
    set: (o, k, v) => {
      o[k] = v
      schedule()
      return true
    },
  },
)

const era = { n: 0 }
const bump = () => ++era.n
const reload = async (at = era.n) => {
  const [list, entities] = await Promise.all([db.list(), db.entities(), db.brand().then(apply)])
  if (at !== era.n) return
  state.list = list
  state.entities = entities
  if ($('#settings').open) letter()
}
const blank = (id) => ({
  at: Date.now(),
  entity_id: null,
  fresh: true,
  id,
  items: [],
  payments: [],
  side: 'sale',
})
const drop = (id) => (cache[id] = '')
const ctx = () => ({ bump, drop, paint, paintLink, paintRemote, reload, route, state, tail })

const quiet = { cur: null, edit: null, span: null }
const routes = {
  '': async () => quiet,
  edit: async (id) =>
    db.get(id).then((r) => ({
      cur: r ?? null,
      edit: r ?? null,
      span: null,
    })),
  entities: async () => {
    await reload()
    return quiet
  },
  new: async () => ({
    cur: null,
    edit: blank(await db.next()),
    span: null,
  }),
  span: async () => {
    await show()
    return { cur: null, edit: null }
  },
  view: async (id) => {
    await db.touch(id)
    return {
      cur: await db.get(id),
      edit: null,
      list: await db.list(),
      span: null,
    }
  },
}

let routed = 0
const route = async () => {
  const hash = location.hash
  const mine = ++routed
  const at = era.n
  const [, id = '', verb = 'view'] = hash.split('/')
  const next = await (routes[id] ?? routes[verb])(id)
  if (mine !== routed || location.hash !== hash || at !== era.n) return
  Object.assign(state, next, {
    born: id === 'entities' && verb === 'new',
    roster: id === 'entities',
  })
  const marks = [
    ['#span', id === 'span'],
    ['#bar a[data-t="records"]', id !== 'entities' && id !== 'new'],
    ['#bar a[href="#/entities"]', id === 'entities'],
  ]
  marks.map(([sel, on]) => ($(sel).ariaCurrent = on ? 'page' : null))
}

const loadFile = (target, el = target.form.querySelector('[data-act=import]')) =>
  busy(el, () => restore(target.files[0], ctx()))
    .catch(fail)
    .finally(() => {
      target.value = ''
    })
const signs = { remoteEmpty: 'zero', remoteOk: 'plus' }
const paintRemote = (key = paintRemote.key) => {
  const el = $('#io [data-remote]')
  const text = el?.querySelector('span')
  paintRemote.key = key
  if (!text) return
  text.textContent = key ? t[key] : ''
  delete el.dataset.sign
  if (key) el.dataset.sign = signs[key] ?? 'minus'
  paintAuto()
}
const good = (key) => key === 'remoteOk' || key === 'remoteEmpty'
const paintAuto = (form = $('#io')) => {
  const btn = form.querySelector('[name=auto]')
  btn.hidden = !(form.elements.remote.value === 'on' && good(paintRemote.key) && navigator.onLine)
  btn.ariaPressed = localStorage.auto === 'on' ? 'true' : 'false'
}
const creds = (form = $('#io')) => ({ on: form.elements.remote.value === 'on', pat: form.elements.token.value, repo: form.elements.repo.value.trim() })
const stored = () => ({ on: localStorage.remote === 'on', pat: localStorage.pat ?? '', repo: (localStorage.repo ?? '').trim() })
const edited = (row, now = stored()) => row.pat !== now.pat || row.repo !== now.repo
const commit = (row) => {
  const first = localStorage.remote !== 'on'
  if (row.repo !== (localStorage.repo ?? '').trim()) delete localStorage.sha
  localStorage.repo = row.repo
  localStorage.pat = row.pat
  localStorage.remote = 'on'
  arm(true)
  if (first && localStorage.auto === 'on') mark(0)
}
const probe = (wait = 0) => {
  clearTimeout(probe.id)
  const line = $('#io [data-remote]')
  const mine = (probe.n = (probe.n ?? 0) + 1)
  const row = creds()
  if (line) hold(line, false)
  if (edited(row)) arm(null)
  paintLink()
  if (!row.on) return paintRemote('')
  if (!navigator.onLine) return (probe.due = true)
  const run = () => {
    if (mine !== probe.n) return
    const next = creds()
    if (!next.on || !navigator.onLine) return (probe.due = next.on)
    probe.due = false
    probe.ran = true
    hold(line, true)
    paintRemote('')
    const kept = {
      false: () => arm(false),
      true: () => commit(next),
    }
    const settle = (key, ok) => {
      if (mine !== probe.n) return
      paintRemote(key)
      kept[ok]()
      paintLink()
    }
    check(next.repo, next.pat)
      .then(
        (key) => settle(key, good(key)),
        (e) => settle(e.message, false),
      )
      .finally(() => mine === probe.n && hold(line, false))
  }
  if (wait) return (probe.id = setTimeout(run, wait))
  run()
}
const labels = { bad: 'linkBad', live: 'linkLive', wait: 'linkWait' }
const ready = new Set(['live', 'wait'])
const flag = (el, v) => (v ? (el.dataset.link = v) : delete el.dataset.link)
const paintLink = () => {
  const el = $('#link')
  const tip = $('#link-tip')
  const on = $('#io').elements.remote.value === 'on'
  const link = mode(on)
  const key = (el.dataset.label = labels[link] ?? 'linkLocal')
  el.ariaLabel = tip.textContent = t[key]
  flag(el, link)
  flag(tip, link)
  $('#io button.primary').disabled = on && !ready.has(link)
  paintAuto()
}
const tune = (form = $('#io')) => {
  const on = form.elements.remote.value === 'on'
  form.querySelector('.remote').hidden = !on
  form.querySelector('[data-t=exportRemote]').hidden = !on
  form.querySelector('[data-act=cloud]').hidden = !on
  paintRemote()
  paintLink()
}
const showRemote = (form = $('#io')) => {
  const on = localStorage.remote === 'on'
  form.elements.repo.value = localStorage.repo ?? ''
  form.elements.token.value = localStorage.pat ?? ''
  form.querySelector(`[name=remote][value="${on ? 'on' : ''}"]`).checked = true
  tune(form)
}
const saveRemote = ({ name, value }) =>
  ({
    remote: () => {
      if (!value) localStorage.remote = ''
      tune()
      if (value) probe()
    },
    repo: () => probe(400),
    token: () => probe(400),
  })[name]?.()
const wake = () => {
  paintLink()
  if (localStorage.remote === 'on' && (!probe.ran || probe.due)) probe()
  navigator.serviceWorker?.getRegistration()?.then((reg) => reg?.update()?.catch(() => {}))
}
const fail = (e) => toast('del', e?.message || t.failed)
const blockEnter = (e) => {
  if (e.key !== 'Enter' || !e.target.matches('#io [name=repo], #io [name=token]')) return
  e.preventDefault()
}
const ioAct = {
  import: loadFile,
  logo: (target) => target.files[0] && logoPreview(target),
  remote: saveRemote,
  repo: saveRemote,
  token: saveRemote,
}
const inputs = {
  filters: ({ target }) => {
    state.filter = Object.fromEntries(new FormData(target.form))
    target.form.querySelector('[data-act=dates]').hidden = !(state.filter.from || state.filter.to)
    if (target.name === 'days') show()
  },
  io: ({ target }) => ioAct[target.name]?.(target),
}

const split = $('#split')
const rtl = () => document.dir === 'rtl'
const keys = { ArrowLeft: -16, ArrowRight: 16 }
const setW = (w) => {
  const next = Math.round(w)
  document.body.style.setProperty('--w', `${next}px`)
  localStorage.w = split.ariaValueNow = next
}
const aside = (on = localStorage.aside !== 'off', el = $('[data-act=aside]')) => (
  (localStorage.aside = document.documentElement.dataset.aside = on ? '' : 'off'),
  Object.assign(el, { ariaPressed: `${on}` }),
  (el.ariaLabel = el.title = t[(el.dataset.label = on ? 'hideList' : 'showList')])
)

const pick = 'input:is(:not([type]), [type=text], [type=search]):not([readonly])'
const grab = (e) => e.target.matches(pick) && e.target.select()
const drag = (e) => (e.preventDefault(), split.setPointerCapture(e.pointerId))
const slide = (e) => split.hasPointerCapture(e.pointerId) && setW(rtl() ? innerWidth - e.clientX : e.clientX)
const nudge = (e) => keys[e.key] && setW($('#history').offsetWidth + keys[e.key] * (rtl() ? -1 : 1))
const type = (e) => {
  typed(e, state)
  inputs[e.target.form?.id]?.(e)
}
const shut = () => {
  const hash = (state.born && '#/entities') || (state.edit && '#/')
  if (hash && location.hash !== hash) location.hash = hash
}
const leave = (e) => {
  if (e.key !== 'Escape' || e.target.closest?.('dialog')) return
  if (!(state.cur && !state.edit)) return
  location.hash = '#/'
}
const offer = {}
const standalone = () => matchMedia('(display-mode: standalone)').matches
const showInstall = (on) => [...document.querySelectorAll('[data-install]')].map((el) => (el.hidden = !on))
const clearInstall = () => {
  offer.event = null
  showInstall(false)
}
const install = () => {
  offer.event?.prompt()
  clearInstall()
}
const promptInstall = (e) => {
  e.preventDefault()
  offer.event = e
  showInstall(!standalone())
}
const local = {
  aside: () => aside(localStorage.aside === 'off'),
  auto: (el) => {
    const next = el.ariaPressed !== 'true'
    localStorage.auto = next ? 'on' : ''
    el.ariaPressed = `${next}`
    if (next) mark(0)
  },
  dates: (el) =>
    ['from', 'to'].map((name) => {
      const field = el.form.elements[name]
      field.value = ''
      field.dispatchEvent(new Event('input', { bubbles: true }))
    }),
  import: (el) => el.form.elements.import.click(),
  install,
}
const press = (e) => {
  grab(e)
  const el = e.target.closest('[data-act]')
  ;(local[el?.dataset.act] ?? ((node) => act(node, ctx())))(el)
}
const send = (e) => {
  if (e.target.method === 'dialog') return
  e.preventDefault()
  submit(e, ctx())
}
const wires = [
  [split, 'pointerdown', drag],
  [split, 'pointermove', slide],
  [split, 'keydown', nudge],
  [window, 'beforeinput', beforeDigits],
  [window, 'input', type],
  [$('#screen'), 'close', shut],
  [window, 'invalid', (e) => (e.target.ariaInvalid = 'true'), true],
  [window, 'focusin', grab],
  [window, 'mouseup', (e) => e.target.matches(pick) && e.preventDefault()],
  [window, 'click', press],
  [window, 'keydown', blockEnter],
  [window, 'keydown', leave],
  [window, 'keydown', (e) => ['Enter', ' '].includes(e.key) && e.target.matches?.('[data-act=sort]') && (e.preventDefault(), e.target.click())],
  [window, 'beforeinstallprompt', promptInstall],
  [window, 'appinstalled', clearInstall],
  [window, 'submit', send],
  [
    $('#settings'),
    'toggle',
    ({ newState }) => {
      if (newState === 'open') letter()
      showRemote()
    },
  ],
  [window, 'hashchange', route],
  [window, 'offline', () => (paintLink(), localStorage.remote === 'on' && db.copy())],
  [window, 'online', wake],
  [window, 'sync', paintLink],
  [window, 'beforeprint', () => preview(state)],
  [window, 'afterprint', () => $('#sheet').replaceChildren()],
  [
    window,
    'unhandledrejection',
    (e) => {
      e.preventDefault()
      fail(e.reason)
    },
  ],
]
wires.map(([el, ev, fn, opt]) => el.addEventListener(ev, fn, opt))
$('#settings [data-ver]').textContent = `v${version}`
bootTheme()
setLang(localStorage.lang ?? lang())
aside()
showRemote()
if (localStorage.remote === 'on') probe()
setW(+localStorage.w || 340)
bind({ ask: askClash, send: db.send, ship: db.ship, take: () => takeRemote(ctx()) })
if (localStorage.out === '1') mark()
navigator.storage.persist()
const boot = reload().then(route)
boot.finally(() => setTimeout(() => $('#splash')?.remove(), 800))
await boot
if (import.meta.env.PROD) {
  const had = !!navigator.serviceWorker?.controller
  const sw = navigator.serviceWorker
  sw?.addEventListener('controllerchange', () => had && location.reload(), { once: true })
  sw?.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL, updateViaCache: 'none' })?.catch(() => {})
}
