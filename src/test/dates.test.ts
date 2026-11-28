import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayOf } from '#skelbiu/dates'

const NOON = new Date('2026-11-28T10:00:00Z')

test("the site's own words for a day are the day they name, in Lithuania's time", () => {
  assert.equal(dayOf('prieš 7 val.', NOON), '2026-11-28')
  assert.equal(dayOf('prieš 13 val.', NOON), '2026-11-27')
  assert.equal(dayOf('prieš 40 min.', new Date('2026-11-27T22:50:00Z')), '2026-11-28')
  assert.equal(dayOf('prieš 40 min.', new Date('2026-11-27T22:20:00Z')), '2026-11-27')
  assert.equal(dayOf('prieš 2 d.', NOON), '2026-11-26')
  assert.equal(dayOf('lapkričio 15 d.', NOON), '2026-11-15')
  assert.equal(dayOf('spalio 01 d.', NOON), '2026-10-01')
  assert.equal(dayOf('2024 m. gegužės 3 d.', NOON), '2024-05-03')
  assert.equal(dayOf('2025-12-30', NOON), '2025-12-30')
})

test('a day still ahead this year is last year', () => {
  assert.equal(dayOf('gruodžio 30 d.', NOON), '2025-12-30')
  assert.equal(dayOf('lapkričio 28 d.', NOON), '2026-11-28')
})

test('words in any other form stay as the site wrote them', () => {
  assert.equal(dayOf('vakar', NOON), 'vakar')
  assert.equal(dayOf('kovo 99 d.', NOON), 'kovo 99 d.')
  assert.equal(dayOf('vasario 30 d.', NOON), 'vasario 30 d.')
  assert.equal(dayOf('Mėnesio 5 d.', NOON), 'Mėnesio 5 d.')
})
