<script>
  import { date, digits, lang, money, num, pole, sense, t } from '@/i18n.svelte.js'
  import { effect, net, sideOf } from '@/ledger.js'
  import { hit, match, terms } from '@/search.js'
  import Cal from '@/Cal.svelte'
  import { app } from '@/app.svelte.js'

  const sn = (id) => digits(String(id).padStart(3, '0'))
  const bits = (...xs) => xs.filter(Boolean).join(' · ')
  const byName = (a, b) => `${a.name ?? ''}`.localeCompare(`${b.name ?? ''}`, lang())
  const rows = $derived(app.list.filter(match(app.filter)))
  const groups = $derived.by(() => {
    const ws = terms(app.filter.q)
    const modes = {
      date: () => Object.entries(Object.groupBy(rows, (r) => date(r.at))).map(([label, rs]) => ({ key: label, label, rows: rs.map((r) => ({ key: r.id, r, sub: bits(`#${sn(r.id)}`, t[sideOf(r)]), title: r.party })) })),
      desc: () => [
        {
          key: 'desc',
          label: '',
          rows: rows
            .flatMap((r) => (r.descs.length ? r.descs : ['']).map((d, i) => ({ d, key: `${r.id}:${i}`, r })))
            .filter(({ d, r }) => hit(ws, r, d))
            .toSorted((a, b) => a.d.localeCompare(b.d, lang()))
            .map(({ d, key, r }) => ({ key, r, sub: bits(r.party, `#${sn(r.id)}`, t[sideOf(r)], date(r.at)), title: d })),
        },
      ],
    }
    return (modes[app.filter.mode] ?? modes.date)().filter((g) => g.rows.length)
  })
  const options = $derived(
    app.entities.toSorted(byName).map((e) => {
      const n = (e.debt || 0) + net(app.list, e.id)
      return { id: `${e.id}`, label: `${e.name || t.need} · ${t[e.kind] ?? ''} · ${money(n)}`, sign: pole(n) }
    }),
  )
  const switches = [
    { name: 'mode', values: [['date', 'byDate'], ['desc', 'byDesc']] },
    { name: 'side', values: [['', 'all'], ['sale', 'sale'], ['buy', 'buy']] },
  ]
  const dates = ['from', 'to']
  const dated = $derived(app.filter.from || app.filter.to)
  const clear = () => Object.assign(app.filter, { from: '', to: '' })
  const days = () => app.route.name === 'span' && app.open()
  const owe = (r, n = effect(r)) => !r.cancelled && r.paid > 0 && r.sum > r.paid && n
</script>

<form onsubmit={(e) => e.preventDefault()}>
  <input type="search" name="q" placeholder={t.search} aria-label={t.search} autocomplete="off" bind:value={app.filter.q} />
  <select name="entity" aria-label={t.entities} bind:value={app.filter.entity}>
    <option value="">{t.pick}</option>
    {#each options as o (o.id)}
      <option value={o.id} data-sign={o.sign}>{o.label}</option>
    {/each}
  </select>
  <span class="days">
    <a href="#/span" aria-current={app.route.name === 'span' ? 'page' : null}>{t.last}</a>
    <input type="number" name="days" min="1" aria-label={`${t.last} ${t.days}`} bind:value={app.filter.days} oninput={days} />
    <span>{t.days}</span>
  </span>
  {#each dates as k (k)}
    <label><span>{t[k]}</span><Cal name={k} label={t[k]} bind:value={app.filter[k]} /></label>
  {/each}
  {#if dated}
    <button type="button" onclick={clear}>{t.anyDate}</button>
  {/if}
  {#if app.filter.entity}
    <button type="button" data-tone="out" onclick={app.ledger}>{t.ledger}</button>
  {/if}
  {#each switches as s (s.name)}
    <fieldset class="switch">
      {#each s.values as [value, label] (value)}
        <label><input type="radio" name={s.name} {value} bind:group={app.filter[s.name]} /><span>{t[label]}</span></label>
      {/each}
    </fieldset>
  {/each}
</form>
<nav>
  {#each groups as g (g.key)}
    {#if g.label}
      <h3>{g.label}</h3>
    {/if}
    {#each g.rows as item (item.key)}
      {@const r = item.r}
      {@const n = owe(r)}
      <div class="item" data-off={r.cancelled ? '' : null}>
        <a href={`#/${r.id}`} aria-current={app.route.name === 'view' && +app.route.id === r.id ? 'page' : null}>
          <b>{item.title}</b>
          <small>
            {#if r.cancelled}
              <b data-label data-tone="cancel">{t.cancelled}</b>
            {/if}
            <span>{item.sub}</span>
          </small>
          <span class="amt">
            <b data-tone={sideOf(r) === 'buy' ? 'cost' : 'debit'}>{num(r.sum)}</b>
            {#if n}
              <small data-sign={pole(n)} title={sense(n)}>{money(n)}</small>
            {/if}
          </span>
        </a>
        <button type="button" data-tone="out" onclick={() => app.print(r.id)}>{t.print}</button>
      </div>
    {/each}
  {:else}
    <p class="hint">{t.none}</p>
  {/each}
</nav>

<style>
  form {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    padding: 12px;

    & :is([type='search'], fieldset, .days, select, button) {
      grid-column: 1 / -1;
    }

    & > label {
      display: grid;
      font-weight: 700;
      color: var(--muted);
    }
  }

  .days {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-inline: 8px;
    border-radius: var(--r-sm);

    & a {
      color: inherit;
      text-decoration: none;
    }

    & input {
      width: 8.5rem;
    }

    &:has([aria-current]) {
      background: var(--accent-soft);
      box-shadow: inset 2px 0 var(--accent);

      &:dir(rtl) {
        box-shadow: inset -2px 0 var(--accent);
      }
    }
  }

  .switch {
    display: flex;
    gap: 3px;
    margin: 0;
    padding: 0;
    border: 1px solid var(--seg-line);
    border-radius: var(--r);
    background: var(--seg);

    & label {
      flex: 1;
      text-align: center;
      line-height: var(--h);
      border-radius: var(--r-sm);
      cursor: pointer;
      font-weight: 700;
      background: var(--seg-idle);
      border: 1px solid var(--seg-line);

      &:has(:checked) {
        background: var(--accent);
        color: var(--on-accent);
        border-color: var(--accent);
        font-weight: 800;
      }

      &:has(:focus-visible) {
        outline: 2px solid var(--accent);
      }

      @media (hover: hover) {
        &:hover:not(:has(:checked)) {
          background: color-mix(in oklab, var(--ink) 12%, var(--seg-idle));
        }
      }
    }

    & input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
  }

  select {
    appearance: base-select;

    &::picker(select) {
      appearance: base-select;
      border: 1px solid var(--edge);
      border-radius: var(--r-sm);
      background: var(--surface);
      color: var(--ink);
      padding: 4px;
      box-shadow: var(--shadow);
    }

    & option {
      padding: 8px 12px;
      border-radius: 8px;

      &:checked {
        background: var(--accent-soft);
        font-weight: 700;
      }
    }
  }

  nav {
    display: grid;
    align-content: start;
    gap: 2px;
    min-height: 0;
    overflow: auto;
    padding: 8px;
    scrollbar-color: var(--edge) transparent;
  }

  h3 {
    position: sticky;
    top: -8px;
    z-index: 2;
    padding: 8px 12px 2px;
    font-size: 1em;
    font-weight: 700;
    color: var(--muted);
    background: color-mix(in oklab, var(--surface) 82%, transparent);
    border-bottom: dashed 2px var(--seg-line);
    backdrop-filter: blur(6px);
    border-radius: 10px 10px 0 0;
  }

  .item {
    position: relative;
    border-radius: var(--r-sm);

    @media (hover: hover) {
      &:hover {
        background: var(--bg);
      }
    }

    &:has([aria-current]) {
      background: var(--accent-soft);
      box-shadow: inset 2px 0 var(--accent);
      border-start-start-radius: 0;
      border-end-start-radius: 0;

      &:dir(rtl) {
        box-shadow: inset -2px 0 var(--accent);
      }
    }

    & a {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      column-gap: 10px;
      padding: 6px 12px;
      padding-inline-end: 5.5rem;
      color: inherit;
      text-decoration: none;
    }

    & b {
      font-weight: 700;
    }

    & small {
      color: var(--muted);
    }

    & a > b:first-child {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    & a > small {
      display: flex;
      align-items: center;
      gap: 6px;
      grid-column: 1;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;

      & span {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }

    & button {
      position: absolute;
      z-index: 1;
      inset-inline-end: 6px;
      inset-block-start: 50%;
      translate: 0 -50%;
      height: 2.25rem;
      padding-inline: 10px;
    }

    &[data-off] :is(b:not([data-label]), small) {
      color: var(--muted);
    }
  }

  .amt {
    grid-row: 1 / span 2;
    grid-column: 2;
    display: grid;
    justify-items: end;
    text-align: end;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;

    & b {
      color: var(--tone-ink);
      font-weight: 800;
    }

    & [data-sign] {
      font-weight: 700;
    }
  }

  [data-label] {
    display: inline-grid;
    place-items: center;
    flex: none;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--tone-soft);
    color: var(--tone-ink);
    font-size: 0.75em;
    font-weight: 800;
  }

  .hint {
    margin: 8px;
    padding: 28px;
    text-align: center;
    color: var(--muted);
    border: 1px dashed var(--edge);
    border-radius: var(--r);
  }
</style>
