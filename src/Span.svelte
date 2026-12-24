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
