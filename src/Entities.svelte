<script>
  import { beforeDigits, gate, hint, locked, mask, stale, tels } from '@/form.js'
  import { digits, grouped, pole, serial, signed, t } from '@/i18n.svelte.js'
  import Table from '@/Table.svelte'
  import { app } from '@/app.svelte.js'
  import minus from '@/icons/minus.svg?no-inline'
  import plus from '@/icons/plus.svg?no-inline'
  import { seek } from '@/search.js'

  const kinds = ['person', 'company', 'other']
  const signs = [
    { icon: plus, label: 'theyOwe', sign: 'plus' },
    { icon: minus, label: 'weOwe', sign: 'minus' },
  ]
  const fresh = $derived(app.route.name === 'born')
  const d = $derived(fresh ? app.born : app.roster)
  const tallies = $derived(app.list.reduce((m, r) => (r.entity_id ? m.set(r.entity_id, (m.get(r.entity_id) ?? 0) + 1) : m), new Map()))
  const cols = $derived([
    { by: (e) => e.ref || 0, class: 'idx', id: 'row', label: t.row },
    { by: (e) => `${e.party ?? ''}`, class: 'name', id: 'name', label: t.name },
    { by: (e) => `${e.phone ?? ''}`, class: 'phone', id: 'phone', label: t.phone },
    { by: (e) => `${t[e.kind] ?? ''}`, class: 'kind', id: 'kind', label: t.kind },
    { by: (e) => tallies.get(e.ref) ?? 0, class: 'n', id: 'records', label: t.records },
    { by: (e) => signed(e.sign, e.debt), class: 'bal', id: 'balance', label: t.balance },
    { class: 'tools', id: 'tools' },
  ])
  let q = $state('')
  let sort = $state({ col: 'name', dir: 1 })
  let tried = $state('')
  let busy = $state('')
  let peek = $state.raw({ dir: 'auto', rows: [] })
  let tip
  let host = null

  const count = (e) => tallies.get(e.ref) ?? 0
  const dirty = (e) => stale(e, app.entities, app.list)
  const typed = (e) => tried && tried === (fresh ? 'born' : e.target.closest?.('tr')?.dataset.key) && e.target.matches?.('input, select') && hint(e.target)
  const hide = () => {
    host?.style.removeProperty('anchor-name')
    host?.removeAttribute('aria-describedby')
    host = null
    if (tip?.matches(':popover-open')) tip.hidePopover()
  }
  const show = (input) => {
    const raw = `${input.value ?? ''}`.trim()
    const rows = input.name === 'party' ? (raw && input.scrollWidth > input.clientWidth + 1 ? [raw] : []) : tels(raw)
    if (!rows.length) return hide()
    if (host !== input) hide()
    host = input
    input.style.setProperty('anchor-name', '--tel')
    input.setAttribute('aria-describedby', 'tel')
    peek = { dir: input.name === 'phone' ? 'ltr' : 'auto', rows }
    if (!tip.matches(':popover-open')) tip.showPopover()
  }
  const peekOn = (e) => show(e.currentTarget)
  const peekOff = (e) => {
    if (host !== e.currentTarget) return
    if (document.activeElement === e.currentTarget) return
    hide()
  }
  const saveRow = (row, tr) => {
    tried = `${row.key}`
    if (!gate(tr)) return app.toast('del', t.need)
    busy = tried
    return app.keep(row).finally(() => (busy = ''))
  }
  const submit = (e) => {
    e.preventDefault()
    tried = 'born'
    if (!gate(e.currentTarget)) return app.toast('del', t.need)
    busy = 'born'
    return app.make().finally(() => (busy = ''))
  }
  const enter = (e, row) => {
    if (e.key !== 'Enter' || e.isComposing || !e.target.matches('input')) return
    e.preventDefault()
    if (dirty(row) && !busy) saveRow(row, e.currentTarget)
  }
  const leave = (e) => {
    e.preventDefault()
    app.leave('#/entities')
  }
  const open = (e) => app.leave('#/').then(() => location.hash === '#/' && (app.filter.entity = `${e.ref}`))
</script>

{#snippet signbox(e)}
  <span class="signbox" data-sign={pole(signed(e.sign, e.debt))}>
    <span>
      {#each signs as s (s.sign)}
        <label>
          <small>{t[s.label]}</small>
          <button type="button" value={s.sign} aria-pressed={e.sign === s.sign} aria-label={t[s.label]} title={t[s.label]} onclick={() => (e.sign = s.sign)}>
            <span class="glyph" style:--src={`url("${s.icon}")`} aria-hidden="true"></span>
          </button>
        </label>
      {/each}
    </span>
    <input type="text" inputmode="decimal" data-num="zero" min="0" required dir="auto" name="debt" aria-label={t.balance} value={grouped(e.debt)} onbeforeinput={beforeDigits} oninput={(ev) => (e.debt = mask(ev.currentTarget))} />
  </span>
{/snippet}

{#snippet kind(e)}
  <select name="kind" required aria-label={t.kind} bind:value={e.kind}>
    {#each kinds as k (k)}
      <option value={k}>{t[k]}</option>
    {/each}
  </select>
{/snippet}

{#if d && fresh}
  <form class="born" novalidate onsubmit={submit} oninput={typed}>
    <label><span>{t.kind}</span>{@render kind(d)}</label>
    <label><span>{t.name}</span><input name="party" required dir="auto" bind:value={d.party} onfocus={peekOn} onpointerenter={peekOn} oninput={peekOn} onblur={peekOff} onpointerleave={peekOff} {@attach (el) => el.focus()} /></label>
    <label class="wide"><span>{t.phone}</span><input name="phone" type="tel" inputmode="tel" dir="ltr" bind:value={d.phone} onfocus={peekOn} onpointerenter={peekOn} oninput={peekOn} onblur={peekOff} onpointerleave={peekOff} /></label>
    <div class="wide"><span>{t.balance}</span>{@render signbox(d)}</div>
    <nav class="acts">
      <a class="btn" data-tone="cancel" href="#/entities" onclick={leave}>{t.cancel}</a>
      <button class="primary" disabled={!!busy} data-dirty={app.dirty ? '' : null}>{t.save}</button>
    </nav>
  </form>
{:else if d}
  <form class="roster" novalidate onsubmit={(e) => e.preventDefault()} oninput={typed}>
    <header>
      <h1>{t.entities}</h1>
      <input type="search" placeholder={t.find} aria-label={t.find} autocomplete="off" bind:value={q} />
    </header>
    <div class="scroll">
      <Table class="entities" {cols} rows={d} bind:sort key={(e) => e.key} --table-bg="var(--surface)" --table-radius="10px" --table-shadow="var(--shadow)" --th-bg="var(--accent-soft)" --th-ink="var(--ink)" --th-pos="sticky" --th-radius="10px">
        {#snippet row(e)}
          <tr hidden={!seek(q, e.party)} data-key={e.key} data-dirty={dirty(e) ? '' : null} onkeydown={(ev) => enter(ev, e)}>
            <td class="idx">{serial(e.ref)}</td>
            <td class="name"><input name="party" required dir="auto" aria-label={t.name} bind:value={e.party} onfocus={peekOn} onpointerenter={peekOn} oninput={peekOn} onblur={peekOff} onpointerleave={peekOff} /></td>
            <td class="phone"><input name="phone" type="tel" inputmode="tel" dir="ltr" aria-label={t.phone} bind:value={e.phone} onfocus={peekOn} onpointerenter={peekOn} oninput={peekOn} onblur={peekOff} onpointerleave={peekOff} /></td>
            <td class="kind">{@render kind(e)}</td>
            <td class="n"><button type="button" class="tally" aria-label={`${digits(count(e))} ${t.records}`} title={t.records} onclick={() => open(e)}>{digits(count(e))}</button></td>
            <td class="bal">{@render signbox(e)}</td>
            <td class="tools">
              <button type="button" class="icon" data-tone="credit" data-idle={dirty(e) ? null : ''} inert={!dirty(e)} disabled={busy === `${e.key}`} aria-label={t.save} title={t.save} onclick={(ev) => saveRow(e, ev.currentTarget.closest('tr'))}>✓</button>
              <button type="button" class="icon" data-tone="del" disabled={locked(e, app.list)} aria-label={locked(e, app.list) ? t.tied : t.del} title={locked(e, app.list) ? t.tied : t.del} onclick={() => app.drop(e)}>×</button>
            </td>
          </tr>
        {/snippet}
      </Table>
    </div>
    {#if !d.length}
      <p class="hint">{t.none}</p>
    {/if}
  </form>
{/if}

<span id="tel" popover="manual" role="tooltip" dir={peek.dir} {@attach (el) => (tip = el)}>
  {#each peek.rows as row, i (i)}
    <b>{digits(row)}</b>
  {/each}
</span>

<style>
  .roster,
  .born {
    display: grid;
    gap: 12px;
    width: 100%;
    min-width: 0;
  }

  .roster {
    grid-template-rows: auto minmax(0, 1fr);
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .scroll {
    min-width: 0;
    min-height: 0;
    overflow: auto;
    border-radius: 10px;
    clip-path: inset(0 round 10px);
    scrollbar-color: var(--edge) transparent;
  }

  .born {
    align-content: start;
    align-items: end;
    width: min(100%, 36rem);
    margin-inline: auto;
    grid-template-columns: max-content minmax(0, 1fr);
    padding: 32px;
    background: var(--surface);
    border-radius: var(--r);
    box-shadow: var(--shadow);

    & .wide,
    & .acts {
      margin-top: 20px;
      grid-column: 1 / -1;
    }

    & :is(label, div) {
      display: grid;
      gap: 6px;
      min-width: 0;

      & > span:not(.signbox) {
        color: var(--muted);
        font-weight: 700;
      }

      & input {
        width: 100%;
      }
    }

    & .signbox {
      width: 100%;
      grid-template-columns: max-content minmax(11rem, 1fr);

      & input {
        width: 100%;
      }
    }

    @media (max-width: 680px) {
      padding: 16px;
    }
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 6px;

    & h1 {
      font-size: 1.15em;
      font-weight: 800;
    }

    & input {
      flex: none;
      width: min(20rem, 40%);
      margin-inline-start: auto;
      border-radius: 12px;
      font-weight: 600;
    }
  }

  h1 {
    font-size: 1.15em;
    font-weight: 800;
  }

  select[name='kind'] {
    --person: 40;
    --company: 230;
    --other: 300;
    appearance: base-select;
    field-sizing: content;
    min-width: max-content;

    &:has(option[value='person']:checked) {
      --kind: var(--person);
    }

    &:has(option[value='company']:checked) {
      --kind: var(--company);
    }

    &:has(option[value='other']:checked) {
      --kind: var(--other);
    }

    &:has(option:is([value='person'], [value='company'], [value='other']):checked) {
      background: light-dark(oklch(95% 0.035 var(--kind)), oklch(28% 0.04 var(--kind)));
    }

    & option:is([value='person'], [value='company'], [value='other']) {
      background: light-dark(oklch(95% 0.035 var(--kind)), oklch(28% 0.04 var(--kind)));
    }

    & option[value='person'] {
      --kind: var(--person);
    }

    & option[value='company'] {
      --kind: var(--company);
    }

    & option[value='other'] {
      --kind: var(--other);
    }
  }

  .signbox {
    display: grid;
    grid-template-columns: max-content 11rem;
    align-items: end;
    gap: 4px 8px;
    width: max-content;
    max-width: 100%;

    & > span {
      display: flex;
      align-items: end;
      gap: 10px;

      & label {
        display: grid;
        justify-items: center;
        gap: 4px;
        width: 4rem;
        min-width: 0;
        color: var(--muted);
        font-weight: 700;
        line-height: 1.15;
        cursor: pointer;

        &:has([aria-pressed='true']) {
          color: var(--ink);
        }
      }

      & small {
        text-wrap: balance;
      }

      & button {
        display: grid;
        place-items: center;
        width: var(--h);
        height: var(--h);
        padding: 0;
        border: 0;
        border-radius: var(--r-sm);
        background: color-mix(in oklab, var(--ink) 8%, transparent);
        color: var(--muted);
        box-shadow: none;

        & .glyph {
          --glyph: 22px;
        }

        &[value='plus'][aria-pressed='true'] {
          background: light-dark(oklch(48% 0.14 155), oklch(40% 0.1 155));
          color: white;
        }

        &[value='minus'][aria-pressed='true'] {
          background: light-dark(oklch(52% 0.18 25), oklch(44% 0.14 25));
          color: white;
        }
      }
    }

    & input {
      width: 11rem;
      min-width: 11rem;
      font-variant-numeric: tabular-nums;
    }
  }

  .acts {
    display: flex;
    flex-wrap: wrap;
    justify-content: end;
    gap: 8px;

    & [data-tone='cancel'] {
      order: -1;
      margin-inline-end: auto;
    }

    & .primary[data-dirty] {
      box-shadow: 0 0 0 3px var(--accent-soft);
    }
  }

  .roster :global(.entities) {
    table-layout: fixed;
    width: 100%;
    min-width: 58rem;

    & :global(td) {
      padding: 4px;
      align-content: center;
      height: 5rem;
    }

    & :global(tbody tr:first-child td) {
      padding-block-start: 12px;
      height: calc(5rem + 8px);
    }

    & :global(tbody tr[data-dirty] td) {
      background: color-mix(in oklab, oklch(70% 0.12 var(--credit)) 12%, var(--surface));
    }

    & :global(tbody tr[data-dirty] input) {
      background: color-mix(in oklab, oklch(70% 0.12 var(--credit)) 10%, var(--bg));
    }

    & :global(input) {
      width: 100%;
      min-width: 0;
      height: 40px;
      text-overflow: ellipsis;
    }

    & :global(.idx) {
      width: 3.4em;
      color: var(--muted);
      text-align: center;
      font-variant-numeric: tabular-nums;
    }

    & :global(.name) {
      width: auto;
      min-width: 11rem;
    }

    & :global(.phone) {
      width: 16%;
      min-width: 8rem;
    }

    & :global(.kind) {
      width: 8rem;

      & :global(select) {
        width: 100%;
        min-width: 0;
      }
    }

    & :global(.n) {
      width: 5.6rem;
      text-align: center;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;

      & :global(.tally) {
        min-width: 2.2rem;
        height: auto;
        min-height: 2rem;
        padding: 2px 8px;
        border-radius: var(--r-sm);
        background: transparent;
        font-weight: 700;
        font-variant-numeric: tabular-nums;

        @media (hover: hover) {
          &:hover {
            background: var(--accent-soft);
          }
        }
      }
    }

    & :global(.bal) {
      width: 22%;
      min-width: 15rem;
      white-space: nowrap;
    }

    & :global(.signbox) {
      width: 100%;
      min-width: 0;
      grid-template-columns: max-content minmax(0, 1fr);
      align-items: center;

      & input[type='text'][inputmode='decimal'] {
        width: 100%;
        min-width: 0;
        padding-right: 0px;
      }
      & :global(label) {
        position: relative;
        width: auto;
        min-width: var(--h);
      }

      & :global(small) {
        justify-self: center;
        color: var(--seg-line);
        position: absolute;
        inset-inline: 0;
        inset-block-end: calc(100% + 4px);
      }
    }

    & :global(.tools) {
      width: 5.2rem;
      white-space: nowrap;
      text-align: end;

      & :global(.icon + .icon) {
        margin-inline-start: 2px;
      }

      & :global([data-idle]) {
        visibility: hidden;
      }

      & :global(.icon) {
        width: 2.15rem;
        height: 2.15rem;
        min-width: 2.15rem;
        min-height: 2.15rem;
        padding: 0;
        border: none;
        border-radius: 0;
        background: transparent;
        color: var(--tone-ink);
        font-size: 1.85em;
        line-height: 1;
        box-shadow: none;

        &:disabled {
          background: transparent;
        }

        @media (hover: hover) {
          &:hover:not(:disabled) {
            background: transparent;
            color: var(--tone-solid);
          }
        }
      }
    }

    & :global(tr[hidden]) {
      display: none;
    }

    @container (max-width: 48rem) {
      & :global(.phone) {
        width: 8rem;
      }

      & :global(.bal) {
        width: 15rem;
      }

      & :global(.signbox input) {
        width: 100%;
        min-width: 0;
      }
    }
  }

  :is(.roster, .born) :global(:is(input, select)[aria-invalid='true']) {
    outline: 2px solid oklch(55% 0.2 var(--danger));
    background: color-mix(in oklab, oklch(70% 0.15 var(--danger)) 12%, var(--field));
  }

  #tel {
    display: grid;
    padding: 6px 12px;
    border-radius: 12px;
    background: var(--surface);
    color: var(--ink);
    font-weight: 800;
    line-height: 1.35;
    text-align: start;
    box-shadow: var(--float);
    pointer-events: none;
    position-anchor: --tel;
    inset: auto;
    margin: 6px;
    position-area: block-end span-inline-start;
    position-try-fallbacks: flip-block;

    &:not(:popover-open) {
      display: none;
    }
  }
</style>
