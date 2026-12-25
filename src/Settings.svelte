<script>
  import { app, palettes } from '@/app.svelte.js'
  import { t, text, tr } from '@/i18n.svelte.js'
  import Switch from '@/Switch.svelte'
  import cross from '@/icons/cross.svg?no-inline'
  import { spare } from '@/form.js'
  import { version } from '../package.json'
  const keys = ['name', 'tagline', 'phone', 'fax', 'mobile']
  const max = 250
  const fields = {
    fax: { inputmode: 'tel', type: 'tel' },
    mobile: { autocomplete: 'tel', inputmode: 'tel', type: 'tel' },
    name: { autocomplete: 'organization', dir: 'auto', type: 'text' },
    phone: { autocomplete: 'tel', inputmode: 'tel', type: 'tel' },
    tagline: { dir: 'auto', type: 'text' },
  }
  const signs = { remoteEmpty: 'zero', remoteOk: 'plus' }
  const modes = [
    { label: 'offline', value: '' },
    { label: 'online', value: 'on' },
  ]
  const letterOf = (b) => Object.fromEntries(keys.map((k) => [k, `${tr(b?.[k] ?? spare[k]) ?? ''}` || (k === 'tagline' ? t.sample : '')]))

  const image = (file) =>
    new Promise((ok) => {
      const src = URL.createObjectURL(file)
      Object.assign(new Image(), {
        onerror: () => (URL.revokeObjectURL(src), ok(null)),
        onload() {
          URL.revokeObjectURL(src)
          ok(this)
        },
      }).src = src
    })
  const raster = (img, w, h) =>
    new Promise((ok) => {
      const canvas = Object.assign(document.createElement('canvas'), { height: h, width: w })
      canvas.getContext('2d').drawImage(img, 0, 0, w, h)
      canvas.toBlob((b) => ok(b && new File([b], 'logo.png', { type: 'image/png' })), 'image/png')
    })
  const edge = (n, scale) => Math.max(1, Math.floor(n * scale))
  const fit = async (file) => {
    const img = file && (await image(file))
    const scale = img?.naturalWidth && Math.min(1, max / img.naturalWidth, max / img.naturalHeight)
    return scale === 1 ? file : (scale && raster(img, edge(img.naturalWidth, scale), edge(img.naturalHeight, scale))) || null
  }

  let box
  let letter = $state(letterOf(app.brand))
  let base = $state.raw(letterOf(app.brand))
  let picked = $state.raw(null)
  let peek = $state('')
  let busy = $state(false)
  let sending = $state(false)

  const logo = $derived(peek || app.logo)
  const custom = $derived(app.logo.startsWith('blob:'))
  const dirty = $derived(!!picked || keys.some((k) => `${letter[k] ?? ''}`.trim() !== `${base[k] ?? ''}`.trim()))
  const good = $derived(app.proof === 'remoteOk' || app.proof === 'remoteEmpty')
  const sign = $derived(app.proof ? (signs[app.proof] ?? 'minus') : null)
  const proof = $derived(app.proof && t[app.proof])
  const stuck = $derived(app.remote && !['live', 'wait'].includes(app.link))
  const fromCloud = $derived(app.remote && app.online && app.proof === 'remoteOk')

  const hold = (file) => {
    if (peek) URL.revokeObjectURL(peek)
    picked = file
    peek = file ? URL.createObjectURL(file) : ''
  }
  const refill = () => {
    base = letterOf(app.brand)
    Object.assign(letter, base)
    hold(null)
  }
  const toggle = (e) => e.newState === 'open' && (refill(), app.showRemote())
  const enter = (e) => e.key === 'Enter' && e.preventDefault()
  const cloud = () => {
    sending = true
    return app.cloud().finally(() => (sending = false))
  }
  const flip = () => {
    const follow = ['fa', 'en'].some((l) => letter.tagline === text('sample', l))
    app.lang = t.next
    base = letterOf(app.brand)
    if (follow) letter.tagline = t.sample
  }
  const run = (job) => {
    busy = true
    return Promise.resolve(job())
      .then((ok) => ok === true && box.close(), app.fail)
      .finally(() => (busy = false))
  }
  const pickLogo = async (e) => {
    const input = e.currentTarget
    const file = await fit(input.files[0])
    input.value = ''
    if (file) hold(file)
  }
  const unlogo = () => app.clearLogo().then((ok) => ok === true && hold(null))
  const save = (e) => {
    e.preventDefault()
    return run(() => app.saveBrand(Object.fromEntries(keys.map((k) => [k, `${letter[k] ?? ''}`.trim()])), picked))
  }
  const pickDb = (e) => {
    const input = e.currentTarget
    const file = input.files[0]
    input.value = ''
    return run(() => app.restore(file))
  }
</script>

{#snippet field(k)}
  <label>
    <span>{t[k]}</span>
    <input bind:value={letter[k]} name={k} {...fields[k]} />
  </label>
{/snippet}

<dialog id="settings" closedby="any" aria-labelledby="settings-title" {@attach (el) => void (box = el)} ontoggle={toggle}>
  <h2>
    <span id="settings-title">{t.settings}</span>
    <button type="button" class="icon" commandfor="settings" command="close" aria-label={t.close} title={t.close}>
      <span class="glyph" style:--src={`url("${cross}")`} aria-hidden="true"></span>
    </button>
  </h2>
  <form onsubmit={save}>
    {#if app.offer}
      <div class="install">
        <p>{t.installHint}</p>
        <button type="button" onclick={app.install}>{t.install}</button>
      </div>
    {/if}
    <section class="look">
      <h3>{t.appearance}</h3>
      <div class="band">
        <span>{t.language}</span>
        <button type="button" onclick={flip}>{t.lang}</button>
        <span>{t.palette}</span>
        <div class="swatches">
          {#each palettes as name (name)}
            <button type="button" data-swatch data-palette={name} aria-pressed={app.palette === name} aria-label={t[name]} title={t[name]} onclick={() => app.setPalette(name)}></button>
          {/each}
        </div>
      </div>
    </section>
    <section class="pane">
      <h3>{t.letterhead}</h3>
      <fieldset class="letter">
        <div class="pair">
          {@render field('name')}
          {@render field('tagline')}
        </div>
        <div class="pair">
          {@render field('phone')}
          {@render field('fax')}
        </div>
        {@render field('mobile')}
        <div class="row">
          <label class="logo" title={t.logo}>
            <img src={logo} alt="" />
            <input type="file" accept="image/*" aria-label={t.logo} onchange={pickLogo} />
          </label>
          <span class="acts">
            {#if custom}
              <button type="button" data-tone="cancel" disabled={busy} onclick={unlogo}>{t.clearLogo}</button>
            {/if}
            <button class="primary" disabled={busy || stuck} data-dirty={dirty ? '' : null}>{t.saveLetter}</button>
          </span>
        </div>
      </fieldset>
    </section>
    <section class="pane data">
      <h3>{t.data}</h3>
      <p>{t.remoteWhere}</p>
      <Switch name="remote" options={modes} value={app.remote ? 'on' : ''} hug pick={(v) => app.setRemote(v === 'on')} />
      {#if app.remote}
        <fieldset class="remote">
          <label>
            <span>{t.repo}</span>
            <input bind:value={app.repo} name="repo" dir="ltr" spellcheck="false" autocomplete="off" inputmode="url" placeholder={t.repoHint} oninput={() => app.probe(400)} onkeydown={enter} />
          </label>
          <label>
            <span>{t.token}</span>
            <input bind:value={app.pat} name="token" dir="ltr" type="password" spellcheck="false" autocomplete="off" placeholder={t.tokenHint} oninput={() => app.probe(400)} onkeydown={enter} />
          </label>
          {#if app.seeking || proof}
            <p class="proof" data-sign={sign} role="status">
              {#if app.seeking}<i aria-hidden="true"></i>{/if}
              <span>{proof}</span>
            </p>
          {/if}
          {#if good && app.online}
            <button type="button" name="auto" aria-pressed={app.auto} onclick={app.flipAuto}>{t.autoSave}</button>
          {/if}
        </fieldset>
        <p>{t.exportRemote}</p>
        <button type="button" data-tone="out" disabled={busy || sending} onclick={cloud}>{t.exportCloud}</button>
      {/if}
      <p>{t.exportHint}</p>
      <button type="button" data-tone="out" disabled={busy} onclick={() => run(app.exportFile)}>{t.exportFile}</button>
      {#if fromCloud}
        <p>{t.importRemote}</p>
        <button type="button" data-tone="restore" disabled={busy || sending} onclick={() => run(app.take)}>{t.importCloud}</button>
      {/if}
      <p>{t.importHint}</p>
      <label class={['btn', { busy }]} data-tone="restore">
        {t.importFile}
        <input type="file" accept=".sqlite,.sqlite3,.db" disabled={busy} onchange={pickDb} />
      </label>
      <p>{t.wipeHint}</p>
      <button type="button" data-tone="del" disabled={busy} onclick={() => run(app.wipe)}>{t.wipe}</button>
    </section>
    <p class="ver" dir="ltr">v{version}</p>
  </form>
  <button type="button" class="close" commandfor="settings" command="close">{t.close}</button>
</dialog>

<style>
  dialog {
    container-type: inline-size;
    width: min(52rem, 100dvw - 32px);
    max-height: calc(100dvh - 32px);
    margin: auto;
    padding: 0 20px 20px;
    overflow: auto;
  }

  h2 {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 -20px 12px;
    padding: 14px 12px 12px 20px;
    background: var(--surface);
    font-size: 1.05em;
    font-weight: 700;

    & button {
      background: transparent;
      color: color-mix(in oklch, var(--ink) 82%, transparent);
    }
  }

  form {
    display: grid;
    gap: 12px 24px;
    align-items: start;
  }

  h3 {
    font-size: 1em;
    font-weight: 700;
    color: var(--muted);
  }

  .install,
  .look,
  .pane {
    display: grid;
    gap: 10px;
    min-width: 0;
  }

  .install {
    grid-template-columns: minmax(0, 1fr) max-content;
    align-items: center;
  }

  .look .band {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px 16px;
  }

  .look span,
  .pane > p,
  .install p {
    color: var(--muted);
  }

  .look span {
    font-weight: 700;
  }

  input[type='file'] {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  .swatches {
    display: grid;
    grid-template-columns: repeat(8, 26px);
    gap: 6px;
    width: max-content;

    & button {
      width: 26px;
      height: 26px;
      padding: 0;
      border: 1px solid color-mix(in oklch, var(--ink) 16%, transparent);
      border-radius: 50%;
      background: var(--accent);

      &[aria-pressed='true'] {
        outline: 2px solid var(--ink);
        outline-offset: 3px;
      }
    }
  }

  .letter {
    display: grid;
    gap: 8px;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;

    & label {
      display: grid;
      gap: 4px;

      & span {
        color: var(--muted);
        font-weight: 700;
      }
    }

    & input:not([type='file']) {
      width: 100%;
    }

    & .pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    & .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    & .logo {
      position: relative;
      place-items: center;
      width: 56px;
      height: 56px;
      cursor: pointer;
      border-radius: var(--r);
      background: var(--bg);

      & img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }

      &:has(:focus-visible) {
        outline: 2px solid var(--accent);
        outline-offset: 2px;
      }
    }

    & .acts {
      display: flex;
      justify-content: end;
      gap: 8px;
      margin-inline-start: auto;
    }

    & .primary[data-dirty] {
      box-shadow: 0 0 0 3px var(--accent-soft);
    }
  }

  .data {
    grid-template-columns: minmax(0, 1fr) max-content;
    align-items: center;
    column-gap: 12px;

    & h3,
    & .remote {
      grid-column: 1 / -1;
    }
  }

  .remote {
    display: grid;
    gap: 8px;
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;

    & label {
      display: grid;
      gap: 4px;

      & span {
        color: var(--muted);
        font-weight: 700;
      }
    }

    & input {
      width: 100%;
    }

    & .proof {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;

      & i {
        width: 12px;
        height: 12px;
        border: 2px solid var(--edge);
        border-top-color: var(--accent);
        border-radius: 50%;
        animation: spin 0.7s linear infinite;
      }
    }

    & [name='auto'] {
      justify-self: start;

      &[aria-pressed='true'] {
        background: var(--accent);
        color: var(--on-accent);
        font-weight: 800;
      }
    }
  }

  @keyframes spin {
    to {
      rotate: 1turn;
    }
  }

  .btn {
    position: relative;

    &.busy {
      opacity: 0.35;
      pointer-events: none;
    }

    &:has(:focus-visible) {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
  }

  .ver {
    justify-self: end;
    font-weight: 700;
    color: var(--muted);
  }

  .close {
    display: grid;
    width: max-content;
    margin-inline-start: auto;
    margin-block-start: 12px;
  }

  @container (width >= 42rem) {
    form {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }

    .install,
    .look,
    .ver {
      grid-column: 1 / -1;
    }
  }

  @container (width < 42rem) {
    .swatches {
      grid-template-columns: repeat(4, 26px);
    }
  }
</style>
