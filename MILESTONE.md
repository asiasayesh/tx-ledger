# MILESTONE.md

Tracker for the Svelte rewrite of TX Ledger. Rules and stack live in [AGENTS.md](AGENTS.md).

## How to use this file

- One milestone per plan session. Plan the milestone, implement it, then update this file.
- Status is one of `pending`, `in progress`, `complete`.
- When a milestone is complete, set its status and add notes worth keeping: decisions, traps, API shapes, leftover work.
- Do not start a later milestone before the earlier ones are complete, unless a note says otherwise.
- Every milestone must keep SQLite files compatible.

## Overview

| ID  | Milestone            | Status   |
| --- | -------------------- | -------- |
| M0  | Docs                 | complete |
| M1  | Scaffold             | complete |
| M2  | Chrome and routing   | complete |
| M3  | Records browse       | complete |
| M4  | Record edit          | complete |
| M5  | Entities             | complete |
| M6  | Print                | complete |
| M7  | Settings and files   | complete |
| M8  | Remote sync          | complete |
| M9  | PWA and cutover      | complete |
| M10 | Remote reliability   | complete |
| M11 | Monthly data backups | complete |

## M0 Docs

**Status:** complete

**Goal:** Lock the stack and write the agent handbook and this tracker.

**Scope:**

- Decide Vite + Svelte 5, no SvelteKit.
- Decide native HTML first. A headless library is added only if a later control needs it.
- Decide scoped Svelte CSS instead of the large global sheets.
- Decide CRUD screens become full pages.
- Write `AGENTS.md` and `MILESTONE.md`.

**Done criteria:**

- `AGENTS.md` and `MILESTONE.md` exist at the root.

**Notes:**

- The vanilla app at v1.18.0 is the behavior reference.
- SQLite schema, migrations, OPFS pool `registry`, file `/registry.sqlite3`, and remote `db.sqlite` must not change.
- CRUD routes `#/new`, `#/:id/edit`, `#/entities`, `#/entities/new` become full pages that replace the history aside. Confirm prompts and Settings stay dialogs.
- Tables stay native HTML with sortable `th`.
- `.oxlintrc.json` has `max-lines` at 450. The rewrite does not treat file length as a constraint, so M1 should relax or remove that rule if it blocks components.

## M1 Scaffold

**Status:** complete

**Goal:** Run Svelte 5 inside the existing Vite app without losing the database or the Pages setup.

**Scope:**

- Add `svelte` and `@sveltejs/vite-plugin-svelte`.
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

- Vanilla UI is archived in `archive/` with the same layout: `archive/index.html` and `archive/src/{main,view,cmd,form,fields,cal,brand,spin}.js` plus the three CSS sheets. Do not import from `archive/`. oxlint and oxfmt ignore `archive/**` and `.dev/**`.
- Components live flat in `src/`. Root is `src/App.svelte`. Shared state is `src/app.svelte.js`.
- `app` in `src/app.svelte.js` is a class instance. `list`, `entities`, and `brand` are `$state.raw`. `error` and `ready` are `$state`. `app.load()` reads `db.list()`, `db.entities()`, and `db.brand()`.
- `src/main.js` only mounts `App.svelte`, calls `navigator.storage.persist()`, and registers `sw.js` in production. `App.svelte` calls `app.load()` and removes `#splash` when it settles.
- `vite.config.js` uses `svelte({ compilerOptions: { runes: true } })`. No `svelte.config.js` is needed.
- Native HTML covers the rewrite controls. No headless UI library is installed.
- `.oxlintrc.json` no longer has `max-lines`. Rune globals are declared for `*.svelte` and `*.svelte.js`.
- `src/App.svelte` is a temporary shell that shows record and entity counts. M2 replaces it with the app frame.
- M9 leftover-file cleanup should keep `archive/` as the vanilla reference unless that milestone decides otherwise.

## M2 Chrome and routing

**Status:** complete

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

- `src/i18n.js` is now `src/i18n.svelte.js`. `lang()` reads a `$state`, so the `t` Proxy and `digits`, `num`, `money`, `date` update Svelte templates. `app.lang` reads and writes the same value. The vanilla DOM `translate()` pass is gone.
- `src/main.js` imports `src/tokens.css`. oxlint `sort-imports` rejects a side-effect import inside `App.svelte`.
- The boot script in `index.html` applies `theme`, `palette`, `lang`/`dir`, `aside`, and `--w` before first paint. `--w` lives on `document.documentElement`.
- `app.route` is `{ name, id, split }`. Names are `home`, `view`, `span`, `new`, `edit`, `entities`, `born`. `split` is true for `#/`, `#/:id`, `#/span`. Unknown verbs fall back to `home`.
- Chrome API on `app`: `setTheme`, `flipTheme`, `setPalette`, `flipAside`, `setWidth`, `toast(tone, text)`, `ask({ title, body, ok, pull })` which resolves `'ok'`, `'pull'`, or `false`, `fail(e)`, `go(hash)`. Toast payload is `app.note`. Confirm payload is `app.query`.
- `Settings.svelte` holds Appearance only. M7 adds letterhead, data, install, and version.
- The header link dot was a stub from `localStorage.remote` and `navigator.onLine`. M8 replaced that with the real probe.
- Route screens are placeholders. M3 fills the split panes, M4 fills `#/new` and `#/:id/edit`, M5 fills the entity routes.
- The aside toggle is hidden on full-page CRUD routes.
- The splitter `<hr>` needs `svelte-ignore` for the noninteractive a11y warnings.

## M3 Records browse

**Status:** complete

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

- Browse state on `app`: `filter` (`q`, `entity`, `days`, `from`, `to`, `mode`, `side`), `look` (home name search), `rank` (`col`, `dir`), `cur`, `span`, `logo`. Default `days` is empty, which means all dates. Last-N filters History, Home, and `#/span`. `app.sync()` and `app.load()` call `app.open()`, which touches and loads `#/:id` and loads the last-N stack for `#/span`.
- `app.cancel(id)` toggles `records.cancelled`. `app.remove(id)` asks first, then deletes and returns to `#/`.
- `src/Table.svelte` is the shared native table. `cols` entries are `{ id, label, by?, class? }`. A `by` accessor makes the header sortable. `bind:sort` holds `{ col, dir }`. The `row` snippet renders one `<tr>`. M5 reuses it for the entity roster.
- The records home list is a native `<table>`, unlike the vanilla grid. Only name and sum sort. The first click sorts ascending, the next flips.
- From and to filters use native `<input type="date">` until the Persian calendar lands in M9.
- Print buttons call `window.print()`. M6 adds the print sheet, the `#sheet` preview, amount in words, and Print ledger.
- `src/Doc.svelte` takes `rec`, `close`, `dues`, and an `acts` snippet. Letterhead falls back to the vanilla ACME values when `brand` is empty. `app.logo` is the blob URL of `brand.logo`, or `icon512.png`.
- `public/logo.webp` was unused and moved to `archive/public/logo.webp`.

## M4 Record edit

**Status:** complete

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

- `src/Edit.svelte` serves `#/new` and `#/:id/edit`. It reuses `Doc.svelte` through the `extra`, `who`, and `lines` snippets, and `Table.svelte` with plain headers and an optional `caption`.
- `app.edit` is the deep `$state` draft: `at`, `id`, `fresh`, `side`, `kind`, `entity_id`, `party`, `cancelled`, `items`, `payments`. Draft rows carry a `key` and keep numeric fields as grouped display strings.
- `src/form.js` holds the pure editor helpers: `blank`, `draft`, `item`, `pay`, `link`, `live`, `payload`, `snap`, `mask`, `beforeDigits`, `hint`, `gate`. M5 can reuse `mask` and `gate`.
- `app.base` is `snap()` of the loaded draft. `app.dirty` compares `payload()` with it. `app.sync()` restores the hash and calls `app.leave()` when dirty. `app.save()` clears the draft before going to `#/${id}`.
- Party picker is a native `<select>` filtered by kind. `other` keeps a free name. Bits UI is still unused.
- Editor Cancel abandons the draft. The cancelled toggle and delete stay on the view page.
- Record date stays display-only until the Persian calendar in M9.

## M5 Entities

**Status:** complete

**Goal:** Rebuild the entity roster and entity creation as full pages.

**Scope:**

- `#/entities` full-page roster with inline edit.
- Sortable headers on every roster column.
- Roster search.
- Balance sign control for they owe and we owe.
- Phone handling for multiple numbers.
- Save one roster row at a time, delete entity with confirm.
- `#/entities/new` full-page create form.
- Entity delete stays disabled for named non-`other` entities that have records.

**Done criteria:**

- Roster save stores `entities.debt` as the opening balance, with the record effect subtracted, as vanilla does.
- Deleting an entity detaches its records and keeps `party`.
- Sorting is stable and locale-aware.

**Notes:**

- `src/Entities.svelte` serves `#/entities` and `#/entities/new`. `app.roster` is the deep `$state` roster draft. Each row is `{ key, ref, party, phone, kind, sign, debt }`, where `debt` is the grouped absolute standing balance and `sign` is `plus` or `minus`. `app.born` is the create draft with the same fields except `key` and `ref`.
- `src/form.js` helpers: `crew(entities, list)`, `folk(rows, list)`, `born()`, `putOf(e)`, `crewSnap`, `bornSnap`, `locked`, `tels`. `folk()` writes `debt: signed(sign, debt) - net(list, ref)`, so `entities.debt` stays the opening balance.
- `app.keep(row)` saves one roster row through `db.patch`, which updates only that entity id. `stale(row, entities, list)` in `src/form.js` is true when that row differs from its saved entity, and the row Save shows only then. Enter in a dirty row saves that row. `app.make()` creates through `db.put`, reloads, then goes to `#/entities`. `app.drop(row)` asks, then `db.drop`, and keeps other unsaved roster edits. `app.dirty` and `app.leave()` cover roster and create drafts. Saving one row updates only that row in `app.base` and leaves other unsaved rows. The roster has no bottom Cancel: leaving the page still asks when a row is dirty.
- Balance inputs use `data-num="zero"`. `hint()` treats `data-num` as requiring a value greater than 0 unless `data-num="zero"`, which only requires a non-empty value.
- Roster search hides rows with `hidden` on the `<tr>`, so hidden rows are still validated and saved. Default roster sort is name ascending.
- Delete is disabled for a named non-`other` entity that has records, and that disabled button is titled `t.tied`. Phone is optional and does not affect delete. Deleting an entity is immediate in the database after confirm.
- `archive/db.sqlite` is a vanilla-era backup kept as a compatibility fixture: `user_version = 1`, 83 entities, 1 record, 1 item, 0 payments, and a `brand` row with a logo. It imports into the Svelte app. Its `entities.phone` column still declares `DEFAULT '0'`, from before commit `b0275cc` changed the default to `''`. `db.entities()` reads `'0'` as `''`, and a roster save rewrites that stored `'0'` to `''`. The column default in that old file stays `'0'` because `CREATE TABLE IF NOT EXISTS` does not rewrite it. Do not add a migration for it. Phone default is empty.
- Some old phones separate numbers with `- ` instead of `-`. `tels()` keeps the vanilla `-` split, so those values stay one string in the popover. The stored text is unchanged.

## M6 Print

**Status:** complete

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

- `src/Sheet.svelte` renders a hidden `#sheet` inside `#app`. `app.sheet` is `$state.raw` and is `null`, `{ docs }`, or `{ ledger }`. `app.print(id?)` fills it and calls `window.print()`. Without an id it prints the current draft, open record, or `#/span` stack. `app.ledger()` prints the entity statement. `App.svelte` listens for `beforeprint` and `afterprint`; `beforeprint` fills the sheet only when it is empty and calls `flushSync`, and `afterprint` clears it.
- `Doc.svelte` takes `paper` and `ledger`. Paper invoices show letterhead, logo, party, items, total, `fa` amount in words, and prior balance when the record has an entity. Dues and actions stay on screen only. `ledger` is `{ name, from, to, opening, lines }` from `account()`.
- `paper(d, entities)` in `src/form.js` turns the editor draft into a printable record and keeps `cancelled`. `open(bal)` in `src/ledger.js` is the statement opening row.
- `src/print.css` is imported from `src/main.js` after `tokens.css`. `#app` is `display: contents`, so print hides `body > :not(#app)` and `#app > :not(#sheet)`.
- Print ledger is shown only when `app.filter.entity` is set. It loads every record of that entity and passes `from` and `to` to `account()`. Search, side, and last-N days do not shrink it.
- No leftover vanilla UI files remained outside `archive/`.

## M7 Settings and files

**Status:** complete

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

- Use `archive/db.sqlite` as the vanilla-exported fixture for the import check. Do not modify that file.
- `src/Settings.svelte` is one `<form>` grid with Appearance, Letterhead, and Data. The letterhead draft is local `$state` and refills from `app.brand` on dialog `toggle` open. Empty brand fields fall back to ACME values, an empty tagline shows `t.sample`, and a tagline equal to either language's sample follows the language switch. Logo picks are fitted to 250px and kept as a pending file until save. Remove logo calls `db.clearLogo()` immediately.
- App API on `app`: `saveBrand(letter, file)`, `clearLogo()`, `exportFile()`, `restore(file)`, `wipe()`. Each resolves `true` on success. `reset(tone, key, name)` drops record and entity drafts, goes to `#/`, and reloads after import or wipe. `app.fail` returns the toast payload, so Settings closes only when the result is `true`.
- Install: `app.offer` is the deferred `beforeinstallprompt` event. `App.svelte` listens with `onbeforeinstallprompt={app.offerInstall}` and `onappinstalled={app.clearInstall}`. Settings shows the install row only while `app.offer` is set. Version is `v${version}` from `package.json`.
- M8 added the remote block to the Data section of `Settings.svelte`.
- Verified: `archive/db.sqlite` imports into the Svelte app, a Svelte export opens in the vanilla app at `d9f0fd8`, and wipe keeps today's OPFS backup. An invalid import toasts the error and leaves Settings open.
- No leftover vanilla UI files remained outside `archive/`.

## M8 Remote sync

**Status:** complete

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

- Remote files stay `db.sqlite` and dated backups. M10 replaced dated remote backups with `backups/0.sqlite`, `backups/1.sqlite`, and `backups/2.sqlite`.
- Existing `localStorage` remote settings keep working.
- Clash prompt offers pull or overwrite.

**Notes:**

- M8 landed the first remote wiring. M10 later changed `sync.js`, `store.js`, `remote.js`, and `app.svelte.js` for slots, header checks, halt, catchup, and wipe guards.
- `app.remote` is the selected Offline/Online mode, matching the vanilla form radio. Selecting Online does not write `localStorage.remote` until `check` returns `remoteOk` or `remoteEmpty`. Selecting Offline writes `localStorage.remote = ''` at once and drops an in-flight probe so a late success cannot turn remote back on.
- `app.link` is `mode(app.remote)`. `app.ok` mirrors the non-reactive sync arm flag, and the window `sync` event sets it false after `remoteDenied`.
- App API: `setRemote(on)`, `probe(wait)`, `showRemote()`, `flipAuto()`, `cloud()`, `take()`, `wire(e)`, `synced()`. Draft credentials are `app.repo` and `app.pat`. `app.proof` is the last check code. `app.seeking` is true while a check is in flight.
- Opening Settings calls `app.showRemote()`, which refills the draft from `localStorage`. If the draft had drifted from the stored settings, it drops the pending probe and probes again only when stored remote is on. Letterhead Save is disabled while the selected mode is Online and the link is neither `live` nor `wait`.
- Remote sync was not exercised against GitHub. The wiring follows the vanilla order.
- No leftover vanilla UI files remained outside `archive/`.

## M9 PWA and cutover

**Status:** complete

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

- `src/Cal.svelte` takes `name`, `label`, and `bind:value`. `value` is an ISO `yyyy-mm-dd` string. English renders a native `<input type="date">`. Persian renders a face button and a native `popover` month grid built with Temporal Persian calendar and a Saturday week start. `History.svelte` uses it for `from` and `to`. Record and payment dates stay display-only, as in vanilla.
- `App.svelte` ignores Escape while a non-manual `[popover]` is open, so Escape closes the calendar instead of leaving the page. Escape also ignores any open `dialog` and a focused `select`. Manual popovers such as the toast do not swallow Escape. On other pages it goes one level back: `#/:id`, `#/span`, `#/new`, and `#/entities` to `#/`; `#/:id/edit` to `#/:id`; `#/entities/new` to `#/entities`. `#/` stays put. Dirty drafts still ask through `app.sync()`.
- The generated service worker stores cached responses without `content-encoding`, `content-length`, `transfer-encoding`, or `vary`. Keeping `vary` made offline module loads fail. The cache name also hashes the worker source, so a worker-only change still replaces the cache.
- Verified on `pnpm preview`: one `shell-*` cache holds the shell, icons, manifest, and SQLite WASM; an offline reload opens the app; a new worker drops the old cache and reloads the page.
- SQLite pass: `archive/db.sqlite` imported into the Svelte app, and the Svelte export matched that fixture dump. The same export opened in vanilla `d9f0fd8`. Opening a database runs only the current `CREATE TABLE IF NOT EXISTS` schema. Files missing current columns are not migrated. `rc2` removed the vanilla `migrate()` path to match the no-migrations rule.
- No leftover vanilla UI files remained outside `archive/`. Native HTML covers the date controls.
- The OS install prompt and the installed PWA window were not exercised. The Settings install row still appears for `beforeinstallprompt`.

## M10 Remote reliability

**Status:** complete

**Goal:** Keep the browser SQLite as the live ledger and make GitHub backup survive offline start, disconnect, reconnect, wipe, and clash without blocking startup.

**Scope:**

- Open from OPFS first. Probe and reconcile GitHub after the UI is ready.
- Catch up a pending `out` when the link is live, even if auto-save is off.
- Guarded SHA reconcile: upload local-only changes, pull a clean remote, clash if both sides changed.
- Never auto-push a wiped or empty database over GitHub.
- SQLite header check on import and pull.
- 3 predicted backup slots locally and remotely.

**Done criteria:**

- Startup splash does not wait on GitHub.
- Pending local writes upload after reconnect.
- Wipe does not overwrite the remote backup.
- Remote `backups/` uses `0.sqlite`, `1.sqlite`, and `2.sqlite`.

**Notes:**

- Browser OPFS remains the source of truth. GitHub is a backup copy. M11 replaces git history as the long archive with monthly snapshots.
- `localStorage.out` still means a pending upload. Wipe sets `localStorage.wiped`, clears `out` and `sha`, and blocks upload of a wiped or empty ledger. Letterhead writes do not clear `wiped`. The next ledger write or successful pull clears `wiped`. After wipe, an empty local ledger with a remote `db.sqlite` offers the existing pull confirm.
- `sync.catchup()` flushes pending `out` without requiring auto-save. `sync.halt()` bumps a generation so a late upload cannot write `sha` or clear `out` after wipe, import, Offline, or credential change.
- Slot index is the local `sv` day modulo 3. Same-day backups overwrite that slot. Leftover `YYYY-MM-DD` backup files are deleted after a slot write.
- Probe and GitHub calls time out. Rate-limit 403/429 retries. Auth failure still disarms.
- Reconcile runs only on full probes: startup after load, reconnect, pageshow, and visible resume. Settings credential typing still validates without pulling.
- Empty local and never synced, with a remote `db.sqlite`, offers the existing pull confirm.

## M11 Monthly data backups

**Status:** complete

**Goal:** Keep the latest `db.sqlite` at the data-repo root, store one monthly snapshot, and squash history every quarter so the branch does not grow thousands of commits.

**Scope:**

- Ship a copy-paste workflow and install notes in `backup/`.
- Snapshot the previous Gregorian month to `months/YYYY-MM.sqlite` without overwriting.
- Squash on January, April, July, and October, or when a manual run asks for it.
- Keep app sync on `db.sqlite` blob SHA. No Settings or remote API change.

**Done criteria:**

- The template lives in this repo. This repo's workflows stay Pages-only.
- A first run writes last month's snapshot and leaves `db.sqlite` unchanged.
- A squash leaves one reachable commit with the latest `db.sqlite` at the root.
- A second run does not overwrite an existing monthly file.
- After squash, pull and upload still see the same `db.sqlite` blob SHA.
- A concurrent push makes `--force-with-lease` fail.

**Notes:**

- The workflow template is `backup/monthly.yml`. Copy it to the private data repo as `.github/workflows/monthly.yml`. Keep it out of this app repo's `.github/workflows/`.
- Snapshot path is `months/YYYY-MM.sqlite`. `archive/` stays the vanilla UI reference in this app repo.
- Squash runs on January, April, July, and October, or when a manual run sets `squash`. Other months only add the snapshot commit.
- App sync still keys off the `db.sqlite` blob SHA. A snapshot or squash that leaves those bytes unchanged does not look like a clash.
- `--force-with-lease` uses the tip after the snapshot push. If the app uploads during squash, the rewrite fails and the workflow should be rerun.
