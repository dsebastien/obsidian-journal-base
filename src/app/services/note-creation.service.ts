import { App, TFile, Notice } from 'obsidian'
import type { PeriodicNoteConfig, PeriodType } from '../types'
import { PluginIntegrationService } from './plugin-integration.service'
import {
    findEarlierPeriodWithSameName,
    formatDate,
    formatDateAsFilename,
    getStartOfPeriod
} from '../../utils/date-utils'
import { getFilenameFormat } from '../../utils/periodic-note-utils'
import { log } from '../../utils/log'

export class NoteCreationService {
    private integrationService: PluginIntegrationService

    constructor(private app: App) {
        this.integrationService = new PluginIntegrationService(app)
    }

    /**
     * Create a periodic note for the given date
     * Uses Templater if configured, otherwise creates empty file
     *
     * Returns null, with a notice, when the name belongs to an earlier period: neither
     * the note of that period nor a new note would be the note of this one.
     */
    async createPeriodicNote(
        date: Date,
        config: PeriodicNoteConfig,
        periodType: PeriodType
    ): Promise<TFile | null> {
        const normalizedDate = getStartOfPeriod(date, periodType)
        // A format may itself contain '/' (e.g. GGGG/WW/YYYY-MM-DD), so this is a
        // folder-relative path, not just a name.
        const formattedPath = formatDate(normalizedDate, config.format)
        // No leading slash when there is no folder: Obsidian treats '/Note.md'
        // and 'Note.md' as different paths and only the latter exists.
        const folder = config.folder.replace(/\/+$/, '')
        const filePath = folder ? `${folder}/${formattedPath}.md` : `${formattedPath}.md`

        // Check if file already exists, and is not the note of an earlier period
        const ownerOfPath = findEarlierPeriodWithSameName(normalizedDate, config.format)
        const existingFile = ownerOfPath ? null : this.app.vault.getFileByPath(filePath)
        if (existingFile) {
            new Notice(`Note already exists: ${formattedPath}`)
            return existingFile
        }

        // The views read the file name alone: with the month in a folder, they would
        // show a new note in the earlier period.
        const ownerOfName =
            ownerOfPath ??
            findEarlierPeriodWithSameName(normalizedDate, getFilenameFormat(config.format))
        if (ownerOfName) {
            const name = formatDateAsFilename(normalizedDate, config.format)
            new Notice(
                `No note created: ${name} is the name of the note of ${formatDate(ownerOfName, 'D MMMM YYYY')}. The documentation explains it: "Weeks at the end of a year".`,
                10000
            )
            return null
        }

        // Ensure folder exists. Derived from the resolved path, not from
        // config.folder: the segments a format contributes have to exist too or
        // vault.create throws.
        const lastSlash = filePath.lastIndexOf('/')
        const folderPath = lastSlash === -1 ? '' : filePath.slice(0, lastSlash)

        try {
            // Rejects too: on Windows and macOS a folder can exist under a name that
            // differs only in case, which the lookup by path does not find.
            await this.ensureFolderExists(folderPath)

            // Create with template if configured
            if (config.template && this.integrationService.isTemplaterEnabled()) {
                // Templater joins the folder and filename it is given. folderPath already
                // holds the subfolders the format contributed, so hand it the base name
                // only -- passing the whole formatted path duplicates that hierarchy.
                const lastSlashInFormattedPath = formattedPath.lastIndexOf('/')
                const baseFilename =
                    lastSlashInFormattedPath === -1
                        ? formattedPath
                        : formattedPath.slice(lastSlashInFormattedPath + 1)

                const file = await this.integrationService.createFileFromTemplate(
                    config.template,
                    folderPath,
                    baseFilename
                )
                if (file) {
                    new Notice(`Created: ${formattedPath}`)
                    return file
                }
                // Fall through to create empty file if template fails
            }

            // Create empty file (fallback or no template configured)
            const file = await this.app.vault.create(filePath, '')
            new Notice(`Created: ${formattedPath}`)
            return file
        } catch (error) {
            log('Failed to create periodic note:', 'error', error)
            const reason = error instanceof Error && error.message ? `. ${error.message}` : ''
            new Notice(`Failed to create note: ${formattedPath}${reason}`, 5000)
            return null
        }
    }

    /**
     * Ensure a folder path exists, creating nested folders if needed
     */
    private async ensureFolderExists(path: string): Promise<void> {
        if (!path) return

        const folder = this.app.vault.getFolderByPath(path)
        if (folder) return

        // Create nested folders if needed
        const parts = path.split('/')
        let currentPath = ''

        for (const part of parts) {
            if (!part) continue
            currentPath = currentPath ? `${currentPath}/${part}` : part
            const existing = this.app.vault.getFolderByPath(currentPath)
            if (!existing) {
                await this.app.vault.createFolder(currentPath)
            }
        }
    }

    /**
     * Open a periodic note in the workspace
     */
    async openPeriodicNote(file: TFile, newLeaf: boolean = false): Promise<void> {
        const leaf = newLeaf ? this.app.workspace.getLeaf('tab') : this.app.workspace.getLeaf()
        await leaf.openFile(file)
    }

    /**
     * Create and open a periodic note
     */
    async createAndOpenPeriodicNote(
        date: Date,
        config: PeriodicNoteConfig,
        periodType: PeriodType,
        newLeaf: boolean = false
    ): Promise<TFile | null> {
        const file = await this.createPeriodicNote(date, config, periodType)
        if (file) {
            await this.openPeriodicNote(file, newLeaf)
        }
        return file
    }
}
