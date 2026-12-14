// Copyright 2026 TM-59
// node --test web/rules.test.mjs : the browser rules agree with the Elixir module (web/vectors.json).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { act, result, start, status } from './rules.mjs'

const vectors = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url), 'utf8'))

test('every step of 60 runs (6 seeds) gives the Elixir state, and the same result at the end', () => {
  let steps = 0
  for (const run of vectors) {
    let game = start(run.seed)
    assert.deepEqual(game.closures, run.closures, `seed ${run.seed}`)
    run.commands.forEach((command, i) => {
      game = act(game, command)
      const got = {
        couriers: game.couriers.map((c) => [c.left, c.route]),
        delivered: game.delivered,
        lost: game.lost,
        notice: game.notice,
        status: status(game),
        ticks: game.ticks,
      }
      assert.deepEqual(got, run.states[i], `seed ${run.seed} ${run.commands.slice(0, i + 1).join(' ')}`)
      steps++
    })
    assert.deepEqual(result(game), run.result, `seed ${run.seed} result`)
  }
  assert.equal(vectors.length, 60)
  assert.ok(steps > 800)
})

test('a finished game takes no command; unknown commands change nothing', () => {
  let g = start(59)
  assert.equal(act(g, 'x'), g)
  for (const c of ['1', '2', 't', 't', 't', '1', '2', 't', 't', 't']) g = act(g, c)
  assert.equal(status(g), 'won')
  assert.equal(act(g, 't'), g)
})
