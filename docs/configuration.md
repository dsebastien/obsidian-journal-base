---
title: Configuration
nav_order: 3
---

# Configuration

Configure Journal Bases via **Settings > Journal Bases**.

## Period Type Settings

Each period type (daily, weekly, monthly, quarterly, yearly) has these settings:

| Setting      | Description                                | Example              |
| ------------ | ------------------------------------------ | -------------------- |
| **Enabled**  | Toggle this period type on/off             | `true`               |
| **Folder**   | Where notes are stored                     | `Journal/Daily`      |
| **Format**   | Filename format using Moment.js tokens     | `YYYY-MM-DD`         |
| **Template** | Path to Templater template file (optional) | `Templates/Daily.md` |

## Date Format Tokens

Uses Moment.js format tokens:

| Token    | Output                                                      | Example  |
| -------- | ----------------------------------------------------------- | -------- |
| `YYYY`   | 4-digit year                                                | 2025     |
| `MM`     | 2-digit month                                               | 01-12    |
| `MMMM`   | Full month name                                             | January  |
| `MMM`    | Short month name                                            | Jan      |
| `M`      | Month without a leading zero                                | 1-12     |
| `DD`     | 2-digit day                                                 | 01-31    |
| `D`      | Day without a leading zero                                  | 1-31     |
| `dddd`   | Full weekday name                                           | Saturday |
| `ddd`    | Short weekday name                                          | Sat      |
| `GGGG`   | ISO week year (the year the ISO week belongs to)            | 2025     |
| `gggg`   | The same as `GGGG` here. In Moment.js: the locale week year | 2025     |
| `WW`     | ISO week                                                    | 01-53    |
| `W`      | ISO week without a leading zero                             | 1-53     |
| `ww`     | ISO week next to `GGGG` or `gggg`, else the locale week     | 01-53    |
| `w`      | The same without a leading zero                             | 1-53     |
| `[Q]`    | Literal "Q"                                                 | Q        |
| `Q`      | Quarter                                                     | 1-4      |
| `[text]` | Literal text                                                | text     |

> **Note:** next to `YYYY`, `ww` and `w` count weeks that start on Sunday, and the number
> can differ from the ISO week: 4 January 2027 gives `2027-W02` for `YYYY-[W]ww` and
> `2027-W01` for `GGGG-[W]WW`. For weekly notes, use `GGGG` with `WW` or `W`.
> The same is true for `w` in a format that has text in brackets and a day or a weekday,
> such as `gggg/[W]w/YYYY-MM-DD` or `gggg/[W]w/dddd`: there it keeps the numbers of your
> existing folders.

### Literal text

Put text in square brackets. It stays exactly as you write it, also when its letters
are tokens, and every token works next to it:

| Format            | Result          |
| ----------------- | --------------- |
| `GGGG-[W]W`       | `2025-W3`       |
| `[Day] D-M-YYYY`  | `Day 15-1-2025` |
| `[Year] YYYY`     | `Year 2025`     |
| `[Seb's] YYYY-MM` | `Seb's 2025-01` |

An apostrophe on its own needs no brackets: `MMM 'YY` gives `Jan '25`. Do not use quotes
to enclose text, use brackets.

### Notes made with version 2.2.2 or older

Older versions changed some letters of the text in brackets, mostly `Y`, `Do` and `Wo`.
They also wrote `E` as a day name when the format has text in brackets. The plugin does not
find these old names any more:

| Format                   | Old name               | Name now               |
| ------------------------ | ---------------------- | ---------------------- |
| `[Year] YYYY`            | `year 2025`            | `Year 2025`            |
| `[Year] YYYY/YYYY-MM-DD` | `year 2025/2025-01-15` | `Year 2025/2025-01-15` |
| `GGGG [Woche] WW`        | `2025 Ioche 03`        | `2025 Woche 03`        |
| `GGGG-[W]WW-E`           | `2025-W03-Wed`         | `2025-W03-3`           |

Rename these notes and folders once. If your system refuses a change of only a capital
letter, use another name in between. Until you rename them, the plugin makes a second note.
On Windows and macOS, when only a capital letter differs, it makes no note and shows
"Failed to create note".

Weekly formats with one `w` next to `gggg` or `GGGG` and text in brackets or `_`, such as
`gggg-[W]w` or `[Week] w, gggg`, now give the ISO week. These names change, all other weeks
from 2020 to 2029 keep their name:

| Weeks                                 | Old name                       | Name now   |
| ------------------------------------- | ------------------------------ | ---------- |
| 2021, 2022, 2027 and 2028             | One number higher: `2027-W2`   | `2027-W1`  |
| But the last week of 2021 and of 2027 | `2021-W1`                      | `2021-W52` |
| The last week of 2020 and of 2026     | `2026-W1`, also the first week | `2026-W53` |

Rename the notes of 2021, 2022, 2027 and 2028, the oldest first. In 2021, start with
`2021-W1`: it is the last week, so give it another name until `2021-W52` is free. Do the
same with `2027-W1` when you rename after 26 December 2027. For the last week of 2020 and
of 2026 there is nothing to rename, the plugin makes a new note.

### Decorative tokens

Decorative tokens such as the weekday name (`dddd`) and a month name combined with
the month number (`YYYY-MM-MMMM`) are supported — for example `YYYY-MM-DD-dddd`
produces `2025-01-15-Wednesday.md`.

> **Note:** A month **name** (`MMMM`/`MMM`) is only recognised in English unless the
> format also carries a numeric month (`MM`). Prefer a format that includes `MM`
> (e.g. `YYYY-MM-MMMM`) so notes are detected regardless of language. A name-only
> format such as `YYYY-MMMM` works for English month names but not localized ones.

## Default Formats

| Period    | Format       | Example Output  |
| --------- | ------------ | --------------- |
| Daily     | `YYYY-MM-DD` | `2025-01-15.md` |
| Weekly    | `GGGG-[W]WW` | `2025-W03.md`   |
| Monthly   | `YYYY-MM`    | `2025-01.md`    |
| Quarterly | `YYYY-[Q]Q`  | `2025-Q1.md`    |
| Yearly    | `YYYY`       | `2025.md`       |

## Nested Folder Formats

Formats can include path separators to organize notes in subfolders:

| Format               | Result                  |
| -------------------- | ----------------------- |
| `YYYY/MM/YYYY-MM-DD` | `2025/01/2025-01-15.md` |
| `YYYY/YYYY-[Q]Q`     | `2025/2025-Q1.md`       |
| `YYYY/MM/YYYY-MM`    | `2025/01/2025-01.md`    |

Folders are created automatically if they don't exist.

## View-Specific Options

View options are configured per Base instance via the view options menu (gear icon).

### Periodic Notes View Options

| Option               | Type   | Default | Description                   |
| -------------------- | ------ | ------- | ----------------------------- |
| Period type          | Select | Daily   | Which period type to display  |
| Future periods       | Slider | 1       | Future periods to show (0-12) |
| Expand first card    | Toggle | true    | Auto-expand newest note       |
| Show missing periods | Toggle | true    | Show create buttons for gaps  |

### Periodic Review View Options

| Option         | Type   | Default | Description                      |
| -------------- | ------ | ------- | -------------------------------- |
| Show daily     | Toggle | true    | Show daily column                |
| Show weekly    | Toggle | true    | Show weekly column               |
| Show monthly   | Toggle | true    | Show monthly column              |
| Show quarterly | Toggle | true    | Show quarterly column            |
| Show yearly    | Toggle | true    | Show yearly column               |
| Column width   | Slider | 400     | Column width in pixels (300-600) |

## Periodic Review Settings

Configured globally in **Settings > Journal Bases > Periodic Review**:

| Setting               | Type   | Default | Description                                                                      |
| --------------------- | ------ | ------- | -------------------------------------------------------------------------------- |
| Collapse frontmatter  | Toggle | true    | Fold a note's YAML frontmatter when it opens in a review column.                 |
| Remember column state | Toggle | true    | Remember each column's collapsed/expanded state in the Base file and restore it. |

## Troubleshooting Settings

Configured globally in **Settings > Journal Bases > Troubleshooting**:

| Setting       | Type   | Default | Description                                              |
| ------------- | ------ | ------- | -------------------------------------------------------- |
| Debug logging | Toggle | false   | Write detailed plugin activity to the developer console. |

The plugin is silent by default. Turn **Debug logging** on only when investigating a
problem, then open the developer console (**Ctrl/Cmd + Shift + I**) to read the output.
The change takes effect immediately — no reload needed. Turn it back off when you are
done: verbose logging adds noise to the console for every other plugin too.

## Periodic Notes Plugin Sync

When the Periodic Notes plugin is enabled:

1. Journal Bases automatically syncs settings from Periodic Notes
2. Settings in Journal Bases become read-only (indicated in UI)
3. Make changes in the Periodic Notes settings instead
4. If Periodic Notes is disabled later, settings become editable again

**Sync requirements**: Periodic Notes must have at least one period type enabled with a non-empty folder.

## Template Configuration

To use templates:

1. Install and enable the Templater plugin
2. Create template files for each period type
3. Set the template path in Journal Bases settings

**Template path examples**:

- `Templates/Daily Note.md`
- `_templates/weekly.md`
- `My Templates/Journal/Monthly.md`

Templates are processed by Templater when creating new notes.
