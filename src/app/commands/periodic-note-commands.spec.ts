import { afterEach, beforeAll, describe, expect, mock, setSystemTime, test } from 'bun:test'
import * as obsidian from 'obsidian'
import { TFile } from 'obsidian'
import type { JournalBasesPlugin } from '../plugin'
import type { PeriodicNoteConfig } from '../types'
import { createDefaultSettings } from '../types'
import {
    PERIOD_PHRASES,
    registerPeriodicNoteCommands,
    resolvePeriodNotePath,
    resolveTargetDate
} from './periodic-note-commands'

const notices: string[] = []

beforeAll(async () => {
    await mock.module('obsidian', () => ({
        ...obsidian,
        Notice: class {
            constructor(message: string) {
                notices.push(message)
            }
        }
    }))
})

describe('periodic-note-commands', () => {
    describe('resolveTargetDate', () => {
        test('daily current is the start of the given day', () => {
            const now = new Date(2026, 5, 20, 13, 45)
            expect(resolveTargetDate('daily', 'current', now)).toEqual(new Date(2026, 5, 20))
        })

        test('daily previous is yesterday', () => {
            const now = new Date(2026, 5, 20, 13, 45)
            expect(resolveTargetDate('daily', 'previous', now)).toEqual(new Date(2026, 5, 19))
        })

        test('daily next is tomorrow', () => {
            const now = new Date(2026, 5, 20, 13, 45)
            expect(resolveTargetDate('daily', 'next', now)).toEqual(new Date(2026, 5, 21))
        })

        test('weekly current normalizes to Monday', () => {
            // 2026-06-20 is a Saturday; ISO week starts Monday 2026-06-15
            const now = new Date(2026, 5, 20)
            expect(resolveTargetDate('weekly', 'current', now)).toEqual(new Date(2026, 5, 15))
        })

        test('weekly previous is the prior Monday', () => {
            const now = new Date(2026, 5, 20)
            expect(resolveTargetDate('weekly', 'previous', now)).toEqual(new Date(2026, 5, 8))
        })

        test('monthly current is the first of the month', () => {
            const now = new Date(2026, 5, 20)
            expect(resolveTargetDate('monthly', 'current', now)).toEqual(new Date(2026, 5, 1))
        })

        test('yearly next is the first of next year', () => {
            const now = new Date(2026, 5, 20)
            expect(resolveTargetDate('yearly', 'next', now)).toEqual(new Date(2027, 0, 1))
        })
    })

    describe('resolvePeriodNotePath', () => {
        const config: PeriodicNoteConfig = {
            enabled: true,
            folder: 'Journal/Daily',
            format: 'YYYY-MM-DD',
            template: ''
        }

        test('joins folder, formatted filename and .md extension', () => {
            const date = new Date(2026, 5, 20)
            expect(resolvePeriodNotePath(config, date, 'daily')).toBe('Journal/Daily/2026-06-20.md')
        })

        test('normalizes the date to the start of the period before formatting', () => {
            // A mid-month date for a monthly note must resolve to the month's first day
            const monthlyConfig: PeriodicNoteConfig = { ...config, format: 'YYYY-MM' }
            const date = new Date(2026, 5, 20)
            expect(resolvePeriodNotePath(monthlyConfig, date, 'monthly')).toBe(
                'Journal/Daily/2026-06.md'
            )
        })

        test('formats a single-letter token next to literal text', () => {
            // Issue #69: this threw, so the command did nothing
            const weeklyConfig: PeriodicNoteConfig = { ...config, format: 'GGGG-[W]W' }
            expect(resolvePeriodNotePath(weeklyConfig, new Date(2026, 0, 7), 'weekly')).toBe(
                'Journal/Daily/2026-W2.md'
            )
        })

        test('omits the leading slash when folder is empty', () => {
            const rootConfig: PeriodicNoteConfig = { ...config, folder: '' }
            const date = new Date(2026, 5, 20)
            expect(resolvePeriodNotePath(rootConfig, date, 'daily')).toBe('2026-06-20.md')
        })
    })

    describe('PERIOD_PHRASES', () => {
        test('command names built from phrases never contain the plugin name', () => {
            for (const phrases of Object.values(PERIOD_PHRASES)) {
                for (const phrase of Object.values(phrases)) {
                    const name = `Open ${phrase} note`
                    expect(name.toLowerCase()).not.toContain('journal bases')
                }
            }
        })
    })

    // Issue #80: with `YYYY-[W]ww`, the last week of 2029 has the name of the first
    describe('a week with the name of an earlier week', () => {
        function setUp(now: Date, format = 'YYYY-[W]ww', path = 'Weekly/2029-W01.md') {
            setSystemTime(now)
            notices.length = 0
            const file = new TFile()
            file.path = path
            const openFile = mock(async () => {})
            const create = mock(() => Promise.resolve(new TFile()))
            const toggleDone = mock(async () => {})
            const settings = createDefaultSettings()
            settings.weekly = {
                enabled: true,
                folder: 'Weekly',
                format,
                template: ''
            }
            const commands = new Map<string, () => unknown>()
            const plugin = Object.assign({} as JournalBasesPlugin, {
                settings,
                toggleDone,
                app: {
                    vault: {
                        getFileByPath: (path: string) => (path === file.path ? file : null),
                        getFolderByPath: () => ({}),
                        create
                    },
                    workspace: { getLeaf: () => ({ openFile }) },
                    plugins: { enabledPlugins: new Set<string>() }
                },
                addCommand: (command: {
                    id: string
                    checkCallback: (checking: boolean) => boolean
                }) => commands.set(command.id, () => command.checkCallback(false))
            })
            registerPeriodicNoteCommands(plugin)
            const run = async (id: string): Promise<void> => {
                commands.get(id)?.()
                await new Promise((resolve) => setImmediate(resolve))
            }
            return { settings, file, openFile, create, toggleDone, run }
        }

        afterEach(() => {
            setSystemTime()
        })

        test('no command opens, marks or creates the note of the earlier week', async () => {
            const { openFile, create, toggleDone, run } = setUp(new Date(2030, 0, 2, 9))

            await run('open-current-weekly')
            await run('toggle-done-current-weekly')
            expect(openFile).not.toHaveBeenCalled()
            expect(toggleDone).not.toHaveBeenCalled()
            expect(create).not.toHaveBeenCalled()
            expect(notices).toHaveLength(2)
            expect(notices[0]).toStartWith('No note created: 2029-W01 is the name')
            expect(notices[1]).toBe('No weekly note for the current period')
        })

        test('the command for all periods does not say that every note exists', async () => {
            const { create, run } = setUp(new Date(2030, 0, 2, 9))

            await run('create-all-current-notes')
            expect(create).not.toHaveBeenCalled()
            expect(notices).toHaveLength(1)
            expect(notices[0]).toStartWith('No note created: 2029-W01 is the name')
        })

        test('the command for all periods still counts the notes that it made', async () => {
            const { settings, create, run } = setUp(new Date(2030, 0, 2, 9))
            settings.yearly = { enabled: true, folder: 'Yearly', format: 'YYYY', template: '' }

            await run('create-all-current-notes')
            expect(create).toHaveBeenCalledTimes(1)
            expect(create).toHaveBeenCalledWith('Yearly/2030.md', '')
            expect(notices).toHaveLength(3)
            expect(notices[2]).toBe('Created 1 note for the current period')
        })

        test('a note at a path of its own is opened', async () => {
            const { file, openFile, run } = setUp(
                new Date(2030, 0, 2, 9),
                'YYYY/MM/YYYY-[W]ww',
                'Weekly/2029/12/2029-W01.md'
            )

            await run('open-current-weekly')
            expect(openFile).toHaveBeenCalledWith(file)
        })

        test('the commands work in the week that owns the name', async () => {
            const { file, openFile, toggleDone, run } = setUp(new Date(2029, 0, 3, 9))

            await run('open-current-weekly')
            await run('toggle-done-current-weekly')

            expect(openFile).toHaveBeenCalledWith(file)
            expect(toggleDone).toHaveBeenCalledWith(new Date(2029, 0, 1), 'weekly', file)
        })
    })
})
