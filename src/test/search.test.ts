import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { tableRows, withoutDate } from '#test/markdown'
import { closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

test("a search answers the page's listings in order, each with its details, price, place, day, site and page", async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_search', {
    query: ' Volkswagen Golf ',
    min_price: 2000,
    max_price: 5000,
  })
  assert.equal(answer.isError, false, answer.text)
  const page = (path: string) => `[open](${site.origin}/skelbimai/${path})`
  assert.equal(
    withoutDate(answer.text),
    [
      '## Skelbiu.lt: "Volkswagen Golf", 2000 to 5000 €, 5 of 304',
      '',
      '| ID | Title | Details | Price | Place | Updated | Site | Link |',
      '| --- | --- | --- | --- | --- | --- | --- | --- |',
      `| 88246900 | Parduodamas Golf automobilis | 2013 m., Benzinas, 2.5, Automatinė, 258640 km | 4 950 € | Vilnius | 2026-11-15 | Skelbiu.lt | ${page('parduodamas-golf-automobilis-88246900.html')} |`,
      `| 88488554 | Golf | 2009 m., Dyzelinas, 2.0, Mechaninė, 260000 km | 3 500 € | Kaunas | 2026-11-27 | Skelbiu.lt | ${page('golf-88488554.html')} |`,
      `| 84672701 | VW golf7 | 2013 m., Benzinas, 1.2, Mechaninė, 153000 km | 4 400 € | Kaunas | 2026-11-27 | Skelbiu.lt | ${page('vw-golf7-84672701.html')} |`,
      `| 88165132 | Volkswagen Golf, 1.6 l., hečbekas | 2009 m., Dyzelinas, 1.6, Mechaninė, 400000 km | 2 100 € | Vilkaviškio r. | 2026-11-28 | Autoplius.lt | ${page('tvarkingas-automobilis-ekonomiskas-mazos-kuro-sanaudos-nera-88165132.html')} |`,
      `| 85946828 | Elektromobilių Baterijų Remontas – Evfix | — | — | Vilnius | 2026-11-27 | Skelbiu.lt | ${page('elektromobiliu-bateriju-remontas-evfix-85946828.html')} |`,
      '',
      "A listing on Autoplius.lt is Autoplius's own, shown in Skelbiu.lt's search: its link leads there.",
      '',
      '_Source: Skelbiu.lt, public pages, read DATE._',
    ].join('\n'),
  )
  assert.equal(site.seen.length, 1)
  assert.equal(site.seen[0]?.pathname, '/paieska/volkswagen-golf/')
  assert.deepEqual(
    [...(site.seen[0]?.searchParams ?? [])],
    [
      ['cost_min', '2000'],
      ['cost_max', '5000'],
    ],
  )
})

test("words are asked as the site's own search pages name them, never by robots.txt's disallowed keywords=", async () => {
  const { client, site } = await world()
  for (const query of ['Dviračiai  Vilniuje!', 'ŽIEMINĖS padangos R16', 'Šaldytuvas „Bosch“']) {
    await client.call('skelbiu_search', { query })
  }
  assert.deepEqual(
    site.seen.map((url) => `${url.pathname}${url.search}`),
    [
      '/paieska/dviraciai-vilniuje/',
      '/paieska/ziemines-padangos-r16/',
      '/paieska/saldytuvas-bosch/',
    ],
  )
})

test('limit cuts the list at its first listings', async () => {
  const { client } = await world()
  const answer = await client.call('skelbiu_search', { query: 'volkswagen golf', limit: 2 })
  assert.equal(answer.isError, false, answer.text)
  assert.deepEqual(
    tableRows(answer.text).map((row) => row[0]),
    ['88246900', '88488554'],
  )
  assert.match(answer.text, /^## Skelbiu\.lt: "volkswagen golf", 2 of 304$/m)
  assert.doesNotMatch(answer.text, /Autoplius/)
})

test('bad arguments are refused before the site is asked', async () => {
  const { client, site } = await world()
  for (const args of [
    {},
    { query: '  ' },
    { query: 5 },
    { query: '!!! „“' },
    { query: 'a'.repeat(201) },
    { query: 'golf', limit: 0 },
    { query: 'golf', limit: 21 },
    { query: 'golf', limit: 2.5 },
    { query: 'golf', limit: '2' },
    { query: 'golf', min_price: -1 },
    { query: 'golf', max_price: '5000' },
    { query: 'golf', min_price: 5000, max_price: 2000 },
  ]) {
    const answer = await client.call('skelbiu_search', args)
    assert.equal(answer.isError, true, `${JSON.stringify(args)} answered ${answer.text}`)
  }
  assert.equal(site.seen.length, 0)
})

test("the site's own nothing-found is one sentence saying what was searched, not an error", async () => {
  const { client } = await world()
  const answer = await client.call('skelbiu_search', { query: 'nothing', max_price: 100 })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    'No listings for "nothing" on Skelbiu.lt, up to 100 €.\n\n_Source: Skelbiu.lt, public pages, read DATE._',
  )
})

test('an answer is Markdown, never JSON', async () => {
  const { client } = await world()
  for (const query of ['volkswagen golf', 'nothing']) {
    const answer = await client.call('skelbiu_search', { query })
    assert.throws(() => JSON.parse(answer.text), SyntaxError, query)
  }
})

test('a page that is neither listings nor the nothing-found is an error, not an empty list', async () => {
  const { client } = await world()
  for (const query of ['changed', 'untitled', 'unlinked', 'offsite']) {
    const answer = await client.call('skelbiu_search', { query })
    assert.equal(answer.isError, true, `${query} answered ${answer.text}`)
    assert.match(answer.text, /not one these tools can read/, query)
  }
})

test('a phone number or e-mail address in a title is removed, and the other numbers kept', async () => {
  const { client } = await world()
  const answer = await client.call('skelbiu_search', { query: 'contacts' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    tableRows(answer.text)[0]?.[1],
    'Dviratis 2019 m., 4500 km: skambinti [phone removed], [phone removed], [email removed]',
  )
})
