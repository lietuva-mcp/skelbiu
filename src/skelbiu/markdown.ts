import { fields, heading, link, MISSING, quoted, sourceLine, table } from '#site/markdown'
import { PAGE_SIZE, type Search } from '#skelbiu/args'
import type { Item } from '#skelbiu/item'
import type { Shown } from '#skelbiu/results'

const SITE = 'Skelbiu.lt'
const SOURCE = `${SITE}, public pages`
const ELSEWHERE =
  "A listing on Autoplius.lt is Autoplius's own, shown in Skelbiu.lt's search: its link leads there."

/** A search's answer: a heading naming the search, a row per listing, and the source; nothing found is a sentence. */
export function searchMarkdown(search: Search, results: Shown, read: Date): string {
  const { listings, total, more, leftOut } = results
  const source = sourceLine(SOURCE, read)
  const next = more ? [`More on page ${search.page + 1}.`] : []
  if (listings.length === 0 && leftOut > 0) {
    const all = `Every listing on page ${search.page} of "${search.words}" on ${SITE} is promoted, and all ${leftOut} were left out.`
    return [[all, ...next].join(' '), source].join('\n\n')
  }
  if (listings.length === 0) {
    const nothing = [`No listings for "${search.words}" on ${SITE}`, ...prices(search)].join(', ')
    return [`${nothing}.`, source].join('\n\n')
  }
  const count = total === null ? `${listings.length}` : `${listings.length} of ${total}`
  const without = search.withoutPromoted ? ['without promoted'] : []
  const rows = listings.map((listing) => [
    listing.id,
    listing.title,
    listing.details,
    listing.price,
    listing.place,
    listing.updated,
    listing.promoted ? 'yes' : 'no',
    listing.home,
    link(listing.url),
  ])
  const elsewhere = listings.some((listing) => listing.home !== SITE) ? [ELSEWHERE] : []
  const asked = [`"${search.words}"`, ...prices(search), ...without, `page ${search.page}`, count]
  return [
    heading(`${SITE}: ${asked.join(', ')}`),
    table(
      ['ID', 'Title', 'Details', 'Price', 'Place', 'Updated', 'Promoted', 'Site', 'Link'],
      rows,
    ),
    ...promotedNote(search, results),
    ...elsewhere,
    ...next,
    source,
  ].join('\n\n')
}

/** What the answer says of promoted listings: how many it shows, or how many it left out; nothing where none. */
function promotedNote(search: Search, results: Shown): string[] {
  if (search.withoutPromoted) {
    const { leftOut } = results
    if (leftOut === 0) return []
    return [
      leftOut === 1
        ? '1 promoted listing on this page was left out.'
        : `${leftOut} promoted listings on this page were left out.`,
    ]
  }
  const promoted = results.listings.filter((listing) => listing.promoted).length
  if (promoted === 0) return []
  const verb = promoted === 1 ? 'is' : 'are'
  return [
    `${promoted} of these ${verb} promoted: their sellers paid to show them first, which says nothing of how well ` +
      'they match.',
  ]
}

/** A page past the search's last, which the site answers with its first: a sentence, never that page's listings. */
export function pastLastMarkdown(search: Search, total: number | null, read: Date): string {
  const all = total === null ? '' : `: ${total} listings in all, ${PAGE_SIZE} a page`
  const past = `Page ${search.page} of "${search.words}" on ${SITE} is past its last${all}.`
  return [past, sourceLine(SOURCE, read)].join('\n\n')
}

/** A listing's answer: its values as label lines, its details as a table, the seller's text quoted, and the source. */
export function itemMarkdown(item: Item, read: Date): string {
  const details =
    item.details.length === 0
      ? MISSING
      : table(
          ['Detail', 'Value'],
          item.details.map((detail) => [detail.name, detail.value]),
        )
  return [
    heading(`${item.title} (${item.id})`),
    fields([
      ['Price', item.price],
      ['Place', item.place],
      ['Updated', item.updated],
      ['Link', link(item.url)],
    ]),
    '### Details',
    details,
    '### Description',
    quoted(item.description),
    sourceLine(SOURCE, read),
  ].join('\n\n')
}

/** The price bounds as asked, none, one or both: "2000 to 5000 €", "from 2000 €", "up to 5000 €". */
function prices(search: Search): string[] {
  const { minPrice, maxPrice } = search
  if (minPrice !== null && maxPrice !== null) return [`${minPrice} to ${maxPrice} €`]
  if (minPrice !== null) return [`from ${minPrice} €`]
  if (maxPrice !== null) return [`up to ${maxPrice} €`]
  return []
}
