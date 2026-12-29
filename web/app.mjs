// Copyright 2026 TM-59
// The screen of the static browser version: send each courier by a safe or short route, then advance time.
import { HELP, ICONS, WORDS } from './i18n.mjs'
import {
  buttonLabel,
  hasNew,
  loadStoredRecords,
  mountRecords,
  observeGame,
  percentOf,
  saveStoredRecords,
} from './records.mjs'
import { act, GOAL, result, start, status, TICKS } from './rules.mjs'

const $ = (id) => document.getElementById(id)
let game = start(59)
const records = loadStoredRecords()

// The language: the last choice, else the browser's. Storage can be blocked, then the choice lasts for this visit.
const KEY = 'parcel-relay-lang'
let lang = navigator.language.startsWith('ja') ? 'ja' : 'en'
try {
  lang = localStorage.getItem(KEY) ?? lang
} catch {
  // Blocked storage: keep the browser's language
}
if (!(lang in WORDS)) lang = 'en'
const setLang = (code) => {
  lang = code
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // Blocked storage: the choice still holds until the page closes
  }
  render()
}
$('lang').addEventListener('click', () => setLang(lang === 'ja' ? 'en' : 'ja'))

const send = (command) => {
  game = act(game, command)
  if (observeGame(records, game)) saveStoredRecords(records)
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
  if (recordsModal.isOpen()) return
  const map = { 1: 'c1', 2: 'c2', q: 'c1s', w: 'c2s', t: 'tick', ' ': 'tick' }
  if (map[e.key]) {
    $(map[e.key]).click()
    e.preventDefault()
  }
})

function render() {
  const w = WORDS[lang]
  document.documentElement.lang = lang
  document.documentElement.dataset.recordsPct = String(percentOf(records))
  $('records').textContent = buttonLabel(records, lang)
  $('records').classList.toggle('has-new', hasNew(records))
  $('lang').textContent = w.other
  for (const id of ['help', 'lead', 'c1', 'c2', 'c1s', 'c2s', 'tick', 'retry', 'next']) $(id).textContent = w[id]
  const st = status(game)
  $('status').className = st
  $('status').textContent = w[st](game, GOAL, TICKS)
  $('lanes').innerHTML = game.couriers
    .map((c, i) => {
      const total = c.route === 'short' ? 2 : 3
      const done = c.left ? total - c.left : 0
      const cells = Array.from({ length: 3 }, (_, k) => `<span class="${c.left && k < done + 1 && k < total ? `on ${c.route}` : ''}"></span>`)
      return `<div class="lane"><b>${w.lane(i + 1, c)}</b><div class="bar">${cells.join('')}</div></div>`
    })
    .join('')
  for (const id of ['c1', 'c2', 'c1s', 'c2s', 'tick']) $(id).disabled = st !== 'playing'
  game.couriers.forEach((c, i) => {
    $(`c${i + 1}`).disabled ||= c.left > 0
    $(`c${i + 1}s`).disabled ||= c.left > 0
  })
  $('notice').textContent = w.line(game.notice)
  const r = st === 'playing' ? null : result(game)
  $('failures').textContent = r
    ? [w.summary(r), ...r.failures.map(w.line)].join('\n')
    : ''
}

const recordsModal = mountRecords({
  getRecords: () => records,
  getLang: () => lang,
  onViewed: () => {
    saveStoredRecords(records)
    render()
  },
})
$('records').addEventListener('click', () => recordsModal.open())

// The how-to-play page (help.js, a shared file copied unchanged). Time passes only when the player advances it,
// so there is no clock to stop: help.js keeps the keys away from the page while it is open.
const help = window.TmHelp.mount({
  text: HELP,
  icons: ICONS,
  lang: () => lang,
  setLang,
  button: () => $('help'),
  pause: () => {},
  place: () => game,
  clock: () => game.ticks,
  play: () => {},
})
$('help').addEventListener('click', help.open)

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
