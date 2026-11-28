import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { PACE_MS } from '#site/pacer'
import { tableRows } from '#test/markdown'
import { closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

test('a redirect on the origin is followed, in its own turn', async () => {
  const { client, site } = await world()
  const started = performance.now()
  const answer = await client.call('skelbiu_search', { query: 'moved' })
  assert.equal(answer.isError, false, answer.text)
  assert.equal(tableRows(answer.text).length, 6)
  assert.equal(site.seen.length, 2)
  assert.ok(performance.now() - started >= PACE_MS - 5, 'the redirect was not paced')
})

test('a redirect off the origin is refused, and the other origin never asked', async () => {
  const { client, elsewhere } = await world()
  const answer = await client.call('skelbiu_search', { query: 'away' })
  assert.equal(answer.isError, true)
  assert.match(answer.text, /redirected away/)
  assert.equal(elsewhere.seen.length, 0)
})

test('a redirect loop is given up after 3 redirects', async () => {
  const { client, site } = await world()
  const answer = await client.call('skelbiu_search', { query: 'loop' })
  assert.equal(answer.isError, true)
  assert.match(answer.text, /redirected more than 3 times/)
  assert.equal(site.seen.length, 4)
})
