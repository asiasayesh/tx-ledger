# MILESTONE.md

Tracker for the Svelte rewrite of TX Ledger. Rules and stack live in [AGENTS.md](AGENTS.md).

## How to use this file

- One milestone per plan session. Plan the milestone, implement it, then update this file.
- Status is one of `pending`, `in progress`, `complete`.
- When a milestone is complete, set its status and add notes worth keeping: decisions, traps, API shapes, leftover work.
- Do not start a later milestone before the earlier ones are complete, unless a note says otherwise.
- Every milestone must keep SQLite files compatible.

## Overview

| ID  | Milestone          | Status   |
| --- | ------------------ | -------- |
| M0  | Docs               | complete |
| M1  | Scaffold           | pending  |
| M2  | Chrome and routing | pending  |
| M3  | Records browse     | pending  |
| M4  | Record edit        | pending  |
| M5  | Entities           | pending  |
| M6  | Print              | pending  |
| M7  | Settings and files | pending  |
| M8  | Remote sync        | pending  |
| M9  | PWA and cutover    | pending  |

## M0 Docs

**Status:** complete

**Goal:** Lock the stack and write the agent handbook and this tracker.

**Scope:**

- Decide Vite + Svelte 5, no SvelteKit.
- Decide Bits UI as the headless UI library.
- Decide scoped Svelte CSS instead of the large global sheets.
- Decide CRUD screens become full pages.
- Write `AGENTS.md` and `MILESTONE.md`.

**Done criteria:**

- `AGENTS.md` and `MILESTONE.md` exist at the root.

**Notes:**

- The vanilla app at v1.18.0 is the behavior reference.
- SQLite schema, migrations, OPFS pool `registry`, file `/registry.sqlite3`, and remote `db.sqlite` must not change.
- CRUD routes `#/new`, `#/:id/edit`, `#/entities`, `#/entities/new` become full pages that replace the history aside. Confirm prompts and Settings stay dialogs.
- Tables stay native HTML with sortable `th`. Bits UI is not used for tables.
- `.oxlintrc.json` has `max-lines` at 450. The rewrite does not treat file length as a constraint, so M1 should relax or remove that rule if it blocks components.

## M1 Scaffold

**Status:** pending

**Goal:** Run Svelte 5 inside the existing Vite app without losing the database or the Pages setup.

**Scope:**

- Add `svelte` and `@sveltejs/vite-plugin-svelte`.
- Add `bits-ui`.
- Mount a root `App.svelte` from `src/main.js`.
- Keep `base: '/tx-ledger/'`, the `@` alias, the generated `sw.js`, and the SQLite worker.
- Introduce the app state module as a `.svelte.js` class with `$state` fields.
- Connect the existing `src/store.js` so the shell can load records and entities.
- Decide where components live and record that layout in the notes.
- The vanilla UI may be stubbed or removed as the shell lands.

**Done criteria:**

- `pnpm dev` shows the Svelte shell.
- `pnpm build` writes `dist` with `sw.js` and the SQLite WASM assets.
- An existing browser database still opens.
- Lint and format pass.

**Notes:**

## M2 Chrome and routing

**Status:** pending

**Goal:** Build the app frame, theming, language, and hash router.

**Scope:**

- Small global token sheet: palettes, hues, type, radii, light and dark.
- Header bar with brand, link status, Records and Entities navigation, New record, New entity, aside toggle, Settings, theme.
- Split layout with resizable aside, and full-page layout for CRUD routes.
- Hash router for `#/`, `#/:id`, `#/span`, `#/new`, `#/:id/edit`, `#/entities`, `#/entities/new`.
- Theme and palette, applied before first paint.
- i18n for `en` and `fa`, including `dir`, Persian digits, and money formatting, made reactive.
- Splash screen.
- Shared toast and confirm dialog components.
- Unhandled error reporting through toast.

**Done criteria:**

- Every route renders its layout.
- Theme, palette, language, aside, and split width persist through the existing `localStorage` keys.
- Switching language updates all visible text and direction.

**Notes:**

- `src/i18n.js` reads `document.documentElement.lang` through a Proxy. Svelte needs a reactive language value so templates update.

## M3 Records browse

**Status:** pending

**Goal:** Rebuild the history list, filters, and record view.

**Scope:**

- History list grouped by date, or by description.
- Filters: fuzzy search, entity, last N days, from and to dates, sale or purchase.
- Records home list with sortable name and sum headers.
- Record view with letterhead, items, totals, balance figures, and actions.
- Opening a record updates `records.opened`.
- Shared sortable table component using native `<table>` and `aria-sort`.
- Shared document component for the invoice layout.

**Done criteria:**

- Search matches the vanilla behavior, including Persian character folding and fuzzy matching.
- Balance figures match `src/ledger.js`.
- Sortable headers work with pointer and keyboard.

**Notes:**

## M4 Record edit

**Status:** pending

**Goal:** Rebuild creating and editing records as full pages.

**Scope:**

- `#/new` and `#/:id/edit` as full pages.
- Side choice on new records: sale or purchase.
- Party: kind, linked entity, or free `other` name.
- Items grid with qty, unit, and computed total.
- Payments grid.
- Numeric input with Persian and ASCII digits and grouping.
- Live totals and balance figures.
- Dirty state, validation, save, cancel toggle, remove with confirm.
- Unsaved changes handling when leaving the page.

**Done criteria:**

- Saved records round-trip through the database with the same shape as vanilla.
- New records get `max(id) + 1`.
- Cancelling toggles `records.cancelled`.
- Removing a record deletes its items and payments.

**Notes:**

## M5 Entities

**Status:** pending

**Goal:** Rebuild the entity roster and entity creation as full pages.

**Scope:**

- `#/entities` full-page roster with inline edit.
- Sortable headers on every roster column.
- Roster search.
- Balance sign control for they owe and we owe.
- Phone handling for multiple numbers.
- Save roster through `sync`, revert changes, delete entity with confirm.
- `#/entities/new` full-page create form.
- Entity delete stays disabled for named non-`other` entities that have records.

**Done criteria:**

- Roster save stores `entities.debt` as the opening balance, with the record effect subtracted, as vanilla does.
- Deleting an entity detaches its records and keeps `party`.
- Sorting is stable and locale-aware.

**Notes:**

## M6 Print

**Status:** pending

**Goal:** Rebuild printing for documents, spans, and statements.

**Scope:**

- Print a single record.
- Print the `#/span` stack.
- Print an entity ledger statement for the filtered date range.
- Persian amount in words.
- Rewrite the print sheet for the new components.
- Browser print from the current view.

**Done criteria:**

- Printed output includes letterhead, logo, items, totals, and prior balance.
- Statements match `account()` in `src/ledger.js`.
- Print works in both `fa` and `en`.

**Notes:**

## M7 Settings and files

**Status:** pending

**Goal:** Rebuild the Settings dialog and local file operations.

**Scope:**

- Settings dialog.
- Appearance: language and palette.
- Letterhead: name, tagline, phone, fax, mobile, logo upload and removal.
- Export database file.
- Import `.sqlite`, `.sqlite3`, `.db` with confirm.
- Wipe with confirm.
- PWA install prompt.
- Version display.

**Done criteria:**

- Letterhead and logo persist in the `brand` row.
- A file exported by the vanilla app imports and displays correctly.
- A file exported by the new app opens in the vanilla app.
- Wipe keeps the backup taken before wiping.

**Notes:**

## M8 Remote sync

**Status:** pending

**Goal:** Rebuild GitHub remote sync.

**Scope:**

- Offline and online switch.
- Repository and token inputs with validation against a private repo.
- Link status in the header.
- Manual backup to the repo.
- Auto save after writes.
- Clash detection with pull or overwrite.
- Daily remote backups and pruning.
- Offline handling.

**Done criteria:**

- Remote files stay `db.sqlite` and `backups/<date>.sqlite`.
- Existing `localStorage` remote settings keep working.
- Clash prompt offers pull or overwrite.

**Notes:**

## M9 PWA and cutover

**Status:** pending

**Goal:** Finish offline support and remove the remaining vanilla code.

**Scope:**

- Verify the service worker caches the new build and updates cleanly.
- Persian calendar component.
- Full SQLite compatibility pass against old files.
- Delete leftover vanilla UI files and unused CSS.
- Check manifest, icons, and install behavior.
- Final review of `AGENTS.md`.

**Done criteria:**

- The app works offline after one load.
- No vanilla UI code remains.
- Old SQLite files import and export unchanged.
- `dev` is ready to merge to `master`.

**Notes:**
