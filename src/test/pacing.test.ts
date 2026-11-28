import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { BusyError } from '#errors/busy-error'
import { PACE_MS, Pacer } from '#site/pacer'
import { closeWorlds, world } from '#test/world'

afterEach(closeWorlds)

test('the site is asked at most once per pace, the first call at once', async () => {
  const { client } = await world()
  const started = performance.now()
  await client.call('skelbiu_search', { query: 'nothing' })
  assert.ok(performance.now() - started < PACE_MS, 'the first call waited')
  await client.call('skelbiu_search', { query: 'nothing' })
  assert.ok(performance.now() - started >= PACE_MS - 5, 'two calls came faster than the pace')
})

test('a turn further off than the queue is refused at once and books nothing', async () => {
  // Two turns 2.51 s apart put a third 5.02 s off, past the 5 s queue. 50 ms later a fourth is 4.97 s off and
  // booked, unless the refused third booked a turn after the second's and pushed it past the queue too.
  const pacer = new Pacer(2_510)
  const held = new AbortController()
  const booked = [pacer.wait(held.signal), pacer.wait(held.signal)]
  const started = performance.now()
  await assert.rejects(pacer.wait(held.signal), BusyError)
  assert.ok(performance.now() - started < PACE_MS, 'refusing the turn waited')
  await sleep(50)
  const fourth = pacer.wait(held.signal)
  held.abort()
  await assert.rejects(fourth, { name: 'AbortError' })
  await Promise.allSettled(booked)
})

test('a call the client cancels is dropped mid-request and not answered', {
  timeout: 5_000,
}, async () => {
  const { client, slow } = await world()
  const pending = client.call('skelbiu_search', { query: 'slow' })
  await slow.asked
  client.notify('notifications/cancelled', { requestId: client.lastId })
  await slow.dropped
  const answered = await Promise.race([pending.then(() => true), sleep(100).then(() => false)])
  assert.equal(answered, false, 'the cancelled call was answered')
  const ping = await client.request('ping', {})
  assert.deepEqual(ping.result, {})
})
