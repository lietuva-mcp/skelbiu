import { ArgumentError } from '#errors/argument-error'

export const DEFAULT_LISTINGS = 10
export const MAX_LISTINGS = 20
export const MAX_QUERY = 200

/** A skelbiu_search call, believed: the words as asked, the search's path, its price bounds and the limit. */
export type Search = {
  words: string
  path: string
  minPrice: number | null
  maxPrice: number | null
  limit: number
}

/**
 * A skelbiu_search call's arguments, checked against what the tool lists: a client does not hold a call to the
 * schema, and a bound nobody could mean would otherwise be asked of the site.
 */
export function searchFrom(args: Record<string, unknown>): Search {
  const words = text('query', args.query).trim()
  const minPrice = whole('min_price', args.min_price)
  const maxPrice = whole('max_price', args.max_price)
  const limit = whole('limit', args.limit) ?? DEFAULT_LISTINGS
  if (words === '' || [...words].length > MAX_QUERY) {
    throw new ArgumentError(`query must be 1 to ${MAX_QUERY} characters`)
  }
  const slug = slugOf(words)
  if (slug === '') {
    throw new ArgumentError(
      'query must hold letters or digits the site searches by, such as "dviratis"',
    )
  }
  if ((minPrice !== null && minPrice < 0) || (maxPrice !== null && maxPrice < 0)) {
    throw new ArgumentError('a price must not be negative')
  }
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    throw new ArgumentError('min_price must not exceed max_price')
  }
  if (limit < 1 || limit > MAX_LISTINGS) {
    throw new ArgumentError(`limit must be 1 to ${MAX_LISTINGS}`)
  }
  return { words, path: `/paieska/${slug}/`, minPrice, maxPrice, limit }
}

/** The search page's address: its path, and the price bounds by the names the site's own filter sends. */
export function searchUrl(search: Search, origin: URL): URL {
  const url = new URL(search.path, origin)
  if (search.minPrice !== null) url.searchParams.set('cost_min', String(search.minPrice))
  if (search.maxPrice !== null) url.searchParams.set('cost_max', String(search.maxPrice))
  return url
}

/**
 * Words as the site's own search pages name them: lower case, Lithuanian letters as their Latin base, a hyphen
 * between words. robots.txt allows these pages, and disallows the keywords= form of the same search.
 */
export function slugOf(words: string): string {
  return words
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** An argument that is not the type the tool lists: said as the call's shape being wrong. */
function misshapen(problem: string): ArgumentError {
  return new ArgumentError(`the arguments are not the shape skelbiu_search takes: ${problem}`)
}

/** A string argument, or "" where it is left out. */
function text(name: string, value: unknown): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw misshapen(`${name} must be a string`)
  return value
}

/** A whole-number argument, or null where it is left out. */
function whole(name: string, value: unknown): number | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw misshapen(`${name} must be a whole number`)
  }
  return value
}
