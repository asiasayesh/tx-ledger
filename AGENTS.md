# AGENTS.md

Handbook for agents working on TX Ledger. Read this file and [MILESTONE.md](MILESTONE.md) before any work.

## Product

TX Ledger is an offline-first sale and purchase ledger. It tracks documents (records), parties (entities), line items, payments, and each entity's running debt. It is bilingual (Persian RTL and English LTR), uses the Persian calendar in Persian mode, prints invoices and statements, and installs as a PWA.

It is a client-only app. There is no server. SQLite runs in the browser through WASM and is stored in OPFS. Optional sync copies the database file to a private GitHub repository. That data repo keeps the latest `db.sqlite` at the root, one snapshot per month under `months/`, and a quarterly history squash from [`backup/monthly.yml`](backup/monthly.yml). It is deployed to GitHub Pages under `/tx-ledger/`.

## Rewrite status

The app has been rewritten from vanilla JS into Svelte 5 on the `dev` branch. The rewrite is split into milestones in [MILESTONE.md](MILESTONE.md). The vanilla UI code lives in `archive/` as a behavior reference only.

This is a rewrite. Keep behavior and the SQLite files. Do not keep the vanilla UI architecture.

## Stack

| Concern         | Choice                                                               |
| --------------- | -------------------------------------------------------------------- |
| UI framework    | Svelte 5, runes only                                                 |
| Build           | Vite + `@sveltejs/vite-plugin-svelte`                                |
| Language        | JavaScript. JSDoc only when a library forces types                   |
| UI library      | Native HTML. Add a headless library only if a later control needs it |
| Styling         | Scoped `<style>` in components, one small global token sheet         |
| Routing         | Small in-app hash router                                             |
| Database        | `@sqlite.org/sqlite-wasm` in a worker, OPFS SAH pool                 |
| Package manager | pnpm                                                                 |
| Lint and format | oxlint, oxfmt                                                        |

### No SvelteKit

The app has no server, no API, and no SEO need. SvelteKit would add adapters, file-based routing, and a `404.html` SPA fallback without giving this app anything it uses. Vite + Svelte keeps the current `index.html`, `dist` output, custom service worker, and GitHub Pages workflow.

Do not add SvelteKit.

### Native HTML first

Native HTML comes first: `<dialog>`, `popover`, `<table>`, and native inputs.

A later combobox or menu may add one headless library then. Do not adopt shadcn-svelte (Tailwind, styled defaults, TypeScript-first copied files) or Ark UI (multi-framework Zag.js layer). None of those ships a data table.

Other single-purpose libraries are allowed later when a milestone needs one. Add only that library.

## SQLite compatibility (hard rule)

Old SQLite files must open, import, and export unchanged. Nothing about the data structure or schema may change.

- Keep the schema in `src/db.js` exactly: tables `entities`, `records`, `items`, `payments`, `brand`, and indexes `items_record`, `payments_record`.
- There are no migrations. Opening a database only runs the current `CREATE TABLE IF NOT EXISTS` schema.
- Supported files are the current schema, including vanilla v1.18.0 exports such as `archive/db.sqlite`. A file missing current columns is not upgraded on open.
- Do not add, drop, or rename columns, tables, or indexes. Do not add migrations.
- Keep value semantics: `records.at` and `payments.at` are epoch milliseconds, `records.side` is `sale` or `buy`, `records.cancelled` is a truthy flag, `entities.kind` is `person`, `company`, or `other`, `entities.debt` is the opening balance, `items.qty` is TEXT, `items.n` and `payments.n` are row order, and `brand` is a single row with `id = 1` holding the logo as a BLOB plus `mime`.
- Keep the OPFS SAH pool name `registry` and the file `/registry.sqlite3`, so an existing browser keeps its data.
- Keep the OPFS `backups` directory, one backup per day, 3 slot files named `0.sqlite3`, `1.sqlite3`, and `2.sqlite3`.
- Keep import accepting `.sqlite`, `.sqlite3`, `.db`, and export as raw SQLite bytes named `tx-ledger-<date>.sqlite3`.
- Keep the remote layout: `db.sqlite` at the repo root. Monthly snapshots live at `months/YYYY-MM.sqlite`. Git history is compacted every quarter. The copy-paste workflow is [`backup/monthly.yml`](backup/monthly.yml).
- Keep the save rules in `src/store.js`: an `other` party is matched by trimmed name, deleting an entity detaches its records and keeps `party`, and saving a record replaces its items and payments in one transaction.

Data modules may be reshaped into a cleaner API for Svelte consumers. The bytes on disk and the meaning of every column stay the same.

Before finishing any milestone that touches storage, verify that a database exported by the vanilla app imports cleanly and that an export from the new app opens in the vanilla app.

### Browser storage keys

Keep these `localStorage` keys and their values so existing users keep their settings:

- `theme`, `palette`, `lang`, `aside`, `w`
- `remote`, `repo`, `pat`, `sha`, `auto`, `out`, `wiped`

## Routing and layout

Keep hash routes so GitHub Pages needs no rewrite and old bookmarks keep working:

| Route            | Screen                 | Layout                      |
| ---------------- | ---------------------- | --------------------------- |
| `#/`             | Records home           | Split: history aside + main |
| `#/:id`          | View record            | Split: history aside + main |
| `#/span`         | Recent records stack   | Split                       |
| `#/new`          | New record             | Full page                   |
| `#/:id/edit`     | Edit record            | Full page                   |
| `#/entities`     | Entity roster and edit | Full page                   |
| `#/entities/new` | New entity             | Full page                   |

Record and entity CRUD are full pages. They replace the whole main area, including the history aside. The vanilla `#screen` modal is gone.

Dialogs remain only for:

- Confirm and ask prompts: delete, wipe, import, remote clash.
- Settings.

The split layout for `#/` and `#/:id` can stay close to the current one. Change layout where that is a clear improvement.

Use a small hash router in app state. Do not add a router library unless a milestone proves it is needed.

## UI rules

### Tables

Tables are native `<table>` elements.

- Entity roster: every `th` is sortable.
- Records home list: every data column is sortable. Print and edit stay plain. Default sort is date descending.
- Entity roster default sort is name ascending.
- Item, payment, and ledger tables keep plain headers.
- Sortable headers set `aria-sort="ascending|descending|none"` and work with click, Enter, and Space.
- Compare numbers numerically and strings with locale-aware `localeCompare`.
- Build one shared sortable table component or snippet. Do not repeat sort logic per table.

TanStack Table is optional later only if a table needs filtering, pagination, or column hiding.

### CSS

- One small global sheet holds tokens, the shared empty-state hint, and the base reset: palettes, hues, type, radii, light and dark.
- Component styles live in each component's scoped `<style>`.
- Use CSS nesting and current CSS features.
- Pass values from JS to CSS with `style:--name`. Theme child components through CSS custom properties.
- Use `:global` only for nodes a library renders and the component cannot reach.
- Print rules stay in one small global print sheet, rewritten for the new components.
- Do not port `archive/src/style.css` or `archive/src/doc.css`.
- Keep the visual identity: palettes (ink, slate, sand, blue, sea, green, plum, rose), Vazirmatn, debit and credit tones, round corners, RTL support.
- Keep DOM nesting shallow.

### Calendar

Keep the custom Persian calendar behavior in `src/Cal.svelte`: Temporal Persian calendar, week starts on Saturday, native date input in English. `archive/src/cal.js` is the vanilla reference.

## Svelte practices

Follow the `svelte-core-bestpractices` skill whenever writing `.svelte` or `.svelte.js`.

- Build the UI from components. Shared UI is a component or a snippet, never copied markup.
- Be declarative and functional. Templates describe UI. Pure helpers compute sort, filter, money, and ledger values. Event handlers call those helpers.
- Use `$state` only for reactive values. Use `$state.raw` for large lists that are replaced, such as records loaded from SQLite.
- Use `$derived` and `$derived.by` for filtered rows, sorted rows, totals, and balances.
- Use `$effect` only as an escape hatch. Do not update state inside effects.
- Use `$props`, `onclick`, `{#snippet}` and `{@render}`, `{@attach}`, and clsx-style `class`. Do not use `on:`, `<slot>`, `use:`, `export let`, or `$:` .
- Share app state through a class with `$state` fields in a `.svelte.js` module.
- Use keyed `{#each}` with stable ids.
- Use `<svelte:window>` and `<svelte:document>` for global listeners.
- Drop the vanilla UI patterns: `innerHTML` painters, the Proxy `paint()` loop, `data-act` delegation, and DOM reads as state.
- File length and line length are not constraints in this rewrite.

### Svelte MCP

1. `list-sections`: call first to discover documentation sections and their use cases.
2. `get-documentation`: fetch every relevant section after reading the use cases.
3. `svelte-autofixer`: run on every `.svelte` or `.svelte.js` change and keep fixing until it reports nothing.
4. `playground-link`: only when the user asks, and never for code written into this project.

## Current source map

Live Svelte app on `dev`:

- `index.html`: head, boot script for `theme`, `palette`, `lang`, `aside`, and `w`, splash, and the `#app` mount point.
- `src/main.js`: imports `src/tokens.css` and `src/print.css`, mounts `App.svelte`, and registers the service worker in production.
- `src/App.svelte`: root component with the hash router, split layout, and full-page layout.
- `src/app.svelte.js`: shared app state class with `$state` fields.
- `src/tokens.css`: global tokens and base reset.
- `src/Bar.svelte`: header bar.
- `src/History.svelte`, `src/Home.svelte`, `src/View.svelte`, `src/Span.svelte`: records browse screens.
- `src/Cal.svelte`: from and to date filter. Native date input in English, Persian month popover in Persian.
- `src/Edit.svelte`: full-page new and edit record form.
- `src/Entities.svelte`: full-page entity roster and new entity form.
- `src/form.js`: record and entity drafts, party linking, save payloads, numeric mask, phone split, and form validation helpers.
- `src/Table.svelte`, `src/Doc.svelte`, `src/Switch.svelte`: shared sortable table, invoice document, and radio switch. `Doc.svelte` also renders the print paper and the ledger statement.
- `src/Sheet.svelte`: hidden `#sheet` print host.
- `src/print.css`: global print sheet.
- `src/Settings.svelte`, `src/Ask.svelte`, `src/Toast.svelte`: settings dialog with the remote sync block, confirm dialog, toast.
- `src/db.js`: SQLite worker, schema, OPFS, backups.
- `src/store.js`: database API used by the UI, including pending remote saves and upload scheduling after writes.
- `src/ledger.js`: balances, debt effect, statements.
- `src/search.js`: fuzzy, Persian-aware search and filters.
- `src/i18n.svelte.js`: reactive en and fa strings, digits, money, dates.
- `src/remote.js`, `src/push.js`: GitHub remote HTTP API and upload worker.
- `backup/monthly.yml`, `backup/README.md`: data-repo monthly snapshot and quarterly squash workflow. Copy it into the private data repo. This app repo's `.github/workflows/` stays Pages-only.
- `vite.config.js`: base `/tx-ledger/`, `@` alias to `src`, Svelte plugin, generated `sw.js`.

Vanilla reference in `archive/`. Live code must not import from it. Lint and format ignore it.

- `archive/index.html`: vanilla app shell, settings dialog, filters.
- `archive/src/main.js`: boot, hash routing, global events, state Proxy.
- `archive/src/view.js`: HTML string views for history, record, editor, entities.
- `archive/src/cmd.js`: actions such as save, cancel, remove, print, import, export, wipe.
- `archive/src/form.js`: form reading, numeric masks, validation, phone handling.
- `archive/src/fields.js`: field and grid definitions, party linking.
- `archive/src/cal.js`: Persian calendar custom element.
- `archive/src/brand.js`: letterhead and logo.
- `archive/src/spin.js`: busy indicator.
- `archive/src/style.css`, `archive/src/doc.css`, `archive/src/print.css`: vanilla styles.

Keep `db.js`, `store.js`, `ledger.js`, `search.js`, `remote.js`, `push.js`, and `i18n.svelte.js` as the behavioral core. The vanilla UI modules are archived and are replaced by Svelte components.

Ignore files under `.dev`.

## Commands

```sh
pnpm dev
pnpm build
pnpm preview
```

After code changes run:

```sh
npx oxlint --fix
npx oxfmt
npx oxlint --deny-warnings --format=agent
```

Formatter settings live in `.oxfmtrc.json`: no semicolons, single quotes, wide lines.

## Code style

- JavaScript over TypeScript.
- Minimal, declarative, functional. Prefer `map`, `filter`, `reduce`, and data tables over repeated branches.
- Design APIs for the consumer.
- No em dash anywhere.
- Do not add polyfills or legacy browser support.
- Avoid spreading work across many tiny files.

## Git

- Work on `dev`.
- `master` deploys to GitHub Pages through `.github/workflows/pages.yml` and bumps the minor version. Work on `dev`. Merge to `master` only when the rewrite is ready to ship.
- Do not add `Co-authored-by` trailers.

## Milestone workflow

1. Each milestone starts with its own plan session.
2. Set that milestone's status to `in progress` in [MILESTONE.md](MILESTONE.md).
3. Implement only that milestone's scope.
4. Check its done criteria.
5. Set the status to `complete` and add notes that later sessions need: decisions, traps, leftover work, API shapes.
6. If a decision changes the stack or rules, update this file too.
