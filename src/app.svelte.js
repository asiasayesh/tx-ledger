import * as db from '@/store.js'
import * as ledger from '@/ledger.js'
import { arm, bind, catchup, flush, halt, mode } from '@/sync.js'
import { blank, born, bornSnap, crew, crewSnap, draft, folkOf, paper, payload, putOf, snap } from '@/form.js'
import { check, peek, pull } from '@/remote.js'
import { day, lang, setLang, since, t } from '@/i18n.svelte.js'
import { flushSync } from 'svelte'

const root = document.documentElement
const scheme = matchMedia('(prefers-color-scheme: dark)')

export const palettes = ['ink', 'slate', 'sand', 'blue', 'sea', 'green', 'plum', 'rose']

const home = { id: '', name: 'home', split: true }
const named = {
  '': () => home,
  entities: (_, verb) => ({ id: '', name: verb === 'new' ? 'born' : 'entities', split: false }),
  new: () => ({ id: '', name: 'new', split: false }),
  span: () => ({ id: '', name: 'span', split: true }),
}
const record = {
  edit: (id) => ({ id, name: 'edit', split: false }),
  view: (id) => ({ id, name: 'view', split: true }),
}

export const parse = (hash = location.hash) => {
  const [, id = '', verb = 'view'] = hash.split('/')
  return (named[id] ?? record[verb] ?? named[''])(id, verb)
}

const good = (key) => key === 'remoteOk' || key === 'remoteEmpty'
const icon = `${import.meta.env.BASE_URL}icon512.png`
const logoOf = (b) => (b?.logo?.byteLength ? URL.createObjectURL(new Blob([b.logo], { type: b.mime || 'image/png' })) : icon)
const download = (bytes, name) => {
  const href = URL.createObjectURL(new Blob([bytes]))
  Object.assign(document.createElement('a'), { download: name, href }).click()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}
const note = (key, name) => [t[key], name].filter(Boolean).join(' · ')

class App {
  #turn = 0
  #held = location.hash
  #key = ''
  #pass = false
  #probe = { due: false, id: 0, n: 0, ran: false, wait: 0 }
  aside = $state(localStorage.aside !== 'off')
  auto = $state(localStorage.auto === 'on')
  base = $state('')
  ok = $state(null)
  pat = $state(localStorage.pat ?? '')
  proof = $state('')
  repo = $state(localStorage.repo ?? '')
  seeking = $state(false)
  born = $state(null)
  brand = $state.raw(null)
  cur = $state.raw(null)
  edit = $state(null)
  entities = $state.raw([])
  error = $state('')
  filter = $state({ days: '7', entity: '', from: '', mode: 'date', q: '', side: '', to: '' })
  list = $state.raw([])
  logo = $state(icon)
  look = $state('')
  missed = $state('')
  note = $state.raw({ n: 0, text: '', tone: '' })
  offer = $state.raw(null)
  online = $state(navigator.onLine)
  palette = $state(palettes.includes(localStorage.palette) ? localStorage.palette : 'ink')
  query = $state.raw(null)
  rank = $state({ col: 'date', dir: -1 })
  ready = $state(false)
  roster = $state(null)
  sheet = $state.raw(null)
  span = $state.raw([])
  remote = $state(localStorage.remote === 'on')
  route = $state.raw(parse())
  theme = $state(localStorage.theme || (scheme.matches ? 'dark' : 'light'))
  width = $state(+localStorage.w || 340)

  get lang() {
    return lang()
  }

  set lang(code) {
    setLang(code)
  }

  get link() {
    void this.ok
    void this.online
    return mode(this.remote)
  }

  creds = () => ({ on: this.remote, pat: this.pat, repo: this.repo.trim() })

  arm = (ok) => {
    arm(ok)
    this.ok = ok
  }

  commit = (row) => {
    if (row.repo !== (localStorage.repo ?? '').trim()) delete localStorage.sha
    localStorage.repo = row.repo
    localStorage.pat = row.pat
    localStorage.remote = 'on'
    this.arm(true)
  }

  retry = (full) => {
    this.#probe.wait = this.#probe.wait ? Math.min(this.#probe.wait * 2, 60_000) : 5_000
    this.#probe.id = setTimeout(() => this.probe(0, full), this.#probe.wait)
  }

  probe = (wait = 0, full = false) => {
    clearTimeout(this.#probe.id)
    const mine = ++this.#probe.n
    const row = this.creds()
    this.seeking = false
    if (row.pat !== (localStorage.pat ?? '') || row.repo !== (localStorage.repo ?? '').trim()) {
      halt()
      this.arm(null)
    }
    if (!row.on) return (this.proof = '')
    if (!navigator.onLine) return (this.#probe.due = true)
    const run = () => {
      if (mine !== this.#probe.n) return
      const next = this.creds()
      if (!next.on || !navigator.onLine) return (this.#probe.due = next.on)
      this.#probe.due = false
      this.#probe.ran = true
      this.seeking = true
      this.proof = ''
      const settle = (key, ok) => {
        if (mine !== this.#probe.n) return
        this.proof = key
        if (key === 'remoteBusy') return this.retry(full)
        if (!ok) return this.arm(false)
        this.#probe.wait = 0
        this.commit(next)
        if (full)
          return this.reconcile().then(
            () => catchup(),
            () => this.retry(full),
          )
      }
      check(next.repo, next.pat)
        .then(
          (key) => settle(key, good(key)),
          () => mine === this.#probe.n && this.retry(full),
        )
        .finally(() => mine === this.#probe.n && (this.seeking = false))
    }
    if (wait) return (this.#probe.id = setTimeout(run, wait))
    run()
  }

  setRemote = (on) => {
    this.remote = on
    if (on) return this.probe(0, true)
    clearTimeout(this.#probe.id)
    this.#probe.n++
    this.seeking = false
    halt()
    localStorage.remote = ''
  }

  showRemote = () => {
    const stored = { on: localStorage.remote === 'on', pat: localStorage.pat ?? '', repo: (localStorage.repo ?? '').trim() }
    const now = this.creds()
    const drifted = now.on !== stored.on || now.pat !== stored.pat || now.repo !== stored.repo
    this.repo = localStorage.repo ?? ''
    this.pat = stored.pat
    this.remote = stored.on
    this.auto = localStorage.auto === 'on'
    if (!drifted) return
    clearTimeout(this.#probe.id)
    this.#probe.n++
    this.seeking = false
    this.proof = ''
    if (stored.on) this.probe(0, true)
  }

  flipAuto = () => {
    this.auto = !this.auto
    localStorage.auto = this.auto ? 'on' : ''
    if (this.auto) catchup(0)
  }

  take = async () => {
    if (this.dirty && (await this.ask({ body: t.leaveAsk, ok: t.leave, title: t.leave })) !== 'ok') return false
    const bytes = await pull()
    if (!db.sound(bytes)) return (this.fail({ code: 'badDb' }), false)
    if ((await this.ask({ body: t.importAsk, ok: t.import, title: t.import })) !== 'ok') return false
    await db.load(bytes)
    localStorage.sha = await peek()
    delete localStorage.out
    delete localStorage.wiped
    await this.reset('restore', 'imported', t.repo)
    return true
  }

  cloud = () => flush().then((sent) => (sent ? this.toast('out', note('backed', t.repo)) : this.toast('del', t.failed)), this.fail)

  boot = () => {
    bind({ ask: () => this.ask({ body: t.clashAsk, ok: t.overwrite, pull: t.pull, title: t.clash }), send: db.send, ship: db.ship, take: this.take, vacant: db.vacant })
  }

  hello = () => {
    if (localStorage.remote === 'on') this.probe(0, true)
  }

  reconcile = async () => {
    if (localStorage.remote !== 'on' || !this.ok) return
    const sha = await peek()
    const local = localStorage.sha ?? ''
    const empty = !this.list.length && !this.entities.length
    const wiped = localStorage.wiped === '1'
    const pending = localStorage.out === '1'
    if (!sha) {
      if (!empty) localStorage.out = '1'
      return
    }
    if (sha === local) return
    if (empty && wiped) return this.take()
    if ((empty && !local) || (!pending && local)) return this.take()
    localStorage.out = '1'
  }

  wake = () => {
    this.online = navigator.onLine
    if (!this.online) return localStorage.remote === 'on' && db.copy()
    if (localStorage.remote === 'on') this.probe(0, true)
    navigator.serviceWorker?.getRegistration()?.then((reg) => reg?.update()?.catch(() => {}))
  }

  wire = (e) => {
    this.online = e.type === 'online'
    this.wake()
  }

  synced = () => (this.ok = false)

  get dirty() {
    if (this.edit) return snap(this.edit, this.entities) !== this.base
    if (this.roster) return crewSnap(this.roster, this.list) !== this.base
    if (this.born) return bornSnap(this.born) !== this.base
    return false
  }

  load = () =>
    Promise.all([db.list(), db.entities(), db.brand()]).then(
      ([list, entities, brand]) => {
        this.list = list
        this.entities = entities
        this.setBrand(brand)
        this.error = ''
        this.ready = true
        return this.open()
      },
      (e) => {
        this.error = e?.message || `${e}`
        this.ready = true
        this.toast('del', this.error)
      },
    )

  setBrand = (brand) => {
    if (this.logo.startsWith('blob:')) URL.revokeObjectURL(this.logo)
    this.brand = brand ?? null
    this.logo = logoOf(brand)
  }

  recent = (n = +this.filter.days) => Promise.all(this.list.filter((r) => !(n > 0) || r.at >= since(n)).map((r) => db.get(r.id))).then((rows) => rows.filter(Boolean))

  open = () => {
    const turn = ++this.#turn
    const { id, name } = this.route
    const key = `${name}:${id}`
    if ((this.edit || this.roster || this.born) && this.#key === key) return Promise.resolve()
    this.#key = key
    const rest = { born: null, cur: null, edit: null, missed: '', roster: null, span: [] }
    const hold = (edit) => {
      this.base = edit ? snap(edit, this.entities) : ''
      return { ...rest, edit, missed: edit || name === 'new' ? '' : id }
    }
    const jobs = {
      born: () => {
        const next = born()
        this.base = bornSnap(next)
        return Promise.resolve({ ...rest, born: next })
      },
      edit: () => db.get(+id).then((r) => hold(r ? draft(r) : null)),
      entities: () => {
        const roster = crew(this.entities, this.list)
        this.base = crewSnap(roster, this.list)
        return Promise.resolve({ ...rest, roster })
      },
      new: () => db.next().then((n) => hold(blank(n))),
      span: () => this.recent().then((span) => ({ ...rest, span })),
      view: () =>
        db
          .touch(+id)
          .then(() => Promise.all([db.get(+id), db.list()]))
          .then(([cur, list]) => ({ ...rest, cur: cur ?? null, list, missed: cur ? '' : id })),
    }
    return (jobs[name]?.() ?? Promise.resolve(rest)).then((next) => turn === this.#turn && Object.assign(this, next), this.fail)
  }

  sync = () => {
    const pass = this.#pass
    this.#pass = false
    if (!pass && this.dirty && location.hash !== this.#held) {
      const to = location.hash
      history.replaceState(null, '', this.#held || '#/')
      return this.leave(to)
    }
    this.#held = location.hash
    this.route = parse()
    return this.open()
  }

  leave = (hash) =>
    (this.dirty ? this.ask({ body: t.leaveAsk, ok: t.leave, title: t.leave }) : Promise.resolve('ok')).then((yes) => {
      if (yes !== 'ok') return
      this.#pass = true
      this.edit = null
      this.roster = null
      this.born = null
      this.go(hash)
    })

  rebase = (e) => {
    const prev = JSON.parse(this.base)
    this.base = JSON.stringify(this.roster.map((r) => (r.ref === e.ref ? e : prev.find((b) => b.ref === r.ref))).filter(Boolean))
  }

  refresh = (row, sent) => {
    const saved = this.entities.find((x) => x.id === row.ref)
    if (!saved) return
    if (JSON.stringify(folkOf(row, this.list)) !== sent) return
    Object.assign(row, crew([saved], this.list)[0])
  }

  keep = (row) => {
    const e = folkOf(row, this.list)
    const sent = JSON.stringify(e)
    return db.patch(e).then(() => {
      this.rebase(e)
      return this.load().then(() => {
        this.refresh(row, sent)
        this.toast('credit', t.saved)
      }, this.fail)
    }, this.fail)
  }

  make = () =>
    db.put(putOf(this.born)).then(() =>
      this.load().then(() => {
        this.#pass = true
        this.born = null
        this.go('#/entities')
        this.toast('credit', t.saved)
      }, this.fail),
    )

  drop = (row) =>
    this.ask({ body: t.delAsk, ok: t.del, title: `${row.party ?? ''}`.trim() || t.del }).then((yes) => {
      if (yes !== 'ok') return
      return db.drop(row.ref).then(() => {
        this.roster = this.roster.filter((e) => e.key !== row.key)
        this.base = JSON.stringify(JSON.parse(this.base).filter((e) => e.ref !== row.ref))
        return this.load().then(() => this.toast('credit', t.saved))
      }, this.fail)
    })

  save = async () => {
    const r = payload(this.edit, this.entities)
    if (this.edit.fresh) r.id = await db.next()
    return db.save(r).then(() => {
      this.#pass = true
      this.edit = null
      this.go(`#/${r.id}`)
      return this.load().then(() => this.toast('credit', t.saved))
    }, this.fail)
  }

  cancel = (id) => db.cancel(id).then(() => this.load(), this.fail)

  remove = (id) =>
    this.ask({ body: t.removeAsk, ok: t.remove, title: t.remove }).then((yes) => {
      if (yes !== 'ok') return
      return db.remove(id).then(() => {
        this.route = home
        this.cur = null
        this.go('#/')
        return this.load().then(() => this.toast('del', t.removed))
      }, this.fail)
    })

  saveBrand = async (letter, file) => {
    const logo = file && new Uint8Array(await file.arrayBuffer())
    return db
      .saveBrand({ ...letter, logo: logo ?? null, mime: file ? file.type || 'image/png' : null })
      .then(db.brand)
      .then((brand) => {
        this.setBrand(brand)
        this.toast('credit', t.letterSaved)
        return true
      }, this.fail)
  }

  clearLogo = () =>
    db
      .clearLogo()
      .then(db.brand)
      .then((brand) => (this.setBrand(brand), true), this.fail)

  exportFile = () =>
    db.dump().then((bytes) => {
      const name = `tx-ledger-${day(Date.now())}.sqlite3`
      download(bytes, name)
      this.toast('out', note('backed', name))
      return true
    }, this.fail)

  reset = (tone, key, name) => {
    this.#key = ''
    Object.assign(this, { born: null, edit: null, roster: null })
    if (!['', '#/'].includes(location.hash)) {
      this.#pass = true
      this.go('#/')
    }
    return this.load().then(() => (this.toast(tone, note(key, name)), true))
  }

  restore = async (file) => {
    if (!file) return
    if ((await this.ask({ body: t.importAsk, ok: t.import, title: t.import })) !== 'ok') return
    return file
      .arrayBuffer()
      .then((buf) => db.load(new Uint8Array(buf)))
      .then(() => this.reset('restore', 'imported', file.name), this.fail)
  }

  wipe = async () => {
    if ((await this.ask({ body: t.wipeAgain, ok: t.wipe, title: t.wipeAsk })) !== 'ok') return
    return db.wipe().then(() => this.reset('del', 'wiped'), this.fail)
  }

  offerInstall = (e) => {
    e.preventDefault()
    this.offer = matchMedia('(display-mode: standalone)').matches ? null : e
  }

  clearInstall = () => (this.offer = null)

  install = () => {
    this.offer?.prompt()
    this.offer = null
  }

  showing = () => (this.edit ? [paper(this.edit, this.entities)] : [this.cur, ...this.span].filter(Boolean))

  fillSheet = () => {
    const docs = this.sheet ? [] : this.showing()
    if (docs.length) this.sheet = { docs }
  }

  clearSheet = () => (this.sheet = null)

  press = (sheet) => {
    if (!sheet) return
    this.sheet = sheet
    flushSync()
    window.print()
  }

  print = (id) => (id == null ? Promise.resolve(this.showing()) : db.get(+id).then((r) => [r].filter(Boolean))).then((docs) => this.press(docs.length ? { docs } : null), this.fail)

  ledger = () => {
    const { entity, from, to } = this.filter
    const ent = this.entities.find((e) => e.id === +entity)
    if (!ent) return
    return Promise.all(this.list.filter((r) => r.entity_id === ent.id).map((r) => db.get(r.id))).then(
      (docs) => this.press({ ledger: { name: ent.name, ...ledger.account(ent.debt, docs.filter(Boolean), from, to) } }),
      this.fail,
    )
  }

  go = (hash) => (location.hash = hash)

  setTheme = (theme) => {
    this.theme = theme
    localStorage.theme = root.dataset.theme = theme
  }

  flipTheme = () => this.setTheme(this.theme === 'dark' ? 'light' : 'dark')

  follow = () => {
    if (!localStorage.theme) this.theme = scheme.matches ? 'dark' : 'light'
  }

  setPalette = (palette) => {
    this.palette = palettes.includes(palette) ? palette : 'ink'
    localStorage.palette = root.dataset.palette = this.palette
  }

  flipAside = () => {
    this.aside = !this.aside
    localStorage.aside = root.dataset.aside = this.aside ? '' : 'off'
  }

  setWidth = (w) => {
    this.width = Math.round(w)
    localStorage.w = this.width
    root.style.setProperty('--w', `${this.width}px`)
  }

  toast = (tone, text) => (this.note = { n: this.note.n + 1, text: `${text ?? ''}`, tone })

  ask = (q) => {
    const { promise, resolve } = Promise.withResolvers()
    this.query?.resolve(false)
    this.query = { body: '', ok: t.save, pull: '', title: '', ...q, resolve }
    return promise
  }

  settle = (value) => {
    this.query?.resolve(value)
    this.query = null
  }

  fail = (e) => this.toast('del', (e?.code && t[e.code]) || e?.message || (typeof e === 'string' ? e : t.failed))
}

export const app = new App()
scheme.addEventListener('change', app.follow)
