import '@/style.css'
import '@/doc.css'
import '@/print.css'
import { apply, letter, logoPreview } from '@/brand.js'
import { act, bootTheme, preview, restore, submit, toast } from '@/cmd.js'
import { beforeDigits, controls, forget, hint, pin, typed } from '@/form.js'
import { lang, setLang, t } from '@/i18n.js'
import { check, pull } from '@/remote.js'
import * as db from '@/store.js'
import { entityOpts, history, record, screen } from '@/view.js'

const $ = (s) => document.querySelector(s)

const regions = { list: history, record, screen }
const cache = {}
const mount = (id, html) => {
  const el = $(`#${id}`)
  el.innerHTML = html
  cache[id] = html
  const form = el.querySelector('#editor, #entities, #born')
  if (id === 'screen') {
    el.ariaLabel = state.born ? t.addEntity : state.edit?.fresh ? t.new : t.edit
    if (html && !el.open) {
      el.showModal()
      const focus =
        form?.querySelector('[autofocus]') ?? form?.querySelector('[name=kind]')
      focus?.focus()
    }
    if (!html) {
      forget('editor')
      if (el.open) el.close()
    }
  }
  if (!form) return
  pin(form)
  controls(form).map(hint)
}
const fillEntities = (
  sel = $('#filters [name=entity]'),
  html = entityOpts(
    state.entities,
    null,
    state.filter.entity ?? '',
    state.list,
  ),
) => {
  if (!sel || html === fillEntities.html) return
  fillEntities.html = html
  sel.innerHTML = html
}
const paint = () => {
  fillEntities()
  $('#filters [data-act=ledger]').disabled = !state.filter.entity
  Object.entries(regions)
    .map(([id, view]) => [id, view(state)])
    .filter(([id, html]) => cache[id] !== html)
    .map(([id, html]) => mount(id, html))
}

const schedule = () => {
  schedule.id ||= requestAnimationFrame(() => {
    schedule.id = 0
    paint()
  })
}
const ticket = { n: 0 }
const from = (n) => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - n + 1)
  return d.getTime()
}
const docs = (days, mine = ++ticket.n) =>
  Promise.all(
    (+days > 0 ? state.list.filter((r) => r.at >= from(+days)) : []).map((r) =>
      db.get(r.id),
    ),
  ).then((rows) => mine === ticket.n && rows.filter(Boolean))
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
    layout: localStorage.layout === 'rows' ? 'rows' : 'cards',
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

const reload = async () => {
  ;[state.list, state.entities] = await Promise.all([
    db.list(),
    db.entities(),
    db.brand().then(apply),
  ])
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
const ctx = () => ({ drop, paint, reload, route, state })

const routes = {
  '': async () => ({ cur: null, edit: null, span: null }),
  edit: async (id) =>
    db.get(id).then((r) => ({
      cur: r ?? null,
      edit: r && !r.cancelled ? r : null,
      span: null,
    })),
  entities: async () => {
    await reload()
    return { cur: null, edit: null, span: null }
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
      span: null,
      list: await db.list(),
    }
  },
}

let routed = 0
const route = async () => {
  const hash = location.hash
  const mine = ++routed
  const [, id = '', verb = 'view'] = hash.split('/')
  const next = await (routes[id] ?? routes[verb])(id)
  if (mine !== routed || location.hash !== hash) return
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

const loadFile = (target) =>
  restore(target.files[0], target.name, ctx()).finally(() => {
    target.value = ''
  })
const signs = { remoteEmpty: 'zero', remoteOk: 'plus' }
const hints = [
  ['backupHint', 'backupRemote'],
  ['mergeHint', 'mergeRemote'],
  ['replaceHint', 'replaceRemote'],
]
const paintRemote = (key = paintRemote.key) => {
  const el = $('#io [data-remote]')
  paintRemote.key = key
  if (!el) return
  el.textContent = key ? t[key] : ''
  if (key) el.dataset.sign = signs[key] ?? 'minus'
  if (!key) delete el.dataset.sign
}
const probe = () => {
  clearTimeout(probe.id)
  if (localStorage.remote !== 'on') return paintRemote('')
  probe.id = setTimeout(
    () => check().then(paintRemote, (e) => paintRemote(e.message)),
    400,
  )
}
const showRemote = (form = $('#io')) => {
  const on = localStorage.remote === 'on'
  form.elements.repo.value = localStorage.repo ?? ''
  form.elements.token.value = localStorage.pat ?? ''
  form.elements.remote.value = on ? 'on' : ''
  form.querySelector('.remote').hidden = !on
  hints.map(([off, live]) => {
    const el = form.querySelector(`[data-t="${off}"], [data-t="${live}"]`)
    el.dataset.t = on ? live : off
    el.textContent = t[el.dataset.t]
  })
  paintRemote()
}
const saveRemote = ({ name, value }) => {
  localStorage[name === 'token' ? 'pat' : name] = value
  if (name === 'remote') showRemote()
  probe()
}
const fromRemote = async (e) => {
  const input = e.target
    .closest('#settings label')
    ?.querySelector('input[type=file]')
  if (!input || input.name === 'logo' || localStorage.remote !== 'on') return
  e.preventDefault()
  const bytes = await pull()
  if (!bytes) return
  restore(new File([bytes], 'db.sqlite'), input.name, ctx())
}
const blockEnter = (e) => {
  if (e.key !== 'Enter' || !e.target.matches('#io [name=repo], #io [name=token]'))
    return
  e.preventDefault()
}
const ioAct = {
  logo: (target) => target.files[0] && logoPreview(target),
  merge: loadFile,
  remote: saveRemote,
  replace: loadFile,
  repo: saveRemote,
  token: saveRemote,
}
const inputs = {
  filters: ({ target }) => {
    state.filter = Object.fromEntries(new FormData(target.form))
    target.name === 'days' && show()
  },
  io: ({ target }) => ioAct[target.name]?.(target),
}

const split = $('#split')
const rtl = () => document.dir === 'rtl'
const keys = { ArrowLeft: -16, ArrowRight: 16 }
const setW = (w) => {
  const next = Math.round(w)
  document.body.style.setProperty('--w', `${next}px`)
  localStorage.w = next
  split.ariaValueNow = next
}

const pick =
  'input:is(:not([type]), [type=text], [type=search]):not([readonly])'
const grab = (e) => e.target.matches(pick) && e.target.select()
const drag = (e) => {
  e.preventDefault()
  split.setPointerCapture(e.pointerId)
}
const slide = (e) =>
  split.hasPointerCapture(e.pointerId) &&
  setW(rtl() ? innerWidth - e.clientX : e.clientX)
const nudge = (e) =>
  keys[e.key] &&
  setW($('#history').offsetWidth + keys[e.key] * (rtl() ? -1 : 1))
const type = (e) => {
  typed(e, state)
  inputs[e.target.form?.id]?.(e)
}
const shut = () => {
  if (state.born) {
    location.hash = '#/entities'
    return
  }
  if (!state.edit) return
  location.hash = state.edit.fresh ? '#/' : `#/${state.edit.id}`
}
const offer = {}
const standalone = () => matchMedia('(display-mode: standalone)').matches
const showInstall = (on) =>
  [...document.querySelectorAll('[data-install]')].map(
    (el) => (el.hidden = !on),
  )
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
const press = (e) => {
  grab(e)
  const el = e.target.closest('[data-act]')
  if (el?.dataset.act === 'install') return install()
  act(el, ctx())
  if (el?.dataset.act === 'lang') paintRemote()
}
const send = (e) => {
  if (e.target.method === 'dialog') return
  e.preventDefault()
  submit(e, ctx())
}
const fail = (e) => {
  e.preventDefault()
  toast('del', e.reason?.message || t.failed)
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
  [$('#settings'), 'pointerdown', fromRemote],
  [window, 'beforeinstallprompt', promptInstall],
  [window, 'appinstalled', clearInstall],
  [window, 'submit', send],
  [
    $('#settings'),
    'toggle',
    ({ newState }) => {
      if (newState !== 'open') return
      letter()
      showRemote()
      probe()
    },
  ],
  [window, 'hashchange', route],
  [window, 'beforeprint', () => preview(state)],
  [window, 'afterprint', () => $('#sheet').replaceChildren()],
  [window, 'unhandledrejection', fail],
]
wires.map(([el, ev, fn, opt]) => el.addEventListener(ev, fn, opt))

bootTheme()
setLang(localStorage.lang ?? lang())
showRemote()
probe()
setW(+localStorage.w || 340)
navigator.storage.persist()
await reload()
route()
if (import.meta.env.PROD)
  navigator.serviceWorker
    ?.register(`${import.meta.env.BASE_URL}sw.js`, {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    })
    ?.catch(() => {})
