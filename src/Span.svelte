<script>
  import Doc from '@/Doc.svelte'
  import { app } from '@/app.svelte.js'
  import { t } from '@/i18n.svelte.js'
</script>

{#each app.span as rec (rec.id)}
  <Doc {rec} />
{:else}
  <p class="hint">{t.none}</p>
{/each}

<style>
  .hint {
    margin: 8px;
    padding: 28px;
    text-align: center;
    color: var(--muted);
    border: 1px dashed var(--edge);
    border-radius: var(--r);
  }
</style>
