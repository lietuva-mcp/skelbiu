import { UnreadableError } from '#errors/unreadable-error'
import { withoutContacts } from '#site/contacts'
import { plain, unescaped } from '#site/html'
import type { Page } from '#site/reader'
import { dayOf } from '#skelbiu/dates'
import { listingId, parsedUrl } from '#skelbiu/site'

/** Which site a listing is on: Skelbiu.lt's search also shows Autoplius.lt's cars, whose links lead there. */
export type Home = 'Skelbiu.lt' | 'Autoplius.lt'

/** One listing as the search shows it, in the site's own words. */
export type Listing = {
  id: string
  url: string
  title: string
  /** The search's short facts, such as "2013 m., Benzinas, 258640 km"; "" where it shows none. */
  details: string
  price: string
  place: string
  updated: string
  /** Its seller paid to show it first: the site's star, which says nothing of how well it matches. */
  promoted: boolean
  home: Home
}

/**
 * A search page's first listings, how many the whole search holds (null where the page does not say), and whether a
 * page follows it.
 */
export type Results = { listings: Listing[]; total: number | null; more: boolean }

/** The listings one call answers, and how many promoted ones of the page it left out. */
export type Shown = Results & { leftOut: number }

/** The search's own "nothing found": only it proves a search found nothing. */
const EMPTY = 'id="notFoundAdsArea"'
const TILE = /<a\s+href="([^"]*)"[^>]*?\bdata-item-id="(\d+)"[^>]*>(.*?)<\/a>/gs
const TITLE = /<div class="title">(.*?)<\/div>/s
const PRICE = /<div class="price-item">(?:<div class="price">([^<]*)<\/div>)?/
const PLACE_AND_DAY = /<div class="second-line">([^<]*)<\/div>/
const DETAIL = /<div class='param'>([^<]*)<\/div>/g
const ON_AUTOPLIUS = '<div class="autoplius"'
const STAR = '<div class="star">'
const TOTAL = /<div class="sticky-search-title">.*?<i>\((\d[\d\s]*)\)<\/i>/s
const NEXT = '<link rel="next"'

/** A search page's listings, in the page's order; a page that is neither listings nor nothing found is unreadable. */
export function readResults(page: Page, read: Date): Results {
  if (page.text.includes(EMPTY)) return { listings: [], total: 0, more: false }
  const listings: Listing[] = []
  for (const [, href = '', id = '', tile = ''] of page.text.matchAll(TILE)) {
    listings.push(listingFrom({ href: unescaped(href), id, tile }, page.at, read))
  }
  if (listings.length === 0) throw new UnreadableError()
  return { listings, total: totalOf(page.text), more: page.text.includes(NEXT) }
}

/** The page's listings a call answers: the promoted ones left out where it asked, then cut at its limit. */
export function shown(results: Results, asked: { withoutPromoted: boolean; limit: number }): Shown {
  const kept = asked.withoutPromoted
    ? results.listings.filter((listing) => !listing.promoted)
    : results.listings
  return {
    ...results,
    listings: kept.slice(0, asked.limit),
    leftOut: results.listings.length - kept.length,
  }
}

/** How many listings the whole search holds, as the page says, or null where it does not. */
export function totalOf(text: string): number | null {
  const total = TOTAL.exec(text)?.[1]
  return total === undefined ? null : Number(total.replace(/\s/g, ''))
}

type Tile = { href: string; id: string; tile: string }

/** One tile's listing; a tile missing a title, its place or its own page is an error, not a gap. */
function listingFrom({ href, id, tile }: Tile, at: URL, read: Date): Listing {
  const url = parsedUrl(href, at)
  const title = withoutContacts(plain(TITLE.exec(tile)?.[1] ?? ''))
  const placeAndDay = plain(PLACE_AND_DAY.exec(tile)?.[1] ?? '')
  const comma = placeAndDay.lastIndexOf(', ')
  if (url === null || url.origin !== at.origin || listingId(url.pathname) !== id) {
    throw new UnreadableError()
  }
  if (title === '' || comma < 1) throw new UnreadableError()
  return {
    id,
    url: `${url.origin}${url.pathname}`,
    title,
    details: [...tile.matchAll(DETAIL)].map((detail) => plain(detail[1] ?? '')).join(', '),
    price: plain(PRICE.exec(tile)?.[1] ?? ''),
    place: placeAndDay.slice(0, comma),
    updated: dayOf(placeAndDay.slice(comma + 2), read),
    promoted: tile.includes(STAR),
    home: tile.includes(ON_AUTOPLIUS) ? 'Autoplius.lt' : 'Skelbiu.lt',
  }
}
