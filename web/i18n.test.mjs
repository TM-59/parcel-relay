// Copyright 2026 TM-59
// node --test web/i18n.test.mjs : the numbers, keys and button names on the how-to-play page are the ones of the game.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { HELP, ICONS, WORDS } from './i18n.mjs'
import { act, GOAL, result, start, status, TICKS } from './rules.mjs'

const JAPANESE = /[぀-ヿ一-鿿]/
const app = readFileSync(new URL('./app.mjs', import.meta.url), 'utf8')
const all = (lang) => JSON.stringify(HELP[lang])
const says = (what, en, ja) => {
  assert.ok(all('en').includes(en), `en: ${what}: ${en}`)
  assert.ok(all('ja').includes(ja), `ja: ${what}: ${ja}`)
}
const run = (commands, seed) => commands.reduce(act, start(seed))
const SEED = 59

test('both languages have the same words and the same rows, and one picture per step', () => {
  assert.deepEqual(Object.keys(WORDS.ja), Object.keys(WORDS.en))
  for (const id of Object.keys(HELP.en)) assert.equal(HELP.ja[id].length, HELP.en[id].length, id)
  assert.equal(ICONS.length, HELP.en.loop.length)
  assert.doesNotMatch(all('en'), JAPANESE)
})

test('the goal, and the first steps win as the page says', () => {
  assert.ok(app.includes(`start(${SEED})`))
  says('goal', `Deliver ${GOAL} parcels by tick ${TICKS}`, `時刻 ${TICKS} までに、荷物を ${GOAL} 個`)
  says('couriers', `You have ${start().couriers.length} couriers`, `配達員は ${start().couriers.length} 人`)
  const once = ['1', '2', 't', 't', 't']
  assert.equal(run(once, SEED).delivered, 2)
  const game = run([...once, ...once], SEED)
  assert.equal(status(game), 'won')
  says('win', `arrives at tick ${game.ticks}`, `時刻 ${game.ticks} で ${GOAL} 個目`)
})

test('the routes, the bridge and the faster finish', () => {
  const [a, b] = start(SEED).closures
  says('closures', `closes on ticks ${a} and ${b} in the first round`, `最初の回は、時刻 ${a} と ${b} に橋が閉まる`)
  for (const [route, name, ja] of [['1', 'Safe', '3 かかる'], ['1s', 'Short', '2 で着く']]) {
    const { left } = act(start(SEED), route).couriers[0]
    says(name, `"${name} route","Takes ${left} ticks`, ja)
    assert.ok(ja.startsWith(`${left} `))
  }
  for (const wait of [0, 1, 2, 3, 4]) {
    const game = run([...Array(wait).fill('t'), '1s', 't', 't'], SEED)
    assert.equal(game.lost, wait === 2 || wait === 3 ? 1 : 0, `sent at ${wait}`)
  }
  const fast = run(['1s', '2s', 't', 't', '1', '2', 't', 't', 't'], SEED)
  assert.equal(status(fast), 'won')
  says('fast', `finish the first round at tick ${fast.ticks}`, `時刻 ${fast.ticks} で終わる`)
})

test('every line of the game has Japanese words', () => {
  const script = ['1s', '1', '2', 't', '2s', 't', 't', '1s', 't', 't', '2s', 't', 't', 't', '1', 't', 't']
  for (const seed of [SEED, SEED + 1, SEED + 2]) {
    let game = start(seed)
    for (const command of script) {
      game = act(game, command)
      assert.match(WORDS.ja.line(game.notice), JAPANESE)
    }
    for (const line of result(game).failures) assert.match(WORDS.ja.line(line), JAPANESE)
    assert.ok(result(game).failures.length > 0)
  }
  assert.match(WORDS.ja.line('Courier 1: busy (short)'), JAPANESE)
})

test('the keys of the page are the keys of the game, and the buttons have the names on the screen', () => {
  assert.ok(app.includes("{ 1: 'c1', 2: 'c2', q: 'c1s', w: 'c2s', t: 'tick', ' ': 'tick' }"))
  for (const id of ['c1', 'c2', 'c1s', 'c2s', 'tick', 'retry', 'next']) says(id, `\\"${WORDS.en[id]}\\"`, `「${WORDS.ja[id]}」`)
})
