# Changelog

All notable changes to this project will be documented in this file.

## [2.3.0](https://github.com/dsebastien/obsidian-journal-bases/compare/2.2.2...2.3.0) (2027-01-01)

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

## [2.2.2](https://github.com/dsebastien/obsidian-journal-bases/compare/2.2.1...2.2.2) (2026-12-02)

This release keeps your selected day in the Periodic Review view, and removes a code feature that older iOS versions do not support.

### Fixed

- The Periodic Review view now keeps the selected day when it rebuilds itself. That happens when you show or hide a column in the view options, or when you turn a period type on or off in the plugin settings. Before, the Daily column came back with no day selected and an empty note area, so you had to click the day again.

### Mobile

- The date format code no longer uses a regular expression feature (lookbehind) that iOS versions before 16.4 do not support. Date formats work exactly as before.

### Maintenance

- The libraries inside the plugin (date handling, settings validation) are updated, and the code passes the newest official Obsidian plugin lint rules.

No setting changed, and there is nothing to do after the update.

## [2.2.1](https://github.com/dsebastien/obsidian-journal-bases/compare/2.2.0...2.2.1) (2026-12-02)

This release makes the Periodic Review view open faster, mostly when some of its columns are folded.

### Faster

- A folded column no longer creates a note editor or builds its period list when the view opens. That includes the columns that the "Remember column state" setting restores as folded. Before, those hidden editors stayed active and did useless work, for other plugins too when they act on every editor. Now a column does that work when you open it, with the right period already selected. Thanks to the user who reported it (#57).
- Each column builds its period list once when the view opens. Before, the view built the lists several times. In a test with two years of notes, the first open built 514 list items before and 25 now.
- When a periodic note changes, the view only re-reads the notes of the open columns.
- A column that you fold yourself keeps its editor, so your cursor position, scroll position and undo history are still there when you open it again.

### Security

- Dependencies updated to clear security advisories.

No setting changed, and there is nothing to do after the update.

## [2.2.0](https://github.com/dsebastien/obsidian-journal-bases/compare/2.1.4...2.2.0) (2026-11-16)

This release fixes a memory leak in the Periodic Review and Periodic Notes views, and it makes both views faster.

### Fixed

- The note editors inside both views now close when you change period, switch a card's mode (reading, live preview, source) or close the view. Before, they stayed active until Obsidian restarted. Memory use kept growing, and Obsidian could freeze for seconds, mostly in vaults with large periodic notes and many plugins (#55).
- A view no longer rebuilds itself in the background right after you close it.
- A card no longer saves a note you did not edit, for example when you only switch its mode. Plugins that watch file changes get less useless work.

### Faster

- Both views do much less work when a periodic note changes. With more than 2,000 periodic notes, a Periodic Review update takes a fraction of the time it took before.
- Period lists and cards are no longer rebuilt when nothing changed. The period list also stops jumping back to the selected period while you read it.

No setting changed. Restart Obsidian once after the update to clear the editors that an older version left behind.

## [2.1.4](https://github.com/dsebastien/obsidian-journal-bases/compare/2.1.3...2.1.4) (2026-09-28)

### Bug Fixes

* **plugin:** keep the support block from stacking on every settings refresh ([c244a61](https://github.com/dsebastien/obsidian-journal-bases/commit/c244a61daa187045175f297fbc7ce8527432a5cc))

## [2.1.3](https://github.com/dsebastien/obsidian-journal-bases/compare/2.1.2...2.1.3) (2026-09-23)

### Bug Fixes

* **all:** tidy the lint port after review ([8ed7a1a](https://github.com/dsebastien/obsidian-journal-bases/commit/8ed7a1aab920c3033b42c3397d22114ec5815d08))
* **build:** exclude bun-types alongside @types/bun from the release-age gate ([c8f208d](https://github.com/dsebastien/obsidian-journal-bases/commit/c8f208ddd6c156b0115c42e40e8cd65644d52564))
* **build:** harden the release path from the template ([de5813f](https://github.com/dsebastien/obsidian-journal-bases/commit/de5813f158cc98a80a3bcefd379da9b081d5da90))
* **build:** rebuild versions.json from the published releases ([e50171b](https://github.com/dsebastien/obsidian-journal-bases/commit/e50171bc78bcb1719a9cd73e0c141e2e30824e33))
* **deps:** move the fast-uri override off the vulnerable line ([ce65e45](https://github.com/dsebastien/obsidian-journal-bases/commit/ce65e452cf254a3e9871fce22f80b774266ac181))
* **plugin:** type Obsidian internals instead of suppressing the checker, and lowercase the newsletter line ([f728fba](https://github.com/dsebastien/obsidian-journal-bases/commit/f728fba328f4c3e7ae93c3f110da088ceab4d619))

## [2.1.2](https://github.com/dsebastien/obsidian-journal-bases/compare/2.1.1...2.1.2) (2026-08-31)

### Bug Fixes

* **plugin:** keep review columns visible when a parent note is missing ([23a011d](https://github.com/dsebastien/obsidian-journal-bases/commit/23a011d70345599d1fe84427e549dd092b0b7451))
* **plugin:** recognize notes when several periodic types share one folder ([f009a84](https://github.com/dsebastien/obsidian-journal-bases/commit/f009a842b5cfd4287ffa191f61eaf6dee8205671)), closes [#44](https://github.com/dsebastien/obsidian-journal-bases/issues/44)

## [2.1.1](https://github.com/dsebastien/obsidian-journal-bases/compare/2.1.0...2.1.1) (2026-08-31)

### Bug Fixes

* **plugin:** stop Templater duplicating a nested format's subfolders ([7bfec11](https://github.com/dsebastien/obsidian-journal-bases/commit/7bfec110493a9029bb07cb22fe83fcedec02257e)), closes [#43](https://github.com/dsebastien/obsidian-journal-bases/issues/43)

## [2.1.0](https://github.com/dsebastien/obsidian-journal-bases/compare/2.0.0...2.1.0) (2026-08-30)

### Features

* **build:** fail the build on a lockfile the catalog review cannot parse ([7a3a42b](https://github.com/dsebastien/obsidian-journal-bases/commit/7a3a42bcac554e8bd9cb36e9a034516c204e4dfe))
* **build:** make the rule floor check that it is still wired in ([1c75553](https://github.com/dsebastien/obsidian-journal-bases/commit/1c755530c8c8964670bbf998326ee1fbf642f21a))
* **build:** refuse commits that loosen the rules instead of fixing the finding ([4c75a2a](https://github.com/dsebastien/obsidian-journal-bases/commit/4c75a2ae922a8c5e3dfc50bdb5763ad87789c64d))

### Bug Fixes

* **plugin:** create the folders a date format contributes, and default to ISO weeks ([e9a2b2d](https://github.com/dsebastien/obsidian-journal-bases/commit/e9a2b2d93267d91cf7cd1c96b659a47e3a4f673e))

## [2.0.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.16.0...2.0.0) (2026-08-29)

### ⚠ BREAKING CHANGES

* **plugin:** minAppVersion is now 1.13.0 (was 1.10.0). The settings pane
uses the declarative settings API introduced in Obsidian 1.13.

- getSettingDefinitions() replaces display(): five period sections as groups
  (Enabled toggle + Folder/Format text controls behind <period>.<field> keys,
  Template as a render: row keeping the inline file autocomplete, browse
  modal and clear button — the buttons re-sync the input and roll it back on
  a failed write), Done status / Periodic Review / Troubleshooting scalars,
  and the support block. Everything is indexed by the settings search — which
  is exactly what obsidianmd's prefer-setting-definitions warning asked for,
  so the lint script now enforces --max-warnings 0.
- Periodic Notes sync mode: the notice banner is a visible:-gated info row
  and every period control carries a disabled: predicate — but the UI state
  is not the guarantee: setControlValue REJECTS period writes while synced.
  The sync-state listeners re-render via settingTab.update(); they called
  display(), which never runs under the declarative API.
- A period's rows are also disabled while the period is off; the Enabled
  write re-renders via update() because the Template render row cannot be
  refreshed by predicates.
- updateSettings becomes the serialized persist-then-commit write path;
  applyDebugLogging and notifySettingsChanged fire strictly AFTER the commit,
  so a failed write can no longer flip debug logging or make listeners
  re-read rolled-back state. saveSettings stays for load-time use.
- Support block via .setting-item.jb-settings-embed OUTSIDE the stylesheet's
  @layer blocks.
- Tests: settings-guard.spec.ts + settings-write.spec.ts (13 tests incl.
  synced rejection, daily.__proto__ rejection, definition structure;
  mutation-checked against an optimistic commit, an unserialized chain, and
  dropped side effects). build.changelog.spec.ts proves the define inlines
  real content.
- README states the 1.13 requirement; AGENTS.md gains the
  declarative-settings section; documentation/history records the day.

### Features

* **plugin:** declare the settings tab (Obsidian 1.13 declarative settings) ([7a0f7ca](https://github.com/dsebastien/obsidian-journal-bases/commit/7a0f7ca8e684a405c11b55e9051c10215ad4280c))

### Bug Fixes

* **build:** align with the catalog reviewer's archive, ruleset and audit ([b5b5ffa](https://github.com/dsebastien/obsidian-journal-bases/commit/b5b5ffa8c009b03716ea75fb9f3ee1441c3eead6))
* **plugin:** harden after adversarial review ([7865f81](https://github.com/dsebastien/obsidian-journal-bases/commit/7865f8111b5aff3f32b2ac9cb3420b98dafdb42d))

## [1.16.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.15.0...1.16.0) (2026-08-07)

### Features

* **plugin:** add a debug logging setting ([8679d9b](https://github.com/dsebastien/obsidian-journal-bases/commit/8679d9b2990ea75415c8c73474c8b8605057df4d))
* **plugin:** show what's new in a tab instead of a modal dialog ([1507336](https://github.com/dsebastien/obsidian-journal-bases/commit/1507336b083fdb7a3dc5dbc3526c01a92701823d))
* **plugin:** surface support CTAs everywhere users can see them ([f6912ec](https://github.com/dsebastien/obsidian-journal-bases/commit/f6912ec56df8e3003283a8fd66d6a8b61b185d80))

### Bug Fixes

* **build:** stop export-ignoring files the build and lint read ([6b267be](https://github.com/dsebastien/obsidian-journal-bases/commit/6b267be44d8bfe69c81199d953dd49ca071cb6de))
* **deps:** clear all dependency advisories ([1ca56a6](https://github.com/dsebastien/obsidian-journal-bases/commit/1ca56a60880a359ed167e844e3ab9855db28a002))
* **plugin:** drop !important from the periodic review responsive rules ([fdee363](https://github.com/dsebastien/obsidian-journal-bases/commit/fdee363e34f2fd91e322e935f0ef1479a00939d9))
* **plugin:** use popout-correct element creation, drop redundant casts ([a2003f2](https://github.com/dsebastien/obsidian-journal-bases/commit/a2003f2c168f50831aa2eaff4bdd939056a42119))

## [1.15.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.14.0...1.15.0) (2026-07-29)

### Features

* **plugin:** aggregate what's new dialogs across simultaneously updated plugins ([374948a](https://github.com/dsebastien/obsidian-journal-bases/commit/374948a80693e2e43ba85614e5e125400f54e76d))

## [1.14.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.13.0...1.14.0) (2026-07-29)

### Features

* **plugin:** add Knowii community to the what's new dialog and harden it ([b14d3b3](https://github.com/dsebastien/obsidian-journal-bases/commit/b14d3b3dce785a33a5bb39dde6c36224c88f7149))

## [1.13.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.12.4...1.13.0) (2026-07-27)

### Features

* **plugin:** show a what's new dialog once after plugin updates ([a8395a8](https://github.com/dsebastien/obsidian-journal-bases/commit/a8395a8e2d900ad2f4f88df70b24a383907fa893))

## [1.12.4](https://github.com/dsebastien/obsidian-journal-bases/compare/1.12.3...1.12.4) (2026-07-22)

### Bug Fixes

* **plugin:** harden periodic-note detection for custom formats ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42)) ([f5e6e33](https://github.com/dsebastien/obsidian-journal-bases/commit/f5e6e335e7303ee4f2ae81309d535fb80fa248d1))

## [1.12.3](https://github.com/dsebastien/obsidian-journal-bases/compare/1.12.2...1.12.3) (2026-07-17)

## [1.12.2](https://github.com/dsebastien/obsidian-journal-bases/compare/1.12.1...1.12.2) (2026-07-13)

### Bug Fixes

* **plugin:** reliably re-fold frontmatter after done toggle ([19a25ba](https://github.com/dsebastien/obsidian-journal-bases/commit/19a25ba18aba2e12f5fd2c909fc1b7e7224761c6))

## [1.12.1](https://github.com/dsebastien/obsidian-journal-bases/compare/1.12.0...1.12.1) (2026-07-13)

### Bug Fixes

* **plugin:** keep frontmatter folded after marking a period done ([123bd0b](https://github.com/dsebastien/obsidian-journal-bases/commit/123bd0b494b8e96d37d19a0dba00604ca4039eef))

## [1.12.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.11.2...1.12.0) (2026-06-30)

### Features

* **plugin:** remember Periodic Review column collapsed state ([445a5a0](https://github.com/dsebastien/obsidian-journal-bases/commit/445a5a0dd5bfa398b49b78c95d1269028ba99401))

## [1.11.2](https://github.com/dsebastien/obsidian-journal-bases/compare/1.11.1...1.11.2) (2026-06-30)

### Bug Fixes

* **plugin:** fold entire frontmatter block, not just its body ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42)) ([72677eb](https://github.com/dsebastien/obsidian-journal-bases/commit/72677eb2108f5b442b88d47b0c00fcd5799dad30))
* **plugin:** hide folded column content inline ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42)) ([1caa0a1](https://github.com/dsebastien/obsidian-journal-bases/commit/1caa0a141929facf10fa136aed873552fb56c719))

## [1.11.1](https://github.com/dsebastien/obsidian-journal-bases/compare/1.11.0...1.11.1) (2026-06-30)

## [1.11.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.10.0...1.11.0) (2026-06-30)

### Features

* **plugin:** collapse frontmatter on open in Periodic Review ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42)) ([51bc038](https://github.com/dsebastien/obsidian-journal-bases/commit/51bc0389f2952853a7e3203ea1668b5f47d98287))
* **plugin:** default the Periodic Review frontmatter fold to on ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42)) ([277cff9](https://github.com/dsebastien/obsidian-journal-bases/commit/277cff906e48a489bb9c60fc47b38aa1fac901d9))

### Bug Fixes

* **plugin:** detect notes with custom date formats ([#42](https://github.com/dsebastien/obsidian-journal-bases/issues/42)) ([306c2c4](https://github.com/dsebastien/obsidian-journal-bases/commit/306c2c420ccf41d80a185801361671e06037def2))

## [1.10.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.9.2...1.10.0) (2026-06-20)

### Features

* **plugin:** add command palette commands for periodic notes ([de1f8a9](https://github.com/dsebastien/obsidian-journal-bases/commit/de1f8a9f3bd460b5d60f37223264951b644ba406))

### Bug Fixes

* **plugin:** make embedded editor the sole scroller in review view ([9233f8f](https://github.com/dsebastien/obsidian-journal-bases/commit/9233f8f973d1bef61f9b45986c1c8471ecbb8f72))
* **plugin:** position selector items inline so layered CSS can't break them ([a505077](https://github.com/dsebastien/obsidian-journal-bases/commit/a50507737ddf2c591a3de4eab8491dca8e756fcc))
* **plugin:** refresh editor with a minimal diff to avoid flicker and keep cursor/scroll ([f901432](https://github.com/dsebastien/obsidian-journal-bases/commit/f901432b4d64a60590205a2e9c710bba7158e8af))

## [1.9.2](https://github.com/dsebastien/obsidian-journal-bases/compare/1.9.1...1.9.2) (2026-05-15)

### Bug Fixes

* **plugin:** classify periodic notes by most-specific folder ([268e150](https://github.com/dsebastien/obsidian-journal-bases/commit/268e150c40b69b433e2f67a027ed865158ef416b)), closes [#41](https://github.com/dsebastien/obsidian-journal-bases/issues/41)

## [1.9.1](https://github.com/dsebastien/obsidian-journal-bases/compare/1.9.0...1.9.1) (2026-05-14)

## [1.9.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.8.0...1.9.0) (2026-05-13)

### Features

* **all:** updated scripts ([d63c0ab](https://github.com/dsebastien/obsidian-journal-bases/commit/d63c0ab72db8e50e9f1ff6b12eda338ffecbb405))

## [1.8.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.7.1...1.8.0) (2026-02-07)

### Features

* **all:** added release and validate scripts ([2426099](https://github.com/dsebastien/obsidian-journal-bases/commit/242609996d626878391b1886d603ca288867afbb))
* **all:** updated ([82538e9](https://github.com/dsebastien/obsidian-journal-bases/commit/82538e9177499c4cd4302936d1393463716e3212))

### Bug Fixes

* **all:** fixed issue with periodic review done status flag ([2cfcaca](https://github.com/dsebastien/obsidian-journal-bases/commit/2cfcaca75ad5e9b9380fb3453b5137981c614581))

## [1.7.1](https://github.com/dsebastien/obsidian-journal-bases/compare/1.7.0...1.7.1) (2026-01-25)

### Bug Fixes

* **all:** fix lint issues and fixed bug with checked status in periodic review ([0c6964a](https://github.com/dsebastien/obsidian-journal-bases/commit/0c6964a5573b8a76190abb40cbf217f2b2aaea81))
## [1.7.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.6.0...1.7.0) (2026-01-06)

### Features

* **all:** periodic review columns now always use as much space as possible and adjust ([21b7be9](https://github.com/dsebastien/obsidian-journal-bases/commit/21b7be980274d30e28dfe0679a0b081e60b34ff9)), closes [#40](https://github.com/dsebastien/obsidian-journal-bases/issues/40)
## [1.6.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.5.0...1.6.0) (2025-12-25)

### Features

* **all:** added previous/next buttons to navigate between periodic notes ([4ad0602](https://github.com/dsebastien/obsidian-journal-bases/commit/4ad0602f8aa5bb55f8a286515abd7efcbfa3ee9f))
* **all:** improved the selection behavior for periods that span two larger periods ([08a0d71](https://github.com/dsebastien/obsidian-journal-bases/commit/08a0d716003291e7b6c6558fc8d524511e4e772c))
* **all:** show to done button in the card headers in the periodic review view ([3d31a5e](https://github.com/dsebastien/obsidian-journal-bases/commit/3d31a5e27f4e6e350094f681b680c7cb112359e4))
## [1.5.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.4.0...1.5.0) (2025-12-24)

### Features

* **all:** add support for saving the done status for periodic reviews ([40b8743](https://github.com/dsebastien/obsidian-journal-bases/commit/40b8743bd1c496b40ca28f47f595d61a14f7e31a))
* **all:** save done status for periodic reviews in a note property ([b3d2e3d](https://github.com/dsebastien/obsidian-journal-bases/commit/b3d2e3d2d3376232ace6a4a78d77b5fdb71b9328))
## [1.4.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.3.0...1.4.0) (2025-12-22)

### Features

* **all:** improved editor save/updates ([e14e658](https://github.com/dsebastien/obsidian-journal-bases/commit/e14e658a95b9b9ff3d19d786c5935a4941b5ccb3))
## [1.3.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.2.0...1.3.0) (2025-12-20)

### Features

* **all:** adapt columns content when a periodic note type is enabled or disabled ([c90c9e9](https://github.com/dsebastien/obsidian-journal-bases/commit/c90c9e9499a5fb15683b43b105b80cbc0360b95b)), closes [#32](https://github.com/dsebastien/obsidian-journal-bases/issues/32)
## [1.2.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.1.0...1.2.0) (2025-12-20)

### Features

* **all:** made the base views fully responsive ([c587dbe](https://github.com/dsebastien/obsidian-journal-bases/commit/c587dbe4ddc833dc740c98ef5364c56e32a62070))
## [1.1.0](https://github.com/dsebastien/obsidian-journal-bases/compare/1.0.0...1.1.0) (2025-12-19)

### Features

* **all:** adapt the column width dynamically when the periodic review column width setting is changed ([18f67f8](https://github.com/dsebastien/obsidian-journal-bases/commit/18f67f8143a129b1d68f47e6ab7db36fdaee12e7))
* **all:** enforce edit mode within the periodic review view (faster) ([d949d22](https://github.com/dsebastien/obsidian-journal-bases/commit/d949d225fda20dcab7d72e1e1332a6e02cf1342e))
* **all:** first set of performance improvements to the periodic review base view ([dcc5db0](https://github.com/dsebastien/obsidian-journal-bases/commit/dcc5db04398baec694fd2f5a5b50323793a71367))
* **all:** improved periodic review entries styling to avoid confusion ([d82267c](https://github.com/dsebastien/obsidian-journal-bases/commit/d82267c99d04795ffea36ad2177fe369fa0122b6))
* **all:** made all file containers in the periodic review view the same height for uniformity ([bd57b80](https://github.com/dsebastien/obsidian-journal-bases/commit/bd57b8049bddaf16a0fe5e9f43739f00f5e23f78))
## [1.0.0](https://github.com/dsebastien/obsidian-journal-bases/compare/0.5.0...1.0.0) (2025-12-18)

### Features

* **all:** ensured that notes are directly created where they belong (according to config) ([490fd70](https://github.com/dsebastien/obsidian-journal-bases/commit/490fd7096b9893901196cbb2963ec12b23e4a714))
## [0.5.0](https://github.com/dsebastien/obsidian-journal-bases/compare/0.4.0...0.5.0) (2025-12-18)

### Features

* **all:** improve Life Tracker plugin support in all views (pass daily notes) ([148334a](https://github.com/dsebastien/obsidian-journal-bases/commit/148334a0b747c5bcd22799e0af1af7f6fd1c5dbf))
## [0.4.0](https://github.com/dsebastien/obsidian-journal-bases/compare/0.3.0...0.4.0) (2025-12-18)

### Features

* **all:** also handle read-only editor updates gracefully when files change ([f4d7671](https://github.com/dsebastien/obsidian-journal-bases/commit/f4d76714c0a421bae77aebb3cc653ffcfde5cd56))
* **all:** better handle file updates while the editor is opened ([6a817b5](https://github.com/dsebastien/obsidian-journal-bases/commit/6a817b564fe76f5198a4cf0155e0d894f7b7c17e))
* **all:** use the same editor in the periodic review view as in the periodic notes view ([399e9ad](https://github.com/dsebastien/obsidian-journal-bases/commit/399e9ad88cc68ac60313edaf2b7e3d235af18b78))
## [0.3.0](https://github.com/dsebastien/obsidian-journal-bases/compare/0.2.0...0.3.0) (2025-12-18)

### Features

* **all:** always display week numbers with two digits ([08b0e42](https://github.com/dsebastien/obsidian-journal-bases/commit/08b0e42a416290b2ce289eaa589c887724563254))
* **all:** better handled weeks that overlap two years ([bb592e3](https://github.com/dsebastien/obsidian-journal-bases/commit/bb592e30a997e9228504f777f7a36e59e99ef863))
* **all:** highlight the current periods ([27fcd14](https://github.com/dsebastien/obsidian-journal-bases/commit/27fcd148fe3c225be55b7a5d4b32a92c604dc660))
* **all:** highlight the current periods in the periodic notes view as well ([c726632](https://github.com/dsebastien/obsidian-journal-bases/commit/c726632754344c133dd2e51ee11eb11ae2f74afe))

### Bug Fixes

* **all:** avoid changing the year when selecting a day from a different year (overlaps) ([ab4fa77](https://github.com/dsebastien/obsidian-journal-bases/commit/ab4fa77996e171e91fbe33ac660b1604ff6ab427))
## [0.2.0](https://github.com/dsebastien/obsidian-journal-bases/compare/0.1.0...0.2.0) (2025-12-18)

### Features

* **all:** display future future yearly notes ([9fa7f0e](https://github.com/dsebastien/obsidian-journal-bases/commit/9fa7f0e73a39bb4ee16af5e9cee243b1d0b0af3a))
* **all:** enabled creating the next non-existent yearly note ([a184e63](https://github.com/dsebastien/obsidian-journal-bases/commit/a184e630b5566e70f6a9dc73fb88612476f053da))
## [0.1.0](https://github.com/dsebastien/obsidian-journal-bases/compare/0.0.2...0.1.0) (2025-12-18)

### Features

* **all:** improved the create button look and feel ([c8f77ef](https://github.com/dsebastien/obsidian-journal-bases/commit/c8f77ef32d940e273722c6e114608351e8016023))
* **all:** keep the current selection after creating a new periodic note ([5058cad](https://github.com/dsebastien/obsidian-journal-bases/commit/5058cadab2e1b04c2eb9edbd2d97241d8525c86d))
## [0.0.2](https://github.com/dsebastien/obsidian-journal-bases/compare/0.0.1...0.0.2) (2025-12-18)

### Features

* **all:** adapt to plugin setting changes ([118d84d](https://github.com/dsebastien/obsidian-journal-bases/commit/118d84d58cec1ceb14c3e8c4c0b1405a0462d45f))
* **all:** display minimized column names ([2b25ea4](https://github.com/dsebastien/obsidian-journal-bases/commit/2b25ea40fbb612cc4a34b14384a6c979d6d75ac6))
* **all:** improved behavior when certain periodic note types are disabled ([5cb31e7](https://github.com/dsebastien/obsidian-journal-bases/commit/5cb31e79e45534232755fec83529743e64cec494))
## [0.0.1](https://github.com/dsebastien/obsidian-journal-bases/compare/1cfbf3f4ace889cd9a750669df91dc418778390e...0.0.1) (2025-12-18)

### Features

* **all:** added compatibility with the Life Tracker plugin's command (expose files) ([44096ca](https://github.com/dsebastien/obsidian-journal-bases/commit/44096ca6fb0825aad3ae84e46ffde3c4e9d6e4ee))
* **all:** added Custom Base View Type Expert prompt and rule ([1cfbf3f](https://github.com/dsebastien/obsidian-journal-bases/commit/1cfbf3f4ace889cd9a750669df91dc418778390e))
* **all:** always keep the notes sorted from most recent (or farther in the future) to oldest ([21f7daa](https://github.com/dsebastien/obsidian-journal-bases/commit/21f7daa148870b44b8666630a21a94f8e78088e0))
* **all:** better format display names for the different periods in periodic reviews ([f504be3](https://github.com/dsebastien/obsidian-journal-bases/commit/f504be330067d01a176c71109487c6a0d3a67615))
* **all:** better handle and display periodic notes in the Periodic Notes base view ([1e2a8be](https://github.com/dsebastien/obsidian-journal-bases/commit/1e2a8bedc02c373a1c886701a4954e23bdffbfe8))
* **all:** better order periodic notes ([6d36f75](https://github.com/dsebastien/obsidian-journal-bases/commit/6d36f7532fbc1e8674ef599a31e5265f19071dad))
* **all:** better recognized existing periodic notes ([bf72566](https://github.com/dsebastien/obsidian-journal-bases/commit/bf725661ace29c61fa9f17ff984aef7aefada7bf))
* **all:** block input while creating and show a loading indicator ([5f616c4](https://github.com/dsebastien/obsidian-journal-bases/commit/5f616c463dae0d0733b3f1f3dd6da49e252ae8a4))
* **all:** configured plugin base ([c944686](https://github.com/dsebastien/obsidian-journal-bases/commit/c944686e93faa80cabed99b7c9bdd0d9b0888c88))
* **all:** enable editing notes directly within the base in addition to the ability to open those in a new tab ([dec18a1](https://github.com/dsebastien/obsidian-journal-bases/commit/dec18a155b0f7ed99d63c7dd8a44d72296cffcf0))
* **all:** fixed columns collapse/expand and made the corresponding UI nicer ([08c402b](https://github.com/dsebastien/obsidian-journal-bases/commit/08c402b36976d52ff300e6f796602fc2f9259bba))
* **all:** highlight the current period for each type (whether it exists or not) ([7aaa5cd](https://github.com/dsebastien/obsidian-journal-bases/commit/7aaa5cd659cf1787f5bea0ff31ab7ccf311b224c))
* **all:** improved conversion handling from moment.js to date-fns ([6d7ac04](https://github.com/dsebastien/obsidian-journal-bases/commit/6d7ac041f868421e111bbf5f41ad97e5fde06e02))
* **all:** improved rendering ([1c2758a](https://github.com/dsebastien/obsidian-journal-bases/commit/1c2758ac52790c7db4cc997e6a11b5719b767e4c))
* **all:** improved week handling (ISO 8601 week-numbering) ([65a66ec](https://github.com/dsebastien/obsidian-journal-bases/commit/65a66ec40d237ff911fe37811dc29588f13c1d7e))
* **all:** initial version (wip) ([926d764](https://github.com/dsebastien/obsidian-journal-bases/commit/926d764054a27dfcd9536050b90d69147858f6bf))
* **all:** open notes in new tab ([16741c1](https://github.com/dsebastien/obsidian-journal-bases/commit/16741c19f51fee1bf01eac519acf9b55c83dd62e))
* **all:** show one period ahead by default ([9867841](https://github.com/dsebastien/obsidian-journal-bases/commit/986784163abd6c4db982e6f39b143b07cf0b3dbf))
* **all:** show the currently active periodic note type and disable the corresponding button ([f31aaa3](https://github.com/dsebastien/obsidian-journal-bases/commit/f31aaa30faf5faa4e3ce6883d100345d8fcb98f2))
* **all:** simplified periodic reviews Base and settings ([d1a9689](https://github.com/dsebastien/obsidian-journal-bases/commit/d1a96895650b2993d0108d44820a0240bf08e5b8))
* **all:** watch the periodic-notes plugin state. Sync when enabled. Make settings editable when disabled ([4201089](https://github.com/dsebastien/obsidian-journal-bases/commit/420108958ee47d3ac46d3c3bb4ecc18d77ef0060))

### Bug Fixes

* **all:** if periodic-notes is not available on startup, the existing settings are kept ([634960a](https://github.com/dsebastien/obsidian-journal-bases/commit/634960aecdc5baa51c5d8a0d460bf7cc5c9ed4c7))





























