/** A listing's page: its slug, then its id; a link someone shares may leave the slug out. */
export const LISTING_PATH = /^\/skelbimai\/(?:[^/]+-)?([1-9]\d{0,11})\.html$/

/** The listing id of a path, or null for a path that is no listing. */
export function listingId(path: string): string | null {
  return LISTING_PATH.exec(path)?.[1] ?? null
}

/**
 * The page path of a listing on the site as someone copied it: with or without its scheme, www or m, its query and
 * fragment dropped. Its host must be the site's, in any case, so a lookalike domain is no listing.
 */
export function listingAt(link: string, origin: URL): string | null {
  const trimmed = link.trim()
  const parsed = parsedUrl(trimmed.includes('://') ? trimmed : `https://${trimmed}`, null)
  if (parsed === null || parsed.username !== '' || parsed.password !== '') return null
  if (listingId(parsed.pathname) === null) return null
  const base = origin.host.toLowerCase().replace(/^www\./, '')
  const asked = parsed.host.toLowerCase()
  return [base, `www.${base}`, `m.${base}`].includes(asked) ? parsed.pathname : null
}

/** The address text names, relative to base where there is one, or null for none. */
export function parsedUrl(text: string, base: URL | null): URL | null {
  try {
    return new URL(text, base ?? undefined)
  } catch {
    return null
  }
}
