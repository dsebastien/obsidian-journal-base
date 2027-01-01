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
