import { UnreadableError } from '#errors/unreadable-error'
import { withoutContacts } from '#site/contacts'
import { plain } from '#site/html'
import type { Page } from '#site/reader'
import { dayOf } from '#skelbiu/dates'

/**
 * One listing's page: what the listing says. The page also carries the seller's name or masked phone and how long
 * they have been on the site, which nothing here reads: this server contacts nobody, and an agent has no use for them.
 */
export type Item = {
  id: string
  url: string
  title: string
  price: string
  /** The place the listing names, the seller's and so, mostly, the thing's. */
  place: string
  updated: string
  details: Detail[]
  description: string
}

/** One of the listing's details, its label and value in Lithuanian. */
export type Detail = { name: string; value: string }

const PAGE_ID = /<div class="block id">.*?ID:\s*(\d+)\s*<\/div>/s
const TITLE = /<h1>(.*?)<\/h1>/s
const PRICE = /<p class="price">(.*?)<\/p>/s
const PLACE = /<p class="cities">(.*?)<\/p>/s
const UPDATED = /<div class="block renewed">\s*Atnaujintas\s+(.*?)<\/div>/s
const DETAIL_ROW = /<div class="details-row">\s*<label>(.*?)<\/label>\s*<span>(.*?)<\/span>/gs
const FEATURES =
  /<div class="details-row features-list">\s*<label>(.*?)<\/label>\s*<div class="values">(.*?)<\/div>/gs
const FEATURE = /<span>(.*?)<\/span>/gs
const DESCRIPTION = /<div class="description">(.*?)<\/div>/s
const LINE_BREAK = /<br\s*\/?>/gi
const TAG = /<[^>]*>/g

/** The listing on the page read from at, which must say it is listing id: a page with no listing is an error. */
export function readItem(page: Page, id: string, read: Date): Item {
  const text = page.text
  const title = withoutContacts(plain(TITLE.exec(text)?.[1] ?? ''))
  if (PAGE_ID.exec(text)?.[1] !== id || title === '') throw new UnreadableError()
  const updated = plain(UPDATED.exec(text)?.[1] ?? '')
  return {
    id,
    url: `${page.at.origin}${page.at.pathname}`,
    title,
    price: plain(PRICE.exec(text)?.[1] ?? ''),
    place: plain(PLACE.exec(text)?.[1] ?? ''),
    updated: updated === '' ? '' : dayOf(updated, read),
    details: details(text),
    description: withoutContacts(paragraphs(DESCRIPTION.exec(text)?.[1] ?? '')),
  }
}

/** The listing's details, then its features as one row; the site's own calls to act ("Klausti pardavėjo »") left out. */
function details(text: string): Detail[] {
  const rows: Detail[] = []
  for (const [, label = '', value = ''] of text.matchAll(DETAIL_ROW)) {
    rows.push({ name: name(label), value: withoutContacts(plain(value)) })
  }
  for (const [, label = '', values = ''] of text.matchAll(FEATURES)) {
    const features = [...values.matchAll(FEATURE)].map((feature) => plain(feature[1] ?? ''))
    rows.push({ name: name(label), value: features.filter((f) => f !== '').join(', ') })
  }
  return rows.filter((row) => row.name !== '' && row.value !== '' && !row.value.includes('»'))
}

function name(label: string): string {
  return plain(label).replace(/:$/, '')
}

/** The seller's description as text, a line for each of their lines, the blank ones dropped. */
function paragraphs(markup: string): string {
  return markup
    .replace(LINE_BREAK, '\n')
    .replace(TAG, '')
    .split('\n')
    .map(plain)
    .filter((line) => line !== '')
    .join('\n')
}
