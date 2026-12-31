import { afterEach, describe, expect, test } from 'bun:test'
import {
    convertMomentToDateFns,
    findEarlierPeriodWithSameName,
    formatDate,
    formatDateAsFilename,
    formatFilenameWithSuffix,
    getPeriodSuffix,
    getPreviousPeriod,
    getStartOfPeriod,
    parseDateFromFormat,
    doesPeriodOverlapParent
} from './date-utils'

describe('date-utils', () => {
    describe('convertMomentToDateFns', () => {
        // These patterns were written with a lookbehind, which iOS before 16.4
        // cannot parse. The cases pin what they did.
        test('converts a standalone dd to the 2-letter day name, but not after D', () => {
            expect(convertMomentToDateFns('dd')).toBe('EEEEEE')
            expect(convertMomentToDateFns('YYYY-MM-DD dd')).toBe('yyyy-MM-dd EEEEEE')
            expect(convertMomentToDateFns('Ddd')).toBe('Ddd')
        })

        test('converts a single-letter token in a format with no literal text', () => {
            expect(convertMomentToDateFns('W')).toBe('I')
            expect(convertMomentToDateFns('D')).toBe('d')
            expect(convertMomentToDateFns('h:mm A')).toBe('h:mm a')
            expect(convertMomentToDateFns('Z')).toBe('xxx')
            expect(convertMomentToDateFns('X')).toBe('t')
            expect(convertMomentToDateFns('x')).toBe('T')
            expect(convertMomentToDateFns('e')).toBe('c')
            expect(convertMomentToDateFns('E')).toBe('i')
        })

        // Issue #69. Literal text anywhere in the format used to leave every
        // single-letter token as it was, and date-fns refused `W`, `D`, `A` and `Z`.
        test('converts a single-letter token in a format with literal text', () => {
            expect(convertMomentToDateFns('GGGG-[W]W')).toBe("RRRR-'W'I")
            expect(convertMomentToDateFns('gggg-[W]w')).toBe("RRRR-'W'I")
            expect(convertMomentToDateFns('[Week] w')).toBe("'Week' w")
            expect(convertMomentToDateFns('[Day] D')).toBe("'Day' d")
            expect(convertMomentToDateFns('[at] h A')).toBe("'at' h a")
            expect(convertMomentToDateFns('[t] Z')).toBe("'t' xxx")
            expect(convertMomentToDateFns('[t] X')).toBe("'t' t")
            expect(convertMomentToDateFns('[t] x')).toBe("'t' T")
            expect(convertMomentToDateFns('[t] e')).toBe("'t' c")
            expect(convertMomentToDateFns('[t] E')).toBe("'t' i")
            expect(convertMomentToDateFns('YYYY-[W]WW')).toBe("yyyy-'W'II")
        })

        // Basic token conversions
        test('converts YYYY to yyyy', () => {
            expect(convertMomentToDateFns('YYYY')).toBe('yyyy')
        })

        test('converts YY to yy', () => {
            expect(convertMomentToDateFns('YY')).toBe('yy')
        })

        test('converts DD to dd', () => {
            expect(convertMomentToDateFns('DD')).toBe('dd')
        })

        // ISO week year tokens
        test('converts ISO week year gggg to RRRR', () => {
            expect(convertMomentToDateFns('gggg')).toBe('RRRR')
        })

        test('converts ISO week year gg to RR', () => {
            expect(convertMomentToDateFns('gg')).toBe('RR')
        })

        test('converts ISO week year GGGG to RRRR', () => {
            expect(convertMomentToDateFns('GGGG')).toBe('RRRR')
        })

        test('converts ISO week year GG to RR', () => {
            expect(convertMomentToDateFns('GG')).toBe('RR')
        })

        // ISO week number tokens
        test('converts ISO week WW to II', () => {
            expect(convertMomentToDateFns('WW')).toBe('II')
        })

        test('converts ISO week W to I', () => {
            expect(convertMomentToDateFns('W')).toBe('I')
        })

        // Literal escaping
        test('escapes literal text in brackets', () => {
            expect(convertMomentToDateFns('[Hello]')).toBe("'Hello'")
        })

        test('escapes W in brackets [W]', () => {
            expect(convertMomentToDateFns('[W]')).toBe("'W'")
        })

        test('escapes Q in brackets [Q]', () => {
            expect(convertMomentToDateFns('[Q]')).toBe("'Q'")
        })

        // Day of week tokens
        // The formatting 'E' family is used (not local 'e'/stand-alone 'c'): date-fns
        // refuses to parse a format mixing `yyyy` with `eeee`/`cccc`, but `EEEE` is
        // week-year-independent and parses fine. See issue #42.
        test('converts full day name dddd to EEEE', () => {
            expect(convertMomentToDateFns('dddd')).toBe('EEEE')
        })

        test('converts short day name ddd to EEE', () => {
            expect(convertMomentToDateFns('ddd')).toBe('EEE')
        })

        test('converts min day name dd to EEEEEE', () => {
            expect(convertMomentToDateFns('dd')).toBe('EEEEEE')
        })

        // Day of year tokens
        test('converts day of year DDD to D', () => {
            expect(convertMomentToDateFns('DDD')).toBe('D')
        })

        test('converts padded day of year DDDD to DDD', () => {
            expect(convertMomentToDateFns('DDDD')).toBe('DDD')
        })

        // Real-world format tests (user's actual formats)
        describe('real-world formats with path separators', () => {
            test('converts daily format: YYYY/WW/YYYY-MM-DD', () => {
                // Daily: includes path separator and ISO week
                expect(convertMomentToDateFns('YYYY/WW/YYYY-MM-DD')).toBe('yyyy/II/yyyy-MM-dd')
            })

            test('converts weekly format: YYYY/gggg-[W]ww', () => {
                // Weekly: includes path separator, ISO week year, and escaped W
                expect(convertMomentToDateFns('YYYY/gggg-[W]ww')).toBe("yyyy/RRRR-'W'II")
            })

            test('converts monthly format: YYYY/YYYY-MM', () => {
                // Monthly: includes path separator
                expect(convertMomentToDateFns('YYYY/YYYY-MM')).toBe('yyyy/yyyy-MM')
            })

            test('converts quarterly format: YYYY/YYYY-[Q]Q', () => {
                // Quarterly: includes path separator and escaped Q
                expect(convertMomentToDateFns('YYYY/YYYY-[Q]Q')).toBe("yyyy/yyyy-'Q'Q")
            })

            test('converts yearly format: YYYY', () => {
                expect(convertMomentToDateFns('YYYY')).toBe('yyyy')
            })
        })

        // Standard formats without path separators
        describe('standard formats', () => {
            test('converts daily format YYYY-MM-DD', () => {
                expect(convertMomentToDateFns('YYYY-MM-DD')).toBe('yyyy-MM-dd')
            })

            test('converts weekly format gggg-[W]ww', () => {
                expect(convertMomentToDateFns('gggg-[W]ww')).toBe("RRRR-'W'II")
            })

            test('converts monthly format YYYY-MM', () => {
                expect(convertMomentToDateFns('YYYY-MM')).toBe('yyyy-MM')
            })

            test('converts quarterly format YYYY-[Q]Q', () => {
                expect(convertMomentToDateFns('YYYY-[Q]Q')).toBe("yyyy-'Q'Q")
            })
        })
    })

    describe('formatDate', () => {
        // Basic formatting
        test('formats daily date correctly', () => {
            const date = new Date(2024, 0, 15) // January 15, 2024
            expect(formatDate(date, 'YYYY-MM-DD')).toBe('2024-01-15')
        })

        test('formats weekly date correctly', () => {
            const date = new Date(2024, 0, 15) // January 15, 2024 (week 3)
            expect(formatDate(date, 'gggg-[W]ww')).toBe('2024-W03')
        })

        test('formats monthly date correctly', () => {
            const date = new Date(2024, 5, 1) // June 1, 2024
            expect(formatDate(date, 'YYYY-MM')).toBe('2024-06')
        })

        test('formats quarterly date correctly', () => {
            const date = new Date(2024, 3, 1) // April 1, 2024 (Q2)
            expect(formatDate(date, 'YYYY-[Q]Q')).toBe('2024-Q2')
        })

        test('formats yearly date correctly', () => {
            const date = new Date(2024, 0, 1)
            expect(formatDate(date, 'YYYY')).toBe('2024')
        })

        // Real-world formats with path separators
        describe('formats with path separators', () => {
            test('formats daily with path: YYYY/WW/YYYY-MM-DD', () => {
                const date = new Date(2024, 0, 15) // January 15, 2024 (week 3)
                expect(formatDate(date, 'YYYY/WW/YYYY-MM-DD')).toBe('2024/03/2024-01-15')
            })

            test('formats weekly with path: YYYY/gggg-[W]ww', () => {
                const date = new Date(2024, 0, 15) // January 15, 2024 (week 3)
                expect(formatDate(date, 'YYYY/gggg-[W]ww')).toBe('2024/2024-W03')
            })

            test('formats monthly with path: YYYY/YYYY-MM', () => {
                const date = new Date(2024, 5, 1) // June 1, 2024
                expect(formatDate(date, 'YYYY/YYYY-MM')).toBe('2024/2024-06')
            })

            test('formats quarterly with path: YYYY/YYYY-[Q]Q', () => {
                const date = new Date(2024, 3, 1) // April 1, 2024 (Q2)
                expect(formatDate(date, 'YYYY/YYYY-[Q]Q')).toBe('2024/2024-Q2')
            })
        })

        // ISO week edge cases
        describe('ISO week edge cases', () => {
            test('formats date at year boundary (Dec 31, 2024)', () => {
                // Dec 31, 2024 is in ISO week 1 of 2025
                const date = new Date(2024, 11, 31)
                expect(formatDate(date, 'gggg-[W]ww')).toBe('2025-W01')
            })

            test('formats date at year boundary (Jan 1, 2024)', () => {
                // Jan 1, 2024 is in ISO week 1 of 2024
                const date = new Date(2024, 0, 1)
                expect(formatDate(date, 'gggg-[W]ww')).toBe('2024-W01')
            })
        })
    })

    // Issue #69. The expected names are the output of moment for the same format.
    describe('literal text in a format', () => {
        const monday = new Date(2026, 0, 5) // ISO week 2

        test.each([
            // A single-letter token next to literal text
            ['GGGG-[W]W', '2026-W2'],
            ['[W]W', 'W2'],
            ['[Day] D', 'Day 5'],
            ['D[.]M[.]YYYY', '5.1.2026'],
            ['GGGG-[W]WW-E', '2026-W02-1'],
            ['YYYY-MM-DD [at] h A', '2026-01-05 at 12 AM'],
            // `_` is text too
            ['YYYY_M_D', '2026_1_5'],
            ['GGGG_[W]_W', '2026_W_2'],
            ["YY-'_A", "26-'_AM"],
            // Letters of the literal text that are also tokens
            ['[Year] YYYY', 'Year 2026'],
            ['GGGG [Woche] WW', '2026 Woche 02'],
            ['[Add DD gg ww ZZ] GGGG', 'Add DD gg ww ZZ 2026'],
            // Text that looks like a week year does not make `w` an ISO week
            ['[RR] w', 'RR 2'],
            // Apostrophes
            ["[Seb's] D", "Seb's 5"],
            ["MMM 'YY", "Jan '26"],
            ["MMM 'YY [o'clock]", "Jan '26 o'clock"],
            ["[']YY", "'26"],
            ["['']YY", "''26"],
            ["['tis] D [o']", "'tis 5 o'"],
            ["[a]'2026'[b]", "a'2026'b"],
            // Brackets: empty, side by side, with no end, one inside the other
            ['YYYY[]MM', '202601'],
            ['[a][b] D', 'ab 5'],
            ['D [', '5 ['],
            ['[[b] D', '[b 5'],
            ['[a]b] D', 'a]b 5']
        ])('%s gives %s', (format, expected) => {
            expect(formatDate(monday, format)).toBe(expected)
        })

        test('a pair of quotes still encloses literal text', () => {
            // Not moment: date-fns syntax that worked here before. Notes made with
            // it must stay recognised.
            expect(formatDate(monday, "GGGG-'W'WW")).toBe('2026-W02')
            expect(formatDate(monday, "GGGG-'W'W")).toBe('2026-W2')
            expect(formatDate(monday, "'DD' D")).toBe('DD 5')
            expect(formatDate(monday, "YYYY''MM")).toBe("2026'01")
        })

        test('`w` beside a week year keeps the path of a daily note in a week folder', () => {
            // Sunday 1 November 2026: ISO week 44, locale week 45. These paths were
            // made before issue #69: another number gives the day a second note.
            const sunday = new Date(2026, 10, 1)
            expect(formatDate(sunday, 'gggg/[W]w/YYYY-MM-DD')).toBe('2026/W45/2026-11-01')
            expect(formatDate(sunday, 'gggg/[W]w/YYYY_MM_DD')).toBe('2026/W45/2026_11_01')
            expect(formatDate(sunday, 'gggg_w/YYYY-MM-DD')).toBe('2026_45/2026-11-01')
            // A weekday name is a day too
            expect(formatDate(sunday, 'gggg/[W]w/dddd')).toBe('2026/W45/Sunday')
            expect(formatDate(sunday, 'gggg/[W]w/ddd')).toBe('2026/W45/Sun')
            expect(formatDate(sunday, 'gggg-[W]w-dd')).toBe('2026-W45-Su')
            // Without text it was the ISO week, and it stays the ISO week
            expect(formatDate(sunday, 'gggg/w/YYYY-MM-DD')).toBe('2026/44/2026-11-01')
            expect(formatDate(sunday, 'gggg/w/YYYY_MM_DD')).toBe('2026/44/2026_11_01')
        })

        test('an apostrophe in one folder does not pair with one in the next', () => {
            expect(formatDate(monday, "'YY/MMM 'YY")).toBe("'26/Jan '26")
        })
    })

    describe('parseDateFromFormat', () => {
        test('parses daily format', () => {
            const result = parseDateFromFormat('2024-01-15', 'YYYY-MM-DD')
            expect(result).not.toBeNull()
            expect(result?.getFullYear()).toBe(2024)
            expect(result?.getMonth()).toBe(0) // January
            expect(result?.getDate()).toBe(15)
        })

        test('parses monthly format', () => {
            const result = parseDateFromFormat('2024-06', 'YYYY-MM')
            expect(result).not.toBeNull()
            expect(result?.getFullYear()).toBe(2024)
            expect(result?.getMonth()).toBe(5) // June
        })

        test('parses quarterly format with literal Q', () => {
            const result = parseDateFromFormat('2024-Q2', 'YYYY-[Q]Q')
            expect(result).not.toBeNull()
            expect(result?.getFullYear()).toBe(2024)
        })

        test('returns null for invalid date string', () => {
            const result = parseDateFromFormat('not-a-date', 'YYYY-MM-DD')
            expect(result).toBeNull()
        })

        // Regression guards for the Periodic Notes plugin default formats.
        // syncFromPeriodicNotesPlugin copies these verbatim into our settings, so
        // parseDateFromFormat must keep recognising them (weekly/quarterly/yearly had
        // no explicit parse coverage before). See issue #42.
        describe('Periodic Notes default formats', () => {
            test('parses weekly ISO-week format (gggg-[W]ww)', () => {
                const result = parseDateFromFormat('2026-W26', 'gggg-[W]ww')
                expect(result).not.toBeNull()
                // ISO week 26 of 2026 starts Monday 2026-06-22.
                expect(getStartOfPeriod(result!, 'weekly')).toEqual(new Date(2026, 5, 22))
            })

            test('parses quarterly format (YYYY-[Q]Q)', () => {
                const result = parseDateFromFormat('2026-Q4', 'YYYY-[Q]Q')
                expect(result).not.toBeNull()
                expect(result?.getFullYear()).toBe(2026)
                expect(result?.getMonth()).toBe(9) // Q4 → October
            })

            test('rejects an out-of-range quarter (YYYY-[Q]Q)', () => {
                expect(parseDateFromFormat('2026-Q5', 'YYYY-[Q]Q')).toBeNull()
            })

            test('parses yearly format (YYYY)', () => {
                const result = parseDateFromFormat('2026', 'YYYY')
                expect(result).not.toBeNull()
                expect(result?.getFullYear()).toBe(2026)
                expect(result?.getMonth()).toBe(0)
                expect(result?.getDate()).toBe(1)
            })

            test('does not treat arbitrary text with a year as a yearly note', () => {
                expect(parseDateFromFormat('Project 2026', 'YYYY')).toBeNull()
            })
        })

        // Issue #42: custom formats that date-fns parse rejects but moment accepts.
        // These previously returned null, so existing notes showed as missing.
        describe('issue #42 custom formats', () => {
            test('parses daily format with weekday name (YYYY-MM-DD-dddd)', () => {
                const result = parseDateFromFormat('2026-06-27-Saturday', 'YYYY-MM-DD-dddd')
                expect(result).not.toBeNull()
                expect(result?.getFullYear()).toBe(2026)
                expect(result?.getMonth()).toBe(5) // June
                expect(result?.getDate()).toBe(27)
            })

            test('parses daily format with short weekday name (YYYY-MM-DD-ddd)', () => {
                const result = parseDateFromFormat('2026-06-27-Sat', 'YYYY-MM-DD-ddd')
                expect(result).not.toBeNull()
                expect(result?.getDate()).toBe(27)
            })

            test('parses monthly format with month name (YYYY-MM-MMMM)', () => {
                const result = parseDateFromFormat('2026-06-June', 'YYYY-MM-MMMM')
                expect(result).not.toBeNull()
                expect(result?.getFullYear()).toBe(2026)
                expect(result?.getMonth()).toBe(5) // June
            })

            test('parses monthly format with short month name (YYYY-MM-MMM)', () => {
                const result = parseDateFromFormat('2026-06-Jun', 'YYYY-MM-MMM')
                expect(result).not.toBeNull()
                expect(result?.getMonth()).toBe(5)
            })

            test('parses month-name-only format with reordered tokens (MMMM-YYYY)', () => {
                const result = parseDateFromFormat('June-2026', 'MMMM-YYYY')
                expect(result).not.toBeNull()
                expect(result?.getFullYear()).toBe(2026)
                expect(result?.getMonth()).toBe(5)
            })

            test('weekday name does not shift the parsed day', () => {
                // Sunday is the day after the 27th; the date must still be the 28th.
                const result = parseDateFromFormat('2026-06-28-Sunday', 'YYYY-MM-DD-dddd')
                expect(result?.getDate()).toBe(28)
            })

            test('an inconsistent weekday name is ignored, not honoured', () => {
                // 2026-06-27 is a Saturday; a filename that (wrongly) says Monday must
                // still resolve to the 27th — the numeric day is authoritative.
                const result = parseDateFromFormat('2026-06-27-Monday', 'YYYY-MM-DD-dddd')
                expect(result?.getFullYear()).toBe(2026)
                expect(result?.getMonth()).toBe(5)
                expect(result?.getDate()).toBe(27)
            })

            test('parses a leap day with weekday suffix (2024-02-29-Thursday)', () => {
                const result = parseDateFromFormat('2024-02-29-Thursday', 'YYYY-MM-DD-dddd')
                expect(result).not.toBeNull()
                expect(result?.getMonth()).toBe(1) // February
                expect(result?.getDate()).toBe(29)
            })

            test('a non-English month-name-only format returns null instead of misattributing', () => {
                // MONTH_NAME_TO_INDEX is en-US; the Periodic Notes plugin renders MMMM
                // in the user's moment locale. Unresolved names must NOT collapse every
                // month onto January — that would re-create the #42 grey-note symptom for
                // non-English vaults. Refusing (null) is correct: no false attribution.
                const june = parseDateFromFormat('2026-juin', 'YYYY-MMMM')
                const december = parseDateFromFormat('2026-decembre', 'YYYY-MMMM')
                expect(june).toBeNull()
                expect(december).toBeNull()
            })

            test('a numeric month still wins when a foreign month name is also present', () => {
                // YYYY-MM-MMMM: the numeric MM is authoritative, so a non-English MMMM
                // suffix is harmless and the note is still detected.
                const result = parseDateFromFormat('2026-06-juin', 'YYYY-MM-MMMM')
                expect(result).not.toBeNull()
                expect(result?.getMonth()).toBe(5) // June from the numeric 06
            })

            test('round-trips: format then parse a weekday-suffixed daily note', () => {
                const date = new Date(2026, 5, 27)
                const filename = formatDate(date, 'YYYY-MM-DD-dddd')
                expect(filename).toBe('2026-06-27-Saturday')
                const parsed = parseDateFromFormat(filename, 'YYYY-MM-DD-dddd')
                expect(parsed?.getDate()).toBe(27)
            })

            test('rejects out-of-range components (no silent rollover)', () => {
                // Month 13 / day 99 must not roll over to a valid date.
                expect(parseDateFromFormat('2026-13-99-Saturday', 'YYYY-MM-DD-dddd')).toBeNull()
            })

            test('returns null when filename does not match the format shape', () => {
                expect(parseDateFromFormat('totally-unrelated', 'YYYY-MM-DD-dddd')).toBeNull()
            })
        })
    })

    // Issue #69: detection must accept every name that note creation gives.
    describe('names with literal text are recognised', () => {
        test.each([
            ['GGGG-[W]W', 'weekly', new Date(2026, 0, 5)],
            // 2027 starts in ISO week 53 of 2026: `w` must be the ISO week too
            ['GGGG-[W]w', 'weekly', new Date(2027, 0, 4)],
            ['gggg-[W]w', 'weekly', new Date(2027, 0, 4)],
            ['GGGG_w', 'weekly', new Date(2027, 0, 4)],
            ['YYYY-[W]W', 'weekly', new Date(2026, 0, 5)],
            ['D[.]M[.]YYYY', 'daily', new Date(2026, 0, 5)],
            ['[Day] D MMMM YYYY dddd', 'daily', new Date(2026, 0, 5)],
            ['GGGG-[W]WW-E', 'daily', new Date(2026, 0, 7)],
            ['YYYY-[W]WW-E', 'daily', new Date(2026, 0, 7)],
            ['YYYY-MM-DD [day] E', 'daily', new Date(2026, 0, 7)],
            ['YYYY-MM-DD [at] X', 'daily', new Date(2026, 0, 7)],
            ['YYYY-MM-DD [at] x', 'daily', new Date(2026, 0, 7)],
            ["[Seb's] YYYY-MM-MMMM", 'monthly', new Date(2026, 4, 1)],
            ["MMM 'YY", 'monthly', new Date(2026, 4, 1)],
            ["YYYY-'W'WW", 'weekly', new Date(2026, 0, 5)],
            ['[a]b] YYYY-MM-MMMM', 'monthly', new Date(2026, 4, 1)],
            ['[[Q] YYYY-Q-MM', 'quarterly', new Date(2026, 3, 1)],
            ['[Year] YYYY', 'yearly', new Date(2026, 0, 1)]
        ] as const)('%s (%s)', (format, periodType, date) => {
            const parsed = parseDateFromFormat(formatDate(date, format), format)
            expect(parsed).not.toBeNull()
            expect(getStartOfPeriod(parsed!, periodType)).toEqual(date)
        })
    })

    // Issue #80: `ww` next to a calendar year is written as the locale week (Sunday to
    // Saturday). It was read as the ISO week, one week late in all of 2027 and 2028.
    describe('a calendar year with the locale week is read as it is written', () => {
        const mondays: Date[] = []
        for (let day = 29; mondays.length < 1097; day += 7) mondays.push(new Date(2014, 11, day))
        // The first and the last week of these years have one name
        const lastWeeks = [
            new Date(2018, 11, 31),
            new Date(2024, 11, 30),
            new Date(2029, 11, 31),
            new Date(2035, 11, 31)
        ].map((date) => date.getTime())

        test.each([
            ['YYYY-[W]ww', 2014, 2035],
            ['YYYY-[W]w', 2014, 2035],
            ['YY-[W]ww', 2026, 2029],
            ['[Week] w, YYYY', 2026, 2029],
            ["YYYY-'W'ww", 2026, 2029],
            ['YYYY_ww', 2026, 2029],
            ['YYYY [week] wo', 2026, 2029],
            ['YYYY-MM-[W]ww', 2026, 2029]
        ])('%s: every week from %i to %i', (format, from, to) => {
            const isInRange = (time: number): boolean => {
                const year = new Date(time).getFullYear()
                return year >= from && year <= to
            }
            const wrong = mondays
                .filter((monday) => isInRange(monday.getTime()))
                .filter((monday) => {
                    const parsed = parseDateFromFormat(formatDate(monday, format), format)
                    return parsed?.getTime() !== monday.getTime()
                })
                .map((monday) => monday.getTime())
            expect(wrong).toEqual(format.includes('MM') ? [] : lastWeeks.filter(isInRange))
        })

        test.each([
            ['2027-W02', 'YYYY-[W]ww', new Date(2027, 0, 4)],
            ['2027-W2', 'YYYY-[W]w', new Date(2027, 0, 4)],
            // The year is the year of the Monday, also when the week is week 1 of the next
            ['2025-W01', 'YYYY-[W]ww', new Date(2025, 11, 29)],
            ['2026-W01', 'YYYY-[W]ww', new Date(2026, 11, 28)],
            // Two weeks have this name: 1 January and 31 December. It stays the first.
            ['2029-W01', 'YYYY-[W]ww', new Date(2029, 0, 1)],
            // The month, the quarter or the day tells the two apart
            ['2029-01-W01', 'YYYY-MM-[W]ww', new Date(2029, 0, 1)],
            ['2029-12-W01', 'YYYY-MM-[W]ww', new Date(2029, 11, 31)],
            ['2029-Q4-W01', 'YYYY-[Q]Q-[W]ww', new Date(2029, 11, 31)],
            ['2029-W01-31', 'YYYY-[W]ww-DD', new Date(2029, 11, 31)],
            // The plugin does not write these two. moment writes the first for 1 January 2022.
            ['2022-W01', 'YYYY-[W]ww', new Date(2021, 11, 27)],
            ['2026-W53', 'YYYY-[W]ww', new Date(2026, 11, 28)]
        ])('%s (%s)', (name, format, expected) => {
            expect(parseDateFromFormat(name, format)).toEqual(expected)
        })

        test('a week that does not exist is refused', () => {
            expect(parseDateFromFormat('2026-W00', 'YYYY-[W]ww')).toBeNull()
            expect(parseDateFromFormat('2026-W54', 'YYYY-[W]ww')).toBeNull()
        })

        test('with an ISO weekday, the day in that week and that year', () => {
            const format = 'YYYY-[W]ww-E'
            expect(parseDateFromFormat('2027-W02-1', format)).toEqual(new Date(2027, 0, 4))
            // The locale week starts on Sunday
            expect(formatDate(new Date(2026, 0, 4), format)).toBe('2026-W02-7')
            expect(parseDateFromFormat('2026-W02-7', format)).toEqual(new Date(2026, 0, 4))
            expect(parseDateFromFormat('2026-W01-1', format)).toEqual(new Date(2026, 11, 28))
            // 1 January and 31 December 2026: the first, as before
            expect(parseDateFromFormat('2026-W01-4', format)).toEqual(new Date(2026, 0, 1))
            // Monday of week 1 of 2022 is in 2021, and no Monday of 2022 is in week 1
            expect(parseDateFromFormat('2022-W01-1', format)).toBeNull()
        })

        test('`ww` stays the ISO week next to a week year, and `WW` everywhere', () => {
            const monday = new Date(2027, 0, 4)
            expect(parseDateFromFormat('2027-W01', 'gggg-[W]ww')).toEqual(monday)
            expect(parseDateFromFormat('2027-W1', 'GGGG-[W]w')).toEqual(monday)
            expect(parseDateFromFormat('2027 2027-W01', 'YYYY gggg-[W]ww')).toEqual(monday)
            expect(parseDateFromFormat('2027-W01', 'YYYY-[W]WW')).toEqual(monday)
            expect(parseDateFromFormat('2027-W01 05', 'YYYY-[W]WW ww')).toEqual(monday)
        })

        describe('where summer time starts on Sunday at midnight', () => {
            const timeZone = process.env['TZ']
            afterEach(() => {
                process.env['TZ'] = timeZone ?? 'Etc/UTC'
            })

            test('the date is midnight, as for every other format', () => {
                process.env['TZ'] = 'America/Santiago'
                // No midnight on Sunday 6 September 2026: the day starts at 01:00
                expect(new Date(2026, 8, 6).getHours()).toBe(1)
                expect(parseDateFromFormat('2026-W37', 'YYYY-[W]ww')).toEqual(new Date(2026, 8, 7))
            })
        })

        test('a full date still wins over the week', () => {
            expect(parseDateFromFormat('2027-01-05 W02', 'YYYY-MM-DD [W]ww')).toEqual(
                new Date(2027, 0, 5)
            )
        })
    })

    // Issue #80: `2029-W01` is the name of the first and of the last week of 2029
    describe('findEarlierPeriodWithSameName', () => {
        test.each([
            ['YYYY-[W]ww', new Date(2029, 11, 31), new Date(2029, 0, 1)],
            ['YYYY-[W]w', new Date(2024, 11, 30), new Date(2024, 0, 1)],
            ['YYYY/[W]ww', new Date(2029, 11, 31), new Date(2029, 0, 1)],
            ['YYYY-[W]ww-E', new Date(2026, 11, 31), new Date(2026, 0, 1)]
        ])('%s: %p has the name of %p', (format, date, earlier) => {
            expect(formatDate(date, format)).toBe(formatDate(earlier, format))
            expect(findEarlierPeriodWithSameName(date, format)).toEqual(earlier)
        })

        test.each([
            // The first of the two keeps its name
            ['YYYY-[W]ww', new Date(2029, 0, 1)],
            // The first week of 2026 is `2025-W01`
            ['YYYY-[W]ww', new Date(2026, 11, 28)],
            ['YYYY-[W]ww', new Date(2029, 11, 24)],
            ['YYYY-MM-[W]ww', new Date(2029, 11, 31)],
            ['YYYY/MM/YYYY-[W]ww', new Date(2029, 11, 31)],
            // A week year, or no year at all: the same note every year is what was asked for
            ['gggg-[W]ww', new Date(2029, 11, 31)],
            ['gggg/YYYY-[W]ww', new Date(2029, 11, 31)],
            ['[W]ww', new Date(2029, 11, 31)],
            // Text is no token
            ['YYYY [w]', new Date(2029, 11, 31)],
            // The ISO week next to a calendar year has the same limit, and is left as it is
            ['YYYY-[W]WW', new Date(2029, 11, 31)],
            ['YYYY-MM-DD', new Date(2029, 11, 31)]
        ])('%s: %p has a name of its own', (format, date) => {
            expect(findEarlierPeriodWithSameName(date, format)).toBeNull()
        })
    })

    // Issue #69: the tolerant parser reads a format as moment does.
    describe('tolerant parsing of moment names', () => {
        test.each([
            // The literal text ends at the last `]` before the next `[`
            ['a]b 2026-05-May', '[a]b] YYYY-MM-MMMM', new Date(2026, 4, 1)],
            ['[Q 2026-2-04', '[[Q] YYYY-Q-MM', new Date(2026, 3, 1)],
            ['202605-May', 'YYYY[]MM-MMMM', new Date(2026, 4, 1)],
            // ISO weekday: decorative after a full date, the day after a week
            ['2026-01-07 day 3', 'YYYY-MM-DD [day] E', new Date(2026, 0, 7)],
            ['2026-W02-3', 'YYYY-[W]WW-E', new Date(2026, 0, 7)],
            // Locale weekday: decorative after a full date
            ['2026-01-07 day 3', 'YYYY-MM-DD [day] e', new Date(2026, 0, 7)],
            // Timestamps are decorative
            ['2026-01-07 at 1767740400', 'YYYY-MM-DD [at] X', new Date(2026, 0, 7)],
            ['2026-01-07 at 1767740400000', 'YYYY-MM-DD [at] x', new Date(2026, 0, 7)],
            ['1969-12-31 at -43200', 'YYYY-MM-DD [at] X', new Date(1969, 11, 31)],
            // The time is decorative (date-fns refuses these formats: `MM` and `MMMM`)
            ['2026-01-January-07 AM', 'YYYY-MM-MMMM-DD A', new Date(2026, 0, 7)],
            ['2026-01-January-07 +01:00', 'YYYY-MM-MMMM-DD Z', new Date(2026, 0, 7)],
            // `_` and an apostrophe are text here too
            ['2026_05_May', 'YYYY_MM_MMMM', new Date(2026, 4, 1)],
            ["2026'05'May", "YYYY'MM[']MMMM", new Date(2026, 4, 1)],
            // A week year of two digits is not the year 26
            ['26-W2', 'gg-[W]w', new Date(2026, 0, 5)],
            ['26-W2', 'GG-[W]W', new Date(2026, 0, 5)],
            // Ordinals
            ['2026-01-January 7th', 'YYYY-MM-MMMM Do', new Date(2026, 0, 7)],
            ['2026-5th-May', 'YYYY-Mo-MMMM', new Date(2026, 4, 1)],
            ['2026 2nd', 'YYYY Wo', new Date(2026, 0, 5)],
            ['2026 2nd', 'YYYY wo', new Date(2026, 0, 5)],
            ['2026 7th day 3', 'YYYY DDDo [day] E', new Date(2026, 0, 7)],
            ['2026-04-April 2nd', 'YYYY-MM-MMMM Qo', new Date(2026, 3, 1)]
        ])('%s (%s)', (name, format, expected) => {
            expect(parseDateFromFormat(name, format)).toEqual(expected)
        })

        test('a weekday of a calendar year is refused when it lies in another year', () => {
            // 1 January 2027 is in week 53 of 2026. Read as week 53 of 2027, its name
            // would be a day of January 2028.
            const name = formatDate(new Date(2027, 0, 1), 'YYYY-[W]WW-E')
            expect(name).toBe('2027-W53-5')
            expect(parseDateFromFormat(name, 'YYYY-[W]WW-E')).toBeNull()
            // 29 December 2025 is in week 1 of 2026
            expect(parseDateFromFormat('2025-W01-1', 'YYYY-[W]WW-E')).toBeNull()
            // The ISO week year says which week is meant
            expect(parseDateFromFormat('2026-W53-5', 'GGGG-[W]WW-E')).toEqual(new Date(2027, 0, 1))
        })

        test('a week with a locale weekday is refused, not read as its Monday', () => {
            // `e` is 0-6 in moment and 1-7 here: which day it means is not known
            expect(parseDateFromFormat('2026-W02-3', 'GGGG-[W]WW-e')).toBeNull()
            expect(parseDateFromFormat('2026-W02-3', 'YYYY-[W]ww-e')).toBeNull()
        })

        test('a letter without brackets is still accepted as text', () => {
            const expected = new Date(2026, 0, 5)
            for (const text of [
                'Vitamin E',
                'Project X',
                'Plan A',
                'Extra',
                'Box',
                'Zen',
                'Note'
            ]) {
                expect(parseDateFromFormat(`${text} 2026-01-05`, `${text} YYYY-MM-DD`)).toEqual(
                    expected
                )
            }
        })
    })

    describe('formatDateAsFilename', () => {
        test('extracts filename from daily format with path', () => {
            const date = new Date(2024, 0, 15) // January 15, 2024
            expect(formatDateAsFilename(date, 'YYYY/WW/YYYY-MM-DD')).toBe('2024-01-15')
        })

        test('extracts filename from weekly format with path', () => {
            const date = new Date(2024, 0, 15) // January 15, 2024 (week 3)
            expect(formatDateAsFilename(date, 'YYYY/gggg-[W]ww')).toBe('2024-W03')
        })

        test('extracts filename from monthly format with path', () => {
            const date = new Date(2024, 5, 1) // June 1, 2024
            expect(formatDateAsFilename(date, 'YYYY/YYYY-MM')).toBe('2024-06')
        })

        test('extracts filename from quarterly format with path', () => {
            const date = new Date(2024, 3, 1) // April 1, 2024 (Q2)
            expect(formatDateAsFilename(date, 'YYYY/YYYY-[Q]Q')).toBe('2024-Q2')
        })

        test('returns full string when no path separator', () => {
            const date = new Date(2024, 0, 15)
            expect(formatDateAsFilename(date, 'YYYY-MM-DD')).toBe('2024-01-15')
        })

        test('handles deeply nested paths', () => {
            const date = new Date(2024, 0, 15)
            expect(formatDateAsFilename(date, 'YYYY/MM/DD/YYYY-MM-DD')).toBe('2024-01-15')
        })
    })

    describe('getPeriodSuffix', () => {
        test('returns day name for daily period', () => {
            const date = new Date(2024, 11, 17) // December 17, 2024 (Tuesday)
            expect(getPeriodSuffix(date, 'daily')).toBe('(Tuesday)')
        })

        test('returns week number for weekly period', () => {
            const date = new Date(2024, 11, 17) // December 17, 2024 (week 51)
            expect(getPeriodSuffix(date, 'weekly')).toBe('(Week 51)')
        })

        test('returns month name for monthly period', () => {
            const date = new Date(2024, 11, 1) // December 2024
            expect(getPeriodSuffix(date, 'monthly')).toBe('(December)')
        })

        test('returns quarter for quarterly period', () => {
            const date = new Date(2024, 3, 1) // April 2024 (Q2)
            expect(getPeriodSuffix(date, 'quarterly')).toBe('(Q2)')
        })

        test('returns empty string for yearly period', () => {
            const date = new Date(2024, 0, 1)
            expect(getPeriodSuffix(date, 'yearly')).toBe('')
        })

        test('returns correct day name for different days of the week', () => {
            // Monday
            expect(getPeriodSuffix(new Date(2024, 11, 16), 'daily')).toBe('(Monday)')
            // Wednesday
            expect(getPeriodSuffix(new Date(2024, 11, 18), 'daily')).toBe('(Wednesday)')
            // Friday
            expect(getPeriodSuffix(new Date(2024, 11, 20), 'daily')).toBe('(Friday)')
            // Sunday
            expect(getPeriodSuffix(new Date(2024, 11, 22), 'daily')).toBe('(Sunday)')
        })

        test('returns correct quarter for each quarter', () => {
            expect(getPeriodSuffix(new Date(2024, 0, 1), 'quarterly')).toBe('(Q1)') // January
            expect(getPeriodSuffix(new Date(2024, 3, 1), 'quarterly')).toBe('(Q2)') // April
            expect(getPeriodSuffix(new Date(2024, 6, 1), 'quarterly')).toBe('(Q3)') // July
            expect(getPeriodSuffix(new Date(2024, 9, 1), 'quarterly')).toBe('(Q4)') // October
        })

        test('returns correct month name for each month', () => {
            expect(getPeriodSuffix(new Date(2024, 0, 1), 'monthly')).toBe('(January)')
            expect(getPeriodSuffix(new Date(2024, 5, 1), 'monthly')).toBe('(June)')
            expect(getPeriodSuffix(new Date(2024, 11, 1), 'monthly')).toBe('(December)')
        })
    })

    describe('formatFilenameWithSuffix', () => {
        test('formats daily filename with day name suffix', () => {
            const date = new Date(2024, 11, 17) // December 17, 2024 (Tuesday)
            expect(formatFilenameWithSuffix(date, 'YYYY/WW/YYYY-MM-DD', 'daily')).toBe(
                '2024-12-17 (Tuesday)'
            )
        })

        test('formats weekly filename with week number suffix', () => {
            const date = new Date(2024, 11, 17) // December 17, 2024 (week 51)
            expect(formatFilenameWithSuffix(date, 'YYYY/gggg-[W]ww', 'weekly')).toBe(
                '2024-W51 (Week 51)'
            )
        })

        test('formats monthly filename with month name suffix', () => {
            const date = new Date(2024, 11, 1) // December 2024
            expect(formatFilenameWithSuffix(date, 'YYYY/YYYY-MM', 'monthly')).toBe(
                '2024-12 (December)'
            )
        })

        test('formats quarterly filename with quarter suffix', () => {
            const date = new Date(2024, 3, 1) // April 2024 (Q2)
            expect(formatFilenameWithSuffix(date, 'YYYY/YYYY-[Q]Q', 'quarterly')).toBe(
                '2024-Q2 (Q2)'
            )
        })

        test('formats yearly filename without suffix', () => {
            const date = new Date(2024, 0, 1)
            expect(formatFilenameWithSuffix(date, 'YYYY', 'yearly')).toBe('2024')
        })

        test('handles formats without path separators', () => {
            const date = new Date(2024, 11, 17)
            expect(formatFilenameWithSuffix(date, 'YYYY-MM-DD', 'daily')).toBe(
                '2024-12-17 (Tuesday)'
            )
        })
    })

    describe('doesPeriodOverlapParent', () => {
        describe('weekly periods overlapping months', () => {
            test('week fully within month overlaps', () => {
                // Week of Jan 6-12, 2025 (fully within January)
                const weekDate = new Date(2025, 0, 6) // Monday Jan 6
                const monthStart = new Date(2025, 0, 1)
                const monthEnd = new Date(2025, 0, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', monthStart, monthEnd)).toBe(true)
            })

            test('week starting in previous month overlaps with current month', () => {
                // Week of Dec 30, 2024 - Jan 5, 2025 (2025-W01)
                // Should overlap with January 2025
                const weekDate = new Date(2024, 11, 30) // Monday Dec 30
                const janStart = new Date(2025, 0, 1)
                const janEnd = new Date(2025, 0, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', janStart, janEnd)).toBe(true)
            })

            test('week ending in next month overlaps with current month', () => {
                // Week of Dec 30, 2024 - Jan 5, 2025 (2025-W01)
                // Should also overlap with December 2024
                const weekDate = new Date(2024, 11, 30) // Monday Dec 30
                const decStart = new Date(2024, 11, 1)
                const decEnd = new Date(2024, 11, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', decStart, decEnd)).toBe(true)
            })

            test('week before month does not overlap', () => {
                // Week of Dec 23-29, 2024
                const weekDate = new Date(2024, 11, 23) // Monday Dec 23
                const janStart = new Date(2025, 0, 1)
                const janEnd = new Date(2025, 0, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', janStart, janEnd)).toBe(false)
            })

            test('week after month does not overlap', () => {
                // Week of Feb 3-9, 2025
                const weekDate = new Date(2025, 1, 3) // Monday Feb 3
                const janStart = new Date(2025, 0, 1)
                const janEnd = new Date(2025, 0, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', janStart, janEnd)).toBe(false)
            })
        })

        describe('leap year handling', () => {
            test('week spanning Feb-Mar in leap year 2024 overlaps with February', () => {
                // 2024 is a leap year (Feb has 29 days)
                // Week of Feb 26 - Mar 3, 2024
                const weekDate = new Date(2024, 1, 26) // Monday Feb 26
                const febStart = new Date(2024, 1, 1)
                const febEnd = new Date(2024, 1, 29) // Feb 29 in leap year
                expect(doesPeriodOverlapParent(weekDate, 'weekly', febStart, febEnd)).toBe(true)
            })

            test('week spanning Feb-Mar in leap year 2024 overlaps with March', () => {
                // Week of Feb 26 - Mar 3, 2024
                const weekDate = new Date(2024, 1, 26) // Monday Feb 26
                const marStart = new Date(2024, 2, 1)
                const marEnd = new Date(2024, 2, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', marStart, marEnd)).toBe(true)
            })

            test('week spanning Feb-Mar in non-leap year 2025 overlaps with February', () => {
                // 2025 is not a leap year (Feb has 28 days)
                // Week of Feb 24 - Mar 2, 2025
                const weekDate = new Date(2025, 1, 24) // Monday Feb 24
                const febStart = new Date(2025, 1, 1)
                const febEnd = new Date(2025, 1, 28) // Feb 28 in non-leap year
                expect(doesPeriodOverlapParent(weekDate, 'weekly', febStart, febEnd)).toBe(true)
            })

            test('week spanning Feb-Mar in non-leap year 2025 overlaps with March', () => {
                // Week of Feb 24 - Mar 2, 2025
                const weekDate = new Date(2025, 1, 24) // Monday Feb 24
                const marStart = new Date(2025, 2, 1)
                const marEnd = new Date(2025, 2, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', marStart, marEnd)).toBe(true)
            })

            test('week fully in February leap year does not overlap with March', () => {
                // Week of Feb 19-25, 2024 (fully within Feb in leap year)
                const weekDate = new Date(2024, 1, 19) // Monday Feb 19
                const marStart = new Date(2024, 2, 1)
                const marEnd = new Date(2024, 2, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', marStart, marEnd)).toBe(false)
            })
        })

        describe('year boundary handling', () => {
            test('first week of 2025 (starting Dec 30, 2024) overlaps with 2025', () => {
                // 2025-W01 starts on Monday Dec 30, 2024
                const weekDate = new Date(2024, 11, 30)
                const yearStart = new Date(2025, 0, 1)
                const yearEnd = new Date(2025, 11, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', yearStart, yearEnd)).toBe(true)
            })

            test('first week of 2025 (starting Dec 30, 2024) overlaps with 2024', () => {
                // 2025-W01 starts on Monday Dec 30, 2024
                const weekDate = new Date(2024, 11, 30)
                const yearStart = new Date(2024, 0, 1)
                const yearEnd = new Date(2024, 11, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', yearStart, yearEnd)).toBe(true)
            })

            test('last week of 2024 does not overlap with 2025', () => {
                // Week of Dec 23-29, 2024 (last full week of 2024)
                const weekDate = new Date(2024, 11, 23)
                const yearStart = new Date(2025, 0, 1)
                const yearEnd = new Date(2025, 11, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', yearStart, yearEnd)).toBe(false)
            })
        })

        describe('quarterly boundaries', () => {
            test('week spanning Q1-Q2 boundary overlaps with Q1', () => {
                // Week of Mar 31 - Apr 6, 2025
                const weekDate = new Date(2025, 2, 31) // Monday Mar 31
                const q1Start = new Date(2025, 0, 1)
                const q1End = new Date(2025, 2, 31)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', q1Start, q1End)).toBe(true)
            })

            test('week spanning Q1-Q2 boundary overlaps with Q2', () => {
                // Week of Mar 31 - Apr 6, 2025
                const weekDate = new Date(2025, 2, 31) // Monday Mar 31
                const q2Start = new Date(2025, 3, 1)
                const q2End = new Date(2025, 5, 30)
                expect(doesPeriodOverlapParent(weekDate, 'weekly', q2Start, q2End)).toBe(true)
            })
        })
    })

    describe('getPreviousPeriod', () => {
        test('daily goes back one day', () => {
            expect(getPreviousPeriod(new Date(2025, 5, 20), 'daily')).toEqual(new Date(2025, 5, 19))
        })

        test('daily crosses month boundary', () => {
            expect(getPreviousPeriod(new Date(2025, 5, 1), 'daily')).toEqual(new Date(2025, 4, 31))
        })

        test('weekly goes back seven days', () => {
            expect(getPreviousPeriod(new Date(2025, 5, 20), 'weekly')).toEqual(
                new Date(2025, 5, 13)
            )
        })

        test('monthly goes back one month', () => {
            expect(getPreviousPeriod(new Date(2025, 5, 15), 'monthly')).toEqual(
                new Date(2025, 4, 15)
            )
        })

        test('monthly crosses year boundary', () => {
            expect(getPreviousPeriod(new Date(2025, 0, 15), 'monthly')).toEqual(
                new Date(2024, 11, 15)
            )
        })

        test('quarterly goes back three months', () => {
            expect(getPreviousPeriod(new Date(2025, 5, 15), 'quarterly')).toEqual(
                new Date(2025, 2, 15)
            )
        })

        test('yearly goes back one year', () => {
            expect(getPreviousPeriod(new Date(2025, 5, 15), 'yearly')).toEqual(
                new Date(2024, 5, 15)
            )
        })
    })
})
