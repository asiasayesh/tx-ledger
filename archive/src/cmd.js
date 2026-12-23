import * as db from '@/store.js'
import { account, figures, net, sideOf, tally } from '@/ledger.js'
import { apply, follow, letter, showLogo, values } from '@/brand.js'
import { controls, dirty, entries, gate, hint, read, recalc } from '@/form.js'
import { day, setLang, signed, t, toNum } from '@/i18n.js'
import { flip, lined, lines, paper, ranked, statement, turn } from '@/view.js'
import { peek, pull } from '@/remote.js'
import { flush } from '@/sync.js'
import { spun } from '@/spin.js'

const $ = (s) => document.querySelector(s)

export const toast = (tone, text, el = $('#toast')) => {
  el.dataset.tone = tone
  el.textContent = text
  if (!el.matches(':popover-open')) el.showPopover()
  clearTimeout(toast.id)
  toast.id = setTimeout(() => {
    if (el.matches(':popover-open')) el.hidePopover()
  }, 2200)
}
const note = (tone, key, name) => {
  $('#settings').close()
  toast(tone, [t[key], name].filter(Boolean).join(' · '))
}
const download = (bytes, name) =>
  Object.assign(document.createElement('a'), {
    download: name,
    href: URL.createObjectURL(new Blob([bytes])),
  }).click()

const ask = ({ title, body, ok, pull }, dlg = $('#ask')) => {
  $('#ask-title').textContent = title
  $('#ask-body').textContent = body
  dlg.querySelector('[value=ok]').textContent = ok
  const extra = dlg.querySelector('[value=pull]')
  extra.hidden = !pull
  extra.textContent = pull ?? ''
  dlg.returnValue = ''
  dlg.showModal()
  return new Promise((resolve) => {
    const finish = (yes) => {
      if (finish.done) return
      finish.done = true
      resolve(yes)
    }
    dlg.onclose = () => finish(dlg.returnValue === 'ok' || dlg.returnValue === 'pull' ? dlg.returnValue : false)
    dlg.querySelector('form').onsubmit = (e) => {
      e.preventDefault()
      e.stopPropagation()
      finish(['ok', 'pull'].includes(e.submitter?.value) ? e.submitter.value : false)
      queueMicrotask(() => dlg.open && dlg.close())
    }
  })
}

const tone = () => localStorage.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
const keep = (k, v) => {
  localStorage[k] = v
  document.documentElement.dataset[k] = v
}
const setTheme = (s) => {
  keep('theme', s)
  Object.assign($('[data-act=theme]'), {
    ariaLabel: t[s],
    title: t[s],
  }).dataset.label = s
}
const setPalette = (s, buttons = [...document.querySelectorAll('[data-act=palette]')]) => {
  const name = buttons.find((b) => b.dataset.palette === s)?.dataset.palette ?? 'ink'
  keep('palette', name)
  buttons.map((b) => (b.ariaPressed = b.dataset.palette === name))
}
export const bootTheme = () => {
  $('[data-act=theme]').dataset.label = tone()
  if (localStorage.theme) document.documentElement.dataset.theme = localStorage.theme
  setPalette(localStorage.palette)
}

const back = async (reload) => {
  await reload()
  $('#settings').close()
  location.hash = '#/'
}
export const restore = async (file, { reload }) => {
  if (!file) return
  if (!(await ask({ body: t.importAsk, ok: t.import, title: t.import }))) return
  await db.load(new Uint8Array(await file.arrayBuffer()))
  await back(reload)
  note('restore', 'imported', file.name)
}

export const takeRemote = async ({ reload }) => {
  const bytes = await pull()
  if ((await ask({ body: t.importAsk, ok: t.import, title: t.import })) !== 'ok') return false
  await db.load(bytes)
  localStorage.sha = await peek()
  delete localStorage.out
  await back(reload)
  note('restore', 'imported', t.repo)
  return true
}

export const askClash = () => ask({ body: t.clashAsk, ok: t.overwrite, pull: t.pull, title: t.clash })

const carried = (r, { list, entities }) => (r.entity_id ? figures(r, list, entities).prior : null)
const draft = (state, form = $('#editor')) => form && read(form, state)
const showing = (state) => draft(state) || state.cur || (state.span?.length ? state.span : null)
const paintSheet = (rows, state) => {
  const list = (Array.isArray(rows) ? rows : [rows]).filter(Boolean)
  if (!list.length) return
  $('#sheet').innerHTML = list.map((r) => paper(r, '', sideOf(r), carried(r, state))).join('<hr class="cut">')
}
export const preview = (state) => $('#sheet').childElementCount || paintSheet(showing(state), state)

const acts = {
  cancel: async ({ dataset: { id } }, { route }) => {
    await db.cancel(+id)
    await route()
  },
  cloud: (el) =>
    spun(
      el,
      async () => {
        const sent = await flush()
        if (!sent) return toast('del', t.failed)
        note('out', 'backed', t.repo)
      },
      (e) => toast('del', e.message),
    ),
  del: async (el, { state, drop, reload }, form = el.form, tr = el.closest('tr'), ref = toNum(tr.querySelector('[name=ref]')?.value)) => {
    if (
      !(await ask({
        body: t.delAsk,
        ok: t.del,
        title: tr.querySelector('[name=party], [name=description], [name=note]')?.value.trim() || t.del,
      }))
    )
      return
    tr.remove()
    if (form.id === 'editor') recalc(form, state)
    dirty(form)
    if (!(ref && form.id === 'entities')) return
    db.drop(ref).then(
      () => {
        drop('record')
        reload()
        toast('credit', t.saved)
      },
      (err) => toast('del', err.message),
    )
  },
  export: (el) =>
    spun(
      el,
      async () => {
        const bytes = await db.dump()
        const name = `tx-ledger-${day(Date.now())}.sqlite3`
        download(bytes, name)
        note('out', 'backed', name)
      },
      (e) => toast('del', e.message),
    ),
  lang: (_, { state, paint, paintRemote, paintLink }) => {
    if (state.edit) state.edit = read($('#editor'), state)
    setLang(t.next)
    if ($('#settings').open) follow()
    paint()
    paintRemote()
    paintLink()
  },
  ledger: async (_, { state }) => {
    const { entity, from, to } = state.filter
    const ent = state.entities.find((e) => e.id === +entity)
    if (!ent) return
    const docs = (await Promise.all(state.list.filter((r) => r.entity_id === ent.id).map((r) => db.get(r.id)))).filter(Boolean)
    $('#sheet').innerHTML = statement({
      name: ent.name,
      ...account(ent.debt, docs, from, to),
    })
    print()
  },
  palette: ({ dataset: { palette } }) => setPalette(palette),
  print: async ({ dataset: { id } }, { state }) => {
    paintSheet(id ? await db.get(+id) : showing(state), state)
    print()
  },
  remove: async ({ dataset: { id } }, { reload }) => {
    if (!(await ask({ body: t.removeAsk, ok: t.remove, title: t.remove }))) return
    await db.remove(+id)
    location.hash = '#/'
    await reload()
    toast('del', t.removed)
  },
  revert: ({ form }, { drop, paint }) => {
    if (form?.id !== 'entities') return
    drop('record')
    paint()
  },
  row: ({ form, dataset: { of } }, _, body = form.querySelector(`.${of} tbody`)) => {
    body.insertAdjacentHTML('beforeend', lines[of]())
    controls(body.lastElementChild).map(hint)
    body.lastElementChild.querySelector('input:not([type=hidden])').focus()
    dirty(form)
  },
  sign: (el) => {
    const box = el.closest('.signbox')
    box.querySelector('[name=sign]').value = el.value
    ;[...box.querySelectorAll('[data-act=sign]')].map((b) => (b.ariaPressed = `${b === el}`))
    box.querySelector('[name=debt]').dispatchEvent(new Event('input', { bubbles: true }))
  },
  sort: (el, { drop, paint }, table = el.closest('table'), body = table?.tBodies[0]) => {
    if (!table) return (turn(el.dataset.col), drop('record'), paint())
    flip(el.dataset.col)
    ;[...body.rows].toSorted(lined).map((tr) => body.append(tr))
    ;[...table.tHead.rows[0].cells].map((th) => th.dataset.col && th.setAttribute('aria-sort', ranked(th.dataset.col)))
  },
  theme: () => setTheme({ dark: 'light', light: 'dark' }[tone()] ?? 'light'),
  unlogo: async (_, { paint }) => {
    await db.clearLogo()
    apply(await db.brand())
    paint()
    showLogo()
  },
  wipe: async (_, { reload }) => {
    if (!(await ask({ body: t.wipeAgain, ok: t.wipe, title: t.wipeAsk }))) return
    await db.wipe()
    await back(reload)
    note('del', 'wiped')
  },
}

const rowOf = (r, entities, e = entities.find((x) => x.id === r.entity_id)) => ({
  at: r.at,
  base: e?.debt || 0,
  cancelled: r.cancelled || 0,
  descs: r.items.map((i) => i.description).filter(Boolean),
  entity_id: r.entity_id,
  id: r.id,
  kind: e?.kind || r.kind || 'other',
  paid: tally(r.payments, 'amount'),
  party: e?.name || r.party,
  side: sideOf(r),
  sum: tally(r.items),
})
const place = ({ list, entities }, r) => [rowOf(r, entities), ...list.filter((x) => x.id !== r.id)].toSorted((a, b) => b.at - a.at)
const need = (fn) => async (e, ctx) => (gate(e.target) ? fn(e, ctx) : toast('del', t.need))
const submits = {
  born: need(async ({ target }, { drop, reload, tail }) => {
    await db.put({
      debt: signed(target.sign.value, target.debt.value),
      kind: target.kind.value,
      name: target.party.value.trim(),
      phone: target.phone.value.trim(),
    })
    drop('record')
    await reload()
    toast('credit', t.saved)
    location.hash = '#/entities'
    tail()
  }),
  editor: need(async ({ target }, { bump, reload, state }) => {
    const r = read(target, state)
    if (r.fresh) r.id = await db.next()
    await db.save(r)
    bump()
    state.list = place(state, r)
    state.edit = null
    location.hash = `#/${r.id}`
    reload()
    toast('credit', t.saved)
  }),
  entities: need(async ({ target }, { state, drop, reload }) => {
    await db.sync(
      entries(target, 'entities')
        .filter((e) => e.party)
        .map((e) => ({
          ...e,
          debt: signed(e.sign, e.debt) - net(state.list, e.ref),
        })),
    )
    drop('record')
    await reload()
    toast('credit', t.saved)
  }),
  io: async ({ target }, { paint }) => {
    if (target.querySelector('button.primary')?.disabled) return
    const file = target.elements.logo.files[0]
    const logo = file && { bytes: new Uint8Array(await file.arrayBuffer()), mime: file.type || 'image/png' }
    await db.saveBrand({
      ...values(target),
      logo: logo?.bytes ?? null,
      mime: logo?.mime ?? null,
    })
    apply(await db.brand())
    paint()
    letter(target)
    note('credit', 'letterSaved')
  },
}

export const act = (el, ctx) => acts[el?.dataset.act]?.(el, ctx)
export const submit = (e, ctx) => submits[e.target.id]?.(e, ctx)
