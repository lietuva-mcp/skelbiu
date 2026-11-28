import { readFileSync } from 'node:fs'

/** A page saved from Skelbiu.lt and trimmed, its seller's name, phones and codes made up; outside src/, unlinted. */
function fixture(name: string): string {
  return readFileSync(new URL(`../../fixtures/${name}`, import.meta.url), 'utf8')
}

/** "volkswagen golf" from 2000 to 5000 €: three listings, one of Autoplius.lt's, and a service with no price. */
export const SEARCH_PAGE = fixture('search.html')
/** The site's own "nothing found". */
export const EMPTY_PAGE = fixture('empty.html')
/** A car, with its details, its features and a description holding a phone. */
export const CAR_PAGE = fixture('item-car.html')
/** Goods, with one detail, a description in paragraphs and a seller's name in the page. */
export const GOODS_PAGE = fixture('item-goods.html')

/** The car's page with nothing optional left: no price, town, update, details or description. */
export const BARE_PAGE = CAR_PAGE.replace('ID: 88246900', 'ID: 5')
  .replace(/<p class="price">[^<]*<\/p>/, '')
  .replace(/<p class="cities">.*?<\/p>/s, '')
  .replace(/<div class="block renewed">.*?<\/div>/s, '')
  .replace(/<div class="details-container.*?(?=<div class="item-description)/s, '')
  .replace(/<div class="item-description.*?<\/div>\s*<\/div>/s, '')

/** The search page with its one listing nobody paid to show first taken out. */
export const PROMOTED_ONLY_PAGE = SEARCH_PAGE.replace(
  /<a href="\/skelbimai\/volkswagen-golf-88108874\.html".*?<\/a>/s,
  '',
)

/** A search page whose first listing's title is text, its other listings as they are. */
export function searchWithTitle(title: string): string {
  return SEARCH_PAGE.replace(
    /(<div class="title">)Parduodamas <em>Golf<\/em> automobilis/g,
    `$1${title}`,
  )
}

/** A search page whose first listing links to href instead of its own page. */
export function searchWithLink(href: string): string {
  return SEARCH_PAGE.replace('/skelbimai/parduodamas-golf-automobilis-88246900.html', href)
}

export const CHANGED_PAGE = '<!doctype html><html><body><h1>Puslapis pasikeitė</h1></body></html>'

export const CHALLENGE_PAGE =
  '<!doctype html><html><head><title>Just a moment...</title></head><body>Checking your browser.</body></html>'
