// Copyright 2026 TM-59
// The screen of the static browser version: send each courier by a safe or short route, then advance time.
import { act, GOAL, result, start, status, TICKS } from './rules.mjs'

const $ = (id) => document.getElementById(id)
let game = start(59)
const send = (command) => {
  game = act(game, command)
  render()
}
for (const [id, command] of [
  ['c1', '1'],
  ['c2', '2'],
  ['c1s', '1s'],
  ['c2s', '2s'],
  ['tick', 't'],
])
  $(id).addEventListener('click', () => send(command))
$('retry').addEventListener('click', () => {
  game = start(game.seed)
  render()
})
$('next').addEventListener('click', () => {
  game = start(game.seed + 1)
  render()
})
document.addEventListener('keydown', (e) => {
  const map = { 1: 'c1', 2: 'c2', q: 'c1s', w: 'c2s', t: 'tick', ' ': 'tick' }
  if (map[e.key]) {
    $(map[e.key]).click()
    e.preventDefault()
  }
})

function render() {
  const st = status(game)
  $('status').className = st
  $('status').textContent =
    st === 'won'
      ? `All ${GOAL} parcels delivered by tick ${game.ticks}!`
      : st === 'lost'
        ? `Tick ${TICKS} reached with ${game.delivered} of ${GOAL} delivered.`
        : `Tick ${game.ticks} of ${TICKS} · delivered ${game.delivered} of ${GOAL} · lost ${game.lost} · seed ${game.seed} · bridge closed on ticks ${game.closures.join(' and ')}`
  $('lanes').innerHTML = game.couriers
    .map((c, i) => {
      const total = c.route === 'short' ? 2 : 3
      const done = c.left ? total - c.left : 0
      const cells = Array.from({ length: 3 }, (_, k) => `<span class="${c.left && k < done + 1 && k < total ? `on ${c.route}` : ''}"></span>`)
      return `<div class="lane"><b>Courier ${i + 1}: ${c.left ? `${c.route} route, ${c.left} tick${c.left === 1 ? '' : 's'} to go` : 'ready'}</b><div class="bar">${cells.join('')}</div></div>`
    })
    .join('')
  for (const id of ['c1', 'c2', 'c1s', 'c2s', 'tick']) $(id).disabled = st !== 'playing'
  game.couriers.forEach((c, i) => {
    $(`c${i + 1}`).disabled ||= c.left > 0
    $(`c${i + 1}s`).disabled ||= c.left > 0
  })
  $('notice').textContent = game.notice
  const r = st === 'playing' ? null : result(game)
  $('failures').textContent = r
    ? [`Delivered ${r.delivered} · late ${r.late} · lost ${r.lost} · short of the goal by ${r.shortfall}`, ...r.failures].join('\n')
    : ''
}

// Hook for the automated touch check (a headless browser taps the screen): the goal is a won game;
// hint() is the centre of the next button: send any ready courier on the safe route, otherwise advance.
const centre = (el) => {
  el.scrollIntoView({ block: 'center' })
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}
window.__tmGate = {
  goal: () => status(game) === 'won',
  hint: () => {
    if (status(game) !== 'playing') return centre($('retry'))
    const ready = game.couriers.findIndex((c) => c.left === 0)
    return centre(ready >= 0 ? $(`c${ready + 1}`) : $('tick'))
  },
}
render()
