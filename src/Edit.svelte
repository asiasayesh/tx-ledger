<script>
  import { beforeDigits, gate, hint, item, link, live, mask, pay } from '@/form.js'
  import { date, digits, grouped, lang, money, num, pole, t, toNum, ts } from '@/i18n.svelte.js'
  import { net, sideOf } from '@/ledger.js'
  import Doc from '@/Doc.svelte'
  import Table from '@/Table.svelte'
  import { app } from '@/app.svelte.js'
  import { tick } from 'svelte'

  const kinds = ['person', 'company', 'other']
  const sides = ['sale', 'buy']
  const byName = (a, b) => `${a.name ?? ''}`.localeCompare(`${b.name ?? ''}`, lang())
  const d = $derived(app.edit)
  const rec = $derived(d && live(d, app.entities))
  const side = $derived(sideOf(rec))
  const missing = $derived(app.ready && !d && !!app.missed && app.missed === app.route.id)
  const free = $derived(d?.kind === 'other')
  const back = $derived(d?.fresh ? '#/' : `#/${d?.id}`)
  const options = $derived(
    app.entities
      .filter((e) => e.kind === d?.kind)
      .toSorted(byName)
      .map((e) => {
        const n = (e.debt || 0) + net(app.list, e.id)
        return { id: `${e.id}`, label: `${e.name || t.need} · ${t[e.kind] ?? ''} · ${money(n)}`, sign: pole(n) }
      }),
  )
  const itemCols = $derived([
    { id: 'row', label: ts(side, 'row') },
    { id: 'description', label: ts(side, 'description') },
    { class: 'n', id: 'qty', label: ts(side, 'qty') },
    { class: 'n', id: 'unit', label: ts(side, 'unit') },
    { class: 'n', id: 'total', label: ts(side, 'total') },
    { id: 'tools' },
  ])
  const payCols = $derived([
    { id: 'row', label: ts(side, 'row') },
    { id: 'note', label: t.note },
    { id: 'date', label: t.date },
    { class: 'n', id: 'amount', label: t.amount },
    { id: 'tools' },
  ])
  let tried = $state(false)
  let busy = $state(false)

  const typed = (e) => tried && e.target.matches?.('input, select') && hint(e.target)
  const rekind = () => {
    if (d.kind === 'other') return
    const hit = link(app.entities, d)
    Object.assign(d, { entity_id: hit.entity?.id ?? null, party: hit.name })
  }
  const pick = (e) => {
    d.entity_id = +e.currentTarget.value || null
    d.party = link(app.entities, d).name
  }
  const add = (k, make) => {
    const row = make()
    d[k].push(row)
    return tick().then(() => document.querySelector(`[data-key="${row.key}"] input`)?.focus())
  }
  const drop = (k, row) =>
    app.ask({ body: t.delAsk, ok: t.del, title: `${row.description ?? row.note ?? ''}`.trim() || t.del }).then((yes) => {
      if (yes === 'ok') d[k] = d[k].filter((r) => r.key !== row.key)
    })
  const submit = (e) => {
    e.preventDefault()
    tried = true
    if (!gate(e.currentTarget)) return app.toast('del', t.need)
    busy = true
    return app.save().finally(() => (busy = false))
  }
  const leave = (e) => {
    e.preventDefault()
    app.leave(back)
  }
</script>

{#snippet digit(row, name, label)}
  <input type="text" inputmode="decimal" data-num min="0" required dir="auto" {name} aria-label={label} value={grouped(row[name])} onbeforeinput={beforeDigits} oninput={(e) => (row[name] = mask(e.currentTarget))} />
{/snippet}

{#snippet tools(k, row)}
  <td class="tools"><button type="button" class="icon" data-tone="del" aria-label={t.del} title={t.del} onclick={() => drop(k, row)}>×</button></td>
{/snippet}

{#if rec}
  <form class="edit" novalidate onsubmit={submit} oninput={typed}>
    <Doc {rec} dues>
      {#snippet extra()}
        {#if d.fresh}
          <div>
            <dt>{t.side}</dt>
            <dd>
              <fieldset class="switch">
                {#each sides as s (s)}
                  <label><input type="radio" name="side" value={s} bind:group={d.side} /><span>{t[s]}</span></label>
                {/each}
              </fieldset>
            </dd>
          </div>
        {/if}
      {/snippet}
      {#snippet who()}
        <fieldset class="party">
          <select name="kind" required aria-label={t.kind} bind:value={d.kind} onchange={rekind}>
            <option value="">{t.kind}</option>
            {#each kinds as k (k)}
              <option value={k}>{t[k]}</option>
            {/each}
          </select>
          {#if free}
            <input name="party" required dir="auto" placeholder={ts(side, 'partyName')} aria-label={ts(side, 'partyName')} bind:value={d.party} />
          {:else}
            <select name="entity" required={!!d.kind} aria-label={ts(side, 'party')} value={d.entity_id ? `${d.entity_id}` : ''} onchange={pick}>
              <option value="">{t.pick}</option>
              {#each options as o (o.id)}
                <option value={o.id} data-sign={o.sign}>{o.label}</option>
              {/each}
            </select>
            <input name="party" disabled dir="auto" placeholder={ts(side, 'partyName')} aria-label={ts(side, 'partyName')} value={rec.party} />
          {/if}
        </fieldset>
      {/snippet}
      {#snippet lines()}
        <Table class="items grid" data-tone={side === 'buy' ? 'cost' : 'debit'} caption={ts(side, 'items')} cols={itemCols} rows={d.items} key={(it) => it.key}>
          {#snippet row(it, i)}
            <tr data-key={it.key}>
              <td class="n idx">{digits(i + 1)}</td>
              <td><input name="description" required dir="auto" aria-label={ts(side, 'description')} bind:value={it.description} /></td>
              <td class="n">{@render digit(it, 'qty', ts(side, 'qty'))}</td>
              <td class="n">{@render digit(it, 'unit', ts(side, 'unit'))}</td>
              <td class="n"><output>{num(toNum(it.qty) * toNum(it.unit))}</output></td>
              {@render tools('items', it)}
            </tr>
          {/snippet}
        </Table>
        <button type="button" class="add" data-tone={side === 'buy' ? 'cost' : 'debit'} aria-label={ts(side, 'addRow')} title={ts(side, 'addRow')} onclick={() => add('items', item)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <Table class="pays grid" data-tone="credit" caption={ts(side, 'payments')} cols={payCols} rows={d.payments} key={(p) => p.key}>
          {#snippet row(p, i)}
            <tr data-key={p.key}>
              <td class="n idx">{digits(i + 1)}</td>
              <td><input name="note" required dir="auto" aria-label={t.note} bind:value={p.note} /></td>
              <td>{date(p.stamp)}</td>
              <td class="n">{@render digit(p, 'amount', t.amount)}</td>
              {@render tools('payments', p)}
            </tr>
          {/snippet}
        </Table>
        <button type="button" class="add" data-tone="credit" aria-label={ts(side, 'addPay')} title={ts(side, 'addPay')} onclick={() => add('payments', pay)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      {/snippet}
      {#snippet acts()}
        <nav>
          <a class="btn" data-tone="cancel" href={back} onclick={leave}>{t.cancel}</a>
          <button type="button" data-tone="out" onclick={() => app.print()}>{t.print}</button>
          <button class="primary" disabled={busy} data-dirty={app.dirty ? '' : null}>{t.save}</button>
        </nav>
      {/snippet}
    </Doc>
  </form>
{:else if missing}
  <p class="hint">{t.none}</p>
{/if}

<style>
  .edit {
    display: contents;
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
      padding-inline: 14px;
      text-align: center;
      line-height: calc(var(--h) - 8px);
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
    }

    & input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
  }

  .party {
    display: grid;
    grid-template-columns: max-content max-content minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    margin: 0;
    padding: 10px 12px;
    border: 0;
    border-radius: var(--r-sm);
    background: var(--bg);

    &:not(:has(select[name='entity'])) {
      grid-template-columns: max-content minmax(0, 1fr);
    }

    & select {
      appearance: base-select;
      field-sizing: content;
      min-width: max-content;
    }

    & input {
      width: 100%;

      &:disabled {
        color: var(--muted);
      }
    }

    @media (max-width: 680px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .add {
    width: 100%;
    border-style: dashed;

    & svg {
      width: 22px;
      height: 22px;
    }
  }

  nav {
    display: flex;
    flex-wrap: wrap;
    justify-content: end;
    gap: 8px;
    margin-block-start: 8px;

    & [data-tone='cancel'] {
      order: -1;
      margin-inline-end: auto;
    }

    & .primary[data-dirty] {
      box-shadow: 0 0 0 3px var(--accent-soft);
    }
  }

  .edit :global(.grid) {
    & :global(td) {
      padding: 4px;
    }

    & :global(input) {
      width: 100%;
      height: 40px;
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

    & :global(.tools) {
      width: 3em;
    }

    & :global(:is(input, select)[aria-invalid='true']) {
      border-color: oklch(55% 0.2 var(--danger));
      background: color-mix(in oklab, oklch(70% 0.15 var(--danger)) 12%, var(--bg));
    }
  }

  .edit :global(.party :is(input, select)[aria-invalid='true']) {
    border-color: oklch(55% 0.2 var(--danger));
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

