<script module>
  import { lang } from '@/i18n.svelte.js'

  const cmp = (a, b) => ([a, b].every((x) => typeof x === 'number') ? a - b : `${a ?? ''}`.localeCompare(`${b ?? ''}`, lang()))
  const dirs = { 1: 'ascending', [-1]: 'descending' }
  const keys = new Set(['Enter', ' '])

  export const sortBy = (rows, cols, { col, dir }, by = cols.find((c) => c.id === col)?.by) => (by ? rows.toSorted((a, b) => dir * cmp(by(a), by(b))) : rows)
</script>

<script>
  let { cols, rows, key, row, caption, sort = $bindable({ col: '', dir: 1 }), ...rest } = $props()
  const sorted = $derived(sortBy(rows, cols, sort))
  const flip = (id) => (sort = { col: id, dir: sort.col === id ? -sort.dir : 1 })
  const press = (e, id) => keys.has(e.key) && (e.preventDefault(), flip(id))
</script>

<table {...rest}>
  {#if caption}
    <caption>{caption}</caption>
  {/if}
  <thead>
    <tr>
      {#each cols as c (c.id)}
        {#if c.by}
          <th scope="col" class={c.class} tabindex="0" aria-sort={sort.col === c.id ? dirs[sort.dir] : 'none'} onclick={() => flip(c.id)} onkeydown={(e) => press(e, c.id)}>{c.label}</th>
        {:else}
          <th scope="col" class={c.class}>{c.label ?? ''}</th>
        {/if}
      {/each}
    </tr>
  </thead>
  <tbody>
    {#each sorted as r, i (key(r, i))}
      {@render row(r, i)}
    {/each}
  </tbody>
</table>

<style>
  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-variant-numeric: tabular-nums;
    border-radius: var(--table-radius, 0);
    box-shadow: var(--table-shadow, none);
  }

  tbody {
    background: var(--table-bg, transparent);
    border-end-start-radius: var(--table-radius, 0);
    border-end-end-radius: var(--table-radius, 0);
  }

  caption {
    padding-block-end: 6px;
    text-align: start;
    font-weight: 700;
    color: var(--muted);
  }

  th {
    position: var(--th-pos, static);
    top: 0;
    z-index: 2;
    padding: 8px 10px;
    text-align: start;
    white-space: nowrap;
    font-weight: 700;
    color: var(--th-ink, var(--muted));
    background: var(--semi);

    &:first-child {
      border-start-start-radius: var(--th-radius, 0);
    }

    &:last-child {
      border-start-end-radius: var(--th-radius, 0);
    }

    &[aria-sort] {
      cursor: pointer;
      user-select: none;
      background: var(--semi);
      backdrop-filter: blur(3px);
      text-shadow: 0 0 4px white;

      &[aria-sort='ascending']::after {
        content: ' ↑';
        color: var(--ink);
      }

      &[aria-sort='descending']::after {
        content: ' ↓';
        color: var(--ink);
      }

      @media (hover: hover) {
        &:hover {
          color: var(--ink);
        }
      }
    }
  }
</style>
