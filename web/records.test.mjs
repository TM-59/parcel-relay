// Copyright 2026 TM-59
// node --test web/records.test.mjs : verifies records catalog, percentage rules, non-leakage, reachability, and storage.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RECORDS_TEXT } from './i18n.mjs'
import {
  ALL_IDS,
  buildRecordsView,
  buttonLabel,
  emptyRecords,
  encodeRecords,
  observeGame,
  parseRecords,
  percentOf,
  unlockId,
} from './records.mjs'
import { act, start } from './rules.mjs'

test('catalog IDs are unique and every item has EN and JA text', () => {
  assert.equal(new Set(ALL_IDS).size, ALL_IDS.length)
  assert.equal(ALL_IDS.length, 10)
  for (const lang of ['en', 'ja']) {
    for (const id of ALL_IDS) {
      const item = RECORDS_TEXT[lang].items[id]
      assert.ok(item && item.name && item.desc && item.hint, `${lang}: ${id}`)
    }
  }
})

test('percent is 0% fresh, at most 99% with one left, and 100% when complete', () => {
  const rec = emptyRecords()
  assert.equal(percentOf(rec), 0)
  assert.equal(buttonLabel(rec, 'en'), 'Records 0%')
  assert.equal(buttonLabel(rec, 'ja'), `${RECORDS_TEXT.ja.title} 0%`)
  for (const id of ALL_IDS.slice(0, -1)) unlockId(rec, id)
  assert.ok(percentOf(rec) > 0 && percentOf(rec) <= 99)
  unlockId(rec, ALL_IDS[ALL_IDS.length - 1])
  assert.equal(percentOf(rec), 100)
})

test('locked view never leaks real titles or descriptions in EN or JA', () => {
  const rec = emptyRecords()
  for (const lang of ['en', 'ja']) {
    const view = buildRecordsView(rec, lang)
    assert.equal(view.pct, 0)
    const serialized = JSON.stringify(view)
    for (const id of ALL_IDS) {
      const { name, desc } = RECORDS_TEXT[lang].items[id]
      assert.ok(!serialized.includes(name), `${lang}: leaked name for ${id}: ${name}`)
      assert.ok(!serialized.includes(desc), `${lang}: leaked desc for ${id}: ${desc}`)
    }
  }
})

test('real runs can reach 100% of the records catalog', () => {
  const rec = emptyRecords()
  const run = (seed, cmds) => {
    let g = start(seed)
    for (const c of cmds) {
      g = act(g, c)
      observeGame(rec, g)
    }
    return g
  }

  // Seed 59 (closures 4, 8): short+short at 0, safe+safe at 2 -> tick 5 win (short_hit, mixed, tick5, tick6, clean)
  run(59, ['1s', '2s', 't', 't', '1', '2', 't', 't', 't'])
  // Seed 60: safe-only win at tick 6 (safe_only, 2nd seed)
  run(60, ['1', '2', 't', 't', 't', '1', '2', 't', 't', 't'])
  // Seed 61 (closures 3, 7): safe+safe at 0 (arrives 3), send C1 short at 2? No, on seed 59: safe+safe arrives 3, C1 short at 3 -> lost at 4, C2 safe at 3 arrives 6, C1 safe at 4 arrives 7
  run(59, ['1', '2', 't', 't', 't', '1s', '2', 't', '1', 't', 't', 't'])
  // Seed 61 safe-only win -> 3rd distinct seed
  run(61, ['1', '2', 't', 't', 't', '1', '2', 't', 't', 't'])

  assert.equal(percentOf(rec), 100, `missing: ${ALL_IDS.filter((id) => !rec.unlocked.includes(id))}`)
})

test('unknown IDs are preserved and malformed JSON is handled safely', () => {
  const rec = parseRecords('{"v":1,"unlocked":["future.parcel"],"seen":[],"seedsWon":[59]}')
  assert.equal(percentOf(rec), 0)
  unlockId(rec, 'deliv.first')
  const round = parseRecords(encodeRecords(rec))
  assert.ok(round.unlocked.includes('future.parcel'))
  assert.ok(round.unlocked.includes('deliv.first'))
  assert.deepEqual(round.seedsWon, [59])

  const broken = parseRecords('{bad json')
  assert.equal(percentOf(broken), 0)
})
