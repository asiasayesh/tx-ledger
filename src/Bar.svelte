<script>
  import { app } from '@/app.svelte.js'
  import aside from '@/icons/aside.svg?no-inline'
  import entity from '@/icons/entity.svg?no-inline'
  import gear from '@/icons/gear.svg?no-inline'
  import moon from '@/icons/moon.svg?no-inline'
  import plus from '@/icons/plus.svg?no-inline'
  import record from '@/icons/record.svg?no-inline'
  import { t } from '@/i18n.svelte.js'

  const labels = { bad: 'linkBad', live: 'linkLive', wait: 'linkWait' }
  const link = $derived(t[labels[app.link] ?? 'linkLocal'])
  const nav = [
    { href: '#/', icon: record, key: 'records', on: (r) => !['entities', 'born', 'new'].includes(r.name) },
    { href: '#/entities', icon: entity, key: 'entities', on: (r) => ['entities', 'born'].includes(r.name) },
  ]
  const make = [
    { href: '#/new', icon: record, key: 'new', tone: 'credit' },
    { href: '#/entities/new', icon: entity, key: 'newEntity', tone: 'entity' },
  ]
  const list = $derived(t[app.aside ? 'hideList' : 'showList'])
</script>

<header>
  <nav>
    <a class="brand" href="#/">
      <img src={app.logo} alt="" />
      <b>{t.title}</b>
    </a>
    <button type="button" class="link" interestfor="link-tip" data-link={app.link || null} aria-label={link}></button>
    <span id="link-tip" popover="hint" role="tooltip" data-link={app.link || null}>{link}</span>
    <span class="seg">
      {#each nav as item (item.key)}
        <a class="btn" href={item.href} aria-current={item.on(app.route) ? 'page' : null}>
          <span class="glyph" style:--src={`url("${item.icon}")`} aria-hidden="true"></span>
          {t[item.key]}
        </a>
      {/each}
    </span>
  </nav>
  <menu>
    {#each make as item (item.key)}
      <a class="btn make" href={item.href} data-tone={item.tone}>
        <span class="glyph" style:--src={`url("${plus}")`} aria-hidden="true"></span>
        <span class="glyph" style:--src={`url("${item.icon}")`} aria-hidden="true"></span>
        {t[item.key]}
      </a>
    {/each}
    {#if app.route.split}
      <button type="button" class="icon" onclick={app.flipAside} aria-pressed={app.aside} aria-label={list} title={list}>
        <span class="glyph" style:--src={`url("${aside}")`} aria-hidden="true"></span>
      </button>
    {/if}
    <button type="button" class="icon" commandfor="settings" command="show-modal" aria-label={t.settings} title={t.settings}>
      <span class="glyph" style:--src={`url("${gear}")`} aria-hidden="true"></span>
    </button>
    <button type="button" class="icon" onclick={app.flipTheme} aria-label={t[app.theme]} title={t[app.theme]}>
      <span class="glyph" style:--src={`url("${moon}")`} aria-hidden="true"></span>
    </button>
  </menu>
</header>

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 6px 10px;
    background: var(--surface);
    border-radius: var(--r);
    box-shadow: var(--shadow);

    & :is(nav, menu) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      margin: 0;
      padding: 0;
    }
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ink);
    text-decoration: none;

    & img {
      width: 34px;
      height: 34px;
      object-fit: contain;
    }

    & b {
      font-size: 1.05em;
      font-weight: 700;
    }
  }

  .seg {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 1fr;
    width: min-content;
    gap: 2px;
    padding: 2px;
    border-radius: var(--r);
    background: var(--seg);

    & .btn {
      position: relative;
      grid-auto-flow: column;
      gap: 8px;
      border-radius: calc(var(--r) - 2px);
      background: transparent;
      color: var(--ink);
      font-weight: 700;

      &:active:not(:disabled) {
        scale: 1;
      }

      &[aria-current='page'] {
        z-index: 1;
        background: var(--accent);
        color: var(--on-accent);
        font-weight: 800;
      }

      &:focus-visible {
        z-index: 2;
      }

      & .glyph {
        --glyph: 28px;
      }
    }
  }

  .make {
    grid-auto-flow: column;
    gap: 8px;
    height: 56px;
    padding-inline: 20px;
    border-radius: var(--r);
    font-size: 1.05em;
    font-weight: 700;

    & .glyph {
      --glyph: 28px;
    }
  }

  menu .icon {
    background: var(--bg);

    & .glyph {
      --glyph: 22px;
    }
  }

  :is(.link, #link-tip) {
    --dot: var(--accent);

    &:is([data-link='bad'], [data-link='wait']) {
      --dot: oklch(62% 0.19 25);
    }

    &[data-link='live'] {
      --dot: oklch(68% 0.17 145);
    }
  }

  .link {
    position: relative;
    flex: none;
    width: 9px;
    height: 9px;
    padding: 0;
    margin: 0 12px;
    border: 0;
    border-radius: 50%;
    background: var(--dot);
    cursor: default;
    anchor-name: --status;
    interest-delay: 0.12s 0s;

    &::before {
      content: '';
      position: absolute;
      inset: -8px;
    }

    &:active {
      scale: 1;
    }
  }

  #link-tip {
    display: none;
    align-items: center;
    gap: 7px;
    padding: 5px 10px 5px 8px;
    border-radius: var(--r);
    background: var(--surface);
    color: var(--ink);
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
    box-shadow: var(--float);
    pointer-events: none;
    position-anchor: --status;
    inset: auto;
    margin: 8px;
    position-area: block-end;
    position-try-fallbacks: flip-block;
    opacity: 0;
    translate: 0 -3px;
    transition:
      opacity 0.14s,
      translate 0.14s,
      display 0.14s allow-discrete,
      overlay 0.14s allow-discrete;

    &::before {
      content: '';
      width: 7px;
      aspect-ratio: 1;
      border-radius: 50%;
      background: var(--dot);
    }

    &:popover-open {
      display: flex;
      opacity: 1;
      translate: 0;

      @starting-style {
        opacity: 0;
        translate: 0 -3px;
      }
    }
  }
</style>

