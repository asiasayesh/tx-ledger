<script>
  import { date, digits, lang, money, num, pole, sense, serial, t } from '@/i18n.svelte.js'
  import { effect, sideOf } from '@/ledger.js'
  import { hit, match, terms } from '@/search.js'
  import Cal from '@/Cal.svelte'
  import Switch from '@/Switch.svelte'
  import { app } from '@/app.svelte.js'
  import { picks } from '@/form.js'

  const bits = (...xs) => xs.filter(Boolean).join(' · ')
  const rows = $derived(app.list.filter(match(app.filter)))
  const groups = $derived.by(() => {
    const ws = terms(app.filter.q)
    const modes = {
      date: () => Object.entries(Object.groupBy(rows, (r) => date(r.at))).map(([label, rs]) => ({ key: label, label, rows: rs.map((r) => ({ key: r.id, r, sub: bits(`#${serial(r.id)}`, t[sideOf(r)]), title: r.party })) })),
      desc: () => [
        {
          key: 'desc',
          label: '',
          rows: rows
            .flatMap((r) => (r.descs.length ? r.descs : ['']).map((d, i) => ({ d, key: `${r.id}:${i}`, r })))
            .filter(({ d, r }) => hit(ws, r, d))
            .toSorted((a, b) => a.d.localeCompare(b.d, lang()))
            .map(({ d, key, r }) => ({ key, r, sub: bits(r.party, `#${serial(r.id)}`, t[sideOf(r)], date(r.at)), title: d })),
        },
      ],
    }
    return (modes[app.filter.mode] ?? modes.date)().filter((g) => g.rows.length)
  })
  const options = $derived(picks(app.entities, app.list))
  const switches = [
    { name: 'mode', options: [{ label: 'byDate', value: 'date' }, { label: 'byDesc', value: 'desc' }] },
    { name: 'side', options: [{ label: 'all', value: '' }, { label: 'sale', value: 'sale' }, { label: 'buy', value: 'buy' }] },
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
    <button><selectedcontent></selectedcontent></button>
    <option value="">{t.pick}</option>
    {#each options as o (o.id)}
      <option value={o.id} data-sign={o.sign}>
        <span class="n">{digits(o.n)}</span>
        <span>{o.label}</span>
      </option>
    {/each}
  </select>
  <span class="days">
    <input type="number" name="days" min="1" placeholder="∞" aria-label={`${t.last} ${t.days}`} bind:value={app.filter.days} oninput={days} />
    <a href="#/span" aria-current={app.route.name === 'span' ? 'page' : null}>{t.days}</a>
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
    <Switch name={s.name} options={s.options} bind:value={app.filter[s.name]} />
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

    & :is([type='search'], .days, select, button),
    & :global(.switch) {
      border: none;
      height: max-content;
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

      &::placeholder {
        color: var(--muted);
        opacity: 1;
      }
    }

    &:has([aria-current]) {
      background: var(--accent-soft);
      box-shadow: inset 2px 0 var(--accent);

      &:dir(rtl) {
        box-shadow: inset -2px 0 var(--accent);
      }
    }
  }

  select {
    appearance: base-select;

    & > button {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      height: auto;
      min-height: 0;
      padding: 0;
      background: transparent;
      font-weight: inherit;
      text-align: start;
      white-space: nowrap;

      &:active:not(:disabled) {
        scale: 1;
      }

      @media (hover: hover) {
        &:hover:not(:disabled) {
          background: transparent;
        }
      }
    }

    & :is(selectedcontent, option:has(.n)) {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      width: 100%;
    }

    & :is(selectedcontent, option) > span:not(.n) {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    & .n {
      display: inline-grid;
      place-items: center;
      flex: none;
      margin-inline-end: auto;
      min-width: 1.4em;
      padding: 1px 6px;
      border-radius: 12px;
      background: var(--seg);
      color: var(--muted);
      font-size: 0.75em;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      line-height: 1.4;
    }

    &::picker(select) {
      appearance: base-select;
      border-radius: var(--r-sm);
      background: var(--surface);
      color: var(--ink);
      padding: 4px;
      border: none;
      box-shadow: var(--float);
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
    background: color-mix(in oklab, var(--surface) 20%, transparent);
    backdrop-filter: blur(6px);
    border-radius: 10px 10px 0 0;
  }

  .item {
    position: relative;
    border-radius: var(--r-sm);

    & + & {
      border-block-start: 1px solid color-mix(in oklab, var(--ink) 8%, transparent);
    }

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

</style>
