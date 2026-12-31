# Business Rules

Core business rules. MUST be respected unless explicitly approved otherwise.

---

## Documentation Guidelines

When a new business rule is mentioned:

1. Add it to this document immediately
2. Use concise format (single line or paragraph)
3. Maintain precision
4. Include rationale where it adds clarity

---

## Sorting

### Periodic Notes Sorting

Notes are ALWAYS sorted newest to oldest (most recent first). The Base sort configuration is fully ignored. This applies to:

- Card rendering order in Periodic Notes view
- Period selector order in Periodic Review view
- `getFiles()` return order for Life Tracker integration

---

## UI State Preservation

### Card State on Data Updates

When `onDataUpdated()` is called:

- Existing cards must NOT be destroyed and recreated
- Expanded/collapsed state must be preserved
- Editor mode (view/edit/source) must be preserved
- Cards with active/focused editors: content updated with cursor/scroll preservation
- Cards removed only when file is no longer in dataset

### Editor State Preservation

During external content updates (Base refresh, external file modification):

- Cursor position preserved using context-aware repositioning
- Scroll position preserved
- Selection ranges preserved (multi-cursor support)
- Undo history preserved (using CodeMirror transaction, not setValue)
- onChange callback NOT fired for external updates (prevents save loops)

### Selection State on Data Updates (Periodic Review)

When data updates:

- Current selection context is saved before rebuild
- Selection is restored after rebuild, the selected day included (the context has no day: it is read from the Daily column before the rebuild)
- Existence flags are updated based on new data

---

## Disabled Period Types Filtering

A period type is considered "not visible" when:

- The period type is disabled in plugin settings, OR
- The column is hidden in Periodic Review view options (e.g., `showWeekly=false`)

When a period type is not visible:

**Period Generation**: Child types show expanded ranges. Examples:

- If yearly column is hidden, quarterly column shows quarters across multiple years
- If weekly column is hidden, daily column shows all days in the selected month
- If only yearly and daily columns are visible, daily column shows all days in the selected year

**Context Inheritance**: Selecting a visible child implicitly determines parent values. Example: selecting Q4 2025 sets year to 2025 even if yearly column is hidden.

**Cascading Behavior**: Only visible period types influence filtering. Hidden columns are skipped in the hierarchy.

---

## Week Boundary Handling

Weeks spanning period boundaries appear in BOTH parent periods.

Example: Week 2025-W01 (Dec 30, 2024 - Jan 5, 2025) appears in:

- December 2024 monthly column
- January 2025 monthly column
- 2024 yearly column
- 2025 yearly column

Uses overlap logic: `periodStart <= parentEnd AND periodEnd >= parentStart`

---

## ISO Week Year

Weekly notes use ISO week numbering:

- Week starts on Monday
- First week contains January 4
- ISO week year can differ from calendar year at boundaries
- Example: 2025-12-31 is in ISO week 1 of 2026

Exception, for names only: a calendar year next to `ww`, `w` or `wo` (`YYYY-[W]ww`) is written with the locale week (starts on Sunday, week 1 holds January 1). Such a name MUST be read as it is written: the week of the Monday that has this calendar year and this locale week (`2026-W01` is the week of 28 December 2026). The names of existing notes do not change. Rationale: issue #80, `2027-W02` was read as the ISO week and showed one week late.

---

## Settings Sync

### Periodic Notes Plugin Sync

When Periodic Notes plugin is enabled with meaningful configuration:

- Settings sync automatically on load and on changes
- Plugin settings become read-only
- Settings persist to disk (remain if Periodic Notes is disabled)

"Meaningful configuration" = at least one period type with `enabled=true` AND non-empty `folder`.

If Periodic Notes has no meaningful config, sync is skipped and local settings remain editable.

---

## Note Creation

### Create Button Behavior

The "Create" button in Periodic Notes and Periodic Review views:

- Creates notes in the folder configured for that specific period type (daily/weekly/monthly/quarterly/yearly)
- Each period type uses its own `folder` setting from plugin configuration
- If the note already exists at the target path, returns the existing file without overwriting (not when the name belongs to an earlier period, see below)

### File Path Construction

`{folder}/{formatted_date}.md`

Where `formatted_date` uses the moment.js format string. Format may include nested folders (e.g., `YYYY/MM/YYYY-MM-DD`).

### Template Application

1. If template configured AND Templater enabled → use Templater
2. Otherwise → create empty file

### Folder Creation

Missing folders are created recursively before file creation.

### Duplicate Prevention

If file already exists at target path, return existing file (no overwrite). A notice is shown to inform the user.

### Two Weeks with One Name

With a calendar year and the locale week, the first and the last week of 2018, 2024, 2029 and 2035 have one name (`2029-W01`). It belongs to the first. For the last week, the commands and the Create button MUST NOT open or mark that note, and MUST NOT create one: they show a notice, and `isPeriodDone` is false (`findEarlierPeriodWithSameName` in `date-utils.ts`). With the month in a folder (`YYYY/MM/YYYY-[W]ww`) the paths differ: an existing note is opened, but none is created, because the views read the file name alone.

Not covered: `YYYY-[W]WW` opens the note of the first week in these years, and the views read the last week of 2019, 2025, 2030 and 2031 as the first week of that year.

---

## Date Detection from Filenames

A periodic note must be recognized as "existing" whenever its filename matches the configured moment.js format — including formats with decorative or redundant tokens that date-fns `parse` rejects natively (e.g. weekday name + year `YYYY-MM-DD-dddd`; month number + month name `YYYY-MM-MMMM`).

`parseDateFromFormat` first attempts the direct date-fns parse; on failure it falls back to a tolerant regex extractor (`parseDateFromFormatTolerant`) that reads the determinant components and reconstructs the date, rejecting out-of-range values (no silent rollover). Detection and creation must stay consistent: a file the Create button finds must also be detected as existing in the views.

Literal text in a format (`[text]`, a lone apostrophe, `_`) is NEVER converted, and it NEVER changes how the tokens around it are read. Creation and detection MUST use the same definition of literal text (`LITERAL_TEXT` in `date-utils.ts`). Rationale: issue #69, `GGGG-[W]W` could not be created and `[Year] YYYY` gave `year 2026`.

---

## Frontmatter Collapse

The global `collapseFrontmatter` setting (default **on**) folds a note's leading YAML frontmatter when it opens in the Periodic Review view. It is global (no per-Base override), applies to all period-type columns, and only takes effect in source mode. A user manually unfolding is preserved across content refreshes. The fold covers the whole block (both `---` fences), matching Obsidian's native fold.

---

## Column State Persistence

The global `rememberColumnState` setting (default **on**) persists each Periodic Review column's collapsed/expanded state in the Base view config (key `folded_{periodType}`), restoring it when the view reopens. Persistence is per-Base (stored in the Base file) but gated by the global setting: while off, no state is written and all columns open expanded, ignoring any previously stored keys.

### Folded Columns Do No Work

A folded Periodic Review column MUST NOT build its period list, its card or an editor, on the first open and on every later update. The column state keeps the selection (`selectedDate`, `selectedEntry`), so the folded parents still narrow the lists of their children. The work is done when the user opens the column (`onColumnUnfolded`): the list is built, the card is made, and a card that exists already is refreshed.

A column that the user folds keeps the editor it has (cursor, scroll position and undo history stay), but its card is not refreshed while it is folded.

On the first open and on a full rebuild, the selection of all columns is resolved first (parent to child, from the notes only), and each open column then builds its list one time (`renderColumns`).

Rationale: issue #57. An editor is a live CodeMirror view that runs the editor extensions of every plugin (see "Component Lifecycle"), and each data update read the note of every card, the hidden ones too.

---

## Period Type Hierarchy

Strict ordering from largest to smallest:

```
yearly → quarterly → monthly → weekly → daily
```

Parent-child relationships:

- Yearly: parent of quarterly
- Quarterly: parent of monthly
- Monthly: parent of weekly
- Weekly: parent of daily

---

## Current Period Detection

A period is "current" if it contains today's date. Used for:

- Visual highlighting (`.pn-card--current`)
- Auto-selection in Periodic Review

Comparison uses `getStartOfPeriod()` normalization.

---

## Done Reviews

### Cascade Behavior

Marking a period as done CASCADES to all child periods:

- Yearly → marks all quarters, months, weeks, days in that year
- Quarterly → marks all months, weeks, days in that quarter
- Monthly → marks all weeks, days in that month
- Weekly → marks all days in that week
- Daily → marks only that day

### Data Structure

Done status is stored in each note's YAML frontmatter using the `periodic_review_completed` property (configurable via `donePropertyName` setting). The value is a boolean (`true`/`false`).

### Done Status Reading

When reading done status, always prefer `isDoneFile(file)` (reads frontmatter directly from the file reference) over `isDone(date, periodType)` (reconstructs the file path). Path reconstruction may not match the actual file path, leading to incorrect status.

---

## Component Lifecycle

### Every component MUST be loaded, and every editor MUST be destroyed

Obsidian's `Component.unload()` returns at once when the component was never loaded (`if (!this._loaded) return`). A component that nobody loaded never runs `onunload()` and never unloads its children, and nothing reports it.

- A component that renders from its constructor (`NoteCard`, `FoldableColumn`) MUST call `this.load()` in that constructor, before it renders. Every other component MUST reach its parent through `addChild()`.
- The owner of an `EmbeddableEditor` MUST call `editor.destroy()` when it drops the editor, in addition to `removeChild()`. `destroy()` is safe to call more than once and does not depend on the load state.
- The temporary embed that `resolveEditorPrototype()` creates is never loaded, so its editor MUST be destroyed directly (`editMode.destroy()`).
- An async method that creates an editor or renders (`NoteCard.loadContent`) MUST check, after each `await`, that the card is still loaded and that no newer load started.
- A reading-view render MUST get its own child component, removed before the next render.
- A view MUST NOT render after `onunload()`. Bases can call `onDataUpdated()` on a view that is already closed, and a debounced or async callback can fire late. Both views set `isUnloaded` first in `onunload()`, and `onDataUpdated()` (and the debounced `doDataUpdate()`) return at once when it is set. A view that renders after unload builds cards and editors that nothing unloads.

### An idle data update MUST NOT dispatch an editor transaction or write a file

A data update arrives for every change to any note of the base. It MUST NOT dispatch a transaction to a card editor when nothing changed (`foldFrontmatter()` checks `foldedRanges` first), and a card MUST NOT write content that the vault already has (`NoteCard.lastSyncedContent`). A transaction runs the editor extensions of every plugin, and a write runs every `modify` listener of the vault: the cost of both belongs to other plugins and can be very large.

Rationale: issue #55. No card was ever loaded, so no embedded editor was ever destroyed. Each leaked editor is a live CodeMirror view that keeps the editor extensions of every plugin, and it gets every update that another plugin dispatches to "all editors". One leaked editor with a 3 MB note cost about 4 seconds of main-thread time for each such update, in a vault where the Periodic Review view was not even open. See `documentation/history/2026-11-16.md`.

---

## Build Integrity

### Never `export-ignore` a file the build or the lint reads

`.gitattributes` `export-ignore` entries MUST exclude only files that nothing in `bun install`, `bun run build`, `bun test` or `bun run lint` reads — `eslint.config.ts` included.

Rationale: the community-catalog reviewer builds the **`git archive`**, not a clone. An `export-ignore`d file is absent there and present everywhere else, so the failure is invisible locally and in CI. This blocked the 1.15.0 review: `CHANGELOG.md` was export-ignored while `src/app/whats-new.ts` imports it with `{ type: 'text' }`, so the reviewer's build failed. Excluding `eslint.config.ts` is the quiet variant — the reviewer's eslint then falls back to its own ruleset instead of this repo's.

Verify any change to the list by building an actual archive extract (`git archive --worktree-attributes` → `bun install` → `bun run build`), never by inspection.
