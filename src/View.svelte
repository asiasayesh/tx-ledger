<script>
  import Doc from '@/Doc.svelte'
  import { app } from '@/app.svelte.js'
  import { t } from '@/i18n.svelte.js'

  const rec = $derived(app.cur?.id === +app.route.id ? app.cur : null)
  const missing = $derived(app.ready && !rec && app.missed === app.route.id)
</script>

{#if rec}
  <Doc {rec} close dues>
    {#snippet acts()}
      <nav>
        <button type="button" data-tone="cancel" aria-pressed={!!rec.cancelled} onclick={() => app.cancel(rec.id)}>{t.cancelled}</button>
        <button type="button" data-tone="del" onclick={() => app.remove(rec.id)}>{t.remove}</button>
        <a class="btn" data-tone="edit" href={`#/${rec.id}/edit`}>{t.edit}</a>
        <button type="button" data-tone="out" onclick={() => app.print()}>{t.print}</button>
      </nav>
    {/snippet}
  </Doc>
{:else if missing}
  <p class="hint">{t.none}</p>
{/if}

<style>
  nav {
    display: flex;
    flex-wrap: wrap;
    justify-content: end;
    gap: 8px;
    margin-block-start: 8px;

    & [data-tone='cancel'] {
      --tone: var(--magenta);
      order: -1;
    }

    & [data-tone='del'] {
      order: -1;
      margin-inline-end: auto;
    }

    & [aria-pressed='true'] {
      background: var(--tone-solid);
      color: var(--on-accent);
    }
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
