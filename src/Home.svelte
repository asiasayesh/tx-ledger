<script>
  import { date, digits, num, t } from '@/i18n.svelte.js'
  import { match, seek } from '@/search.js'
  import Table from '@/Table.svelte'
  import { app } from '@/app.svelte.js'
  import { sideOf } from '@/ledger.js'

  const sn = (id) => digits(String(id).padStart(3, '0'))
  const rows = $derived(app.list.filter(match(app.filter)))
  const shown = $derived(rows.filter((r) => seek(app.look, r.party ?? '')))
  const cols = $derived([
    { by: (r) => `${r.party ?? ''}`, class: 'name', id: 'name', label: t.name },
    { class: 'meta', id: 'serial', label: t.serial },
    { class: 'meta', id: 'side', label: t.side },
    { class: 'meta', id: 'date', label: t.date },
    { by: (r) => r.sum || 0, class: 'n', id: 'sum', label: t.sum },
    { id: 'print' },
    { id: 'edit' },
  ])
</script>

{#if rows.length}
  <header>
    <h2>{t.recent}</h2>
    <input type="search" placeholder={t.find} aria-label={t.find} autocomplete="off" bind:value={app.look} />
  </header>
  {#if shown.length}
    <Table class="rows" {cols} rows={shown} bind:sort={app.rank} key={(r) => r.id}>
      {#snippet row(r)}
        <tr data-off={r.cancelled ? '' : null}>
          <td class="name">
            <a href={`#/${r.id}/edit`}>
              <b>
                <span>{r.party}</span>
                {#if r.cancelled}
                  <b data-label data-tone="cancel">{t.cancelled}</b>
                {/if}
              </b>
              <small>{[`#${sn(r.id)}`, t[sideOf(r)], date(r.at)].join(' · ')}</small>
            </a>
          </td>
          <td class="meta">#{sn(r.id)}</td>
          <td class="meta">{t[sideOf(r)]}</td>
          <td class="meta">{date(r.at)}</td>
          <td class="n"><b data-tone={sideOf(r) === 'buy' ? 'cost' : 'debit'}>{num(r.sum)}</b></td>
          <td class="act"><button type="button" data-tone="out" onclick={() => app.print(r.id)}>{t.print}</button></td>
          <td class="act"><a class="btn" data-tone="edit" href={`#/${r.id}/edit`}>{t.edit}</a></td>
        </tr>
      {/snippet}
    </Table>
  {:else}
    <p class="hint">{t.none}</p>
  {/if}
{:else}
  <p class="hint">{app.list.length ? t.none : t.empty}</p>
{/if}

<style>
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 6px 12px;

    & h2 {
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

  :global(.rows) {
    background: var(--surface);
    border-radius: 12px;
    box-shadow: var(--shadow);

    & :global(thead th) {
      position: sticky;
      top: 0;
      z-index: 2;
      color: var(--ink);
      background: var(--accent-soft);
    }

    & :global(thead th:first-child) {
      border-start-start-radius: 10px;
    }

    & :global(thead th:last-child) {
      border-start-end-radius: 10px;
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

  .hint {
    margin: 8px;
    padding: 28px;
    text-align: center;
    color: var(--muted);
    border-radius: var(--r);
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
