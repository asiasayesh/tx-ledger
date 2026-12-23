<script>
  import { app } from '@/app.svelte.js'
  import { t } from '@/i18n.svelte.js'

  const yes = new Set(['ok', 'pull'])
  const open = (el) => {
    if (app.query && !el.open) el.showModal()
    if (!app.query && el.open) el.close()
  }
  const pick = (e) => {
    e.preventDefault()
    app.settle(yes.has(e.submitter?.value) ? e.submitter.value : false)
  }
</script>

<dialog id="ask" closedby="any" aria-labelledby="ask-title" data-tone="del" {@attach open} onclose={() => app.query && app.settle(false)}>
  <h2 id="ask-title">{app.query?.title}</h2>
  <p>{app.query?.body}</p>
  <form method="dialog" onsubmit={pick}>
    <button type="submit" value="no" data-tone="cancel">{t.cancel}</button>
    {#if app.query?.pull}
      <button type="submit" value="pull" data-tone="restore">{app.query.pull}</button>
    {/if}
    <button type="submit" value="ok">{app.query?.ok}</button>
  </form>
</dialog>

<style>
  dialog {
    width: min(22rem, 100% - 32px);
    margin: auto;
    padding: 20px;

    & h2 {
      font-size: 1.05em;
      font-weight: 700;
    }

    & p {
      margin-block-start: 8px;
      color: var(--muted);
    }

    & form {
      display: flex;
      justify-content: end;
      gap: 8px;
      margin-block-start: 16px;
    }

    & [value='ok'] {
      background: var(--tone-solid);
      color: var(--on-accent);
      border-color: var(--tone-solid);

      @media (hover: hover) {
        &:hover:not(:disabled) {
          background: color-mix(in oklab, var(--tone-solid), black 12%);
          border-color: color-mix(in oklab, var(--tone-solid), black 12%);
        }
      }
    }
  }
</style>
