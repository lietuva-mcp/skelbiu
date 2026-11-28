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
      '## Skelbiu.lt: "Volkswagen Golf", 2000 to 5000 €, page 1, 6 of 304',
      '',
      '| ID | Title | Details | Price | Place | Updated | Promoted | Site | Link |',
      '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
      `| 88246900 | Parduodamas Golf automobilis | 2013 m., Benzinas, 2.5, Automatinė, 258640 km | 4 950 € | Vilnius | 2026-11-15 | yes | Skelbiu.lt | ${page('parduodamas-golf-automobilis-88246900.html')} |`,
      `| 88488554 | Golf | 2009 m., Dyzelinas, 2.0, Mechaninė, 260000 km | 3 500 € | Kaunas | 2026-11-27 | yes | Skelbiu.lt | ${page('golf-88488554.html')} |`,
      `| 84672701 | VW golf7 | 2013 m., Benzinas, 1.2, Mechaninė, 153000 km | 4 400 € | Kaunas | 2026-11-27 | yes | Skelbiu.lt | ${page('vw-golf7-84672701.html')} |`,
      `| 88108874 | Volkswagen Golf | 2006 m., Dyzelinas, 2.0, Mechaninė, 300000 km | 2 350 € | Klaipėda | 2026-11-08 | no | Skelbiu.lt | ${page('volkswagen-golf-88108874.html')} |`,
      `| 88165132 | Volkswagen Golf, 1.6 l., hečbekas | 2009 m., Dyzelinas, 1.6, Mechaninė, 400000 km | 2 100 € | Vilkaviškio r. | 2026-11-28 | yes | Autoplius.lt | ${page('tvarkingas-automobilis-ekonomiskas-mazos-kuro-sanaudos-nera-88165132.html')} |`,
      `| 85946828 | Elektromobilių Baterijų Remontas – Evfix | — | — | Vilnius | 2026-11-27 | yes | Skelbiu.lt | ${page('elektromobiliu-bateriju-remontas-evfix-85946828.html')} |`,
      '',
      '5 of these are promoted: their sellers paid to show them first, which says nothing of how well they match.',
      '',
      "A listing on Autoplius.lt is Autoplius's own, shown in Skelbiu.lt's search: its link leads there.",
      '',
      'More on page 2.',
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
  assert.match(answer.text, /^## Skelbiu\.lt: "volkswagen golf", page 1, 2 of 304$/m)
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
    { query: 'golf', limit: 25 },
    { query: 'golf', page: 0 },
    { query: 'golf', page: 101 },
    { query: 'golf', page: 1.5 },
    { query: 'golf', page: '2' },
    { query: 'golf', without_promoted: 'yes' },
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

test('a later page is its own page of the search, with the same bounds, and the last says no more', async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_search', {
    query: 'volkswagen golf',
    min_price: 2000,
    max_price: 5000,
    page: 2,
  })
  assert.equal(answer.isError, false, answer.text)
  assert.match(
    answer.text,
    /^## Skelbiu\.lt: "volkswagen golf", 2000 to 5000 €, page 2, 6 of 304$/m,
  )
  assert.equal(tableRows(answer.text).length, 6)
  assert.doesNotMatch(answer.text, /More on page/)
  assert.equal(
    `${site.seen[0]?.pathname}${site.seen[0]?.search}`,
    '/paieska/volkswagen-golf/2?cost_min=2000&cost_max=5000',
  )
})

test('a whole page of 24 is answered by default', async () => {
  const { client } = await world()
  const listed = await client.request('tools/list', {})
  const tools = (
    listed.result as {
      tools: {
        name: string
        inputSchema: { properties: Record<string, { maximum: number; description: string }> }
      }[]
    }
  ).tools
  const limit = tools.find((tool) => tool.name === 'skelbiu_search')?.inputSchema.properties.limit
  assert.equal(limit?.maximum, 24)
  assert.match(limit?.description ?? '', /24 when left out/)
})

test('a page past the last is one sentence saying so, never the first page in its place', async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_search', { query: 'volkswagen golf', page: 9 })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    'Page 9 of "volkswagen golf" on Skelbiu.lt is past its last: 304 listings in all, 24 a page.\n\n' +
      '_Source: Skelbiu.lt, public pages, read DATE._',
  )
  assert.deepEqual(
    site.seen.map((url) => url.pathname),
    ['/paieska/volkswagen-golf/9', '/paieska/volkswagen-golf/1'],
  )
})

test('without_promoted leaves out what sellers paid to show first, and says how many', async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_search', {
    query: 'volkswagen golf',
    without_promoted: true,
  })
  assert.equal(answer.isError, false, answer.text)
  assert.match(
    answer.text,
    /^## Skelbiu\.lt: "volkswagen golf", without promoted, page 1, 1 of 304$/m,
  )
  assert.deepEqual(
    tableRows(answer.text).map((row) => row[0]),
    ['88108874'],
  )
  assert.match(answer.text, /\n5 promoted listings on this page were left out\.\n/)
  assert.match(answer.text, /\nMore on page 2\.\n/)
  assert.equal(site.seen.length, 1)
})

test('a page of promoted listings alone, left out, says so and points to the next page', async () => {
  const { client } = await world()
  const answer = await client.call('skelbiu_search', { query: 'promoted', without_promoted: true })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    [
      'Every listing on page 1 of "promoted" on Skelbiu.lt is promoted, and all 5 were left out. More on page 2.',
      '',
      '_Source: Skelbiu.lt, public pages, read DATE._',
    ].join('\n'),
  )
})

test('limit counts the listings answered, after the promoted ones are left out', async () => {
  const { client } = await world()
  const answer = await client.call('skelbiu_search', {
    query: 'volkswagen golf',
    without_promoted: true,
    limit: 1,
  })
  assert.deepEqual(
    tableRows(answer.text).map((row) => row[0]),
    ['88108874'],
  )
})
