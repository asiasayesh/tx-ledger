<script>
  import { t } from '@/i18n.svelte.js'

  let { name, options, value = $bindable(), pick, hug = false, pad = false } = $props()
  const choose = (v) => {
    if (pick) return pick(v)
    value = v
  }
</script>

<fieldset class={['switch', { hug, pad }]}>
  {#each options as o (o.value)}
    <label>
      <input type="radio" {name} value={o.value} checked={value === o.value} onchange={() => choose(o.value)} />
      <span>{t[o.label]}</span>
    </label>
  {/each}
</fieldset>

<style>
  .switch {
    display: flex;
    gap: 2px;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--r);
    background: var(--seg);

    &.pad {
      padding: 2px;
    }

    &.hug {
      width: max-content;
    }

    & label {
      position: relative;
      flex: 1;
      text-align: center;
      line-height: calc(var(--h) - 4px);
      border-radius: calc(var(--r) - 2px);
      cursor: pointer;
      font-weight: 700;
      background: transparent;

      &:has(:checked) {
        z-index: 1;
        background: var(--accent);
        color: var(--on-accent);
        font-weight: 800;
      }

      &:has(:focus-visible) {
        z-index: 2;
        outline: 2px solid var(--accent);
      }

      @media (hover: hover) {
        &:hover:not(:has(:checked)) {
          background: color-mix(in oklab, var(--ink) 12%, var(--seg-idle));
        }
      }
    }

    &.pad label {
      padding-inline: 14px;
      line-height: calc(var(--h) - 8px);
    }

    &.hug label {
      flex: none;
      padding-inline: 14px;
    }

    & input {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }
  }
</style>
