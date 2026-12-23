<script>
  import { lang, t } from '@/i18n.svelte.js'

  let { value = $bindable(''), name, label } = $props()
  const uid = $props.id()
  const anchor = `--cal-${uid}`

  const civil = (p) => p.toString({ calendarName: 'never' })
  const format = (day, opts) => new Intl.DateTimeFormat(t.locale, opts).format(new Date(`${day}T00:00:00`))
  const sinceSat = (p) => (p.dayOfWeek + 1) % 7
  const persian = (day) => Temporal.PlainDate.from(day).withCalendar('persian')
  const today = () => Temporal.Now.plainDateISO().withCalendar('persian')
  const saturday = (now = Temporal.Now.plainDateISO()) => now.subtract({ days: sinceSat(now) })
  let grid
  let cursor = $state.raw(null)
  const month = $derived(cursor ?? (value ? persian(value) : today()).with({ day: 1 }))
  const shown = $derived(value ? format(value, { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'yyyy/mm/dd')
  const title = $derived(format(civil(month), { month: 'long', year: 'numeric' }))
  const week = $derived(Array.from({ length: 7 }, (_, i) => ({ key: i, text: format(civil(saturday().add({ days: i })), { weekday: 'narrow' }) })))
  const cells = $derived.by(() => {
    const now = civil(today())
    return [
      ...Array.from({ length: sinceSat(month) }, (_, i) => ({ key: `pad${i}` })),
      ...Array.from({ length: month.daysInMonth }, (_, i) => {
        const iso = civil(month.with({ day: i + 1 }))
        return { iso, key: iso, text: format(iso, { day: 'numeric' }), today: iso === now }
      }),
    ]
  })

  const open = (e) => e.newState === 'open' && (cursor = (value ? persian(value) : today()).with({ day: 1 }))
  const move = (by) => (cursor = month.add({ months: by }))
  const pick = (iso) => {
    value = iso
    grid.hidePopover()
  }
</script>

{#if lang() === 'fa'}
  <span class="cal">
    <button type="button" class="face" popovertarget={uid} data-empty={value ? null : ''} aria-label={[label, shown].filter(Boolean).join(' ')} style:anchor-name={anchor}>{shown}</button>
    <div id={uid} popover onbeforetoggle={open} style:position-anchor={anchor} {@attach (el) => void (grid = el)}>
      <header>
        <button type="button" aria-label={t.prevMonth} onclick={() => move(-1)}>›</button>
        <b>{title}</b>
        <button type="button" aria-label={t.nextMonth} onclick={() => move(1)}>‹</button>
      </header>
      <div class="week">
        {#each week as d (d.key)}
          <span>{d.text}</span>
        {/each}
      </div>
      <div class="days">
        {#each cells as d (d.key)}
          {#if d.iso}
            <button type="button" aria-current={d.iso === value ? 'date' : null} data-today={d.today ? '' : null} onclick={() => pick(d.iso)}>{d.text}</button>
          {:else}
            <span></span>
          {/if}
        {/each}
      </div>
      {#if value}
        <button type="button" class="clear" aria-label={t.anyDate} onclick={() => pick('')}>×</button>
      {/if}
    </div>
  </span>
{:else}
  <input type="date" {name} aria-label={label} bind:value />
{/if}

<style>
  .cal {
    position: relative;
    display: block;
    min-width: 0;
  }

  .face {
    width: 100%;
    padding-inline: 10px;
    border-width: 1px;
    background: var(--bg);
    color: var(--ink);
    font-weight: inherit;
    font-variant-numeric: tabular-nums;
    text-align: start;
    place-items: center start;

    &[data-empty] {
      color: var(--muted);
    }

    &:focus-visible {
      border-color: var(--accent);
      outline-offset: 1px;
    }
  }

  input {
    width: 100%;
  }

  [popover] {
    inset: auto;
    margin: 0;
    border: 1px solid var(--edge);
    border-radius: var(--r);
    background: var(--surface);
    color: var(--ink);
    font-weight: 400;
    padding: 8px;
    box-shadow: var(--shadow);
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-inline, flip-block;

    & header {
      display: flex;
      align-items: center;
      justify-content: space-between;

      & b {
        font-weight: 700;
      }
    }

    & button {
      width: 2.25rem;
      height: 2.25rem;
      padding: 0;
      border: 0;
      border-radius: var(--r-sm);
      background: transparent;
      color: inherit;
      font: inherit;

      &:hover {
        background: var(--accent-soft);
      }

      &:focus-visible {
        outline: 2px solid var(--accent);
        outline-offset: 1px;
      }
    }

    & .week {
      color: var(--muted);
    }

    & :is(.week, .days) {
      display: grid;
      grid-template-columns: repeat(7, 2.25rem);
    }

    & :is(.week span, .days button, .days span) {
      display: grid;
      place-items: center;
      width: 2.25rem;
      height: 2.25rem;
    }

    & .days button[data-today]:not([aria-current='date']) {
      box-shadow: inset 0 0 0 1px var(--accent);
    }

    & .days button[aria-current='date'] {
      background: var(--accent);
      color: var(--on-accent);
    }

    & .clear {
      display: block;
      margin-inline-start: auto;
      color: var(--muted);
    }
  }
</style>
