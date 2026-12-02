import { afterEach, beforeEach, describe, expect, setSystemTime, test } from 'bun:test'
import type { BasesEntry, QueryController } from 'obsidian'
import type { JournalBasesPlugin } from '../../plugin'
import { createDefaultSettings, type PeriodType, type PluginSettings } from '../../types'
import { formatDateAsFilename } from '../../../utils/date-utils'
import {
    FakeElement,
    FakeMarkdownEditor,
    createFakeApp,
    createFakeFile,
    flushPromises,
    installFakeDom,
    type FakeAppHandle
} from '../../../test/mocks/editor'
import { PeriodicReviewView } from './periodic-review-view'
import { getColumnFoldedConfigKey } from './periodic-review.constants'

const ALL_TYPES: PeriodType[] = ['daily', 'weekly', 'monthly', 'quarterly', 'yearly']
const FOLDERS: Record<PeriodType, string> = {
    daily: 'd',
    weekly: 'w',
    monthly: 'm',
    quarterly: 'q',
    yearly: 'y'
}

/** The parts of a column that these specs read. */
interface ColumnProbe {
    column: { isFolded(): boolean; toggleFold(): void; getSelectorEl(): HTMLElement }
    selectedDate: Date | null
    noteCard: { getFile(): { path: string } } | null
    virtualSelector: { getItemCount(): number; getSelection(): Date | null }
}

/**
 * Issue #57: the first open of the Periodic Review view made an editor for
 * each column, the folded ones too, and built the period lists several times.
 */
describe('Periodic Review view: work on open and in folded columns', () => {
    let settings: PluginSettings
    let entries: BasesEntry[]
    let handle: FakeAppHandle
    let foldedKeys: Set<string>
    /** `show...` keys of the columns that the view options hide. */
    let hiddenKeys: Set<string>
    /** Calls to `isDoneFile` and `isDone`: one for each list item that is built, one for each card. */
    let doneReads: number
    let view: PeriodicReviewView

    function openView(folded: PeriodType[]): void {
        foldedKeys = new Set(folded.map(getColumnFoldedConfigKey))

        const fakePlugin = {
            settings,
            setActiveFileProvider: (): void => undefined,
            onSettingsChange: (): (() => void) => () => undefined,
            onDoneReviewsChange: (): (() => void) => () => undefined,
            isDoneFile: (): boolean => {
                doneReads++
                return false
            },
            isDone: (): boolean => {
                doneReads++
                return false
            }
        }
        const fakeController = {
            app: handle.app,
            config: {
                // `showDaily` ... `showYearly`: every column is in the view
                get: (key: string): boolean =>
                    key.startsWith('show') ? !hiddenKeys.has(key) : foldedKeys.has(key),
                set: (key: string, value: boolean): void => {
                    if (value) foldedKeys.add(key)
                    else foldedKeys.delete(key)
                }
            }
        }

        view = new PeriodicReviewView(
            fakeController as unknown as QueryController,
            new FakeElement().asHTMLElement(),
            fakePlugin as unknown as JournalBasesPlugin
        )
        ;(view as unknown as { data: { data: BasesEntry[] } }).data = { data: entries }
        view.load()
        view.onDataUpdated()
    }

    function column(periodType: PeriodType): ColumnProbe {
        const columns = (view as unknown as { columns: Map<PeriodType, ColumnProbe> }).columns
        return columns.get(periodType)!
    }

    /** Click the row of a period list, as the user does. Rows are newest first. */
    function clickRow(periodType: PeriodType, index: number): void {
        const selectorEl = column(periodType).column.getSelectorEl() as unknown as FakeElement
        const row = selectorEl.children[1]!.children[index]!
        row.children[0]!.emit('click')
    }

    /** Let the cards finish the note reads that are pending. */
    async function finishReads(): Promise<void> {
        handle.resolveReads('note content')
        await flushPromises()
    }

    beforeEach(() => {
        setSystemTime(new Date(2026, 11, 2, 12))
        installFakeDom()
        FakeMarkdownEditor.instances = []
        doneReads = 0
        hiddenKeys = new Set()
        handle = createFakeApp()

        settings = createDefaultSettings()
        for (const periodType of ALL_TYPES) {
            settings[periodType].enabled = true
            settings[periodType].folder = FOLDERS[periodType]
        }

        // One note for each period from 2025-01-01 to today
        const paths = new Set<string>()
        const today = new Date()
        for (let day = new Date(2025, 0, 1); day <= today; day.setDate(day.getDate() + 1)) {
            for (const periodType of ALL_TYPES) {
                const name = formatDateAsFilename(new Date(day), settings[periodType].format)
                paths.add(`${FOLDERS[periodType]}/${name}.md`)
            }
        }
        entries = [...paths].map(
            (path) => ({ file: createFakeFile(path) }) as unknown as BasesEntry
        )
    })

    afterEach(() => {
        view.unload()
        setSystemTime()
    })

    test('the first open makes no card in a folded column', async () => {
        openView(['weekly', 'monthly', 'quarterly', 'yearly'])

        expect(handle.pendingReadCount()).toBe(1)
        await finishReads()

        expect(FakeMarkdownEditor.instances.length).toBe(1)
        expect(column('daily').noteCard?.getFile().path).toBe('d/2026-12-02.md')
        for (const periodType of ['weekly', 'monthly', 'quarterly', 'yearly'] as PeriodType[]) {
            expect(column(periodType).column.isFolded()).toBe(true)
            expect(column(periodType).noteCard).toBeNull()
        }
    })

    test('a folded column keeps its selection and gets its card when it is opened', async () => {
        openView(['weekly', 'monthly', 'quarterly', 'yearly'])
        await finishReads()

        // The folded parents still narrow the Daily list to the selected week
        expect(column('daily').virtualSelector.getItemCount()).toBe(7)

        column('monthly').column.toggleFold()
        await finishReads()

        expect(column('monthly').noteCard?.getFile().path).toBe('m/2026-12.md')
        expect(column('monthly').virtualSelector.getItemCount()).toBe(3)
        expect(column('monthly').virtualSelector.getSelection()).toEqual(new Date(2026, 11, 1))
        expect(FakeMarkdownEditor.instances.length).toBe(2)
        expect(column('weekly').noteCard).toBeNull()
    })

    test('the first open builds the list of each open column one time', () => {
        openView([])

        let items = 0
        for (const periodType of ALL_TYPES) {
            items += column(periodType).virtualSelector.getItemCount()
        }

        // 7 days, 5 weeks of December, 3 months of Q4, 4 quarters, 6 years
        expect(items).toBe(25)
        expect(handle.pendingReadCount()).toBe(5)
        // Each item one time, plus the done state of the 5 cards
        expect(doneReads).toBe(items + 5)
    })

    test('the first open builds no list for a folded column', () => {
        openView(['weekly', 'monthly', 'quarterly', 'yearly'])

        // The 7 days of the Daily list, plus the done state of the Daily card
        expect(doneReads).toBe(7 + 1)
    })

    test('a data update reads no note for a folded column', async () => {
        openView(['weekly', 'monthly', 'quarterly', 'yearly'])
        await finishReads()

        view.onDataUpdated()

        // Only the open Daily card compares its content with the vault
        expect(handle.pendingReadCount()).toBe(1)
    })

    test('a column that the user folds keeps its editor, and refreshes it when opened again', async () => {
        openView([])
        await finishReads()
        expect(FakeMarkdownEditor.instances.length).toBe(5)

        column('weekly').column.toggleFold()
        view.onDataUpdated()
        expect(handle.pendingReadCount()).toBe(4)
        await finishReads()

        column('weekly').column.toggleFold()

        expect(handle.pendingReadCount()).toBe(1)
        expect(FakeMarkdownEditor.instances.length).toBe(5)
        expect(FakeMarkdownEditor.instances.every((editor) => editor.destroyCount === 0)).toBe(true)
    })

    test('getFiles() gives the selected daily note while the Daily column is folded', () => {
        openView(['daily'])

        expect(column('daily').noteCard).toBeNull()
        expect(view.getFiles().map((file) => file.path)).toEqual(['d/2026-12-02.md'])
    })

    test('a child that is folded while its parent changes has the new list and no card when opened', async () => {
        openView([])
        await finishReads()

        column('weekly').column.toggleFold()
        // Row 1 of Monthly: November 2026
        clickRow('monthly', 1)
        await finishReads()

        expect(column('monthly').noteCard?.getFile().path).toBe('m/2026-11.md')
        expect(column('weekly').noteCard).toBeNull()

        column('weekly').column.toggleFold()

        // No week is selected in the new month: no card, and no read
        expect(column('weekly').selectedDate).toBeNull()
        expect(column('weekly').noteCard).toBeNull()
        expect(handle.pendingReadCount()).toBe(0)
        // The 6 weeks that overlap November 2026
        expect(column('weekly').virtualSelector.getItemCount()).toBe(6)
    })

    test('a note that appears while its column is folded gets its card when the column is opened', async () => {
        // The monthly note of December does not exist yet
        const december = entries.find((entry) => entry.file.path === 'm/2026-12.md')!
        entries = entries.filter((entry) => entry !== december)
        openView([])
        await finishReads()
        clickRow('monthly', 0)
        await finishReads()
        expect(column('monthly').selectedDate).toEqual(new Date(2026, 11, 1))
        expect(column('monthly').noteCard).toBeNull()

        column('monthly').column.toggleFold()
        entries = [...entries, december]
        ;(view as unknown as { data: { data: BasesEntry[] } }).data = { data: entries }
        view.onDataUpdated()
        await finishReads()
        expect(column('monthly').noteCard).toBeNull()

        column('monthly').column.toggleFold()

        expect(column('monthly').noteCard?.getFile().path).toBe('m/2026-12.md')
    })

    test('a full rebuild makes no card in a folded column and keeps the selection', async () => {
        openView(['monthly', 'quarterly'])
        await finishReads()

        // The view options hide the Yearly column: the structure changes
        hiddenKeys.add('showYearly')
        view.onDataUpdated()

        expect(column('weekly').noteCard?.getFile().path).toBe('w/2026-W49.md')
        expect(column('monthly').noteCard).toBeNull()
        expect(column('quarterly').noteCard).toBeNull()
        expect(column('monthly').selectedDate).toEqual(new Date(2026, 11, 1))
        // Only the open columns read their note: Weekly and Daily
        expect(handle.pendingReadCount()).toBe(2)

        column('monthly').column.toggleFold()
        expect(column('monthly').noteCard?.getFile().path).toBe('m/2026-12.md')
    })

    test('a full rebuild keeps the selected day', async () => {
        openView([])
        await finishReads()
        // Row 5 of Daily: Tuesday, December 1 (not the day of today)
        clickRow('daily', 5)
        await finishReads()
        expect(column('daily').noteCard?.getFile().path).toBe('d/2026-12-01.md')

        // The view options hide the Yearly column: the structure changes
        hiddenKeys.add('showYearly')
        view.onDataUpdated()

        expect(column('daily').selectedDate).toEqual(new Date(2026, 11, 1))
        expect(column('daily').virtualSelector.getSelection()).toEqual(new Date(2026, 11, 1))
        expect(column('daily').noteCard?.getFile().path).toBe('d/2026-12-01.md')
    })

    test('a full rebuild selects no day in a Daily column that was not there before', async () => {
        hiddenKeys.add('showDaily')
        openView([])
        await finishReads()

        hiddenKeys.delete('showDaily')
        view.onDataUpdated()

        expect(column('daily').selectedDate).toBeNull()
        expect(column('daily').noteCard).toBeNull()
        expect(column('daily').virtualSelector.getItemCount()).toBe(7)
    })

    test('unload leaves no editor behind, in open and in folded columns', async () => {
        openView(['yearly'])
        await finishReads()
        column('weekly').column.toggleFold()
        expect(FakeMarkdownEditor.instances.length).toBe(4)

        view.unload()

        expect(FakeMarkdownEditor.instances.every((editor) => editor.destroyCount > 0)).toBe(true)
    })
})
