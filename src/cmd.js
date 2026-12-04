import { apply, follow, letter, showLogo, values } from '@/brand.js'
import { controls, dirty, entries, gate, hint, read, recalc } from '@/form.js'
import { setLang, signed, t, toNum } from '@/i18n.js'
import { account, balance, net, tally } from '@/ledger.js'
import { push } from '@/remote.js'
import * as db from '@/store.js'
import { lines, paper, statement } from '@/view.js'

const $ = (s) => document.querySelector(s)

export const toast = (tone, text, el = $('#toast')) => {
  el.hidden = false
  el.dataset.tone = tone
  el.textContent = text
  clearTimeout(toast.id)
  toast.id = setTimeout(() => {
    el.hidden = true
  }, 2200)
}
const note = (tone, key, name) => {
  $('#settings').close()
  toast(tone, name ? `${t[key]} · ${name}` : t[key])
}
const filed = { merge: ['credit', 'merged'], replace: ['restore', 'replaced'] }
const download = (bytes, name) =>
  Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([bytes])),
    download: name,
  }).click()

export const ask = ({ title, body, ok }, dlg = $('#ask')) => {
  $('#ask-title').textContent = title
  $('#ask-body').textContent = body
  dlg.querySelector('[value=ok]').textContent = ok
  dlg.returnValue = ''
  dlg.showModal()
  return new Promise((resolve) => {
    const finish = (yes) => {
      if (finish.done) return
      finish.done = true
      resolve(yes)
    }
    dlg.onclose = () => finish(dlg.returnValue === 'ok')
    dlg.querySelector('form').onsubmit = (e) => {
      e.preventDefault()
      e.stopPropagation()
      finish(e.submitter?.value === 'ok')
      queueMicrotask(() => dlg.open && dlg.close())
    }
  })
}

const tone = () =>
  localStorage.theme ??
  (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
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
const setPalette = (
  s,
  buttons = [...document.querySelectorAll('[data-act=palette]')],
  name = buttons.some((b) => b.dataset.palette === s) ? s : 'ink',
) => {
  keep('palette', name)
  buttons.map((b) => (b.ariaPressed = b.dataset.palette === name))
}
export const bootTheme = () => {
  $('[data-act=theme]').dataset.label = tone()
  if (localStorage.theme)
    document.documentElement.dataset.theme = localStorage.theme
  setPalette(localStorage.palette)
}

const back = async (reload) => {
  await reload()
  $('#settings').close()
  location.hash = '#/'
}
export const restore = async (file, mode, { reload }) => {
  if (!file) return
  if (!(await ask({ title: t[mode], body: t[`${mode}Ask`], ok: t[mode] })))
    return
  await db.load(new Uint8Array(await file.arrayBuffer()), mode)
  await back(reload)
  note(...filed[mode], file.name)
}

const carried = (
  r,
  { list, entities },
  base = r.base ?? entities.find((e) => e.id === r.entity_id)?.debt ?? 0,
) =>
  r.entity_id
    ? balance(list, r, tally(r.items), tally(r.payments, 'amount'), base).prior
    : null
const draft = (state, form = $('#editor')) => form && read(form, state)
const showing = (state) =>
  draft(state) || state.cur || (state.span?.length ? state.span : null)
const paintSheet = (rows, state) => {
  const list = (Array.isArray(rows) ? rows : [rows]).filter(Boolean)
  if (!list.length) return
  $('#sheet').innerHTML = list
    .map((r) => paper(r, '', r.side || 'sale', carried(r, state)))
    .join('<hr class="cut">')
}
export const preview = (state) =>
  $('#sheet').childElementCount || paintSheet(showing(state), state)

const acts = {
  row: (
    { form, dataset: { of } },
    _,
    body = form.querySelector(`.${of} tbody`),
  ) => {
    body.insertAdjacentHTML('beforeend', lines[of]())
    controls(body.lastElementChild).map(hint)
    body.lastElementChild.querySelector('input:not([type=hidden])').focus()
    dirty(form)
  },
  del: async (
    el,
    { state, drop, reload },
    form = el.form,
    tr = el.closest('tr'),
    ref = toNum(tr.querySelector('[name=ref]')?.value),
  ) => {
    if (
      !(await ask({
        title:
          tr
            .querySelector('[name=party], [name=description], [name=note]')
            ?.value.trim() || t.del,
        body: t.delAsk,
        ok: t.del,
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
  revert: ({ form }, { drop, paint }) => {
    if (form?.id !== 'entities') return
    drop('record')
    paint()
  },
  print: async ({ dataset: { id } }, { state }) => {
    paintSheet(id ? await db.get(+id) : showing(state), state)
    print()
  },
  ledger: async (_, { state }) => {
    const { entity, from, to } = state.filter
    const ent = state.entities.find((e) => e.id === +entity)
    if (!ent) return
    const docs = (
      await Promise.all(
        state.list
          .filter((r) => r.entity_id === ent.id && !r.cancelled)
          .map((r) => db.get(r.id)),
      )
    ).filter(Boolean)
    $('#sheet').innerHTML = statement({
      name: ent.name,
      ...account(ent.debt, docs, from, to),
    })
    print()
  },
  cancel: async ({ dataset: { id } }, { route }) => {
    await db.cancel(+id)
    await route()
  },
  backup: async () => {
    const bytes = await db.dump()
    if (await push(bytes)) return note('out', 'backed', 'db.sqlite')
    const name = `tx-ledger-${new Date().toLocaleDateString('sv')}.sqlite3`
    download(bytes, name)
    note('out', 'backed', name)
  },
  wipe: async (_, { reload }) => {
    if (!(await ask({ title: t.wipeAsk, body: t.wipeAgain, ok: t.wipe })))
      return
    await db.wipe()
    await back(reload)
    note('del', 'wiped')
  },
  lang: (_, { state, paint }) => {
    if (state.edit) state.edit = read($('#editor'), state)
    setLang(t.next)
    if ($('#settings').open) follow()
    paint()
  },
  theme: () => setTheme({ dark: 'light', light: 'dark' }[tone()] ?? 'light'),
  palette: ({ dataset: { palette } }) => setPalette(palette),
  sign: (el) => {
    const box = el.closest('.signbox')
    box.querySelector('[name=sign]').value = el.value
    ;[...box.querySelectorAll('[data-act=sign]')].map(
      (b) => (b.ariaPressed = `${b === el}`),
    )
    box
      .querySelector('[name=debt]')
      .dispatchEvent(new Event('input', { bubbles: true }))
  },
  layout: (
    { dataset: { layout } },
    { state },
    next = { rows: 'rows', cards: 'cards' }[layout] ?? 'cards',
  ) => {
    localStorage.layout = next
    state.layout = next
  },
  unlogo: async (_, { paint }) => {
    await db.clearLogo()
    apply(await db.brand())
    paint()
    showLogo()
  },
}

const submits = {
  editor: async ({ target }, { state, reload }) => {
    if (!gate(target)) return toast('del', t.need)
    const r = read(target, state)
    if (r.fresh) r.id = await db.next()
    await db.save(r)
    state.edit = null
    location.hash = `#/${r.id}`
    await reload()
    toast('credit', t.saved)
  },
  entities: async ({ target }, { state, drop, reload }) => {
    if (!gate(target)) return toast('del', t.need)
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
  },
  io: async ({ target }, { paint }, file = target.elements.logo.files[0]) => {
    await db.saveBrand({
      ...values(target),
      logo: file ? new Uint8Array(await file.arrayBuffer()) : null,
      mime: file ? file.type || 'image/png' : null,
    })
    apply(await db.brand())
    paint()
    letter(target)
    note('credit', 'saved')
  },
  born: async ({ target }, { drop, reload }) => {
    if (!gate(target)) return toast('del', t.need)
    await db.put({
      name: target.party.value.trim(),
      kind: target.kind.value,
      debt: signed(target.sign.value, target.debt.value),
    })
    drop('record')
    await reload()
    toast('credit', t.saved)
    location.hash = '#/entities'
  },
}

export const act = (el, ctx) => acts[el?.dataset.act]?.(el, ctx)
export const submit = (e, ctx) => submits[e.target.id]?.(e, ctx)
