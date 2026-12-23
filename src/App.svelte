<script>
  import { digits, num, t } from '@/i18n.svelte.js'
  import Ask from '@/Ask.svelte'
  import Bar from '@/Bar.svelte'
  import Edit from '@/Edit.svelte'
  import Entities from '@/Entities.svelte'
  import History from '@/History.svelte'
  import Home from '@/Home.svelte'
  import Settings from '@/Settings.svelte'
  import Sheet from '@/Sheet.svelte'
  import Span from '@/Span.svelte'
  import Toast from '@/Toast.svelte'
  import View from '@/View.svelte'
  import { app } from '@/app.svelte.js'
  import { flushSync } from 'svelte'
  app.boot()
  app.load().finally(() => document.querySelector('#splash')?.remove())

  const labels = {
    born: () => t.addEntity,
    edit: () => t.edit,
    entities: () => t.entities,
    new: () => t.new,
  }
  const screens = { born: Entities, edit: Edit, entities: Entities, home: Home, new: Edit, span: Span, view: View }
  const Screen = $derived(screens[app.route.name])
  const label = $derived(labels[app.route.name]?.())
  const status = $derived(app.error || `${num(app.list.length)} ${t.records} · ${num(app.entities.length)} ${t.entities}`)
  const steps = { ArrowLeft: -16, ArrowRight: 16 }
  const rtl = () => document.documentElement.dir === 'rtl'
  const drag = (e) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const slide = (e) => e.currentTarget.hasPointerCapture(e.pointerId) && app.setWidth(rtl() ? innerWidth - e.clientX : e.clientX)
  const nudge = (e) => steps[e.key] && app.setWidth(app.width + steps[e.key] * (rtl() ? -1 : 1))
  const leave = (e) => e.key === 'Escape' && !e.target.closest?.('dialog') && !document.querySelector(':popover-open') && app.route.name === 'view' && app.go('#/')
  const unload = (e) => app.dirty && e.preventDefault()
  const beforeprint = () => flushSync(app.fillSheet)
</script>

<svelte:window onhashchange={app.sync} onbeforeunload={unload} onbeforeprint={beforeprint} onafterprint={app.clearSheet} onkeydown={leave} ononline={app.wire} onoffline={app.wire} onsync={app.synced} onbeforeinstallprompt={app.offerInstall} onappinstalled={app.clearInstall} onerror={(e) => app.fail(e.error ?? e.message)} onunhandledrejection={(e) => (e.preventDefault(), app.fail(e.reason))} />

<Bar />

<svelte:boundary onerror={app.fail}>
  <main class={{ split: app.route.split && app.aside, full: !app.route.split }}>
    {#if app.route.split && app.aside}
      <aside>
        <History />
      </aside>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
      <hr aria-orientation="vertical" tabindex="0" aria-valuemin="0" aria-valuemax="10000" aria-valuenow={app.width} aria-label={t.resize} title={t.resize} onpointerdown={drag} onpointermove={slide} onkeydown={nudge} />
    {/if}
    <section>
      {#if Screen}
        {#key `${app.route.name}:${app.route.id}`}
          <Screen />
        {/key}
      {:else}
        <h1>{[label, app.route.id && digits(app.route.id)].filter(Boolean).join(' ')}</h1>
        <p role="status">{status}</p>
      {/if}
    </section>
  </main>
  {#snippet failed(error)}
    <p class="failed" role="alert">{error?.message}</p>
  {/snippet}
</svelte:boundary>

<Settings />
<Ask />
<Toast />
<Sheet />

<style>
  main {
    display: grid;
    grid-template-columns: 1fr;
    min-height: 0;

    &.split {
      grid-template-columns: clamp(14rem, var(--w, 340px), 60%) 14px 1fr;
    }

    @media (max-width: 680px) {
      &.split {
        grid-template-columns: 1fr;
      }
    }
  }

  aside {
    display: grid;
    grid-template-rows: auto 1fr;
    min-height: 0;
    overflow: hidden;
    background: var(--surface);
    border: 2px solid var(--edge);
    border-radius: var(--r);
    box-shadow: var(--shadow);
  }

  hr {
    position: relative;
    margin: 0;
    border: 0;
    background: none;
    cursor: col-resize;
    touch-action: none;
    outline: none;

    &::after {
      content: '';
      position: absolute;
      inset: 42% 4px;
      border-radius: 999px;
      background: var(--edge);
    }

    &:is(:hover, :focus-visible, :active)::after {
      inset-block: 0;
      background: var(--accent);
    }

    @media (max-width: 680px) {
      display: none;
    }
  }

  section {
    display: grid;
    align-content: start;
    gap: 16px;
    min-height: 0;
    overflow: auto;
    padding: 12px;
    container-type: inline-size;
    scrollbar-color: var(--edge) transparent;
  }

  .failed {
    padding: 12px;
    color: var(--muted);
  }
</style>
