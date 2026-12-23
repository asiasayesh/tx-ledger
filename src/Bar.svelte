<script>
  import { app } from '@/app.svelte.js'
  import { t } from '@/i18n.svelte.js'

  const labels = { bad: 'linkBad', live: 'linkLive', wait: 'linkWait' }
  const link = $derived(t[labels[app.link] ?? 'linkLocal'])
  const nav = [
    { href: '#/', key: 'records', on: (r) => !['entities', 'born', 'new'].includes(r.name) },
    { href: '#/entities', key: 'entities', on: (r) => ['entities', 'born'].includes(r.name) },
  ]
  const make = [
    { href: '#/new', key: 'new' },
    { href: '#/entities/new', key: 'newEntity' },
  ]
  const aside = $derived(t[app.aside ? 'hideList' : 'showList'])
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
        <a class="btn" href={item.href} aria-current={item.on(app.route) ? 'page' : null}>{t[item.key]}</a>
      {/each}
    </span>
  </nav>
  <menu>
    {#each make as item (item.key)}
      <a class="btn make" href={item.href} data-tone="credit">{t[item.key]}</a>
    {/each}
    {#if app.route.split}
      <button type="button" class="icon" onclick={app.flipAside} aria-pressed={app.aside} aria-label={aside} title={aside}>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path fill="currentColor" d="M2 18.1136V5.88638C2 4.18423 2 3.33316 2.54242 3.05402C3.08484 2.77488 3.77738 3.26956 5.16247 4.25891L6.74371 5.38837C7.35957 5.82827 7.6675 6.04822 7.83375 6.37127C8 6.69432 8 7.07274 8 7.82957V16.1704C8 16.9273 8 17.3057 7.83375 17.6287C7.6675 17.9518 7.35957 18.1717 6.74372 18.6116L5.16248 19.7411C3.77738 20.7304 3.08484 21.2251 2.54242 20.946C2 20.6668 2 19.8158 2 18.1136Z" />
          <path fill="currentColor" d="M22 18.1136V5.88638C22 4.18423 22 3.33316 21.4576 3.05402C20.9152 2.77488 20.2226 3.26956 18.8375 4.25891L17.2563 5.38837C16.6404 5.82827 16.3325 6.04822 16.1662 6.37127C16 6.69432 16 7.07274 16 7.82957V16.1704C16 16.9273 16 17.3057 16.1662 17.6287C16.3325 17.9518 16.6404 18.1717 17.2563 18.6116L18.8375 19.7411C20.2226 20.7304 20.9152 21.2251 21.4576 20.946C22 20.6668 22 19.8158 22 18.1136Z" />
          <path fill="currentColor" fill-rule="evenodd" d="M12 1.25C12.4142 1.25 12.75 1.58579 12.75 2V6C12.75 6.41421 12.4142 6.75 12 6.75C11.5858 6.75 11.25 6.41421 11.25 6V2C11.25 1.58579 11.5858 1.25 12 1.25ZM12 9.25C12.4142 9.25 12.75 9.58579 12.75 10V14C12.75 14.4142 12.4142 14.75 12 14.75C11.5858 14.75 11.25 14.4142 11.25 14V10C11.25 9.58579 11.5858 9.25 12 9.25ZM12 17.25C12.4142 17.25 12.75 17.5858 12.75 18V22C12.75 22.4142 12.4142 22.75 12 22.75C11.5858 22.75 11.25 22.4142 11.25 22V18C11.25 17.5858 11.5858 17.25 12 17.25Z" clip-rule="evenodd" />
        </svg>
      </button>
    {/if}
    <button type="button" class="icon" commandfor="settings" command="show-modal" aria-label={t.settings} title={t.settings}>
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path fill="currentColor" d="m21.51 14.59l-1.25-1.32a7.9 7.9 0 0 0-.06-2.9l1.22-1.32a.76.76 0 0 0 .14-.79a10.3 10.3 0 0 0-2.2-3.35a.74.74 0 0 0-.72-.19l-1.84.47a8.5 8.5 0 0 0-1.83-1l-.45-1.72a.73.73 0 0 0-.59-.55a10 10 0 0 0-1.89-.17a9.4 9.4 0 0 0-2.35.31a.73.73 0 0 0-.53.53l-.48 1.77a8.2 8.2 0 0 0-1.52.88l-1.82-.45a.73.73 0 0 0-.72.21a10 10 0 0 0-2.23 3.62a.76.76 0 0 0 .16.77l1.26 1.31q-.096.631-.1 1.27c0 .3 0 .6.05.9l-1.31 1.46a.75.75 0 0 0-.16.73a10 10 0 0 0 2 3.59a.75.75 0 0 0 .76.24l1.72-.44a8 8 0 0 0 2 1.23l.5 1.79a.77.77 0 0 0 .56.53c.721.163 1.459.247 2.2.25q.886-.01 1.76-.17a.75.75 0 0 0 .59-.53l.47-1.69a8.1 8.1 0 0 0 2.38-1.34l1.76.4a.74.74 0 0 0 .73-.24a10.1 10.1 0 0 0 2-3.34a.76.76 0 0 0-.21-.75m-9.39 1.27a3.81 3.81 0 1 1-.021-7.619a3.81 3.81 0 0 1 .02 7.62" />
      </svg>
    </button>
    <button type="button" class="icon theme" onclick={app.flipTheme} aria-label={t[app.theme]} title={t[app.theme]}>
      <svg aria-hidden="true" class="sun" viewBox="0 0 24 24">
        <path fill="currentColor" d="M17.891 12a5.94 5.94 0 0 1-3.68 5.499a5.97 5.97 0 0 1-6.496-1.295A5.948 5.948 0 0 1 11.943 6.05a5.96 5.96 0 0 1 4.21 1.743A5.94 5.94 0 0 1 17.89 12M3.203 13.048H2.05A1.05 1.05 0 0 1 1 12a1.047 1.047 0 0 1 1.05-1.048h1.153A1.05 1.05 0 0 1 4.253 12a1.047 1.047 0 0 1-1.05 1.048m18.747 0h-1.143A1.05 1.05 0 0 1 19.758 12a1.047 1.047 0 0 1 1.05-1.048h1.143A1.05 1.05 0 0 1 23 12a1.047 1.047 0 0 1-1.05 1.048m-9.965-8.8a1.05 1.05 0 0 1-1.05-1.048V2.048A1.047 1.047 0 0 1 11.986 1a1.05 1.05 0 0 1 1.049 1.048V3.2a1.047 1.047 0 0 1-1.05 1.048m0 18.752a1.05 1.05 0 0 1-1.05-1.047V20.8a1.047 1.047 0 0 1 1.05-1.048a1.05 1.05 0 0 1 1.049 1.048v1.152A1.047 1.047 0 0 1 11.984 23M5.753 6.825a1.05 1.05 0 0 1-.745-.314l-.819-.807a1.051 1.051 0 0 1 .745-1.796c.28 0 .548.111.745.308l.819.817a1.047 1.047 0 0 1 0 1.478a1.05 1.05 0 0 1-.745.314m13.271 13.221a1.05 1.05 0 0 1-.735-.304l-.818-.817a1.047 1.047 0 0 1 1.14-1.739q.196.096.34.262l.818.817a1.047 1.047 0 0 1 0 1.477a1.05 1.05 0 0 1-.745.304m-.808-13.221a1.05 1.05 0 0 1-1.034-1.254c.04-.204.142-.391.29-.538l.818-.817a1.05 1.05 0 0 1 1.48 1.488l-.82.807a1.05 1.05 0 0 1-.734.314M4.934 20.046a1.05 1.05 0 0 1-.745-.304a1.046 1.046 0 0 1 0-1.477l.819-.817a1.05 1.05 0 0 1 1.49 0a1.047 1.047 0 0 1 0 1.477l-.819.817a1.05 1.05 0 0 1-.745.304" />
      </svg>
      <svg aria-hidden="true" class="moon" viewBox="0 0 24 24">
        <path fill="currentColor" d="M21.88 15.147a10.23 10.23 0 0 1-19.63-5.64a10.28 10.28 0 0 1 6.63-7.37a1.77 1.77 0 0 1 1-.07a1.8 1.8 0 0 1 .89.45a1.81 1.81 0 0 1 .48 1.84a7 7 0 0 0-.08 4.21a6.27 6.27 0 0 0 4.3 4.31a6.9 6.9 0 0 0 4.2-.08a1.83 1.83 0 0 1 1 0a1.8 1.8 0 0 1 1.3 1.39a1.8 1.8 0 0 1-.09.96" />
      </svg>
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
    border: 2px solid var(--edge);
    border-radius: var(--r);
    box-shadow: var(--shadow);

    & :is(nav, menu) {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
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
    gap: 3px;
    padding: 3px;
    border: 1px solid var(--seg-line);
    border-radius: var(--r);
    background: var(--seg);

    & .btn {
      border-color: var(--seg-line);
      background: var(--seg-idle);
      color: var(--ink);
      font-weight: 700;

      &[aria-current='page'] {
        background: var(--accent);
        color: var(--on-accent);
        border-color: var(--accent);
        font-weight: 800;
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

    &::before {
      content: '+';
      font-size: 1.35em;
      line-height: 1;
    }
  }

  menu .icon {
    background: var(--bg);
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
    border: 1px solid var(--edge);
    border-radius: var(--r);
    background: var(--surface);
    color: var(--ink);
    font-weight: 700;
    line-height: 1;
    white-space: nowrap;
    box-shadow: var(--shadow);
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

  .theme {
    & .moon {
      display: none;
    }

    @media (prefers-color-scheme: dark) {
      :root:not([data-theme]) & {
        & .sun {
          display: none;
        }

        & .moon {
          display: block;
        }
      }
    }

    :root[data-theme='dark'] & {
      & .sun {
        display: none;
      }

      & .moon {
        display: block;
      }
    }
  }
</style>
