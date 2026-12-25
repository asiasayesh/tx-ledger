<script>
  import { date, num, serial, t } from '@/i18n.svelte.js'
  import { match, seek } from '@/search.js'
  import Table from '@/Table.svelte'
  import { app } from '@/app.svelte.js'
  import { sideOf } from '@/ledger.js'

  const rows = $derived(app.list.filter(match(app.filter)))
  const shown = $derived(rows.filter((r) => seek(app.look, r.party ?? '')))
  const cols = $derived([
    { by: (r) => `${r.party ?? ''}`, class: 'name', id: 'name', label: t.name },
    { by: (r) => r.id, class: 'meta', id: 'serial', label: t.serial },
    { by: (r) => `${t[sideOf(r)] ?? ''}`, class: 'meta', id: 'side', label: t.side },
    { by: (r) => r.at, class: 'meta', id: 'date', label: t.date },
    { by: (r) => r.sum || 0, class: 'n', id: 'sum', label: t.sum },
    { id: 'print' },
    { id: 'edit' },
  ])
</script>

<div class="list">
  {#if rows.length}
    <header>
      <h2>{t.recent}</h2>
      <input type="search" placeholder={t.find} aria-label={t.find} autocomplete="off" bind:value={app.look} />
    </header>
    {#if shown.length}
      <div class="scroll">
        <Table class="rows" {cols} rows={shown} bind:sort={app.rank} key={(r) => r.id} --table-bg="var(--surface)" --table-radius="12px" --table-shadow="var(--shadow)" --th-bg="var(--accent-soft)" --th-ink="var(--ink)" --th-pos="sticky" --th-radius="12px">
          {#snippet row(r)}
            <tr data-off={r.cancelled ? '' : null}>
              <td class="name">
                <a href={`#/${r.id}`}>
                  <b>
                    <span>{r.party}</span>
                    {#if r.cancelled}
                      <b data-label data-tone="cancel">{t.cancelled}</b>
                    {/if}
                  </b>
                  <small>{[`#${serial(r.id)}`, t[sideOf(r)], date(r.at)].join(' · ')}</small>
                </a>
              </td>
              <td class="meta">#{serial(r.id)}</td>
              <td class="meta">{t[sideOf(r)]}</td>
              <td class="meta">{date(r.at)}</td>
              <td class="n"><b data-tone={sideOf(r) === 'buy' ? 'cost' : 'debit'}>{num(r.sum)}</b></td>
              <td class="act"><button type="button" data-tone="out" onclick={() => app.print(r.id)}>{t.print}</button></td>
              <td class="act"><a class="btn" data-tone="edit" href={`#/${r.id}/edit`}>{t.edit}</a></td>
            </tr>
          {/snippet}
        </Table>
      </div>
    {:else}
      <p class="hint">{t.none}</p>
    {/if}
  {:else}
    <p class="hint">{app.list.length ? t.none : t.empty}</p>
  {/if}
</div>

<style>
  .list {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    gap: 16px;
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .scroll {
    min-width: 0;
    min-height: 0;
    overflow: auto;
    border-radius: 12px;
    clip-path: inset(0 round 12px);
    scrollbar-color: var(--edge) transparent;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 6px;

    & h2 {
      font-size: 1.15em;
      font-weight: 800;
    }

    & input {
      flex: none;
      width: min(20rem, 40%);
      margin-inline-start: auto;
      border-radius: var(--r-sm);
      font-weight: 600;
    }
  }

  tr {
    position: relative;
    cursor: pointer;

    @media (hover: hover) {
      &:hover {
        background: var(--bg);
      }
    }

    &[data-off] :is(b:not([data-tone]):not([data-label]), small) {
      color: var(--muted);
    }
  }

  td {
    padding: 8px 10px;
    align-content: center;
  }

  .scroll :global(tr + tr td) {
    border-block-start: 1px solid color-mix(in oklab, var(--ink) 8%, transparent);
  }

  a:not(.btn) {
    color: inherit;
    text-decoration: none;

    &::after {
      content: '';
      position: absolute;
      inset: 0;
    }
  }

  .name b:first-child {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    font-weight: 700;

    & span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  small {
    color: var(--muted);
  }

  .n b {
    color: var(--tone-ink);
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }

  .act {
    position: relative;
    z-index: 1;
    width: 1%;
    white-space: nowrap;
    text-align: end;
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

  @container (max-width: 42rem) {
    :global(.rows) :global(.meta) {
      display: none;
    }
  }

  @container (min-width: 42.01rem) {
    small {
      display: none;
    }
  }
</style>
