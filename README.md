# Journal Bases Plugin for Obsidian

Navigate and manage your journal and periodic reviews with purpose-built Base views. This Obsidian plugin adds two custom view types for daily, weekly, monthly, quarterly, and yearly notes.

## Why This Plugin?

Journaling and periodic reviews are powerful practices for personal growth, but they can be labor-intensive. The core process is simple but requires discipline:

1. **Review daily notes once a week** to extract key learnings, discoveries, challenges faced, achievements, things you're grateful for, etc., and create a weekly note as a result
2. **Review weekly notes once a month** to extract key learnings, discoveries, and create a monthly note
3. **Review monthly notes once a quarter** to create a quarterly note
4. **Review quarterly notes once a year** to create a yearly note

Thanks to this process, at the end of a full year, you get a single yearly note that is a valuable summary of that year, giving you clarity about what you achieved, mistakes you've made, and things you've learned.

In addition to capturing information about the past, periodic notes also enable **looking forward and planning ahead**.

This plugin aims to codify and ease this process by providing dedicated views that make journaling and periodic reviews a breeze.

## Overview Video

https://www.youtube.com/watch?v=VHdccDohK10

## The Two Views

This plugin provides two specialized Base view types, each designed for a specific workflow:

| View                | Purpose          | Workflow                                                                |
| ------------------- | ---------------- | ----------------------------------------------------------------------- |
| **Periodic Notes**  | Daily journaling | Navigate, view, edit, and create notes of a single period type          |
| **Periodic Review** | Periodic reviews | Side-by-side comparison across all period types for extracting insights |

---

## Periodic Notes Base

The **Periodic Notes** view is designed to support **daily journaling** with easier navigation between notes of a specific category (daily, weekly, monthly, quarterly, or yearly).

### What It Does

- Lists all notes for the selected period type in **descending order** (newest first)
- Enables **folding/expanding** individual notes to focus on what matters
- Provides **inline editing** so you can write without leaving the view
- Allows **creating new notes** for future periods
- Shows **placeholders for missing notes** in the sequence with one-click creation
- **Highlights the current period** so you always know where "today" is

### Use Cases

- Morning journaling routine
- Quick review of recent daily entries
- Batch-creating notes for upcoming days/weeks
- Filling in gaps when you missed a day

### Screenshot

![Periodic Notes View](documentation/screenshots/periodic-notes-base-view.png)

_Browse your daily notes as expandable cards with inline editing. Toggle between Reading, Live Preview, and Source mode._

### View Options

| Option               | Description                                                              |
| -------------------- | ------------------------------------------------------------------------ |
| Period type          | Which period type to display (daily, weekly, monthly, quarterly, yearly) |
| Future periods       | Number of future periods to show (0-12)                                  |
| Expand first card    | Auto-expand the most recent note on load                                 |
| Show missing periods | Show create buttons for missing notes in the sequence                    |

---

## Periodic Review Base

The **Periodic Review** view has a different goal: serve during **periodic reviews** (weekly, monthly, quarterly, and yearly reviews) and make it a breeze to integrate information from daily notes into weekly notes, weekly into monthly, monthly into quarterly, and quarterly into yearly.

### What It Does

This view provides a **multi-column layout** (inspired by Andy Matuschak's sliding panes) where you can:

1. **Select or create a yearly note**, then
2. **Select or create a quarterly note**, then
3. **Select or create a monthly note**, then
4. **Select or create a weekly note**, then
5. **See all daily notes** for that week

The magic is in the **hierarchical drilling**:

- Select a certain **week** → see all daily notes from that week in the column to the left
- Select a certain **month** → see all weeks in that month
- Select a certain **quarter** → see all months in that quarter
- Select a certain **year** → see all quarters in that year

This makes it effortless to review your daily notes, extract the key insights, and write them into your weekly summary. Then review your weekly summaries and extract insights into your monthly note. And so on up the hierarchy.

### The Periodic Review Workflow

1. **Open the Periodic Review view** at the start of your weekly/monthly/quarterly/yearly review
2. **Navigate to the period** you want to review (e.g., select last week)
3. **Read through the child notes** in the left column (e.g., daily notes for that week)
4. **Extract key learnings** into the parent note (e.g., your weekly summary)
5. **Mark the review as done for that period** (optional)
6. **Repeat** at each level of the hierarchy

### Use Cases

- Weekly reviews: synthesizing daily notes into a weekly summary
- Monthly reviews: extracting themes from weekly notes
- Quarterly reviews: identifying patterns across months
- Yearly reviews: creating your annual summary

### Screenshot

![Periodic Review View](documentation/screenshots/periodic-reviews-view.png)

_Review and edit notes across multiple period types in a multi-column layout. Each column shows a note card with full inline editing support. Click a period to drill down into its children._

### Additional Screenshots

**Mark Reviews as DONE**
![Mark reviews as DONE](documentation/screenshots/periodic-reviews-track-done-reviews.png)
_Mark reviews as done to know where you left things off_

**Minimize Columns**
![Minimized Columns](documentation/screenshots/periodic-reviews-minimized-columns.png)
_Collapse columns to focus on specific period types. Click the fold button to expand/collapse._

**Create Missing Notes**
![Create Missing Notes](documentation/screenshots/periodic-reviews-create-notes.png)
_Create buttons appear for periods without notes. Uses Templater templates when configured._

**Create Future Yearly Notes**
![Create Future Yearly Notes](documentation/screenshots/periodic-reviews-create-future-yearly-notes.png)
_Create next year's note directly from the yearly column header._

### View Options

| Option       | Description                              |
| ------------ | ---------------------------------------- |
| Show columns | Toggle visibility for each period type   |
| Column width | Width of each column in pixels (300-600) |

---

## Common Features

Both views share these capabilities:

### Note Cards

- **Inline editing**: Edit notes directly within the view without opening a separate tab
- **Auto-save**: Changes saved automatically with 1-second debounce
- **Current period highlight**: Visual indicator for today's/current period's note
- **Seamless updates**: Content updates smoothly without flickering when files change externally

### Note Creation

- **Missing note placeholders**: Create buttons for periods without notes
- **Template support**: Uses Templater for template-based note creation
- **Folder creation**: Automatically creates nested folder structures

### Commands

- **Open notes**: Open (and create if missing) the current, previous or next note for any enabled period type — straight from the command palette
- **Mark reviews done**: Toggle the done state of the current period's note, cascading to its children
- **Bulk create**: Create all missing current-period notes at once

### Integration

- **Periodic Notes plugin sync**: Automatically syncs settings when Periodic Notes plugin is enabled
- **Templater support**: Full integration for template-based note creation
- **Life Tracker integration**: Provides daily notes for Life Tracker commands (works in both views)
- **What's new after updates.** After a plugin update, a one-time dialog shows the release notes you just received (including skipped versions) with ways to support development. Never shown on fresh installs or regular restarts.

---

## Getting Started

### Prerequisites

- Obsidian v1.9.0 or later (requires Bases feature)
- (Optional) [Periodic Notes](https://github.com/liamcain/obsidian-periodic-notes) plugin for settings sync
- (Optional) [Templater](https://github.com/SilentVoid13/Templater) plugin for template support

### Installation

> **Requires Obsidian 1.13.0 or later.** The settings pane uses the declarative
> settings API introduced in 1.13. On an older version the plugin will not load,
> and the community catalog will not offer it to you — but a manual or BRAT
> install can still put an incompatible build in your vault, so check
> **Settings → About** first.

#### Community plugins (recommended)

1. In Obsidian, go to **Settings → Community plugins**.
2. Disable **Restricted mode** if it's enabled.
3. Select **Browse**, search for **Journal Bases**, install it, then enable it.

You can also browse the catalog on the [Obsidian Community](https://community.obsidian.md/) website.

#### Manual installation

If the plugin isn't listed in the community catalog yet (or you want a specific version):

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/dsebastien/obsidian-journal-base/releases).
2. Copy them into `<Vault>/.obsidian/plugins/journal-bases/`.
3. Reload Obsidian and enable **Journal Bases** in **Settings → Community plugins**.

#### BRAT (bleeding edge)

[BRAT](https://github.com/TfTHacker/obsidian42-brat) (Beta Reviewers Auto-update Tool) installs plugins straight from a GitHub repo and keeps them updated automatically. Use this if you want the latest commits — **things might break**.

1. Install **Obsidian42 - BRAT** from **Settings → Community plugins → Browse** and enable it.
2. Run **BRAT: Add a beta plugin for testing** from the command palette.
3. Paste `https://github.com/dsebastien/obsidian-journal-base`.
4. Select the latest version and confirm.
5. Enable **Journal Bases** in **Settings → Community plugins**.

### Configuration

1. Go to **Settings → Journal Bases**
2. Configure each period type:
    - **Folder**: Where notes are stored (e.g., `Journal/Daily`)
    - **Format**: Filename format using Moment.js tokens (e.g., `YYYY-MM-DD`)
    - **Template**: Path to Templater template file (optional)

If you have the Periodic Notes plugin enabled, settings will sync automatically.

### Troubleshooting

The plugin writes nothing to the developer console by default. If something misbehaves,
turn on **Settings → Journal Bases → Troubleshooting → Debug logging** to get detailed
output in the developer console (**Ctrl/Cmd + Shift + I**). The switch applies
immediately, with no reload. Turn it back off once you are done.

### Using the Views

1. Create a new Base (or open an existing one)
2. Configure the Base query to include your periodic notes folder
3. Click the view type dropdown and select **Periodic Notes** or **Periodic Review**
4. Configure view-specific options via the settings menu

---

## Date Format Reference

Uses Moment.js format tokens:

| Token    | Output                  | Example |
| -------- | ----------------------- | ------- |
| `YYYY`   | 4-digit year            | 2025    |
| `MM`     | 2-digit month           | 01-12   |
| `DD`     | 2-digit day             | 01-31   |
| `gggg`   | ISO week year           | 2025    |
| `ww`     | ISO week next to `gggg` | 01-53   |
| `[Q]`    | Literal "Q"             | Q       |
| `Q`      | Quarter                 | 1-4     |
| `[text]` | Literal text            | text    |

**Default formats**:

- Daily: `YYYY-MM-DD`
- Weekly: `gggg-[W]ww`
- Monthly: `YYYY-MM`
- Quarterly: `YYYY-[Q]Q`
- Yearly: `YYYY`

Formats can include path separators: `YYYY/MM/YYYY-MM-DD` creates `2025/12/2025-12-18.md`

---

## Contributing

This is a **free and open source project**. All contributions are welcome:

- Code improvements and new features
- Ideas and feature requests
- Documentation improvements
- Bug reports

See the [issues](https://github.com/dsebastien/obsidian-journal-base/issues) and [discussions](https://github.com/dsebastien/obsidian-journal-base/discussions) in this repository.

<!-- other-plugins:start -->

## My other Obsidian plugins

| Plugin                                                                                                        | What it does                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [Agentic Resource Discovery Server](https://github.com/dsebastien/obsidian-agentic-resource-discovery-server) | Local-first Agentic Resource Discovery publisher and registry that serves your AI skills and tools to agents over a local HTTP and MCP server |
| [Book Exporter](https://github.com/dsebastien/obsidian-book-exporter)                                         | Export books (one manifest note + linked chapter notes) to EPUB and PDF via Pandoc                                                            |
| [Bookshelf Base](https://github.com/dsebastien/obsidian-bookshelf)                                            | Display your notes as a visual bookshelf via a custom Bases view                                                                              |
| [Dataview Serializer](https://github.com/dsebastien/obsidian-dataview-serializer)                             | Serialize Dataview queries to Markdown, and keep the Markdown representation up to date                                                       |
| [Expander](https://github.com/dsebastien/obsidian-expander)                                                   | Replace variables across your vault using HTML comment markers. Supports static values and dynamic functions                                  |
| [Ghost Publish](https://github.com/dsebastien/obsidian-ghost-publish)                                         | Publish your vault notes to a Ghost blog with configurable presets for tags, newsletters, and frontmatter conventions                         |
| [Graph Explorer Base View](https://github.com/dsebastien/obsidian-graph-explorer-base-view)                   | A custom Bases view that renders notes as an interactive force-directed graph with explored/unexplored tracking                               |
| [Hidden Folders Access](https://github.com/dsebastien/obsidian-hidden-folders-access)                         | Index hidden root-level folders (e.g. .claude) so they appear in the file tree, metadata cache, and Bases                                     |
| [Kanban Action Planner](https://github.com/dsebastien/obsidian-kanban-action-planner)                         | Render your notes as configurable Kanban boards and calendars inside Bases, with statuses, ordering, relationships, and scheduling            |
| [Life Tracker](https://github.com/dsebastien/obsidian-life-tracker-base-view)                                 | Capture and visualize the data that matters in your life                                                                                      |
| [Note Village](https://github.com/dsebastien/obsidian-note-village)                                           | A 2D pixel art village where your notes become villagers you can explore and chat with using AI                                               |
| [Obsidian Starter Kit](https://github.com/DeveloPassion/obsidian-starter-kit-plugin)                          | Adds strong typing support and powerful automation support for notes                                                                          |
| [Remarkable Synchronizer](https://github.com/dsebastien/obsidian-remarkable-sync)                             | Connect to the reMarkable cloud, list, download, and sync notebook pages as images                                                            |
| [Replicate](https://github.com/dsebastien/obsidian-replicate)                                                 | Use AI models with ease via the Replicate.com integration                                                                                     |
| [REST and MCP server](https://github.com/dsebastien/obsidian-cli-rest)                                        | Exposes CLI commands as RESTful API endpoints and an MCP server for AI tool integration                                                       |
| [Time Machine](https://github.com/dsebastien/obsidian-time-machine)                                           | Browse, compare, and restore previous versions of your notes using built-in file-recovery snapshots                                           |
| [Transcriber](https://github.com/dsebastien/obsidian-transcriber)                                             | Transcribe images to markdown using Ollama vision models                                                                                      |
| [Typefully](https://github.com/dsebastien/obsidian-typefully)                                                 | Publish social media posts with ease using the Typefully integration                                                                          |
| [Update Time](https://github.com/dsebastien/obsidian-update-time)                                             | Automatically update front matter to include creation and last update times                                                                   |

Everything I build is documented in [my newsletter](https://dsebastien.net/newsletter) and on [my YouTube channel](https://youtube.com/@dsebastien).

<!-- other-plugins:end -->

<!-- support-cta -->

## News & support

To stay up to date about this plugin, Obsidian in general, personal knowledge management and note-taking:

- Subscribe to [my newsletter](https://dsebastien.net/newsletter)
- Subscribe to [my YouTube channel](https://youtube.com/@dsebastien)
- Join the [Knowii community](https://www.store.dsebastien.net/product/knowii-community/) and learn to organize your notes and put your knowledge to work, together with fellow knowledge workers

If this plugin is useful to you, here are the best ways to support my work ❤️:

- [Join the Knowii community](https://www.store.dsebastien.net/product/knowii-community/)
- [Become a GitHub Sponsor](https://github.com/sponsors/dsebastien)
- [Buy me a coffee](https://www.buymeacoffee.com/dsebastien)
- [Subscribe to my YouTube channel](https://youtube.com/@dsebastien)
- [Check out my products](https://store.dsebastien.net)

Found a bug or have an idea? [Open an issue](https://github.com/dsebastien/obsidian-journal-base/issues).
