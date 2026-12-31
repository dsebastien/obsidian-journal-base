# Services

Services in `src/app/services/`.

## NoteCreationService

`note-creation.service.ts` - Creates periodic note files.

### Constructor

```typescript
constructor(app: App)
```

### Methods

#### createPeriodicNote

```typescript
async createPeriodicNote(
    date: Date,
    config: PeriodicNoteConfig,
    periodType: PeriodType
): Promise<TFile | null>
```

Creates a note for the given date. Uses Templater if configured, otherwise creates empty file.

**Behavior**:

1. Normalize date to period start
2. Format filename using config format
3. Check if file exists (return existing if so)
4. Ensure folder structure exists
5. Apply template via Templater OR create empty file
6. Show notice on success/failure. A folder or note that cannot be created gives a notice
   with the reason and returns `null`: the promise does not reject

#### openPeriodicNote

```typescript
async openPeriodicNote(file: TFile, newLeaf?: boolean): Promise<void>
```

Opens file in workspace (current leaf or new tab).

#### createAndOpenPeriodicNote

```typescript
async createAndOpenPeriodicNote(
    date: Date,
    config: PeriodicNoteConfig,
    periodType: PeriodType,
    newLeaf?: boolean
): Promise<TFile | null>
```

Creates and immediately opens a periodic note.

---

## PluginIntegrationService

`plugin-integration.service.ts` - Integrates with external plugins.

### Constructor

```typescript
constructor(app: App)
```

### Periodic Notes Plugin Integration

#### isPeriodicNotesPluginEnabled

```typescript
isPeriodicNotesPluginEnabled(): boolean
```

Checks if `periodic-notes` plugin is enabled.

#### syncFromPeriodicNotesPlugin

```typescript
syncFromPeriodicNotesPlugin(): Partial<PluginSettings> | null
```

Reads and validates settings from Periodic Notes plugin. Uses Zod schema validation.

#### subscribeToPeriodicNotesChanges

```typescript
subscribeToPeriodicNotesChanges(callback: () => void): void
```

Listens for `periodic-notes:settings-updated` event.

#### subscribeToPeriodicNotesPluginState

```typescript
subscribeToPeriodicNotesPluginState(
    onEnabled: () => void,
    onDisabled: () => void
): void
```

Polls for plugin enable/disable state (1s interval).

### Templater Plugin Integration

#### isTemplaterEnabled

```typescript
isTemplaterEnabled(): boolean
```

Checks if `templater-obsidian` plugin is enabled.

#### createFileFromTemplate

```typescript
async createFileFromTemplate(
    templatePath: string,
    targetFolder: string,
    filename: string
): Promise<TFile | null>
```

Creates file using Templater's `create_new_note_from_template()`.

#### applyTemplateToFile

```typescript
async applyTemplateToFile(templatePath: string, targetFile: TFile): Promise<boolean>
```

Applies template to existing file using Templater's `write_template_to_file()`.

---

## EmbeddableEditorService

`embeddable-editor.service.ts` - Creates inline markdown editors.

### EmbeddableEditor

Wraps Obsidian's internal ScrollableMarkdownEditor.

#### Constructor

```typescript
constructor(
    app: App,
    containerEl: HTMLElement,
    options?: {
        initialContent?: string
        file?: TFile | null
        mode?: 'source' | 'preview'
        placeholder?: string
        onChange?: (content: string) => void
        onBlur?: () => void
        onEnter?: () => boolean | void
        onEscape?: () => void
    }
)
```

#### Key Methods

| Method                      | Description                                                       |
| --------------------------- | ----------------------------------------------------------------- |
| `getValue()`                | Get editor content                                                |
| `setValue()`                | Set editor content (resets cursor)                                |
| `setValuePreservingState()` | Set content while preserving cursor/scroll                        |
| `focus()`                   | Focus the editor                                                  |
| `hasFocus()`                | Check if editor has focus                                         |
| `setMode()`                 | Switch source/preview mode                                        |
| `getEditorView()`           | Get underlying CodeMirror EditorView                              |
| `foldFrontmatter()`         | Fold the leading `---`…`---` block (source mode); no-op if absent |
| `getState()`                | Capture cursor, selection, and scroll position                    |
| `restoreState()`            | Restore previously captured state                                 |

`foldFrontmatter()` dispatches a CodeMirror `foldEffect` (from `@codemirror/language`,
externalized at build) over the range from `findFrontmatterFoldRange()` in
`utils/frontmatter.ts`. Used by `NoteCard` when the global `collapseFrontmatter`
setting is on. It dispatches nothing when `foldedRanges` already has that range:
the card calls it on every data update, and a transaction that changes nothing
still runs the editor extensions of every plugin.

`destroy()` destroys the underlying editor and its CodeMirror view. It is safe to
call more than once and does not depend on the Component load state; `onunload()`
calls it. The owner MUST call it when it drops the editor (see "Component
Lifecycle" in `Business Rules.md`).

#### EditorState Type

```typescript
interface EditorState {
    cursorPos: number // Character offset from doc start
    selections: SelectionRange[] // All selection ranges (multi-cursor)
    scrollTop: number // Scroll position in pixels
    docLength: number // Document length for validation
}
```

#### Smart Content Update

`setValuePreservingState()` uses context-aware cursor repositioning:

1. Captures cursor position and surrounding text context
2. Applies content changes
3. Finds matching context in new content
4. Repositions cursor to equivalent location
5. Restores scroll position

This prevents the common issue of cursor jumping to the start/end during external updates.

#### Implementation Notes

Uses internal Obsidian API (may break in future versions):

1. Resolves `ScrollableMarkdownEditor` prototype via `app.embedRegistry`
2. Creates mock `MarkdownView` owner for context
3. Registers keyboard scope for Escape/Enter handling
4. Patches `onUpdate` for change detection

---

## EmbeddableEditorService Factory

```typescript
class EmbeddableEditorService {
    constructor(app: App)

    createEditor(containerEl: HTMLElement, options?: EmbeddableEditorOptions): EmbeddableEditor
    warmCache(): void // Pre-warm prototype cache on plugin load
}
```
