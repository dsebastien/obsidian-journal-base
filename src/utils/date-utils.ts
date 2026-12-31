import {
    parse,
    format,
    isValid,
    addDays,
    addWeeks,
    addMonths,
    addQuarters,
    addYears,
    isBefore,
    isEqual,
    startOfDay,
    startOfWeek,
    startOfMonth,
    startOfQuarter,
    startOfYear,
    endOfDay,
    endOfWeek,
    endOfMonth,
    endOfQuarter,
    endOfYear,
    getQuarter as dateFnsGetQuarter,
    getISOWeek as dateFnsGetISOWeek,
    getISOWeekYear as dateFnsGetISOWeekYear,
    getYear as dateFnsGetYear,
    getMonth as dateFnsGetMonth
} from 'date-fns'
import type { PeriodType } from '../app/types'

/**
 * Parse a date string using a format pattern
 * Note: date-fns uses different format tokens than moment.js
 * Common conversions:
 *   moment.js → date-fns
 *   YYYY → yyyy
 *   MM → MM
 *   DD → dd
 *   gggg → RRRR (ISO week year)
 *   ww → II (ISO week) next to a week year, else ww (locale week)
 *   [Q] → 'Q' (literal Q)
 *   Q → Q (quarter)
 */
export function parseDateFromFormat(filename: string, formatStr: string): Date | null {
    // Convert moment.js format to date-fns format
    const dateFnsFormat = convertMomentToDateFns(formatStr)

    try {
        const parsed = parse(filename, dateFnsFormat, new Date())
        // `26-W5` for `gg-[W]w`: date-fns reads the week year as the year 26. The
        // tolerant parser reads it as 2026.
        if (isValid(parsed) && parsed.getFullYear() >= 1000) {
            return parsed
        }
    } catch {
        // date-fns parse throws (a RangeError) for token combinations it considers
        // contradictory even though moment.js accepts them — most notably a format
        // that carries redundant tokens for the same unit, e.g. month-number plus
        // month-name (`YYYY-MM-MMMM`). Fall through to the tolerant parser below.
    }

    // Tolerant fallback: extract the determinant date components directly from the
    // filename via a regex derived from the moment format. This sidesteps date-fns's
    // strict token-combination rules and only ever runs when the direct parse failed,
    // so it cannot regress the happy path. See issue #42.
    return parseDateFromFormatTolerant(filename, formatStr)
}

/**
 * Lowercased month name (full and abbreviated) → 0-based month index.
 * Built from date-fns so it follows the same locale as formatting.
 */
const MONTH_NAME_TO_INDEX: Map<string, number> = (() => {
    const map = new Map<string, number>()
    for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
        const date = new Date(2000, monthIndex, 1)
        map.set(format(date, 'MMMM').toLowerCase(), monthIndex)
        map.set(format(date, 'MMM').toLowerCase(), monthIndex)
    }
    return map
})()

/**
 * Determinant date components extracted from a filename.
 * Only the fields needed to identify a periodic note's date are captured;
 * decorative tokens (weekday names, redundant month names) are ignored once a
 * more precise token has supplied the same unit.
 */
interface DateComponents {
    year?: number
    weekYear?: number
    monthIndex?: number
    day?: number
    week?: number
    localeWeek?: number
    quarter?: number
    dayOfYear?: number
    isoWeekday?: number
    localeWeekday?: number
}

/**
 * Everything in a format that is text and not a token. The formatter and the
 * tolerant parser share this pattern, so that they read a format the same way.
 *
 * - `[text]`. As in moment, the text ends at the last `]` before the next `[`,
 *   it can be empty, and a `[` without an end is an ordinary character.
 * - `'text'`. moment has no such syntax, date-fns does. `gggg-'W'ww` worked here
 *   before, and notes made with it must stay recognised. The text cannot hold a
 *   `/` or a `[`: each part of a path is read as it is read alone.
 *   Between two brackets (`[a]'b'[c]`) the quotes are part of the text.
 * - `'` on its own, an ordinary character in moment (`MMM 'YY`).
 * - `_`: a word character for `\b`, so it would hide the token next to it.
 */
const LITERAL_TEXT = `\\[[^[]*\\](?:'(?:''|[^'[/])*'(?=\\[))?|''|'(?:''|[^'[/])+'|'|_`
const LITERAL_TEXT_ANYWHERE = new RegExp(LITERAL_TEXT, 'g')
const LITERAL_TEXT_AT_START = new RegExp(`^(?:${LITERAL_TEXT})`)

/** The text that a match of `LITERAL_TEXT` stands for. */
function readLiteralText(match: string): string {
    return match.startsWith('[')
        ? match.replace(/^\[([^[]*)\]/, '$1')
        : match.replace(/^'(.+)'$/, '$1').replace(/''/g, "'")
}

const ESCAPE_REGEX_CHARS = /[.*+?^${}()|[\]\\]/g
function escapeRegex(text: string): string {
    return text.replace(ESCAPE_REGEX_CHARS, '\\$&')
}

const NAME_PATTERN = "[A-Za-z\\u00C0-\\u024F'.]+"
const ORDINAL_PATTERN = '\\d{1,3}(?:st|nd|rd|th)'

/**
 * Moment tokens we recognise, longest-first so a longer token is matched before
 * its own prefix (e.g. `MMMM` before `MM` before `M`). `capture` names the
 * `DateComponents` field the captured digits feed; `null` means the token is
 * decorative and consumed but discarded (weekday names, timestamps).
 *
 * `E`, `e`, `X`, `x`, `A` and `Z` also accept the letter itself: a format such as
 * `Project X YYYY` (text without brackets) is recognised that way.
 */
const TOKEN_TABLE: ReadonlyArray<{
    token: string
    pattern: string
    capture: keyof DateComponents | 'monthName' | null
}> = [
    { token: 'YYYY', pattern: '\\d{4}', capture: 'year' },
    { token: 'YY', pattern: '\\d{2}', capture: 'year' },
    { token: 'gggg', pattern: '\\d{4}', capture: 'weekYear' },
    { token: 'GGGG', pattern: '\\d{4}', capture: 'weekYear' },
    { token: 'gg', pattern: '\\d{2}', capture: 'weekYear' },
    { token: 'GG', pattern: '\\d{2}', capture: 'weekYear' },
    { token: 'MMMM', pattern: NAME_PATTERN, capture: 'monthName' },
    { token: 'MMM', pattern: NAME_PATTERN, capture: 'monthName' },
    { token: 'MM', pattern: '\\d{2}', capture: 'monthIndex' },
    { token: 'DDDD', pattern: '\\d{1,3}', capture: 'dayOfYear' },
    { token: 'DDDo', pattern: ORDINAL_PATTERN, capture: 'dayOfYear' },
    { token: 'DDD', pattern: '\\d{1,3}', capture: 'dayOfYear' },
    { token: 'DD', pattern: '\\d{2}', capture: 'day' },
    { token: 'dddd', pattern: NAME_PATTERN, capture: null },
    { token: 'ddd', pattern: NAME_PATTERN, capture: null },
    { token: 'dd', pattern: NAME_PATTERN, capture: null },
    { token: 'WW', pattern: '\\d{2}', capture: 'week' },
    { token: 'ww', pattern: '\\d{2}', capture: 'localeWeek' },
    { token: 'Wo', pattern: ORDINAL_PATTERN, capture: 'week' },
    { token: 'wo', pattern: ORDINAL_PATTERN, capture: 'localeWeek' },
    { token: 'Qo', pattern: ORDINAL_PATTERN, capture: 'quarter' },
    { token: 'Mo', pattern: ORDINAL_PATTERN, capture: 'monthIndex' },
    { token: 'Do', pattern: ORDINAL_PATTERN, capture: 'day' },
    { token: 'W', pattern: '\\d{1,2}', capture: 'week' },
    { token: 'w', pattern: '\\d{1,2}', capture: 'localeWeek' },
    { token: 'Q', pattern: '\\d', capture: 'quarter' },
    { token: 'M', pattern: '\\d{1,2}', capture: 'monthIndex' },
    { token: 'D', pattern: '\\d{1,2}', capture: 'day' },
    { token: 'E', pattern: 'E|[1-7]', capture: 'isoWeekday' },
    { token: 'e', pattern: 'e|[0-7]', capture: 'localeWeekday' },
    { token: 'X', pattern: 'X|-?\\d+', capture: null },
    { token: 'x', pattern: 'x|-?\\d+', capture: null },
    { token: 'A', pattern: 'A|AM|PM', capture: null },
    { token: 'Z', pattern: 'Z|[+-]\\d{2}:\\d{2}', capture: null }
]

/**
 * Tolerant reverse-parse: build a regex from the moment format and pull the
 * determinant numeric components straight out of the filename, then reconstruct
 * the date. Returns null when the filename doesn't match the format shape or the
 * captured components don't form a valid date.
 */
export function parseDateFromFormatTolerant(filename: string, formatStr: string): Date | null {
    let regexSource = '^'
    const captureOrder: Array<keyof DateComponents | 'monthName'> = []

    let index = 0
    while (index < formatStr.length) {
        const rest = formatStr.slice(index)

        const literal = LITERAL_TEXT_AT_START.exec(rest)
        if (literal) {
            regexSource += escapeRegex(readLiteralText(literal[0]))
            index += literal[0].length
            continue
        }

        const entry = TOKEN_TABLE.find(({ token }) => rest.startsWith(token))
        if (entry) {
            if (entry.capture === null) {
                regexSource += `(?:${entry.pattern})`
            } else {
                regexSource += `(${entry.pattern})`
                captureOrder.push(entry.capture)
            }
            index += entry.token.length
            continue
        }

        // Any other character (separators like '-' '/' ' ') is a literal.
        regexSource += escapeRegex(formatStr[index] ?? '')
        index += 1
    }
    regexSource += '$'

    let match: RegExpExecArray | null
    try {
        match = new RegExp(regexSource).exec(filename)
    } catch {
        return null
    }
    if (!match) {
        return null
    }

    const components: DateComponents = {}
    // Whether the format carried a month-NAME token (MMMM/MMM). MONTH_NAME_TO_INDEX
    // is built from date-fns's en-US locale, so a name rendered in another locale
    // (e.g. moment's `juin`, `Dezember`) won't resolve. When such a name is the ONLY
    // source of the month we must NOT fall through to a partial date — every month
    // would collapse onto the same January date and existence detection would fail
    // for 11 of 12 notes. See issue #42.
    let sawMonthName = false
    captureOrder.forEach((field, position) => {
        const raw = match?.[position + 1]
        if (raw === undefined) {
            return
        }
        if (field === 'monthName') {
            sawMonthName = true
            // A precise numeric month wins over a decorative month name.
            if (components.monthIndex === undefined) {
                const resolved = MONTH_NAME_TO_INDEX.get(raw.toLowerCase())
                if (resolved !== undefined) {
                    components.monthIndex = resolved
                }
            }
            return
        }
        const value = Number.parseInt(raw, 10)
        if (Number.isNaN(value)) {
            return
        }
        if ((field === 'year' || field === 'weekYear') && raw.length === 2) {
            components[field] = 2000 + value
        } else if (field === 'monthIndex') {
            components.monthIndex = value - 1
        } else {
            components[field] = value
        }
    })

    // A month name was present but couldn't be resolved (non-English locale) and no
    // numeric month token supplied the value: refuse rather than mis-attribute the
    // note to January.
    if (sawMonthName && components.monthIndex === undefined) {
        return null
    }

    return buildDateFromComponents(components)
}

function buildDateFromComponents(components: DateComponents): Date | null {
    const { year, weekYear, monthIndex, day, localeWeek, quarter, dayOfYear } = components
    const { isoWeekday, localeWeekday } = components
    // Next to a week year, `ww` is written as the ISO week.
    const week = components.week ?? (weekYear === undefined ? undefined : localeWeek)

    // Full year-month-day (covers daily and any format with a concrete day).
    if (year !== undefined && monthIndex !== undefined && day !== undefined) {
        const date = new Date(year, monthIndex, day)
        // Reject out-of-range components: new Date silently rolls over (month 13 →
        // next January), which would misattribute a non-periodic file to a date.
        if (
            date.getFullYear() === year &&
            date.getMonth() === monthIndex &&
            date.getDate() === day
        ) {
            return date
        }
        return null
    }

    // ISO week (weekly notes, or a day of that week when the format has `E`).
    // Reconstruct via date-fns to reuse its week math.
    if (week !== undefined && (weekYear !== undefined || year !== undefined)) {
        // `e` is 0-6 in moment and 1-7 here: refuse rather than guess the day.
        if (localeWeekday !== undefined) {
            return null
        }
        const isoYear = weekYear ?? year
        const date = parse(`${isoYear}-${String(week).padStart(2, '0')}`, 'RRRR-II', new Date())
        if (!isValid(date)) {
            return null
        }
        if (isoWeekday === undefined) {
            return date
        }
        // A calendar year is not always the year of the ISO week: 1 January 2027 is
        // `2027-W53-5`. Refuse a day outside the year of the name.
        const dayOfWeek = addDays(date, isoWeekday - 1)
        return weekYear === undefined && dayOfWeek.getFullYear() !== year ? null : dayOfWeek
    }

    // Locale week (`ww` next to a calendar year).
    if (year !== undefined && localeWeek !== undefined && weekYear === undefined) {
        return localeWeekday === undefined
            ? buildDateFromLocaleWeek(year, localeWeek, components)
            : null
    }

    // Quarter.
    if (year !== undefined && quarter !== undefined) {
        if (quarter < 1 || quarter > 4) {
            return null
        }
        const date = new Date(year, (quarter - 1) * 3, 1)
        return isValid(date) ? date : null
    }

    // Month (monthly notes, including month-name-only formats).
    if (year !== undefined && monthIndex !== undefined) {
        if (monthIndex < 0 || monthIndex > 11) {
            return null
        }
        const date = new Date(year, monthIndex, 1)
        return isValid(date) ? date : null
    }

    // Day of year.
    if (year !== undefined && dayOfYear !== undefined) {
        const date = new Date(year, 0, dayOfYear)
        return date.getFullYear() === year ? date : null
    }

    // Year only (yearly notes).
    if (year !== undefined) {
        const date = new Date(year, 0, 1)
        return isValid(date) ? date : null
    }

    return null
}

/**
 * The date that is written as this calendar year and this locale week: the Monday of
 * that week, or the day of `isoWeekday`.
 *
 * The year is the year of the day and not of the week: 28 December 2026 is in week 1 of
 * 2027, and its name is `2026-W01`. When two dates have the name (`2029-W01` is 1 January
 * and 31 December 2029), it is read as the first, see `findEarlierPeriodWithSameName`.
 */
function buildDateFromLocaleWeek(
    year: number,
    localeWeek: number,
    { monthIndex, quarter, day, isoWeekday }: DateComponents
): Date | null {
    const dateInWeekOf = (weekYear: number): Date => {
        const name = `${weekYear}-${String(localeWeek).padStart(2, '0')}`
        const sunday = parse(name, 'YYYY-ww', new Date(), { useAdditionalWeekYearTokens: true })
        // Midnight, also when the Sunday starts at 01:00 because of summer time
        return startOfDay(addDays(sunday, (isoWeekday ?? 1) % 7))
    }
    const hasThisName = (date: Date): boolean =>
        date.getFullYear() === year &&
        (monthIndex === undefined || date.getMonth() === monthIndex) &&
        (quarter === undefined || dateFnsGetQuarter(date) === quarter) &&
        (day === undefined || date.getDate() === day)

    const date = dateInWeekOf(year)
    if (!isValid(date)) return null
    if (hasThisName(date)) return date

    const laterDate = dateInWeekOf(year + 1)
    if (hasThisName(laterDate)) return laterDate

    // Not a name that the plugin writes. Without a weekday it still says which week is
    // meant: `2022-W01` is the week around 1 January 2022.
    return isoWeekday === undefined ? date : null
}

/**
 * Format a date using a format pattern
 */
export function formatDate(date: Date, formatStr: string): string {
    const dateFnsFormat = convertMomentToDateFns(formatStr)
    return format(date, dateFnsFormat)
}

/**
 * Write literal text in date-fns syntax. `''` is an apostrophe inside quotes and
 * outside them; text of apostrophes alone gets no quotes, which would add one.
 */
function quoteLiteralText(text: string): string {
    const escaped = text.replace(/'/g, "''")
    return /[^']/.test(text) ? `'${escaped}'` : escaped
}

/**
 * Convert moment.js format string to date-fns format string
 * Moment.js and date-fns use different format tokens
 * Reference: https://momentjs.com/docs/#/displaying/format/
 * Reference: https://github.com/date-fns/date-fns/issues/2991
 */
export function convertMomentToDateFns(momentFormat: string): string {
    // Take the literal text out first and put it back last: no conversion below
    // may change it, and it must not stop the conversion of a token next to it.
    // A quote marks each place. It is free (the text took every quote with it)
    // and it is no word character, so `\b` finds the token beside it.
    const literals: string[] = []
    let result = momentFormat.replace(LITERAL_TEXT_ANYWHERE, (match) => {
        literals.push(readLiteralText(match))
        return "'"
    })

    // Day of week tokens (lowercase d in moment = day of week)
    // Must be done BEFORE day of month (D) conversion to avoid conflicts.
    // Use the formatting 'E' family, NOT the local 'e'/stand-alone 'c' family:
    // date-fns refuses to PARSE a format that mixes a calendar-year token (`yyyy`)
    // with a locale-week-dependent day token (`eeee`/`cccc`), throwing
    // "mustn't contain `yyyy` and `eeee` at the same time". `EEEE` carries no
    // week-year dependency, so it parses fine alongside `yyyy` and produces
    // identical output when formatting. See issue #42.
    result = result.replace(/dddd/g, 'EEEE') // Full day name (e.g., "Monday")
    result = result.replace(/ddd/g, 'EEE') // Short day name (e.g., "Mon")
    // Only replace standalone dd (day of week), not after D. No lookbehind:
    // iOS before 16.4 cannot parse one, and the plugin would not load there.
    result = result.replace(/(^|[^D])dd(?!d)/g, '$1EEEEEE') // Min day name (2-letter, e.g., "Mo")

    // Year tokens (must process longer tokens first)
    result = result.replace(/YYYY/g, 'yyyy') // 4-digit year
    result = result.replace(/YY/g, 'yy') // 2-digit year
    result = result.replace(/Y/g, 'y') // Year with any number of digits

    // ISO week-numbering year
    // GGGG/GG in moment = ISO week year = RRRR/RR in date-fns
    result = result.replace(/GGGG/g, 'RRRR') // ISO week year, 4-digit
    result = result.replace(/GG/g, 'RR') // ISO week year, 2-digit
    // gggg/gg in moment = locale week year (we treat as ISO for simplicity)
    result = result.replace(/gggg/g, 'RRRR') // Week year, 4-digit
    result = result.replace(/gg/g, 'RR') // Week year, 2-digit

    // ISO week number (WW, W in moment = II, I in date-fns)
    result = result.replace(/WW/g, 'II') // ISO week, 2-digit
    result = result.replace(/Wo/g, 'Io') // ISO week with ordinal
    result = result.replace(/\bW\b/g, 'I') // ISO week, single digit

    // Local week number (ww, w in moment)
    // When used with ISO week year (RRRR), use ISO week (II)
    if (result.includes('RRRR') || result.includes('RR')) {
        result = result.replace(/ww/g, 'II') // ISO week, 2-digit
        result = result.replace(/wo/g, 'Io') // ISO week with ordinal
        // With text and a day in the format (`gggg/[W]w/YYYY-MM-DD`, `gggg/[W]w/dddd`), `w` has always
        // been the locale week. The day says which note it is, so the number is only a
        // part of the path. Another number would give each Sunday a second note.
        const isPathOfDay = /[Dde]|EE/.test(result) && /\[[^\]]+\]|'|_w|w_/.test(momentFormat)
        if (!isPathOfDay) {
            result = result.replace(/\bw\b/g, 'I') // ISO week, single digit
        }
    }
    // If no ISO week year context, ww stays as ww (local week in date-fns)

    // Day of year and day of month tokens
    // Use placeholders to avoid cascading replacements
    // Process in order: DDDD, DDDo, DDD, DD, Do, D
    result = result.replace(/DDDD/g, '##DOY3##') // Day of year, 3-digit padded → placeholder
    result = result.replace(/DDDo/g, '##DOYo##') // Day of year with ordinal → placeholder
    result = result.replace(/DDD/g, '##DOY##') // Day of year → placeholder
    result = result.replace(/DD/g, 'dd') // Day of month, 2-digit
    result = result.replace(/Do/g, 'do') // Day of month with ordinal
    result = result.replace(/\bD\b/g, 'd') // Day of month

    // Replace placeholders with date-fns tokens
    result = result.replace(/##DOY3##/g, 'DDD') // Day of year, 3-digit padded
    result = result.replace(/##DOYo##/g, 'Do') // Day of year with ordinal
    result = result.replace(/##DOY##/g, 'D') // Day of year

    // Month tokens (MM, MMM, MMMM are the same in both)
    // Mo (month with ordinal) is the same in both
    // M is the same in both

    // Quarter tokens (Q is the same in both)
    // Qo (quarter with ordinal) is the same in both

    // Hour tokens (mostly the same)
    // HH, H, hh, h, kk, k are the same in both

    // Minute tokens (mm, m are the same in both)

    // Second tokens (ss, s are the same in both)

    // Fractional seconds (S, SS, SSS are the same in both)

    // AM/PM tokens
    result = result.replace(/\bA\b/g, 'a') // AM/PM uppercase → a in date-fns

    // Timezone tokens
    result = result.replace(/ZZ/g, 'xx') // +0000 format
    result = result.replace(/\bZ\b/g, 'xxx') // +00:00 format

    // Unix timestamps
    result = result.replace(/\bX\b/g, 't') // Unix seconds
    result = result.replace(/\bx\b/g, 'T') // Unix milliseconds

    // Day of week (numeric)
    result = result.replace(/\be\b/g, 'c') // Day of week (0-6) locale
    result = result.replace(/\bE\b/g, 'i') // ISO day of week (1-7)

    // Neighbours become one literal: date-fns reads `'a''b'` as `a'b`.
    return result.replace(/'+/g, (marks) =>
        quoteLiteralText(literals.splice(0, marks.length).join(''))
    )
}

/** The date-fns tokens of a format, without its text. */
function getDateFnsTokens(formatStr: string): string {
    return convertMomentToDateFns(formatStr).replace(/'(?:''|[^'])*'/g, '')
}

/** Whether the format writes a calendar year with the locale week, as `YYYY-[W]ww` does. */
export function hasYearWithLocaleWeek(formatStr: string): boolean {
    if (!formatStr.includes('w')) return false
    const tokens = getDateFnsTokens(formatStr)
    return tokens.includes('y') && tokens.includes('w')
}

/** The same format, with the ISO week in place of the locale week. */
export function replaceLocaleWeekByIsoWeek(formatStr: string): string {
    return formatStr.replace(new RegExp(`${LITERAL_TEXT}|w`, 'g'), (match) =>
        match === 'w' ? 'W' : match
    )
}

/**
 * The earlier period of the same year that has the same name, if there is one.
 *
 * A calendar year with the locale week gives one name to the first and to the last week
 * of 2018, 2024, 2029 and 2035: `2029-W01` is 1 January and 31 December. The name is read
 * as the first of the two. The later one has no name of its own: its note cannot be
 * told from the other, so it must not be opened, created or marked.
 *
 * @param date - The start of the period
 * @param formatStr - The whole format to compare paths, its last part to compare file names
 */
export function findEarlierPeriodWithSameName(date: Date, formatStr: string): Date | null {
    // Only the last days of December are in week 1 a second time. A format without a year
    // uses the same notes every year: that is what it asks for.
    if (dateFnsGetMonth(date) !== 11 || !hasYearWithLocaleWeek(formatStr)) return null

    // The same weekday in the first seven days of the year
    const firstDay = startOfYear(date)
    const earlier = addDays(firstDay, (date.getDay() - firstDay.getDay() + 7) % 7)
    return formatDate(earlier, formatStr) === formatDate(date, formatStr) ? earlier : null
}

/**
 * Get the next period after the given date
 */
export function getNextPeriod(date: Date, periodType: PeriodType): Date {
    switch (periodType) {
        case 'daily':
            return addDays(date, 1)
        case 'weekly':
            return addWeeks(date, 1)
        case 'monthly':
            return addMonths(date, 1)
        case 'quarterly':
            return addQuarters(date, 1)
        case 'yearly':
            return addYears(date, 1)
    }
}

/**
 * Get the previous period before the given date
 */
export function getPreviousPeriod(date: Date, periodType: PeriodType): Date {
    switch (periodType) {
        case 'daily':
            return addDays(date, -1)
        case 'weekly':
            return addWeeks(date, -1)
        case 'monthly':
            return addMonths(date, -1)
        case 'quarterly':
            return addQuarters(date, -1)
        case 'yearly':
            return addYears(date, -1)
    }
}

/**
 * Get the start of a period for a given date
 */
export function getStartOfPeriod(date: Date, periodType: PeriodType): Date {
    switch (periodType) {
        case 'daily':
            return startOfDay(date)
        case 'weekly':
            return startOfWeek(date, { weekStartsOn: 1 }) // Monday start
        case 'monthly':
            return startOfMonth(date)
        case 'quarterly':
            return startOfQuarter(date)
        case 'yearly':
            return startOfYear(date)
    }
}

/**
 * Generate an array of dates between start and end (inclusive)
 */
export function generateDateRange(start: Date, end: Date, periodType: PeriodType): Date[] {
    const dates: Date[] = []
    let current = getStartOfPeriod(start, periodType)
    const endNormalized = getStartOfPeriod(end, periodType)

    while (isBefore(current, endNormalized) || isEqual(current, endNormalized)) {
        dates.push(current)
        current = getNextPeriod(current, periodType)
    }

    return dates
}

/**
 * Find missing dates in a range
 * Returns dates that are not present in the existingDates array
 */
export function findMissingDates(
    existingDates: Date[],
    periodType: PeriodType,
    futureCount: number = 0
): Date[] {
    if (existingDates.length === 0) {
        // If no existing dates, generate future dates from today
        const today = getStartOfPeriod(new Date(), periodType)
        const missing: Date[] = []
        let current = today
        for (let i = 0; i < futureCount; i++) {
            missing.push(current)
            current = getNextPeriod(current, periodType)
        }
        return missing
    }

    // Normalize and sort existing dates
    const normalizedExisting = existingDates
        .map((d) => getStartOfPeriod(d, periodType).getTime())
        .sort((a, b) => a - b)

    const existingSet = new Set(normalizedExisting)

    // Find min and max dates
    const minDate = new Date(normalizedExisting[0]!)
    const maxExisting = new Date(normalizedExisting[normalizedExisting.length - 1]!)

    // Calculate end date including future periods
    let maxDate = maxExisting
    for (let i = 0; i < futureCount; i++) {
        maxDate = getNextPeriod(maxDate, periodType)
    }

    // Generate full range and find missing
    const fullRange = generateDateRange(minDate, maxDate, periodType)
    const missing = fullRange.filter((d) => !existingSet.has(d.getTime()))

    return missing
}

/**
 * Compare two dates for the same period
 */
export function isSamePeriod(date1: Date, date2: Date, periodType: PeriodType): boolean {
    const start1 = getStartOfPeriod(date1, periodType)
    const start2 = getStartOfPeriod(date2, periodType)
    return isEqual(start1, start2)
}

/**
 * Check if a date falls within the current period (today, this week, this month, etc.)
 */
export function isCurrentPeriod(date: Date, periodType: PeriodType): boolean {
    return isSamePeriod(date, new Date(), periodType)
}

/**
 * Sort dates in descending order (newest first)
 */
export function sortDatesDescending(dates: Date[]): Date[] {
    return [...dates].sort((a, b) => b.getTime() - a.getTime())
}

/**
 * Get the year from a date
 */
export function getYear(date: Date): number {
    return dateFnsGetYear(date)
}

/**
 * Get the ISO week number from a date (1-53)
 * Uses ISO 8601 week definition (week starts Monday, first week contains Jan 4)
 */
export function getWeek(date: Date): number {
    return dateFnsGetISOWeek(date)
}

/**
 * Get the ISO week-numbering year from a date
 * This can differ from the calendar year at year boundaries.
 * For example, 2025-12-31 is in ISO week 1 of 2026.
 */
export function getISOWeekYear(date: Date): number {
    return dateFnsGetISOWeekYear(date)
}

/**
 * Get the month (0-11) from a date
 */
export function getMonth(date: Date): number {
    return dateFnsGetMonth(date)
}

/**
 * Get the quarter (1-4) from a date
 */
export function getQuarter(date: Date): number {
    return dateFnsGetQuarter(date)
}

/**
 * Format a date for display as a filename only (without folder structure).
 * Extracts the last segment from a formatted date string that may contain path separators.
 */
export function formatDateAsFilename(date: Date, formatStr: string): string {
    const formatted = formatDate(date, formatStr)
    // Extract only the filename portion (after the last /)
    const parts = formatted.split('/')
    return parts[parts.length - 1] ?? formatted
}

/**
 * Get a human-readable suffix for a period type.
 * - Daily: (Wednesday)
 * - Weekly: (Week 51)
 * - Monthly: (December)
 * - Quarterly: (Q4)
 * - Yearly: (empty string - year is self-explanatory)
 */
export function getPeriodSuffix(date: Date, periodType: PeriodType): string {
    switch (periodType) {
        case 'daily':
            return `(${format(date, 'EEEE')})`
        case 'weekly':
            return `(Week ${String(dateFnsGetISOWeek(date)).padStart(2, '0')})`
        case 'monthly':
            return `(${format(date, 'MMMM')})`
        case 'quarterly':
            return `(Q${dateFnsGetQuarter(date)})`
        case 'yearly':
            return ''
    }
}

/**
 * Format a date for display as a filename with period-specific suffix.
 * Combines the filename portion with a human-readable suffix.
 */
export function formatFilenameWithSuffix(
    date: Date,
    formatStr: string,
    periodType: PeriodType
): string {
    const filename = formatDateAsFilename(date, formatStr)
    const suffix = getPeriodSuffix(date, periodType)
    return suffix ? `${filename} ${suffix}` : filename
}

/**
 * Get the end of a period for a given date
 */
export function getEndOfPeriod(date: Date, periodType: PeriodType): Date {
    switch (periodType) {
        case 'daily':
            return endOfDay(date)
        case 'weekly':
            return endOfWeek(date, { weekStartsOn: 1 }) // Monday start
        case 'monthly':
            return endOfMonth(date)
        case 'quarterly':
            return endOfQuarter(date)
        case 'yearly':
            return endOfYear(date)
    }
}

/**
 * Check if a date's period OVERLAPS with a parent period.
 * A period overlaps if any part of it falls within the parent period.
 * This is useful for weeks that span month/year boundaries.
 *
 * Example: Week 2025-W01 (Dec 30, 2024 - Jan 5, 2025) overlaps with both
 * December 2024 and January 2025.
 */
export function doesPeriodOverlapParent(
    date: Date,
    childPeriodType: PeriodType,
    parentStart: Date,
    parentEnd: Date
): boolean {
    const periodStart = getStartOfPeriod(date, childPeriodType)
    const periodEnd = getEndOfPeriod(date, childPeriodType)
    // Overlap occurs when: periodStart <= parentEnd AND periodEnd >= parentStart
    return (
        periodStart.getTime() <= parentEnd.getTime() && periodEnd.getTime() >= parentStart.getTime()
    )
}
