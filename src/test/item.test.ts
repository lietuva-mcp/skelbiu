import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { withoutDate } from '#test/markdown'
import { AUTOPLIUS_LISTING, closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

const CAR = '/skelbimai/parduodamas-golf-automobilis-88246900.html'

test("a listing answers its price, place, day, every detail the page gives and the seller's description", async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_item', { link: `${site.origin}${CAR}` })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(
    withoutDate(answer.text),
    [
      '## Parduodamas Golf automobilis (88246900)',
      '',
      '**Price:** 4 950 €',
      '**Place:** Vilnius',
      '**Updated:** 2026-11-15',
      `**Link:** [open](${site.origin}${CAR})`,
      '',
      '### Details',
      '',
      '| Detail | Value |',
      '| --- | --- |',
      '| Gamintojas | Volkswagen |',
      '| Modelis | Golf |',
      '| Metai | 2013 |',
      '| Kėbulo tipas | Hečbekas |',
      '| Rida, km | 258 640 km |',
      '| Spalva | Mėlyna |',
      '| Durų skaičius | 2/3 |',
      '| Techninė apžiūra | 2028-04 |',
      '| Darb. tūris, l | 2.5 l |',
      '| Galia, kW | 125 kW, 170 AG |',
      '| Kuras | Benzinas |',
      '| Pavarų dėžė | Automatinė |',
      '| Defektai | Be defektų |',
      '| SDK | ABCDEFGH |',
      '| Ypatybės | Autopilotas, Bagažinės uždangalas, Oro kondicionierius, Rūko žibintai, Šildomi veidrodėliai, Šildomos sėdynės, Žieminės padangos |',
      '',
      '### Description',
      '',
      '> Parduodamas Golf automobilis. Gero stovio, važinėjo moteris. Pridedami vasariniai ratai su padangomis. Kilus klausimams skambinti [phone removed] Su normaliu pirkėju kainą galima paderinti :)',
      '',
      '_Source: Skelbiu.lt, public pages, read DATE._',
    ].join('\n'),
  )
  assert.equal(site.seen.length, 1)
})

test("the seller's name and phone in the page are never answered", async () => {
  const { client, site } = await world()
  for (const path of [
    CAR,
    '/skelbimai/sandelio-ispardavimas-96-dviratininku-prekes-88033266.html',
  ]) {
    const answer = await client.call('skelbiu_item', { link: `${site.origin}${path}` })
    assert.equal(answer.isError, false, answer.text)
    assert.doesNotMatch(answer.text, /3706000|Užsiregistravo|Įdėjo skelbimų/, path)
  }
})

test("a description's lines stay lines, each quoted", async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_item', {
    link: `${site.origin}/skelbimai/sandelio-ispardavimas-96-dviratininku-prekes-88033266.html`,
  })
  assert.equal(answer.isError, false, answer.text)
  assert.match(answer.text, /\*\*Updated:\*\* 2026-11-27/)
  assert.match(answer.text, /\| Būklė \| Nauja \|/)
  assert.match(
    answer.text,
    /^> Sandėlio išpardavimas: 96 vnt\. .* ypatingą kainą\.\n> Parduodu visą sandėlio likutį/m,
  )
  assert.match(answer.text, /\n> Kas ypatingo įeina:\n> Išmanūs šalmai:/)
})

test('a listing that gives nothing optional answers a dash for each', async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_item', { link: `${site.origin}/skelbimai/5.html` })
  assert.equal(answer.isError, false, answer.text)
  assert.match(
    answer.text,
    /\*\*Price:\*\* —\n\*\*Place:\*\* —\n\*\*Updated:\*\* —\n.*\n\n### Details\n\n—\n\n### Description\n\n—\n/,
  )
})

test('a link as people share it is read: no scheme, www or m, any case, its query and fragment dropped', async () => {
  const { client, site } = await world()
  const host = new URL(site.origin).host
  for (const link of [
    `${host}${CAR}`,
    `HTTP://${host.toUpperCase()}${CAR}?utm_source=fb#photos`,
    ` ${site.origin}/skelbimai/88246900.html `,
  ]) {
    const answer = await client.call('skelbiu_item', { link })
    assert.equal(answer.isError, false, `${link} answered ${answer.text}`)
  }
  assert.deepEqual(
    site.seen.map((url) => `${url.pathname}${url.search}`),
    [CAR, CAR, '/skelbimai/88246900.html'],
  )
})

test('a link that is no listing on the site is refused before the site is asked', async () => {
  const { client, site } = await world()
  for (const args of [
    {},
    { link: 5 },
    { link: '' },
    { link: `${site.origin}/paieska/golf/` },
    { link: `${site.origin}/skelbimai/golf.html` },
    { link: `https://skelbiu.lt.example.org${CAR}` },
    { link: `https://someone@${new URL(site.origin).host}${CAR}` },
  ]) {
    const answer = await client.call('skelbiu_item', args)
    assert.equal(answer.isError, true, `${JSON.stringify(args)} answered ${answer.text}`)
  }
  assert.equal(site.seen.length, 0)
})

test('a listing its seller took down is an error saying so', async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_item', { link: `${site.origin}/skelbimai/gone-1.html` })
  assert.equal(answer.isError, true)
  assert.match(answer.text, /HTTP 410/)
})

test('an Autoplius.lt listing names its Autoplius.lt page and is not read', async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_item', { link: `${site.origin}/skelbimai/golf-2.html` })
  assert.equal(answer.isError, true)
  assert.match(
    answer.text,
    new RegExp(`Autoplius\\.lt's own, at ${AUTOPLIUS_LISTING.replaceAll('.', '\\.')}`),
  )
  assert.equal(site.seen.length, 1)
})

test('a page that is another listing, or none, is an error, not a listing', async () => {
  const { client, site } = await world()
  for (const path of ['/skelbimai/golf-3.html', '/skelbimai/golf-4.html']) {
    const answer = await client.call('skelbiu_item', { link: `${site.origin}${path}` })
    assert.equal(answer.isError, true, `${path} answered ${answer.text}`)
    assert.match(answer.text, /not one these tools can read/, path)
  }
})
