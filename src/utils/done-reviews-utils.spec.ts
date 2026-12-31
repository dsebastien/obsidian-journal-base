import { describe, expect, test } from 'bun:test'
import { TFile, type App } from 'obsidian'
import { createDefaultSettings, type PluginSettings } from '../app/types'
import { isPeriodDone, markPeriodWithCascade } from './done-reviews-utils'

function mockFile(path: string): TFile {
    const file = new TFile()
    file.path = path
    file.basename = path.split('/').pop()?.replace(/\.md$/, '') ?? ''
    return file
}

function weeklySettings(format: string): PluginSettings {
    const settings = createDefaultSettings()
    settings.weekly = { enabled: true, folder: 'Weekly', format, template: '' }
    return settings
}

/** A vault where every note is done, that records which notes are written. */
function mockApp(paths: string[]): { app: App; written: string[] } {
    const files = paths.map(mockFile)
    const written: string[] = []
    const app = Object.assign({} as App, {
        vault: {
            getMarkdownFiles: () => files,
            getAbstractFileByPath: (path: string) => files.find((f) => f.path === path) ?? null
        },
        metadataCache: {
            getFileCache: () => ({
                frontmatter: { [createDefaultSettings().donePropertyName]: true }
            })
        },
        fileManager: {
            processFrontMatter: (file: TFile) => {
                written.push(file.path)
                return Promise.resolve()
            }
        }
    })
    return { app, written }
}

// Issue #80
describe('done state of weekly notes named by a calendar year and the locale week', () => {
    const settings = weeklySettings('YYYY-[W]ww')

    test('marks the note of the week, not of the week before', async () => {
        const { app, written } = mockApp(['Weekly/2027-W01.md', 'Weekly/2027-W02.md'])
        await markPeriodWithCascade(app, new Date(2027, 0, 4), 'weekly', settings, true)
        expect(written).toEqual(['Weekly/2027-W02.md'])
    })

    test('reads the week as the ISO week when a folder holds the week year', async () => {
        const { app, written } = mockApp(['Weekly/2027/2027-W01.md', 'Weekly/2027/2027-W02.md'])
        const isoSettings = weeklySettings('gggg/YYYY-[W]ww')
        await markPeriodWithCascade(app, new Date(2027, 0, 4), 'weekly', isoSettings, true)
        expect(written).toEqual(['Weekly/2027/2027-W01.md'])
    })

    test('the last week of 2029 does not take the state of the first', () => {
        const { app } = mockApp(['Weekly/2029-W01.md'])
        expect(isPeriodDone(app, new Date(2029, 0, 1), 'weekly', settings)).toBe(true)
        expect(isPeriodDone(app, new Date(2029, 11, 31), 'weekly', settings)).toBe(false)
    })
})
