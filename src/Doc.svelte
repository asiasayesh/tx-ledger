<script>
  import { date, digits, lang, mark, money, num, pole, sense, t, toNum, tr, ts, words } from '@/i18n.svelte.js'
  import { figures, open, sideOf, tally } from '@/ledger.js'
  import Table from '@/Table.svelte'
  import { app } from '@/app.svelte.js'

  let { rec, close = false, dues = false, paper = false, ledger = null, acts, extra, who, lines: body } = $props()

  const spare = { fax: '555-0101', mobile: '555-0199', name: 'ACME', phone: '555-0100', tagline: '' }
  const brand = $derived(Object.fromEntries(Object.entries(spare).map(([k, v]) => [k, app.brand?.[k] ?? v])))
  const side = $derived(sideOf(rec))
  const fig = $derived(figures(rec, app.list, app.entities))
  const serial = $derived(digits(String(rec.id).padStart(3, '0')))
  const motto = $derived(tr(brand.tagline) || t.sample)
  const contact = $derived(
    [
      brand.phone && `${t.phone} ${digits(brand.phone)}`,
      brand.fax && `${t.fax} ${digits(brand.fax)}`,
    ].filter(Boolean).join(' · '),
  )
  const lines = $derived([motto, contact, brand.mobile && `${t.mobile} ${digits(brand.mobile)}`].filter(Boolean))
  const cols = $derived([
    { id: 'row', label: ts(side, 'row') },
    { id: 'description', label: ts(side, 'description') },
    { class: 'n', id: 'qty', label: ts(side, 'qty') },
    { class: 'n', id: 'unit', label: ts(side, 'unit') },
    { class: 'n', id: 'total', label: ts(side, 'total') },
  ])
  const owes = $derived(rec.entity_id ? ['debt', 'paid', 'prior', 'rest'] : ['paid', 'rest'])
  const shown = {
    paid: (v) => ({ sign: null, text: num(v), tone: 'credit' }),
    signed: (v) => ({ sign: pole(v), text: money(v), tone: null }),
  }
  const isoDate = (iso) => iso && date(new Date(`${iso}T00:00:00`))
  const cell = (n) => (n ? num(n) : '')
  const hold = (n) => `${mark(n)} ${num(Math.abs(n))} ${t.currency}`
  const sn = (id) => digits(String(id).padStart(3, '0'))
  const ledgerCols = $derived(['row', 'date', 'detail', 'debit', 'credit', 'mark', 'balance'].map((id) => ({ class: ['debit', 'credit', 'balance'].includes(id) ? 'n' : '', id, label: t[id] })))
  const ledgerRows = $derived(ledger ? [open(ledger.opening), ...ledger.lines.map((row) => ({ ...row, key: `${row.id}:${row.rank}:${row.n}` }))] : [])
  const closing = $derived(ledger ? (ledger.lines.at(-1)?.bal ?? ledger.opening) : 0)
  const ledgerFoot = $derived(
    ledger
      ? [
          { id: 'prior', text: hold(ledger.opening) },
          { id: 'debit', text: `${num(tally(ledger.lines, 'debit'))} ${t.currency}` },
          { id: 'credit', text: `${num(tally(ledger.lines, 'credit'))} ${t.currency}` },
          { id: 'closing', text: hold(closing) },
        ]
      : [],
  )
</script>

<article class={{ close: close && !paper, doc: true, ledger: !!ledger }}>
  {#if close && !paper}
    <a class="shut" href="#/" aria-label={t.close} title={t.close}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
    </a>
  {/if}
  <header>
    <hgroup>
      {#if tr(brand.name)}
        <h1>{tr(brand.name)}</h1>
      {/if}
      {#each lines as line (line)}
          <p>{line}</p>
        {/each}
    </hgroup>
    <img src={app.logo} alt="" />
    <dl>
      {#if ledger}
        {#each ['from', 'to'] as k (k)}
          {#if ledger[k]}
            <div>
              <dt>{t[k]}</dt>
              <dd>{isoDate(ledger[k])}</dd>
            </div>
          {/if}
        {/each}
      {:else}
        {@render extra?.()}
        <div>
          <dt>{t.serial}</dt>
          <dd>
            {serial}
            {#if rec.cancelled}
              <b data-label data-tone="cancel">{t.cancelled}</b>
            {/if}
          </dd>
        </div>
        <div>
          <dt>{t.date}</dt>
          <dd>{date(rec.at)}</dd>
        </div>
      {/if}
    </dl>
  </header>
  {#if ledger}
    <p class="party">{t.statement}: <b>{ledger.name}</b></p>
    <Table class="moves" cols={ledgerCols} rows={ledgerRows} key={(row) => row.key}>
      {#snippet row(line)}
        <tr>
          <td class="idx">{line.n ? digits(line.n) : ''}</td>
          <td>{line.at ? date(line.at) : ''}</td>
          <td>
            {line.kind === 'prior' ? t.prior : `${t[line.kind]} ${sn(line.id)}`}
            {#if line.cancelled}
              <b data-label>{t.cancelled}</b>
            {/if}
          </td>
          <td class="n">{cell(line.debit)}</td>
          <td class="n">{cell(line.credit)}</td>
          <td class="mark">{mark(line.bal)}</td>
          <td class="n">{num(Math.abs(line.bal))}</td>
        </tr>
      {/snippet}
    </Table>
  {:else if who}
    {@render who()}
  {:else}
    <p class="party">{ts(side, 'party')} {t[rec.kind ?? '']}: <b>{rec.party}</b></p>
  {/if}
  {#if ledger}
    <footer>
      {#each ledgerFoot as line (line.id)}
        <p><span>{t[line.id]}</span><b>{line.text}</b></p>
      {/each}
    </footer>
  {:else if body}
    {@render body()}
  {:else}
    <Table class="items" {cols} rows={rec.items ?? []} key={(it) => it.n}>
      {#snippet row(it)}
        <tr>
          <td class="n idx">{digits(it.n + 1)}</td>
          <td><bdi>{it.description}</bdi></td>
          <td class="n">{num(toNum(it.qty))}</td>
          <td class="n">{num(it.unit)}</td>
          <td class="n">{num(it.total)}</td>
        </tr>
      {/snippet}
    </Table>
  {/if}
  {#if !ledger}
    <footer>
    <p class="sum"><span>{t.sum}</span><b data-tone={side === 'buy' ? 'cost' : 'debit'}>{num(fig.sum)} {t.currency}</b></p>
    {#if paper && lang() === 'fa'}
      <p class="words"><span>{t.words}</span><span>{words(fig.sum)} {t.currency}</span></p>
    {/if}
    {#if paper && rec.entity_id}
      <p class="owed"><span>{t.prior}</span><b>{num(fig.prior)} {t.currency}</b></p>
    {/if}
    {#if dues && !paper}
      {#each owes as k (k)}
        {@const v = (shown[k] ?? shown.signed)(fig[k])}
        <p class="due">
          <span>{ts(side, k)}</span>
          <output data-sign={v.sign} data-tone={v.tone} title={v.sign ? sense(fig[k]) : null}>
            {v.text}
            {#if v.sign}
              <small>{sense(fig[k])}</small>
            {/if}
          </output>
        </p>
      {/each}
    {/if}
    {#if !paper}
      {@render acts?.()}
    {/if}
    </footer>
  {/if}
</article>

<style>
  .doc {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
    width: 100%;
    max-width: 60rem;
    margin-inline: auto;
    padding: 32px;
    background: var(--surface);
    border: 2px solid var(--edge);
    border-radius: var(--r);
    box-shadow: var(--shadow);

    &.close {
      position: relative;
      padding-block-start: 16px;
    }
  }

  .shut {
    position: absolute;
    inset-block-start: 8px;
    inset-inline-end: 8px;
    z-index: 1;
    display: grid;
    place-items: center;
    width: var(--h);
    height: var(--h);
    border: 1px solid transparent;
    border-radius: 50%;
    color: color-mix(in oklch, var(--ink) 82%, transparent);
    text-decoration: none;

    & svg {
      width: 20px;
      height: 20px;
    }

    @media (hover: hover) {
      &:hover {
        border-color: var(--edge);
        background: var(--bg);
        color: var(--ink);
      }
    }
  }

  header {
    display: grid;
    grid-template-columns: 1fr auto;
    grid-template-areas:
      'brand logo'
      'meta meta';
    align-items: start;
    gap: 16px 24px;
    padding-block-end: 16px;

    .close & {
      grid-template-areas:
        'brand logo'
        'meta meta';
      padding-block-start: calc(var(--h) - 8px);
    }
  }

  hgroup {
    grid-area: brand;

    & h1 {
      font-size: 1.7em;
      font-weight: 700;
      line-height: 1.3;
    }

    & p {
      color: var(--muted);
    }
  }

  img {
    grid-area: logo;
    width: 56px;
    height: 56px;
    object-fit: contain;
    justify-self: end;
    align-self: center;
  }

  dl {
    grid-area: meta;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 28px;

    & div {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    & dt {
      color: var(--muted);
    }
  }

  [data-label] {
    display: inline-grid;
    place-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--tone-soft);
    color: var(--tone-ink);
    font-size: 0.75em;
    font-weight: 800;
  }

  .party {
    padding: 10px 12px;
    border-radius: var(--r-sm);
    background: var(--bg);
  }

  footer {
    display: grid;
    gap: 6px;
    font-variant-numeric: tabular-nums;

    & p {
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
  }

  .sum {
    font-weight: 700;
    font-size: 1.1em;

    & b {
      color: var(--tone-ink);
      font-weight: 800;
    }
  }

  .due {
    color: var(--muted);

    & output {
      color: var(--ink);
      font-weight: 700;
    }

    & output[data-sign] {
      display: inline-flex;
      gap: 8px;
      align-items: baseline;
      font-weight: 800;

      & small {
        font-size: 1em;
        font-weight: 700;
      }
    }

    &:last-of-type {
      font-size: 1.05em;
    }
  }

  .doc :global(.moves) {
    & :global(td) {
      padding: 6px 8px;
    }

    & :global(.n) {
      text-align: end;
      font-variant-numeric: tabular-nums;
    }

    & :global(.idx) {
      width: 3em;
      text-align: center;
      color: var(--muted);
    }

    & :global(.mark) {
      width: 3.2em;
      text-align: center;
    }

    & :global(:is(th, td):nth-child(2)) {
      white-space: nowrap;
    }

    & :global(:is(th, td):nth-child(3)) {
      width: 40%;
    }
  }

  .doc :global(.items) {
    --tone: var(--debit);
    border-radius: var(--r-sm);
    overflow: clip;

    & :global(td) {
      padding: 6px 8px;
    }

    & :global(tbody tr:nth-child(even)) {
      background: var(--bg);
    }

    & :global(.n) {
      text-align: end;
      font-variant-numeric: tabular-nums;
    }

    & :global(.idx) {
      width: 3em;
      text-align: start;
      color: var(--muted);
    }

    & :global(:is(th, td):nth-child(2)) {
      width: 40%;
    }
  }

  @media (max-width: 680px) {
    .doc {
      padding: 16px;
    }
  }
</style>
