# Archive

Vanilla v1.18.0 UI of TX Ledger, kept as the behavior reference for the Svelte rewrite.

Live code must not import anything from this directory. `archive/public/logo.webp` is an unused asset. The behavioral core (`db.js`, `store.js`, `merge.js`, `ledger.js`, `search.js`, `i18n.svelte.js`, `remote.js`, `sync.js`, `push.js`) stays in `src/`, so `@/` imports inside these files point at the live core. Check out commit `d9f0fd8` to run the full vanilla app.
