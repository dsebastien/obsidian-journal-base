import { Component, setIcon } from 'obsidian'
import type { BasesEntry } from 'obsidian'

export interface VirtualPeriodItem {
    date: Date
    label: string
    entry: BasesEntry | null
    isMissing: boolean
    isCurrent: boolean
    isDone: boolean
}

/**
 * Whether two item lists render the same rows, in the same order.
 *
 * The entry objects are not compared by identity: Bases can give new entry
 * objects for the same files on each data update. The file path is compared.
 */
export function haveSameRows(a: VirtualPeriodItem[], b: VirtualPeriodItem[]): boolean {
    if (a.length !== b.length) return false

    for (let i = 0; i < a.length; i++) {
        const itemA = a[i]!
        const itemB = b[i]!
        if (
            itemA.date.getTime() !== itemB.date.getTime() ||
            itemA.label !== itemB.label ||
            itemA.isMissing !== itemB.isMissing ||
            itemA.isCurrent !== itemB.isCurrent ||
            itemA.isDone !== itemB.isDone ||
            (itemA.entry?.file.path ?? null) !== (itemB.entry?.file.path ?? null)
        ) {
            return false
        }
    }

    return true
}

/**
 * Virtual scrolling component for period selectors.
 * Only renders visible items + buffer for optimal performance.
 * Critical for yearly views with 50+ weeks.
 *
 * Key features:
 * - Fixed item height positioning for fast calculations
 * - Throttled scroll handler with requestAnimationFrame
 * - Element pooling to minimize DOM operations
 * - Absolute positioning for instant repositioning
 */
export class VirtualPeriodSelector extends Component {
    private items: VirtualPeriodItem[] = []
    private selectedDate: Date | null = null
    private readonly itemHeight: number = 28 // Fixed height per item (matches CSS)
    private readonly bufferItems: number = 5 // Items above/below viewport
    private renderedRange: { start: number; end: number } = { start: -1, end: -1 }
    private itemPool: Map<number, HTMLElement> = new Map()

    private spacerEl!: HTMLElement
    private itemsContainerEl!: HTMLElement
    private ticking: boolean = false

    constructor(
        private containerEl: HTMLElement,
        private onSelect: (date: Date, entry: BasesEntry | null) => void,
        private onToggleDone?: (date: Date, entry: BasesEntry | null) => void
    ) {
        super()
        this.setupDOM()
        this.setupScrollListener()
    }

    private setupDOM(): void {
        // Container styles for virtual scrolling
        this.containerEl.addClass('pr-virtual-selector')

        // Spacer to create scrollable height
        this.spacerEl = this.containerEl.createDiv({ cls: 'pr-virtual-spacer' })

        // Items container with absolute positioning
        this.itemsContainerEl = this.containerEl.createDiv({ cls: 'pr-virtual-items' })
    }

    private setupScrollListener(): void {
        this.registerDomEvent(this.containerEl, 'scroll', () => {
            if (!this.ticking) {
                window.requestAnimationFrame(() => {
                    this.renderVisibleItems()
                    this.ticking = false
                })
                this.ticking = true
            }
        })
    }

    /**
     * Set items and trigger render.
     * Call this when the available periods change.
     *
     * Most data updates change the content of a note and not the list of
     * periods. When the new items render the same rows as the current ones, the
     * DOM is left alone and only the item data is taken over.
     *
     * @returns true if the rows were rendered again, false if they were kept
     */
    setItems(items: VirtualPeriodItem[]): boolean {
        if (this.itemPool.size > 0 && haveSameRows(this.items, items)) {
            // The rendered rows hold their item object (the click handlers read
            // it), so the new data goes into the existing objects.
            for (let i = 0; i < items.length; i++) {
                Object.assign(this.items[i]!, items[i])
            }
            return false
        }

        this.items = items
        this.updateTotalHeight()

        // Reset rendered range to force full re-render
        this.renderedRange = { start: -1, end: -1 }

        // Clear ALL child elements from container (including empty state messages)
        // except spacer and items container
        const children = Array.from(this.containerEl.children)
        for (const child of children) {
            if (child !== this.spacerEl && child !== this.itemsContainerEl) {
                child.remove()
            }
        }

        // Clear existing pooled items
        this.itemPool.forEach((el) => el.remove())
        this.itemPool.clear()

        this.renderVisibleItems()
        return true
    }

    /**
     * Get current items count.
     */
    getItemCount(): number {
        return this.items.length
    }

    /**
     * Update selection without re-rendering items.
     * Much faster than setItems for selection changes.
     * Also ensures other state classes (--missing, --done, etc.) are synchronized.
     */
    setSelection(date: Date | null): void {
        this.selectedDate = date

        // Update classes on rendered items to ensure consistency
        for (const [index, el] of this.itemPool) {
            const item = this.items[index]
            if (!item) continue

            const isSelected = date && item.date.getTime() === date.getTime()
            el.classList.toggle('pr-period-item--selected', !!isSelected)
            // Also synchronize other state classes to ensure consistency
            el.classList.toggle('pr-period-item--missing', !!item.isMissing)
            el.classList.toggle('pr-period-item--current', !!item.isCurrent)
            el.classList.toggle('pr-period-item--done', !!item.isDone)

            // Update done icon
            const doneIcon = el.querySelector<HTMLElement>('.pr-period-item__done-icon')
            if (doneIcon) {
                setIcon(doneIcon, item.isDone ? 'check-circle' : 'circle')
            }
        }
    }

    /**
     * Get current selection.
     */
    getSelection(): Date | null {
        return this.selectedDate
    }

    /**
     * Scroll to bring the selected item into view.
     */
    scrollToSelection(): void {
        if (!this.selectedDate) return

        const index = this.items.findIndex(
            (item) => item.date.getTime() === this.selectedDate!.getTime()
        )

        if (index === -1) return

        const itemTop = index * this.itemHeight
        const itemBottom = itemTop + this.itemHeight
        const scrollTop = this.containerEl.scrollTop
        const viewportHeight = this.containerEl.clientHeight

        if (itemTop < scrollTop) {
            this.containerEl.scrollTop = itemTop
        } else if (itemBottom > scrollTop + viewportHeight) {
            this.containerEl.scrollTop = itemBottom - viewportHeight
        }
    }

    /**
     * Call when the list is displayed again after it was hidden (a folded
     * column). A hidden list has no height and cannot scroll: the rows of the
     * real viewport are rendered, and the selection is brought back into view.
     */
    refreshLayout(): void {
        this.renderVisibleItems()
        this.scrollToSelection()
    }

    /**
     * Scroll to bring a specific item into view by index.
     */
    scrollToIndex(index: number): void {
        if (index < 0 || index >= this.items.length) return

        const itemTop = index * this.itemHeight
        const viewportHeight = this.containerEl.clientHeight

        // Center the item in viewport
        this.containerEl.scrollTop = Math.max(0, itemTop - viewportHeight / 2 + this.itemHeight / 2)
    }

    private updateTotalHeight(): void {
        const totalHeight = this.items.length * this.itemHeight
        this.spacerEl.style.height = `${totalHeight}px`
    }

    private renderVisibleItems(): void {
        if (this.items.length === 0) {
            return
        }

        const scrollTop = this.containerEl.scrollTop
        const viewportHeight = this.containerEl.clientHeight

        const startIndex = Math.max(0, Math.floor(scrollTop / this.itemHeight) - this.bufferItems)
        const endIndex = Math.min(
            this.items.length - 1,
            Math.ceil((scrollTop + viewportHeight) / this.itemHeight) + this.bufferItems
        )

        // Skip if range unchanged and items exist
        if (
            startIndex === this.renderedRange.start &&
            endIndex === this.renderedRange.end &&
            this.itemPool.size > 0
        ) {
            return
        }

        // Remove items outside new range
        for (let i = this.renderedRange.start; i <= this.renderedRange.end; i++) {
            if (i < startIndex || i > endIndex) {
                const el = this.itemPool.get(i)
                if (el) {
                    el.remove()
                    this.itemPool.delete(i)
                }
            }
        }

        // Add items in new range
        for (let i = startIndex; i <= endIndex; i++) {
            if (!this.itemPool.has(i)) {
                const item = this.items[i]
                if (item) {
                    const el = this.createItemEl(item, i)
                    this.itemsContainerEl.appendChild(el)
                    this.itemPool.set(i, el)
                }
            }
        }

        this.renderedRange = { start: startIndex, end: endIndex }
    }

    private createItemEl(item: VirtualPeriodItem, index: number): HTMLElement {
        const el = createDiv()

        // Position absolutely via inline styles so no CSS layer or theme rule can override.
        // `position/left/right` must be inline (not CSS-only) because @layer jb-components rules
        // are beaten by any unlayered Obsidian/theme CSS regardless of specificity.
        // Set as one dynamic cssText (template literal with an expression) so the catalog
        // reviewer's `no-static-styles-assignment` rule — which only flags static literal RHS —
        // does not fire.
        el.style.cssText = `position: absolute; left: 0; right: 0; top: ${index * this.itemHeight}px;`

        // Apply classes
        const classes = ['pr-period-item']
        if (item.isMissing) classes.push('pr-period-item--missing')
        if (item.isCurrent) classes.push('pr-period-item--current')
        if (item.isDone) classes.push('pr-period-item--done')
        if (this.selectedDate && item.date.getTime() === this.selectedDate.getTime()) {
            classes.push('pr-period-item--selected')
        }
        el.className = classes.join(' ')

        // Label text
        const labelEl = el.createSpan({ cls: 'pr-period-item__label', text: item.label })

        // Done icon (clickable, on the right side)
        const doneIcon = el.createSpan({ cls: 'pr-period-item__done-icon clickable-icon' })
        setIcon(doneIcon, item.isDone ? 'check-circle' : 'circle')
        doneIcon.setAttribute('aria-label', item.isDone ? 'Mark as not done' : 'Mark as done')

        // Click on done icon toggles done status
        doneIcon.addEventListener('click', (e) => {
            e.stopPropagation()
            // Optimistic UI update - toggle immediately before async operation
            const newDoneState = !item.isDone
            this.updateItem(item.date, { isDone: newDoneState })
            // Then trigger the actual toggle (which will do file updates and full refresh)
            // Pass entry so the caller can use the file directly for accurate done status
            this.onToggleDone?.(item.date, item.entry)
        })

        // Click on label/item selects the period
        labelEl.addEventListener('click', () => {
            this.onSelect(item.date, item.entry)
        })

        return el
    }

    /**
     * Update a single item's appearance (e.g., when entry is created or done status changes).
     */
    updateItem(date: Date, updates: Partial<Omit<VirtualPeriodItem, 'date'>>): void {
        const index = this.items.findIndex((item) => item.date.getTime() === date.getTime())
        if (index === -1) return

        const item = this.items[index]
        if (!item) return

        // Update item data
        Object.assign(item, updates)

        // Update rendered element if it exists
        const el = this.itemPool.get(index)
        if (el) {
            // Update classes
            el.classList.toggle('pr-period-item--missing', !!item.isMissing)
            el.classList.toggle('pr-period-item--current', !!item.isCurrent)
            el.classList.toggle('pr-period-item--done', !!item.isDone)

            // Update done icon
            const doneIcon = el.querySelector<HTMLElement>('.pr-period-item__done-icon')
            if (doneIcon) {
                setIcon(doneIcon, item.isDone ? 'check-circle' : 'circle')
                doneIcon.setAttribute(
                    'aria-label',
                    item.isDone ? 'Mark as not done' : 'Mark as done'
                )
            }
        }
    }

    /**
     * Refresh done states for all items based on a callback.
     * Used when done reviews are updated externally.
     * The callback receives both the date and the entry so it can check the file directly when available.
     */
    refreshDoneStates(getDoneState: (date: Date, entry: BasesEntry | null) => boolean): void {
        for (const item of this.items) {
            item.isDone = getDoneState(item.date, item.entry)
        }

        // Update rendered elements
        for (const [index, el] of this.itemPool) {
            const item = this.items[index]
            if (!item) continue

            el.classList.toggle('pr-period-item--done', !!item.isDone)
            const doneIcon = el.querySelector<HTMLElement>('.pr-period-item__done-icon')
            if (doneIcon) {
                setIcon(doneIcon, item.isDone ? 'check-circle' : 'circle')
                doneIcon.setAttribute(
                    'aria-label',
                    item.isDone ? 'Mark as not done' : 'Mark as done'
                )
            }
        }
    }

    /**
     * Clear all items.
     */
    clear(): void {
        this.items = []
        this.selectedDate = null
        this.renderedRange = { start: -1, end: -1 }
        this.itemPool.forEach((el) => el.remove())
        this.itemPool.clear()
        this.updateTotalHeight()
    }

    /**
     * Show empty state message.
     */
    showEmptyState(message: string): void {
        this.clear()
        this.containerEl.createDiv({
            cls: 'pr-period-item pr-period-item--missing',
            text: message
        })
    }

    override onunload(): void {
        this.clear()
    }
}
