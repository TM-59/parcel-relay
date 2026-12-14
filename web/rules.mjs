// Copyright 2026 TM-59
// The rules of lib/parcel_relay.ex, for the static browser version (no server, no processes).
// In Elixir each courier is a supervised process and a bridge closure kills it (the supervisor
// restarts it READY); here a courier is a small record and a closure resets it the same way.
// web/rules.test.mjs replays web/vectors.json, which the Elixir module writes
// (scripts/web_vectors.exs) and test/web_vectors_test.exs keeps in step.
export const GOAL = 4
export const TICKS = 10
const CLOSURE_TICKS = [4, 8]

export function start(seed = 59) {
  return {
    seed,
    closures: CLOSURE_TICKS.map((t) => t + ((seed + 2) % 3) - 1),
    couriers: [
      { left: 0, route: 'safe' },
      { left: 0, route: 'safe' },
    ],
    ticks: 0,
    delivered: 0,
    lost: 0,
    parcels: [],
    notice: '',
  }
}

export function status(game) {
  if (game.delivered >= GOAL) return 'won'
  if (game.ticks >= TICKS) return 'lost'
  return 'playing'
}

const copy = (game) => ({
  ...game,
  couriers: game.couriers.map((c) => ({ ...c })),
  parcels: game.parcels.map((p) => ({ ...p })),
})

/** One command: "1" / "2" (safe), "1s" / "2s" (short), "t" (advance both). Anything else changes nothing. */
export function act(game, command) {
  if (status(game) !== 'playing') return game
  if (['1', '2', '1s', '2s'].includes(command)) {
    const g = copy(game)
    const id = Number(command[0])
    const route = command.endsWith('s') ? 'short' : 'safe'
    const courier = g.couriers[id - 1]
    const reply = courier.left === 0 ? 'ok' : 'busy'
    if (reply === 'ok') {
      courier.left = route === 'short' ? 2 : 3
      courier.route = route
      g.parcels.push({ id: g.parcels.length + 1, courier: id, route, sent: g.ticks, outcome: 'moving', tick: null })
    }
    g.notice = `Courier ${id}: ${reply} (${route})`
    return g
  }
  if (command !== 't') return game
  const g = copy(game)
  const tick = g.ticks + 1
  const outcomes = g.couriers.map((c) => {
    if (c.left > 0 && c.route === 'short' && g.closures.includes(tick)) {
      c.left = 0 // the courier process was killed and restarted READY
      c.route = 'safe'
      return 'lost'
    }
    const delivered = c.left === 1
    c.left = Math.max(0, c.left - 1)
    return delivered ? 'delivered' : 'moving'
  })
  const lost = outcomes.filter((o) => o === 'lost').length
  for (const p of g.parcels) {
    const o = outcomes[p.courier - 1]
    if (p.outcome === 'moving' && (o === 'lost' || o === 'delivered')) {
      p.outcome = o
      p.tick = tick
    }
  }
  g.ticks = tick
  g.delivered += outcomes.filter((o) => o === 'delivered').length
  g.lost += lost
  g.notice = lost > 0 ? `Bridge closed: ${lost} parcel(s) lost; courier restarted READY.` : 'Both couriers advanced.'
  return g
}

/** The end-of-game summary and one line per failed parcel, worded as the Elixir result screen. */
export function result(game) {
  const st = status(game)
  const late = st === 'lost' ? game.parcels.filter((p) => p.outcome === 'moving').length : 0
  const failures = game.parcels
    .filter((p) => p.outcome === 'lost' || (st === 'lost' && p.outcome === 'moving'))
    .map((p) =>
      p.outcome === 'lost'
        ? `#${p.id} C${p.courier}: LOST tick ${p.tick}: SHORT bridge closed (sent ${p.sent}).`
        : `#${p.id} C${p.courier}: LATE tick ${game.ticks}: ${p.route} needs ${p.sent + (p.route === 'short' ? 2 : 3) - game.ticks} tick(s) (sent ${p.sent}).`,
    )
  return { delivered: game.delivered, lost: game.lost, late, shortfall: Math.max(0, GOAL - game.delivered), failures }
}
