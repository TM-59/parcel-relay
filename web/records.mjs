// Copyright 2026 TM-59
// Records catalog, independent storage, and DOM overlay for the static browser version.
// Locked entries expose only "???" and a hint; real titles and descriptions are never placed in locked view models.
import { RECORDS_TEXT, WORDS } from './i18n.mjs'
import { status } from './rules.mjs'

export const RECORDS_KEY = 'parcel-relay.collection.v1'
export const RECORDS_VERSION = 1

export const SHELVES = [
  { id: 'deliveries', items: ['deliv.first', 'deliv.safe_only', 'deliv.short_hit', 'deliv.clean'] },
  { id: 'speed', items: ['speed.tick6', 'speed.tick5', 'speed.comeback'] },
  { id: 'mastery', items: ['feat.bridge_loss', 'feat.three_seeds', 'feat.mixed'] },
]

export const ALL_IDS = SHELVES.flatMap((s) => s.items)

export function calcPercent(got, total) {
  if (total <= 0 || got <= 0) return 0
  if (got >= total) return 100
  return Math.min(99, Math.floor((got * 100) / total))
}

export function emptyRecords() {
  return { v: RECORDS_VERSION, unlocked: [], seen: [], seedsWon: [] }
}

export function parseRecords(raw) {
  if (typeof raw !== 'string' || !raw) return emptyRecords()
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return emptyRecords()
    const cleanStr = (arr) => {
      if (!Array.isArray(arr)) return []
      const out = []
      for (const x of arr) {
        if (typeof x === 'string' && x && !out.includes(x)) out.push(x)
      }
      return out
    }
    const cleanNum = (arr) => {
      if (!Array.isArray(arr)) return []
      const out = []
      for (const x of arr) {
        if (Number.isInteger(x) && !out.includes(x)) out.push(x)
      }
      return out
    }
    return {
      v: RECORDS_VERSION,
      unlocked: cleanStr(parsed.unlocked),
      seen: cleanStr(parsed.seen),
      seedsWon: cleanNum(parsed.seedsWon),
    }
  } catch {
    return emptyRecords()
  }
}

export function encodeRecords(rec) {
  return JSON.stringify({
    v: RECORDS_VERSION,
    unlocked: rec.unlocked,
    seen: rec.seen,
    seedsWon: rec.seedsWon,
  })
}

export function unlockId(rec, id) {
  if (!id || rec.unlocked.includes(id)) return false
  rec.unlocked.push(id)
  return true
}

export function countsOf(rec) {
  let got = 0
  for (const id of ALL_IDS) {
    if (rec.unlocked.includes(id)) got += 1
  }
  return { got, total: ALL_IDS.length }
}

export function percentOf(rec) {
  const { got, total } = countsOf(rec)
  return calcPercent(got, total)
}

export function hasNew(rec) {
  return ALL_IDS.some((id) => rec.unlocked.includes(id) && !rec.seen.includes(id))
}

export function markViewed(rec) {
  let changed = false
  for (const id of rec.unlocked) {
    if (!rec.seen.includes(id)) {
      rec.seen.push(id)
      changed = true
    }
  }
  return changed
}

/** Observes game state after a command or tick. */
export function observeGame(rec, game) {
  if (!game) return false
  let changed = false
  const delivered = game.parcels.filter((p) => p.outcome === 'delivered')
  if (delivered.length >= 1) changed = unlockId(rec, 'deliv.first') || changed
  if (delivered.some((p) => p.route === 'short')) changed = unlockId(rec, 'deliv.short_hit') || changed
  if (game.lost >= 1) changed = unlockId(rec, 'feat.bridge_loss') || changed

  if (status(game) === 'won') {
    if (!rec.seedsWon.includes(game.seed)) {
      rec.seedsWon.push(game.seed)
      changed = true
    }
    const safeDelivered = delivered.some((p) => p.route === 'safe')
    const shortDelivered = delivered.some((p) => p.route === 'short')
    if (game.lost === 0 && !shortDelivered && safeDelivered) changed = unlockId(rec, 'deliv.safe_only') || changed
    if (game.lost === 0) changed = unlockId(rec, 'deliv.clean') || changed
    if (game.ticks <= 6) changed = unlockId(rec, 'speed.tick6') || changed
    if (game.ticks <= 5) changed = unlockId(rec, 'speed.tick5') || changed
    if (game.lost >= 1) changed = unlockId(rec, 'speed.comeback') || changed
    if (safeDelivered && shortDelivered) changed = unlockId(rec, 'feat.mixed') || changed
    if (rec.seedsWon.length >= 3) changed = unlockId(rec, 'feat.three_seeds') || changed
  }
  return changed
}

export function buttonLabel(rec, lang) {
  const w = WORDS[lang] ?? WORDS.en
  return `${w.records} ${percentOf(rec)}%`
}

/** Builds a redacted view model for the overlay. Locked entries never include real names or descriptions. */
export function buildRecordsView(rec, lang) {
  const code = lang in RECORDS_TEXT ? lang : 'en'
  const text = RECORDS_TEXT[code]
  const { got, total } = countsOf(rec)
  const pct = calcPercent(got, total)
  const shelves = SHELVES.map((sh) => {
    let shGot = 0
    const items = sh.items.map((id) => {
      const unlocked = rec.unlocked.includes(id)
      const isNew = unlocked && !rec.seen.includes(id)
      const meta = text.items[id]
      if (unlocked) {
        shGot += 1
        return {
          id,
          shelf: sh.id,
          unlocked: true,
          isNew,
          title: meta.name,
          text: meta.desc,
          aria: `${meta.name}: ${meta.desc}`,
        }
      }
      return {
        id,
        shelf: sh.id,
        unlocked: false,
        isNew: false,
        title: '???',
        text: meta.hint,
        aria: text.lockedAria(meta.hint),
      }
    })
    return {
      id: sh.id,
      title: text.shelves[sh.id],
      got: shGot,
      total: sh.items.length,
      pct: calcPercent(shGot, sh.items.length),
      items,
    }
  })
  return {
    lang: code,
    title: text.title,
    close: text.close,
    newLabel: text.newLabel,
    got,
    total,
    pct,
    shelves,
  }
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function iconSvg(shelf, unlocked) {
  const fg = unlocked ? '#f1edf5' : '#121014'
  const acc = unlocked ? '#e8a33d' : '#121014'
  const ok = unlocked ? '#5cc98a' : '#121014'
  let body = ''
  if (shelf === 'deliveries') {
    body =
      `<rect x="10" y="12" width="20" height="17" rx="2.5" fill="${acc}" stroke="${fg}" stroke-width="2"/>` +
      `<path d="M20 12v17M10 20h20" stroke="${fg}" stroke-width="1.8"/>`
  } else if (shelf === 'speed') {
    body =
      `<circle cx="20" cy="21" r="10" fill="none" stroke="${fg}" stroke-width="2.4"/>` +
      `<path d="M20 15v6l5 3" fill="none" stroke="${ok}" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M16 8h8" stroke="${acc}" stroke-width="2.4" stroke-linecap="round"/>`
  } else {
    body =
      `<path d="M6 28h28M10 28c4-12 16-12 20 0" fill="none" stroke="${acc}" stroke-width="2.6" stroke-linecap="round"/>` +
      `<circle cx="20" cy="14" r="3.5" fill="${ok}"/>`
  }
  const lock = unlocked
    ? ''
    : '<rect x="26" y="25" width="10" height="9" rx="2" fill="#121014" stroke="#e5dff0" stroke-width="1.5"/>' +
      '<path d="M28.5 25v-2.5a2.5 2.5 0 0 1 5 0V25" fill="none" stroke="#e5dff0" stroke-width="1.5"/>'
  return `<svg class="prrec-svg" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">${body}${lock}</svg>`
}

export function loadStoredRecords() {
  try {
    return parseRecords(localStorage.getItem(RECORDS_KEY))
  } catch {
    return emptyRecords()
  }
}

export function saveStoredRecords(rec) {
  try {
    localStorage.setItem(RECORDS_KEY, encodeRecords(rec))
  } catch {
    // Storage may be unavailable; keep playing.
  }
}

/** Mounts the modal overlay and returns open / close / isOpen controls. */
export function mountRecords({ getRecords, getLang, onViewed }) {
  let overlay = null
  let openFlag = false

  function ensureOverlay() {
    if (overlay) return overlay
    const st = document.createElement('style')
    st.id = 'prrec-style'
    st.textContent =
      '#pr-records{position:fixed;inset:0;z-index:9000;background:rgba(18,16,20,.97);color:#f1edf5;overflow:auto;' +
      'font:16px/1.5 system-ui,-apple-system,sans-serif;padding:16px;box-sizing:border-box;touch-action:pan-y}' +
      '#pr-records[hidden]{display:none}' +
      '.prrec-inner{max-width:860px;margin:0 auto;padding-bottom:28px}' +
      '.prrec-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}' +
      '.prrec-h{margin:0;font-size:22px;color:#e8a33d}' +
      '.prrec-close{font:inherit;font-size:16px;font-weight:700;min-height:48px;min-width:96px;padding:8px 18px;' +
      'border-radius:10px;border:2px solid #e8a33d;background:#e8a33d;color:#1b1206;cursor:pointer}' +
      '.prrec-summary{border:1px solid #352e3d;border-radius:12px;padding:12px 14px;background:#1e1a22;margin-bottom:16px}' +
      '.prrec-summary-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px}' +
      '.prrec-pct{font-size:26px;font-weight:700;color:#5cc98a}' +
      '.prrec-count{font-size:16px;color:#b3aabd}' +
      '.prrec-meter{height:10px;border-radius:999px;background:#352e3d;overflow:hidden}' +
      '.prrec-fill{display:block;height:100%;background:#5cc98a}' +
      '.prrec-shelf{margin-top:20px}' +
      '.prrec-shelf-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}' +
      '.prrec-shelf-head h3{margin:0;font-size:18px;color:#f1edf5}' +
      '.prrec-shelf-stat{font-size:15px;color:#b3aabd}' +
      '.prrec-grid{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}' +
      '.prrec-card{display:flex;align-items:flex-start;gap:12px;border:1px solid #352e3d;border-radius:12px;padding:12px;background:#1e1a22}' +
      '.prrec-card.locked{border-style:dashed;border-color:#4d4359;background:#17131a}' +
      '.prrec-icon{flex:0 0 48px;width:48px;height:48px;border-radius:12px;display:grid;place-items:center;' +
      'background:#2c2536;border:1px solid #e8a33d}' +
      '.prrec-icon.locked{background:#8b8196;border:2px solid #c3bacd}' +
      '.prrec-svg{display:block;width:40px;height:40px}' +
      '.prrec-body{min-width:0;flex:1}' +
      '.prrec-title-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}' +
      '.prrec-title{font-size:16px;font-weight:700;color:#f1edf5}' +
      '.prrec-new{font-size:14px;font-weight:700;background:#5cc98a;color:#121014;border-radius:6px;padding:0 6px}' +
      '.prrec-text{margin:4px 0 0;font-size:14px;color:#cec6d6}'
    document.head.appendChild(st)

    overlay = document.createElement('div')
    overlay.id = 'pr-records'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.hidden = true
    overlay.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('.prrec-close')) close()
    })
    document.body.appendChild(overlay)
    window.addEventListener('keydown', (e) => {
      if (openFlag && e.key === 'Escape') {
        e.preventDefault()
        close()
      }
    })
    return overlay
  }

  function renderView(view) {
    let html =
      `<div class="prrec-inner">` +
      `<div class="prrec-bar"><h2 class="prrec-h">${esc(view.title)}</h2>` +
      `<button type="button" class="prrec-close">${esc(view.close)}</button></div>` +
      `<div class="prrec-summary"><div class="prrec-summary-row">` +
      `<span class="prrec-pct">${view.pct}%</span>` +
      `<span class="prrec-count">${view.got} / ${view.total}</span></div>` +
      `<div class="prrec-meter" role="progressbar" aria-valuenow="${view.pct}" aria-valuemin="0" aria-valuemax="100">` +
      `<span class="prrec-fill" style="width:${view.pct}%"></span></div></div>`
    for (const sh of view.shelves) {
      html +=
        `<section class="prrec-shelf" data-shelf="${esc(sh.id)}">` +
        `<div class="prrec-shelf-head"><h3>${esc(sh.title)}</h3>` +
        `<span class="prrec-shelf-stat">${sh.got} / ${sh.total} · ${sh.pct}%</span></div>` +
        `<div class="prrec-meter" aria-hidden="true"><span class="prrec-fill" style="width:${sh.pct}%"></span></div>` +
        `<ul class="prrec-grid">`
      for (const card of sh.items) {
        const lk = card.unlocked ? '' : ' locked'
        html +=
          `<li class="prrec-card${lk}" data-record-id="${esc(card.id)}" aria-label="${esc(card.aria)}">` +
          `<div class="prrec-icon${lk}">${iconSvg(card.shelf, card.unlocked)}</div>` +
          `<div class="prrec-body"><div class="prrec-title-row"><span class="prrec-title">${esc(card.title)}</span>` +
          (card.isNew ? `<span class="prrec-new">${esc(view.newLabel)}</span>` : '') +
          `</div><p class="prrec-text">${esc(card.text)}</p></div></li>`
      }
      html += `</ul></section>`
    }
    html += `</div>`
    return html
  }

  function open() {
    const rec = getRecords()
    const view = buildRecordsView(rec, getLang())
    const el = ensureOverlay()
    el.lang = view.lang
    el.setAttribute('aria-label', view.title)
    el.innerHTML = renderView(view)
    el.hidden = false
    openFlag = true
    if (markViewed(rec) && onViewed) onViewed()
  }

  function close() {
    if (!openFlag) return
    if (overlay) overlay.hidden = true
    openFlag = false
  }

  return { open, close, isOpen: () => openFlag }
}
