import type { ServerResponse } from 'node:http'
import { configFrom } from '#config'
import { serverFor } from '#serve'
import { Client } from '#test/client'
import { FakeSite, html, redirect } from '#test/fake-site'
import {
  BARE_PAGE,
  CAR_PAGE,
  CHALLENGE_PAGE,
  CHANGED_PAGE,
  EMPTY_PAGE,
  GOODS_PAGE,
  PROMOTED_ONLY_PAGE,
  SEARCH_PAGE,
  searchWithLink,
  searchWithTitle,
} from '#test/pages'

/** A promise and the function that settles it. */
type Latch = { done: Promise<void>; open: () => void }

function latch(): Latch {
  let open: () => void = () => undefined
  const done = new Promise<void>((resolve) => {
    open = resolve
  })
  return { done, open }
}

export type World = {
  client: Client
  site: FakeSite
  /** Another origin, which a redirect must never reach. */
  elsewhere: FakeSite
  /** The slow search reached the site, and the site saw it dropped. */
  slow: { asked: Promise<void>; dropped: Promise<void> }
}

/** Every answer is read at this moment: noon in Vilnius on 2026-11-28. */
export const NOW = new Date('2026-11-28T10:00:00Z')

/** Where the fake site sends listing 2: Autoplius.lt, whose listings Skelbiu.lt shows in its search. */
export const AUTOPLIUS_LISTING =
  'https://autoplius.lt/skelbimai/volkswagen-golf-2009-dyzelinas-32521022.html'

type Answer = (response: ServerResponse, origins: { elsewhere: string }) => void

/** How the fake site answers its search, by the search page's words. */
const SEARCHES: Record<string, Answer> = {
  'volkswagen-golf': (response) => html(response, SEARCH_PAGE),
  promoted: (response) => html(response, PROMOTED_ONLY_PAGE),
  nothing: (response) => html(response, EMPTY_PAGE),
  changed: (response) => html(response, CHANGED_PAGE),
  untitled: (response) => html(response, searchWithTitle(' <em></em> ')),
  contacts: (response) =>
    html(
      response,
      searchWithTitle(
        'Dviratis 2019 m., 4500 km: skambinti 8 612 34567, +370 612 34567, ana@example.org',
      ),
    ),
  offsite: (response, { elsewhere }) =>
    html(response, searchWithLink(`${elsewhere}/skelbimai/dviratis-1.html`)),
  unlinked: (response) => html(response, searchWithLink('/kategorijos/transportas/')),
  huge: (response) => html(response, 'x'.repeat(13 * 1024 * 1024)),
  403: (response) => html(response, '', 403),
  429: (response) => html(response, '', 429),
  503: (response) => html(response, '', 503),
  challenge: (response) => {
    response.writeHead(403, { 'content-type': 'text/html', 'cf-mitigated': 'challenge' })
    response.end(CHALLENGE_PAGE)
  },
  moved: (response) => redirect(response, '/paieska/volkswagen-golf/'),
  away: (response, { elsewhere }) => redirect(response, `${elsewhere}/paieska/volkswagen-golf/`),
  loop: (response) => redirect(response, '/paieska/loop/'),
}

/** How the fake site answers a search's later page, by its words and number. */
const PAGES: Record<string, Answer> = {
  // The last page: no rel="next" past it.
  'volkswagen-golf/2': (response) =>
    html(response, SEARCH_PAGE.replace(/<link rel="next"[^>]*>/, '')),
  // Past the last, the site sends the search back to its first page.
  'volkswagen-golf/9': (response) => redirect(response, '/paieska/volkswagen-golf/1?cost_min=2000'),
  'volkswagen-golf/1': (response) => html(response, SEARCH_PAGE),
}

/** How the fake site answers a listing's page, by its id. */
const LISTINGS: Record<string, Answer> = {
  '88246900': (response) => html(response, CAR_PAGE),
  '88033266': (response) => html(response, GOODS_PAGE),
  '1': (response) => html(response, EMPTY_PAGE, 410),
  '2': (response) => redirect(response, AUTOPLIUS_LISTING),
  '3': (response) => html(response, CAR_PAGE),
  '4': (response) => html(response, CHANGED_PAGE),
  '5': (response) => html(response, BARE_PAGE),
}

const SEARCH_PATH = /^\/paieska\/([^/]+)\/(\d*)$/
const LISTING_PATH = /^\/skelbimai\/(?:[^/]+-)?(\d+)\.html$/

const worlds: World[] = []

/** Closes every world a test made; each test file runs it after each test. */
export async function closeWorlds(): Promise<void> {
  for (const world of worlds.splice(0)) {
    await world.client.close()
    await world.site.close()
    await world.elsewhere.close()
  }
}

/** The server under test, initialized, over a fake of the site; env is the whole environment it starts with. */
export async function world(env: Record<string, string> = {}): Promise<World> {
  const elsewhere = await FakeSite.start((_request, response) => html(response, SEARCH_PAGE))
  const asked = latch()
  const dropped = latch()
  const site = await FakeSite.start((_request, response, url) => {
    const [, words, number = ''] = SEARCH_PATH.exec(url.pathname) ?? []
    if (words === 'slow') {
      // Never answered: the request stays open until the server drops it.
      response.on('close', dropped.open)
      return asked.open()
    }
    const id = LISTING_PATH.exec(url.pathname)?.[1]
    const searched = number === '' ? SEARCHES[words ?? ''] : PAGES[`${words}/${number}`]
    const answer = words === undefined ? LISTINGS[id ?? ''] : searched
    if (answer === undefined) return html(response, '', 404)
    return answer(response, { elsewhere: elsewhere.origin })
  })
  const client = new Client(
    serverFor({ ...configFrom(env), origin: new URL(site.origin), now: () => NOW }),
  )
  await client.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
  const made = { client, site, elsewhere, slow: { asked: asked.done, dropped: dropped.done } }
  worlds.push(made)
  return made
}
