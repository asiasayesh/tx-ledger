<script>
  import Doc from '@/Doc.svelte'
  import { app } from '@/app.svelte.js'
</script>

<div id="sheet">
  {#if app.sheet?.ledger}
    <Doc rec={{}} paper ledger={app.sheet.ledger} />
  {:else}
    {#each app.sheet?.docs ?? [] as rec (rec.id)}
      <Doc {rec} paper />
    {/each}
  {/if}
</div>
