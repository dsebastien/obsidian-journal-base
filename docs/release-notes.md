# Release Notes

## 2.3.0 (2027-01-01)

### Before you update: some old notes need a new name

The plugin wrote some note and folder names wrong. That is fixed, so it can now miss the notes that still have the old names.

**You have nothing to do if you use the default formats**, or formats without text in brackets, an apostrophe or an underscore. If one of your formats has any of these, look at your old notes. Some examples:

| Your format                                  | Old name        | New name        |
| -------------------------------------------- | --------------- | --------------- |
| `[Year] YYYY`                                | `year 2026`     | `Year 2026`     |
| `GGGG [Woche] WW`                            | `2026 Ioche 02` | `2026 Woche 02` |
| `gggg-[W]w` (only 2021, 2022, 2027 and 2028) | `2027-W2`       | `2027-W1`       |

To check, compare the name of an old note with the name that the plugin shows for a missing one. If they are written differently, rename your old notes and folders once. Until then, those notes can be missing from the views, and **Create** can make a second note or fail with a notice.

For weekly notes with a single `w` next to `gggg` or `GGGG`, only the week number changes, and only in the four years of the table. Rename the oldest notes first. The [configuration page of the guide](https://dsebastien.github.io/obsidian-journal-base/configuration) has the full tables and steps.

### Weekly notes with `YYYY` and `ww`

If your weekly format is `YYYY-[W]ww` or `YYYY-[W]w` and this plugin made your notes, you have nothing to do: the names stay the same.

If another plugin made them with ISO week numbers (`2027-W01` for 4 January 2027), the views no longer put them in the right week. Change the format to `GGGG-[W]WW` or `GGGG-[W]W`. The guide lists the few notes that then need a new name.

### What works now

- Text in brackets stays exactly as you write it: `[Year] YYYY` gives `Year 2026`.
- You can use tokens of one letter next to text in brackets: `GGGG-[W]W` gives `2026-W3`, and `[Day] D-M-YYYY` gives `Day 15-1-2026`. Before, the note could not be created.
- Apostrophes and underscores work: `[Seb's] YYYY`, `MMM 'YY`, `YYYY_M_D`.
- Weekly notes with `gggg-[W]w` or `GGGG-[W]w` show in their own week. Before, the notes of some years showed one week late.
- The views recognise more names, for example with an ordinal (`YYYY-MM-MMMM Do`) or a week year of two digits (`gg-[W]w`).
- When a folder can't be created, a notice gives the reason. Before, the **Create** button kept loading.
- Weekly notes with `YYYY-[W]ww` show in their own week in 2027 and 2028. Before, they showed one week late. (#80)
- In a few years, such as 2029, the first and the last week share one name with this format. For the last week, a notice now says so. Before, the plugin opened the note of January.

## 2.2.2 (2026-12-02)

This release keeps your selected day in the Periodic Review view, and removes a code feature that older iOS versions do not support.

### Fixed

- The Periodic Review view now keeps the selected day when it rebuilds itself. That happens when you show or hide a column in the view options, or when you turn a period type on or off in the plugin settings. Before, the Daily column came back with no day selected and an empty note area, so you had to click the day again.

### Mobile

- The date format code no longer uses a regular expression feature (lookbehind) that iOS versions before 16.4 do not support. Date formats work exactly as before.

### Maintenance

- The libraries inside the plugin (date handling, settings validation) are updated, and the code passes the newest official Obsidian plugin lint rules.

No setting changed, and there is nothing to do after the update.

## 2.2.1 (2026-12-02)

This release makes the Periodic Review view open faster, mostly when some of its columns are folded.

### Faster

- A folded column no longer creates a note editor or builds its period list when the view opens. That includes the columns that the "Remember column state" setting restores as folded. Before, those hidden editors stayed active and did useless work, for other plugins too when they act on every editor. Now a column does that work when you open it, with the right period already selected. Thanks to the user who reported it (#57).
- Each column builds its period list once when the view opens. Before, the view built the lists several times. In a test with two years of notes, the first open built 514 list items before and 25 now.
- When a periodic note changes, the view only re-reads the notes of the open columns.
- A column that you fold yourself keeps its editor, so your cursor position, scroll position and undo history are still there when you open it again.

### Security

- Dependencies updated to clear security advisories.

No setting changed, and there is nothing to do after the update.

## 2.2.0 (2026-11-16)

This release fixes a memory leak in the Periodic Review and Periodic Notes views, and it makes both views faster.

### Fixed

- The note editors inside both views now close when you change period, switch a card's mode (reading, live preview, source) or close the view. Before, they stayed active until Obsidian restarted. Memory use kept growing, and Obsidian could freeze for seconds, mostly in vaults with large periodic notes and many plugins (#55).
- A view no longer rebuilds itself in the background right after you close it.
- A card no longer saves a note you did not edit, for example when you only switch its mode. Plugins that watch file changes get less useless work.

### Faster

- Both views do much less work when a periodic note changes. With more than 2,000 periodic notes, a Periodic Review update takes a fraction of the time it took before.
- Period lists and cards are no longer rebuilt when nothing changed. The period list also stops jumping back to the selected period while you read it.

No setting changed. Restart Obsidian once after the update to clear the editors that an older version left behind.

## 2.1.4 (2026-09-28)

### Bug Fixes

- **plugin:** keep the support block from stacking on every settings refresh

## 2.1.3 (2026-09-23)

### Bug Fixes

- **all:** tidy the lint port after review
- **build:** exclude bun-types alongside @types/bun from the release-age gate
- **build:** harden the release path from the template
- **build:** rebuild versions.json from the published releases
- **deps:** move the fast-uri override off the vulnerable line
- **plugin:** type Obsidian internals instead of suppressing the checker, and lowercase the newsletter line

## 2.1.2 (2026-08-31)

### Bug Fixes

- **plugin:** keep review columns visible when a parent note is missing
- **plugin:** recognize notes when several periodic types share one folder

## 2.1.1 (2026-08-31)

### Bug Fixes

- **plugin:** stop Templater duplicating a nested format's subfolders

## 2.1.0 (2026-08-30)

### Features

- **build:** fail the build on a lockfile the catalog review cannot parse
- **build:** make the rule floor check that it is still wired in
- **build:** refuse commits that loosen the rules instead of fixing the finding

### Bug Fixes

- **plugin:** create the folders a date format contributes, and default to ISO weeks

## 2.0.0 (2026-08-29)

### ⚠ BREAKING CHANGES

- **plugin:** minAppVersion is now 1.13.0 (was 1.10.0). The settings pane
  uses the declarative settings API introduced in Obsidian 1.13.

* getSettingDefinitions() replaces display(): five period sections as groups
  (Enabled toggle + Folder/Format text controls behind <period>.<field> keys,
  Template as a render: row keeping the inline file autocomplete, browse
  modal and clear button — the buttons re-sync the input and roll it back on
  a failed write), Done status / Periodic Review / Troubleshooting scalars,
  and the support block. Everything is indexed by the settings search — which
  is exactly what obsidianmd's prefer-setting-definitions warning asked for,
  so the lint script now enforces --max-warnings 0.
* Periodic Notes sync mode: the notice banner is a visible:-gated info row
  and every period control carries a disabled: predicate — but the UI state
  is not the guarantee: setControlValue REJECTS period writes while synced.
  The sync-state listeners re-render via settingTab.update(); they called
  display(), which never runs under the declarative API.
* A period's rows are also disabled while the period is off; the Enabled
  write re-renders via update() because the Template render row cannot be
  refreshed by predicates.
* updateSettings becomes the serialized persist-then-commit write path;
  applyDebugLogging and notifySettingsChanged fire strictly AFTER the commit,
  so a failed write can no longer flip debug logging or make listeners
  re-read rolled-back state. saveSettings stays for load-time use.
* Support block via .setting-item.jb-settings-embed OUTSIDE the stylesheet's
  @layer blocks.
* Tests: settings-guard.spec.ts + settings-write.spec.ts (13 tests incl.
  synced rejection, daily.**proto** rejection, definition structure;
  mutation-checked against an optimistic commit, an unserialized chain, and
  dropped side effects). build.changelog.spec.ts proves the define inlines
  real content.
* README states the 1.13 requirement; AGENTS.md gains the
  declarative-settings section; documentation/history records the day.

### Features

- **plugin:** declare the settings tab (Obsidian 1.13 declarative settings)

### Bug Fixes

- **build:** align with the catalog reviewer's archive, ruleset and audit
- **plugin:** harden after adversarial review

## 1.16.0 (2026-08-07)

### Features

- **plugin:** add a debug logging setting
- **plugin:** show what's new in a tab instead of a modal dialog
- **plugin:** surface support CTAs everywhere users can see them

### Bug Fixes

- **build:** stop export-ignoring files the build and lint read
- **deps:** clear all dependency advisories
- **plugin:** drop !important from the periodic review responsive rules
- **plugin:** use popout-correct element creation, drop redundant casts

## 1.15.0 (2026-07-29)

### Features

- **plugin:** aggregate what's new dialogs across simultaneously updated plugins

## 1.14.0 (2026-07-29)

### Features

- **plugin:** add Knowii community to the what's new dialog and harden it

## 1.13.0 (2026-07-27)

### Features

- **plugin:** show a what's new dialog once after plugin updates

## 1.12.4 (2026-07-22)

### Bug Fixes

- **plugin:** harden periodic-note detection for custom formats ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42))

## 1.12.3 (2026-07-17)

## 1.12.2 (2026-07-13)

### Bug Fixes

- **plugin:** reliably re-fold frontmatter after done toggle

## 1.12.1 (2026-07-13)

### Bug Fixes

- **plugin:** keep frontmatter folded after marking a period done

## 1.12.0 (2026-06-30)

### Features

- **plugin:** remember Periodic Review column collapsed state

## 1.11.2 (2026-06-30)

### Bug Fixes

- **plugin:** fold entire frontmatter block, not just its body ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42))
- **plugin:** hide folded column content inline ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42))

## 1.11.1 (2026-06-30)

## 1.11.0 (2026-06-30)

### Features

- **plugin:** collapse frontmatter on open in Periodic Review ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42))
- **plugin:** default the Periodic Review frontmatter fold to on ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42))

### Bug Fixes

- **plugin:** detect notes with custom date formats ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42))

## 1.10.0 (2026-06-20)

### Features

- **plugin:** add command palette commands for periodic notes

### Bug Fixes

- **plugin:** make embedded editor the sole scroller in review view
- **plugin:** position selector items inline so layered CSS can't break them
- **plugin:** refresh editor with a minimal diff to avoid flicker and keep cursor/scroll

## 1.9.2 (2026-05-15)

### Bug Fixes

- **plugin:** classify periodic notes by most-specific folder

## 1.9.1 (2026-05-14)

## 1.9.0 (2026-05-13)

### Features

- **all:** updated scripts

## 1.8.0 (2026-02-07)

### Features

- **all:** added release and validate scripts
- **all:** updated

### Bug Fixes

- **all:** fixed issue with periodic review done status flag

## 1.7.1 (2026-01-25)

### Bug Fixes

- **all:** fix lint issues and fixed bug with checked status in periodic review

## 1.7.0 (2026-01-06)

### Features

- **all:** periodic review columns now always use as much space as possible and adjust

## 1.6.0 (2025-12-25)

### Features

- **all:** added previous/next buttons to navigate between periodic notes
- **all:** improved the selection behavior for periods that span two larger periods
- **all:** show to done button in the card headers in the periodic review view

## 1.5.0 (2025-12-24)

### Features

- **all:** add support for saving the done status for periodic reviews
- **all:** save done status for periodic reviews in a note property

## 1.4.0 (2025-12-22)

### Features

- **all:** improved editor save/updates

## 1.3.0 (2025-12-20)

### Features

- **all:** adapt columns content when a periodic note type is enabled or disabled

## 1.2.0 (2025-12-20)

### Features

- **all:** made the base views fully responsive

## 1.1.0 (2025-12-19)

### Features

- **all:** adapt the column width dynamically when the periodic review column width setting is changed
- **all:** enforce edit mode within the periodic review view (faster)
- **all:** first set of performance improvements to the periodic review base view
- **all:** improved periodic review entries styling to avoid confusion
- **all:** made all file containers in the periodic review view the same height for uniformity

## 1.0.0 (2025-12-18)

### Features

- **all:** ensured that notes are directly created where they belong (according to config)

## 0.5.0 (2025-12-18)

### Features

- **all:** improve Life Tracker plugin support in all views (pass daily notes)

## 0.4.0 (2025-12-18)

### Features

- **all:** also handle read-only editor updates gracefully when files change
- **all:** better handle file updates while the editor is opened
- **all:** use the same editor in the periodic review view as in the periodic notes view

## 0.3.0 (2025-12-18)

### Features

- **all:** always display week numbers with two digits
- **all:** better handled weeks that overlap two years
- **all:** highlight the current periods
- **all:** highlight the current periods in the periodic notes view as well

### Bug Fixes

- **all:** avoid changing the year when selecting a day from a different year (overlaps)

## 0.2.0 (2025-12-18)

### Features

- **all:** display future future yearly notes
- **all:** enabled creating the next non-existent yearly note

## 0.1.0 (2025-12-18)

### Features

- **all:** improved the create button look and feel
- **all:** keep the current selection after creating a new periodic note

## 0.0.2 (2025-12-18)

### Features

- **all:** adapt to plugin setting changes
- **all:** display minimized column names
- **all:** improved behavior when certain periodic note types are disabled

## 0.0.1 (2025-12-18)

### Features

- **all:** added compatibility with the Life Tracker plugin's command (expose files)
- **all:** added Custom Base View Type Expert prompt and rule
- **all:** always keep the notes sorted from most recent (or farther in the future) to oldest
- **all:** better format display names for the different periods in periodic reviews
- **all:** better handle and display periodic notes in the Periodic Notes base view
- **all:** better order periodic notes
- **all:** better recognized existing periodic notes
- **all:** block input while creating and show a loading indicator
- **all:** configured plugin base
- **all:** enable editing notes directly within the base in addition to the ability to open those in a new tab
- **all:** fixed columns collapse/expand and made the corresponding UI nicer
- **all:** highlight the current period for each type (whether it exists or not)
- **all:** improved conversion handling from moment.js to date-fns
- **all:** improved rendering
- **all:** improved week handling (ISO 8601 week-numbering)
- **all:** initial version (wip)
- **all:** open notes in new tab
- **all:** show one period ahead by default
- **all:** show the currently active periodic note type and disable the corresponding button
- **all:** simplified periodic reviews Base and settings
- **all:** watch the periodic-notes plugin state. Sync when enabled. Make settings editable when disabled

### Bug Fixes

- **all:** if periodic-notes is not available on startup, the existing settings are kept
