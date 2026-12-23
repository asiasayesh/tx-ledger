<script>
  import { app } from '@/app.svelte.js'

  const show = (el) => {
    const { n, text } = app.note
    if (!n || !text) return
    if (!el.matches(':popover-open')) el.showPopover()
    const id = setTimeout(() => el.matches(':popover-open') && el.hidePopover(), 2200)
    return () => clearTimeout(id)
  }
</script>

<p popover="manual" role="status" data-tone={app.note.tone || null} {@attach show}>{app.note.text}</p>

<style>
  p {
    position: fixed;
    inset: auto;
    z-index: 5;
    inset-block-end: 20px;
    left: 50%;
    translate: -50%;
    max-inline-size: min(28rem, 100% - 32px);
    margin: 0;
    padding: 10px 16px;
    overflow-wrap: anywhere;
    border-radius: var(--r);
    --tone-soft: light-dark(oklch(96.4% 0.012 var(--tone)), oklch(20% 0.016 var(--tone)));
    --tone-ink: light-dark(oklch(38% 0.04 var(--tone)), oklch(86% 0.028 var(--tone)));
    --tone-solid: light-dark(oklch(72% 0.038 var(--tone)), oklch(46% 0.032 var(--tone)));
    background: var(--tone-soft);
    color: var(--tone-ink);
    border: 2px solid color-mix(in oklch, var(--tone-solid) 70%, transparent);
  }
</style>
