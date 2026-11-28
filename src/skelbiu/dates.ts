/** Lithuanian months as a date names them, "lapkričio 15 d.", January first. */
const MONTHS = [
  'sausio',
  'vasario',
  'kovo',
  'balandžio',
  'gegužės',
  'birželio',
  'liepos',
  'rugpjūčio',
  'rugsėjo',
  'spalio',
  'lapkričio',
  'gruodžio',
]

const AGO = /^prieš (\d{1,4}) (min|val|d)\.$/
const DAY = /^(?:(\d{4}) m\. )?([a-ząčęėįšųūž]+) (\d{1,2}) d\.$/
const ISO = /^\d{4}-\d{2}-\d{2}$/
const HOUR_MS = 3_600_000
const SPAN_MS: Record<string, number> = { min: 60_000, val: HOUR_MS, d: 24 * HOUR_MS }

/**
 * The day the site's own words name, as YYYY-MM-DD in Lithuania's time: "prieš 3 val.", "prieš 2 d.",
 * "lapkričio 15 d." (this year, or last where that day is still ahead). Words in any other form stay as they are.
 */
export function dayOf(words: string, read: Date): string {
  const text = words.trim()
  if (ISO.test(text)) return text
  const ago = AGO.exec(text)
  if (ago !== null) {
    return vilniusDay(new Date(read.getTime() - Number(ago[1]) * (SPAN_MS[ago[2] ?? ''] ?? 0)))
  }
  const day = DAY.exec(text)
  const month = MONTHS.indexOf(day?.[2] ?? '')
  if (day === null || month < 0) return text
  const today = vilniusDay(read)
  const year = day[1] ?? today.slice(0, 4)
  const named = `${year}-${pad(month + 1)}-${pad(Number(day[3]))}`
  if (!isDay(named)) return text
  return day[1] === undefined && named > today ? `${Number(year) - 1}${named.slice(4)}` : named
}

/** Whether YYYY-MM-DD is a day the calendar has: no 30 February, no 99 March. */
function isDay(text: string): boolean {
  const parsed = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === text
}

/** The calendar day at instant in Lithuania, where the site's own times are. */
function vilniusDay(instant: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vilnius' }).format(instant)
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}
