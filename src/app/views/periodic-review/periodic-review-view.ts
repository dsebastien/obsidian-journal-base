import { BasesView, BasesEntry, Notice, type TFile, debounce, setIcon } from 'obsidian'
import type { QueryController, Debouncer } from 'obsidian'
import type JournalBasesPlugin from '../../../main'
import type { PeriodType, PeriodicNoteConfig, LifeTrackerPluginFileProvider } from '../../types'
import { FoldableColumn, CreateNoteButton, NoteCard } from '../../components'
import { NoteCreationService } from '../../services/note-creation.service'
import { getEnabledPeriodTypes } from '../../../utils/periodic-note-utils'
import {
    getStartOfPeriod,
    formatFilenameWithSuffix,
    isCurrentPeriod
} from '../../../utils/date-utils'
import {
    PERIODIC_REVIEW_VIEW_TYPE,
    PERIOD_TYPE_ORDER,
    PERIOD_TYPE_LABELS,
    getChildPeriodTypes,
    getColumnFoldedConfigKey
} from './periodic-review.constants'
import { SelectionContext, type SelectionContextSnapshot } from './selection-context'
import { filterEntriesByContext } from './entry-filter'
import { PeriodCache } from './period-cache'
import { VirtualPeriodSelector, type VirtualPeriodItem } from './virtual-period-selector'

interface ColumnState {
    periodType: PeriodType
    column: FoldableColumn
    selectedDate: Date | null
    /** The note of the selected period, or null when it has no note (or no selection). */
    selectedEntry: BasesEntry | null
    entries: BasesEntry[]
    noteCard: NoteCard | null
    virtualSelector: VirtualPeriodSelector | null
    /**
     * A folded column does no work: its period list and its content are not
     * built. These flags record what the column owes when the user opens it.
     */
    selectorStale: boolean
    contentStale: boolean
}

export class PeriodicReviewView extends BasesView implements LifeTrackerPluginFileProvider {
    override type = PERIODIC_REVIEW_VIEW_TYPE

    private plugin: JournalBasesPlugin
    private containerEl!: HTMLElement
    private columnsEl!: HTMLElement
    private noteCreationService: NoteCreationService
    private columns: Map<PeriodType, ColumnState> = new Map()
    private context: SelectionContext = new SelectionContext()
    private enabledTypes: PeriodType[] = []
    private visibleTypes: PeriodType[] = []
    private isFirstLoad: boolean = true
    private isUnloaded: boolean = false
    private unsubscribeFromSettings: (() => void) | null = null
    private unsubscribeFromDoneReviews: (() => void) | null = null

    // Performance optimization: caching and debouncing
    private cache: PeriodCache = new PeriodCache()
    private dataVersion: number = 0
    private debouncedDataUpdate: Debouncer<[], void>

    constructor(controller: QueryController, scrollEl: HTMLElement, plugin: JournalBasesPlugin) {
        super(controller)
        this.plugin = plugin
        this.noteCreationService = new NoteCreationService(this.app)
        this.containerEl = scrollEl.createDiv({ cls: 'periodic-review-view' })
        this.columnsEl = this.containerEl.createDiv({ cls: 'pr-columns' })

        // Initialize debounced data update (50ms debounce for rapid file changes)
        this.debouncedDataUpdate = debounce(
            () => {
                this.doDataUpdate()
            },
            50,
            true
        )

        // Register as active file provider for commands (Life Tracker compatibility)
        this.plugin.setActiveFileProvider(this)

        // Subscribe to plugin settings changes to re-render when configuration changes
        this.unsubscribeFromSettings = this.plugin.onSettingsChange(() => {
            this.onDataUpdated()
        })

        // Subscribe to done reviews changes to refresh checkmarks
        this.unsubscribeFromDoneReviews = this.plugin.onDoneReviewsChange(() => {
            this.refreshDoneStates()
        })
    }

    /**
     * Refresh done states for all virtual selectors and NoteCards.
     * Called when done reviews are updated.
     */
    private refreshDoneStates(): void {
        for (const [periodType, state] of this.columns) {
            if (state.virtualSelector) {
                state.virtualSelector.refreshDoneStates((date, entry) =>
                    entry
                        ? this.plugin.isDoneFile(entry.file)
                        : this.plugin.isDone(date, periodType)
                )
            }
            // Also refresh NoteCard done state if present
            if (state.noteCard && state.selectedDate) {
                // Use the file directly from NoteCard for accurate done status
                const isDone = this.plugin.isDoneFile(state.noteCard.getFile())
                state.noteCard.setDoneState(isDone)
            }
        }
    }

    /**
     * Compatibility with the Life Tracker plugin.
     * Get files from this view for commands.
     * Only returns daily notes (Life Tracker only works with daily notes).
     * Returns the currently selected daily note, if any.
     */
    getFiles(): TFile[] {
        // Only the daily column's file. A folded column has no card: the
        // selected note is then read from the column state.
        const dailyState = this.columns.get('daily')
        const file = dailyState?.noteCard?.getFile() ?? dailyState?.selectedEntry?.file
        return file ? [file] : []
    }

    /**
     * Compatibility with the Life Tracker plugin.
     */
    getFilterMode(): 'never' {
        return 'never'
    }

    /**
     * Called when Base data updates. Uses debouncing to batch rapid updates.
     */
    override onDataUpdated(): void {
        // Bases can deliver an update after the view was closed (a queued
        // notification, a settings callback, the end of a note creation).
        // Rendering then would build columns and editors that nothing unloads.
        if (this.isUnloaded) return

        // Increment data version for cache invalidation
        this.dataVersion++
        this.cache.incrementDataVersion()

        // Use debounced update to batch rapid file changes
        this.debouncedDataUpdate()
    }

    /**
     * Actual data update logic (called after debounce).
     */
    private doDataUpdate(): void {
        // The debounced call can fire after the view was closed
        if (this.isUnloaded) return

        // Check if we can do an incremental update (structure unchanged, just data changed)
        const newEnabledTypes = getEnabledPeriodTypes(this.plugin.settings)
        const newVisibleTypes = this.getVisiblePeriodTypes(newEnabledTypes)
        const structureChanged = this.hasStructureChanged(newEnabledTypes, newVisibleTypes)

        // If structure hasn't changed and we have columns, do incremental update
        if (!structureChanged && this.columns.size > 0 && !this.isFirstLoad) {
            this.incrementalUpdate()
            return
        }

        // Full rebuild needed
        // Save current selection state before rebuilding
        const savedSnapshot = this.context.saveSnapshot()
        // The selection context has no day (a day has no child column): the
        // selected day is read from the Daily column before it is destroyed.
        const savedDay = this.columns.get('daily')?.selectedDate ?? null
        const hadSelection = !this.isFirstLoad

        this.cleanupColumns()
        this.columnsEl.empty()

        this.enabledTypes = newEnabledTypes
        this.visibleTypes = newVisibleTypes
        if (this.enabledTypes.length === 0) {
            this.renderEmptyState('No period types are enabled. Configure them in plugin settings.')
            return
        }

        if (newVisibleTypes.length === 0) {
            this.renderEmptyState(
                'No columns are enabled for this view. Enable columns in view options.'
            )
            return
        }

        // Create columns for each visible period type in order
        for (const periodType of PERIOD_TYPE_ORDER) {
            if (!newVisibleTypes.includes(periodType)) continue

            const config = this.plugin.settings[periodType]
            if (!config.enabled) continue

            // Use cache for entries
            const entries = this.cache.getEntriesByType(
                this.data.data,
                periodType,
                this.plugin.settings,
                this.dataVersion
            )
            this.createColumn(periodType, config, entries)
        }

        if (hadSelection) {
            // Restore previous selection after data update
            this.restoreSelection(savedSnapshot, savedDay)
        } else {
            // First load - auto-select most recent
            this.autoSelectMostRecent()
            this.isFirstLoad = false
        }
    }

    /**
     * Check if the view structure has changed (enabled types, visible columns)
     */
    private hasStructureChanged(
        newEnabledTypes: PeriodType[],
        newVisibleTypes: PeriodType[]
    ): boolean {
        // Check if enabled types changed
        if (newEnabledTypes.length !== this.enabledTypes.length) return true
        for (const type of newEnabledTypes) {
            if (!this.enabledTypes.includes(type)) return true
        }

        // Check if visible columns changed
        const currentVisibleTypes = Array.from(this.columns.keys())
        if (newVisibleTypes.length !== currentVisibleTypes.length) return true
        for (const type of newVisibleTypes) {
            if (!currentVisibleTypes.includes(type)) return true
        }

        return false
    }

    /**
     * Perform an incremental update without rebuilding the entire view.
     * This preserves NoteCard instances and just refreshes their content.
     * Uses caching and virtual selector for optimal performance.
     */
    private incrementalUpdate(): void {
        // Update entries for each column
        for (const [periodType, state] of this.columns) {
            const config = this.plugin.settings[periodType]
            if (!config.enabled) continue

            // Use cache for entries (major performance improvement)
            state.entries = this.cache.getEntriesByType(
                this.data.data,
                periodType,
                this.plugin.settings,
                this.dataVersion
            )

            // Update the virtual selector with new items
            this.updateVirtualSelector(state, config)

            // A card in a folded column is refreshed when the column is opened
            // (see onColumnUnfolded): no read of a note that nobody can see.
            if (!state.column.isFolded()) {
                this.refreshNoteCard(state)
            }
        }
    }

    /**
     * Bring the card of a column up to date with the vault.
     * The refreshContent method preserves cursor position and scroll state.
     */
    private refreshNoteCard(state: ColumnState): void {
        if (!state.selectedDate || !state.noteCard) return

        // Also refresh done state from the actual file frontmatter
        const noteIsDone = this.plugin.isDoneFile(state.noteCard.getFile())
        state.noteCard.setDoneState(noteIsDone)
        void state.noteCard.refreshContent()
    }

    private getVisiblePeriodTypes(enabledTypes: PeriodType[]): PeriodType[] {
        const configMap: Record<PeriodType, { key: string; default: boolean }> = {
            daily: { key: 'showDaily', default: true },
            weekly: { key: 'showWeekly', default: true },
            monthly: { key: 'showMonthly', default: true },
            quarterly: { key: 'showQuarterly', default: false },
            yearly: { key: 'showYearly', default: false }
        }

        return PERIOD_TYPE_ORDER.filter((pt) => {
            const cfg = configMap[pt]
            const show = (this.config.get(cfg.key) as boolean) ?? cfg.default
            return show && enabledTypes.includes(pt)
        })
    }

    private createColumn(
        periodType: PeriodType,
        config: PeriodicNoteConfig,
        entries: BasesEntry[]
    ): void {
        const foldedConfigKey = getColumnFoldedConfigKey(periodType)
        const rememberColumnState = this.plugin.settings.rememberColumnState
        const column = new FoldableColumn(this.columnsEl, PERIOD_TYPE_LABELS[periodType], {
            initiallyFolded: rememberColumnState
                ? ((this.config.get(foldedConfigKey) as boolean) ?? false)
                : false,
            onFoldChange: (folded) => {
                // Persist only when the feature is enabled; read the setting at
                // toggle time so disabling it stops further writes immediately.
                if (this.plugin.settings.rememberColumnState) {
                    this.config.set(foldedConfigKey, folded)
                }
                if (!folded) {
                    this.onColumnUnfolded(periodType)
                }
            }
        })

        // Create virtual selector for this column
        const selectorEl = column.getSelectorEl()
        const virtualSelector = new VirtualPeriodSelector(
            selectorEl,
            (date, entry) => {
                const columnState = this.columns.get(periodType)
                if (columnState) {
                    this.selectPeriod(columnState, date, entry)
                }
            },
            (date, entry) => {
                // Toggle done status for this period (cascades to children)
                // Pass the file reference when available for accurate done status reading
                void this.plugin.toggleDone(date, periodType, entry?.file)
            }
        )
        this.addChild(virtualSelector)

        const state: ColumnState = {
            periodType,
            column,
            selectedDate: null,
            selectedEntry: null,
            entries,
            noteCard: null,
            virtualSelector,
            selectorStale: false,
            contentStale: false
        }
        this.columns.set(periodType, state)

        // Add create next year button for yearly column
        if (periodType === 'yearly') {
            this.renderCreateNextYearButton(state, config)
        }

        // The period list is not built here: it depends on the selection of
        // the parent columns, which is not known yet. renderColumns() builds
        // it, one time, when the selection of all columns is known.
    }

    /**
     * Build the period list and the content of every column from the column
     * states. Called once the selection of all columns is known, so each list
     * is built one time. Folded columns are left for onColumnUnfolded().
     */
    private renderColumns(): void {
        for (const state of this.columns.values()) {
            const config = this.plugin.settings[state.periodType]
            const items = state.column.isFolded()
                ? undefined
                : this.buildVirtualItems(state, config)
            this.updateVirtualSelector(state, config, items)
            this.renderColumnContent(state, state.selectedEntry, items)
        }
    }

    /**
     * The user opened a column: do the work that was left out while it was
     * folded.
     */
    private onColumnUnfolded(periodType: PeriodType): void {
        const state = this.columns.get(periodType)
        if (!state || this.isUnloaded) return

        const config = this.plugin.settings[periodType]
        const items =
            state.selectorStale || state.contentStale
                ? this.buildVirtualItems(state, config)
                : undefined

        if (state.selectorStale) {
            this.updateVirtualSelector(state, config, items)
        }
        // A hidden list has no height and cannot scroll: render the rows of
        // the real viewport and bring the selection back into view.
        state.virtualSelector?.refreshLayout()

        // The note of the selected period can have been created or deleted
        // while the column was folded: take it from the new list.
        const selectedTime = state.selectedDate?.getTime()
        const entry = items
            ? (items.find((item) => item.date.getTime() === selectedTime)?.entry ?? null)
            : state.selectedEntry
        const noteChanged = (entry?.file.path ?? null) !== (state.selectedEntry?.file.path ?? null)

        if (state.contentStale || noteChanged) {
            this.renderColumnContent(state, entry, items)
        } else {
            this.refreshNoteCard(state)
        }
    }

    /**
     * Update the virtual selector with current items.
     * Uses caching for optimal performance.
     *
     * @param prebuiltItems - The items of this column, when the caller built
     * them already for the current selection context
     */
    private updateVirtualSelector(
        state: ColumnState,
        config: PeriodicNoteConfig,
        prebuiltItems?: VirtualPeriodItem[]
    ): void {
        if (!state.virtualSelector) return

        // Nobody sees the list of a folded column, and a data update arrives
        // for every change to any note of the base.
        if (state.column.isFolded()) {
            state.selectorStale = true
            return
        }
        state.selectorStale = false

        // A parent period without a note on disk no longer blanks this column:
        // the selection context still carries the year/quarter/month/week the
        // child list needs, so the periods stay visible and selectable and a
        // child note can be created before its parent exists.
        const items = prebuiltItems ?? this.buildVirtualItems(state, config)

        if (items.length === 0) {
            state.virtualSelector.showEmptyState('No periods available')
            return
        }

        const rowsRendered = state.virtualSelector.setItems(items)

        if (state.selectedDate) {
            // Rows kept and same selection: nothing to mark, and no reason to
            // scroll the list back to the selection while the user reads it.
            const selectionChanged =
                state.virtualSelector.getSelection()?.getTime() !== state.selectedDate.getTime()
            if (rowsRendered || selectionChanged) {
                state.virtualSelector.setSelection(state.selectedDate)
                state.virtualSelector.scrollToSelection()
            }
        }
    }

    /**
     * Build the items array for the virtual selector.
     * Uses caching for filtered entries and generated periods.
     */
    private buildVirtualItems(state: ColumnState, config: PeriodicNoteConfig): VirtualPeriodItem[] {
        const dateEntryMap = this.getEntriesInContext(state, config)

        // Use cache for periods
        // Use visibleTypes instead of enabledTypes so hidden columns don't affect period generation
        const contextPeriods = this.cache.getPeriodsForContext(
            state.periodType,
            this.context,
            this.visibleTypes
        )

        // Include any dates from existing entries not in generated periods
        const contextPeriodSet = new Set(contextPeriods.map((d) => d.getTime()))
        for (const entryTime of dateEntryMap.keys()) {
            if (!contextPeriodSet.has(entryTime)) {
                contextPeriods.push(new Date(entryTime))
            }
        }

        // Sort newest to oldest
        contextPeriods.sort((a, b) => b.getTime() - a.getTime())

        const items: VirtualPeriodItem[] = []

        for (const date of contextPeriods) {
            const entry = dateEntryMap.get(date.getTime()) ?? null
            const label = formatFilenameWithSuffix(date, config.format, state.periodType)

            items.push({
                date,
                label,
                entry,
                isMissing: !entry,
                isCurrent: isCurrentPeriod(date, state.periodType),
                isDone: entry
                    ? this.plugin.isDoneFile(entry.file)
                    : this.plugin.isDone(date, state.periodType)
            })
        }

        return items
    }

    /**
     * The notes of a column that are in the current selection context, by the
     * start time of their period. Reads each date through the date cache.
     */
    private getEntriesInContext(
        state: ColumnState,
        config: PeriodicNoteConfig
    ): Map<number, BasesEntry> {
        // Use visibleTypes instead of enabledTypes so hidden columns don't affect filtering
        const filteredEntries = filterEntriesByContext(
            state.entries,
            state.periodType,
            config,
            this.context,
            this.visibleTypes,
            this.cache
        )

        const dateEntryMap = new Map<number, BasesEntry>()
        for (const entry of filteredEntries) {
            const date = this.cache.extractDate(entry.file, config)
            if (date) {
                const normalized = getStartOfPeriod(date, state.periodType)
                dateEntryMap.set(normalized.getTime(), entry)
            }
        }
        return dateEntryMap
    }

    private renderCreateNextYearButton(state: ColumnState, config: PeriodicNoteConfig): void {
        const headerActionsEl = state.column.getHeaderActionsEl()
        headerActionsEl.empty()

        // Find the latest year from existing entries
        const currentYear = new Date().getFullYear()
        let latestYear = currentYear

        for (const entry of state.entries) {
            const date = this.cache.extractDate(entry.file, config)
            if (date) {
                const year = date.getFullYear()
                if (year > latestYear) {
                    latestYear = year
                }
            }
        }

        // Next year to create
        const nextYear = latestYear + 1
        const nextYearDate = new Date(nextYear, 0, 1)

        // Check if next year's note already exists
        const nextYearExists = state.entries.some((entry) => {
            const date = this.cache.extractDate(entry.file, config)
            return date && date.getFullYear() === nextYear
        })

        if (nextYearExists) {
            return
        }

        // Create the "+" button
        const createBtn = headerActionsEl.createEl('button', {
            cls: 'pr-column__create-btn clickable-icon',
            attr: { 'aria-label': `Create ${nextYear} note` }
        })
        setIcon(createBtn, 'plus')

        createBtn.addEventListener('click', (e) => {
            e.stopPropagation()
            createBtn.disabled = true
            createBtn.addClass('pr-column__create-btn--loading')

            void this.noteCreationService
                .createPeriodicNote(nextYearDate, config, 'yearly')
                .then((file) => {
                    // The view can be closed while the note is created
                    if (this.isUnloaded) return

                    if (file) {
                        const newEntry = { file } as BasesEntry
                        state.entries = [...state.entries, newEntry]
                        this.renderCreateNextYearButton(state, config)
                        this.updateVirtualSelector(state, config)
                        new Notice(`Created ${nextYear} note`)
                    } else {
                        createBtn.disabled = false
                        createBtn.removeClass('pr-column__create-btn--loading')
                    }
                })
        })
    }

    private selectPeriod(state: ColumnState, date: Date, entry: BasesEntry | null): void {
        state.selectedDate = date
        const exists = entry !== null

        // Invalidate context-dependent caches when selection changes
        this.cache.invalidateContextCaches()

        this.context.updateForPeriod(state.periodType, date, exists)

        // Update virtual selector's selection (much faster than DOM manipulation)
        if (state.virtualSelector) {
            state.virtualSelector.setSelection(date)
        }

        this.renderColumnContent(state, entry)
        this.cascadeDownward(state.periodType)
    }

    /**
     * Navigate to the previous period in a column.
     * Since items are sorted newest first, "previous" means going backwards in time,
     * which is the next item in the array (higher index).
     */
    private navigateToPreviousPeriod(state: ColumnState): void {
        if (!state.virtualSelector || !state.selectedDate) return

        const config = this.plugin.settings[state.periodType]
        const items = this.buildVirtualItems(state, config)
        if (items.length === 0) return

        // Find current selection index
        const currentIndex = items.findIndex(
            (item) => item.date.getTime() === state.selectedDate!.getTime()
        )

        if (currentIndex === -1) return

        // Previous in time = higher index (since sorted newest first)
        const prevIndex = currentIndex + 1
        if (prevIndex >= items.length) return // Already at oldest

        const prevItem = items[prevIndex]
        if (prevItem) {
            this.selectPeriod(state, prevItem.date, prevItem.entry)
            state.virtualSelector.scrollToIndex(prevIndex)
        }
    }

    /**
     * Navigate to the next period in a column.
     * Since items are sorted newest first, "next" means going forward in time,
     * which is the previous item in the array (lower index).
     */
    private navigateToNextPeriod(state: ColumnState): void {
        if (!state.virtualSelector || !state.selectedDate) return

        const config = this.plugin.settings[state.periodType]
        const items = this.buildVirtualItems(state, config)
        if (items.length === 0) return

        // Find current selection index
        const currentIndex = items.findIndex(
            (item) => item.date.getTime() === state.selectedDate!.getTime()
        )

        if (currentIndex === -1) return

        // Next in time = lower index (since sorted newest first)
        const nextIndex = currentIndex - 1
        if (nextIndex < 0) return // Already at newest

        const nextItem = items[nextIndex]
        if (nextItem) {
            this.selectPeriod(state, nextItem.date, nextItem.entry)
            state.virtualSelector.scrollToIndex(nextIndex)
        }
    }

    /**
     * Cascade updates downward to child columns.
     * Updates all child columns to reflect the new parent selection.
     */
    private cascadeDownward(periodType: PeriodType): void {
        const childTypes = getChildPeriodTypes(periodType).filter((ct) => this.columns.has(ct))

        for (const childType of childTypes) {
            const childState = this.columns.get(childType)
            if (!childState) continue

            // Clear selection state
            childState.selectedDate = null
            this.context.setExists(childType, false)

            // Clear virtual selector selection before updating items
            if (childState.virtualSelector) {
                childState.virtualSelector.setSelection(null)
            }

            // Update the virtual selector with new items for the new context
            const config = this.plugin.settings[childType]
            this.updateVirtualSelector(childState, config)

            // Clear content area (no selection: nothing is rendered)
            this.renderColumnContent(childState, null)
        }
    }

    /**
     * Render the content of a column: the card of the selected note, or the
     * create button when the selected period has no note.
     *
     * @param prebuiltItems - The items of this column, when the caller built
     * them already for the current selection context
     */
    private renderColumnContent(
        state: ColumnState,
        entry: BasesEntry | null,
        prebuiltItems?: VirtualPeriodItem[]
    ): void {
        const contentEl = state.column.getContentEl()
        state.selectedEntry = entry
        state.contentStale = false

        // Cleanup existing NoteCard if present
        if (state.noteCard) {
            state.noteCard.unload()
            state.noteCard = null
        }

        contentEl.empty()

        if (!state.selectedDate) return

        // No card, and so no editor, in a column that nobody sees: an editor
        // is a live CodeMirror view that runs the editor extensions of every
        // plugin. onColumnUnfolded() renders the content when the user opens
        // the column.
        if (state.column.isFolded()) {
            state.contentStale = true
            return
        }

        if (!entry) {
            this.renderCreateNoteUI(contentEl, state)
            return
        }

        // Create NoteCard with the same component used in periodic notes view
        // In review view: not foldable, always source mode, no mode toggle buttons
        // Use isDoneFile with the actual file reference for accurate status reading
        const isDone = this.plugin.isDoneFile(entry.file)

        // One list for both navigation buttons. Items are sorted newest first:
        // the previous period is the next index, the next period the index before.
        const selectedTime = state.selectedDate.getTime()
        const items =
            prebuiltItems ?? this.buildVirtualItems(state, this.plugin.settings[state.periodType])
        const index = items.findIndex((item) => item.date.getTime() === selectedTime)
        const hasPrev = index !== -1 && index < items.length - 1
        const hasNext = index > 0
        state.noteCard = new NoteCard(
            contentEl,
            this.app,
            entry.file,
            state.periodType,
            state.selectedDate,
            true, // Always expanded
            (file) => {
                void this.app.workspace.getLeaf('tab').openFile(file)
            },
            {
                foldable: false,
                forcedMode: 'source',
                hideModeToggle: true,
                collapseFrontmatter: this.plugin.settings.collapseFrontmatter,
                isDone,
                onToggleDone: () => {
                    if (state.selectedDate) {
                        // Pass the file reference for accurate done status reading
                        void this.plugin.toggleDone(
                            state.selectedDate,
                            state.periodType,
                            entry.file
                        )
                    }
                },
                onPrevious: hasPrev ? () => this.navigateToPreviousPeriod(state) : undefined,
                onNext: hasNext ? () => this.navigateToNextPeriod(state) : undefined
            }
        )
    }

    private renderCreateNoteUI(contentEl: HTMLElement, state: ColumnState): void {
        const config = this.plugin.settings[state.periodType]
        const createContainer = contentEl.createDiv({ cls: 'pr-create-note' })

        new CreateNoteButton(
            createContainer,
            state.selectedDate!,
            config,
            state.periodType,
            async (date) => {
                const file = await this.noteCreationService.createPeriodicNote(
                    date,
                    config,
                    state.periodType
                )
                // The view can be closed while the note is created: a card
                // made now would have no owner to unload it.
                if (file && this.isUnloaded) return true

                if (file) {
                    const newEntry = { file } as BasesEntry
                    state.entries = [...state.entries, newEntry]
                    this.updateVirtualSelector(state, config)
                    if (state.selectedDate) {
                        this.selectPeriod(state, state.selectedDate, newEntry)
                    }
                    return true
                }
                return false
            },
            'large'
        )
    }

    private autoSelectMostRecent(): void {
        // Process columns from parent to child: the selection of a parent
        // narrows the notes of its children. Nothing is rendered here.
        for (const periodType of [...PERIOD_TYPE_ORDER].reverse()) {
            const state = this.columns.get(periodType)
            if (!state) continue

            const config = this.plugin.settings[periodType]
            const dateEntryMap = this.getEntriesInContext(state, config)

            if (dateEntryMap.size === 0) continue

            // The current period when it has a note, the most recent note otherwise
            const currentPeriodTime = getStartOfPeriod(new Date(), periodType).getTime()
            const selectedTime = dateEntryMap.has(currentPeriodTime)
                ? currentPeriodTime
                : Math.max(...dateEntryMap.keys())

            state.selectedDate = new Date(selectedTime)
            state.selectedEntry = dateEntryMap.get(selectedTime) ?? null
            this.context.updateForPeriod(periodType, state.selectedDate, true)
        }

        this.renderColumns()
    }

    /**
     * Restore selection from a saved snapshot after data update.
     * This ensures user selections are preserved when new data is received.
     *
     * @param savedDay - The day that was selected in the Daily column, if any
     */
    private restoreSelection(snapshot: SelectionContextSnapshot, savedDay: Date | null): void {
        // Restore the context state
        this.context.restoreSnapshot(snapshot)

        // Process columns from parent to child to restore selections
        for (const periodType of [...PERIOD_TYPE_ORDER].reverse()) {
            const state = this.columns.get(periodType)
            if (!state) continue

            const config = this.plugin.settings[periodType]

            // Reconstruct the selected date from the snapshot
            const selectedDate =
                periodType === 'daily' ? savedDay : this.getDateFromSnapshot(periodType, snapshot)
            if (!selectedDate) continue

            // Find the entry for this date
            const entry = this.getEntriesInContext(state, config).get(selectedDate.getTime())

            state.selectedDate = selectedDate
            state.selectedEntry = entry ?? null
            // Update existence based on whether entry was found (it might be newly created)
            this.context.setExists(periodType, entry !== undefined)
        }

        this.renderColumns()
    }

    /**
     * Reconstruct a Date object from a snapshot for a given period type.
     */
    private getDateFromSnapshot(
        periodType: PeriodType,
        snapshot: SelectionContextSnapshot
    ): Date | null {
        switch (periodType) {
            case 'yearly':
                return new Date(snapshot.selectedYear, 0, 1)
            case 'quarterly':
                if (snapshot.selectedQuarter === null) return null
                return new Date(snapshot.selectedYear, (snapshot.selectedQuarter - 1) * 3, 1)
            case 'monthly':
                if (snapshot.selectedMonth === null) return null
                return new Date(snapshot.selectedYear, snapshot.selectedMonth, 1)
            case 'weekly': {
                if (snapshot.selectedWeek === null || snapshot.selectedWeekYear === null)
                    return null
                // Reconstruct week date from ISO week number
                const jan4 = new Date(snapshot.selectedWeekYear, 0, 4)
                const jan4Day = jan4.getDay() || 7
                const mondayOfWeek1 = new Date(jan4)
                mondayOfWeek1.setDate(jan4.getDate() - jan4Day + 1)
                const weekDate = new Date(mondayOfWeek1)
                weekDate.setDate(mondayOfWeek1.getDate() + (snapshot.selectedWeek - 1) * 7)
                return weekDate
            }
            case 'daily':
                // The context has no day: restoreSelection() gets it from the column
                return null
        }
    }

    private renderEmptyState(message: string): void {
        const emptyEl = this.columnsEl.createDiv({ cls: 'pr-empty-state' })
        const iconEl = emptyEl.createDiv({ cls: 'pr-empty-state__icon' })
        setIcon(iconEl, 'layout-grid')
        emptyEl.createDiv({ cls: 'pr-empty-state__text', text: message })
    }

    private cleanupColumns(): void {
        for (const state of this.columns.values()) {
            // Unload NoteCard if present
            if (state.noteCard) {
                state.noteCard.unload()
            }
            // Unload virtual selector
            if (state.virtualSelector) {
                this.removeChild(state.virtualSelector)
            }
            state.column.unload()
        }
        this.columns.clear()
    }

    override onunload(): void {
        // First: no update may render from here on (see onDataUpdated)
        this.isUnloaded = true
        this.debouncedDataUpdate.cancel()

        // Unregister as file provider
        this.plugin.setActiveFileProvider(null)
        this.unsubscribeFromSettings?.()
        this.unsubscribeFromDoneReviews?.()
        this.cleanupColumns()
    }
}
