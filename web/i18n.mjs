// Copyright 2026 TM-59
// The words of the browser version in English and Japanese. web/i18n.test.mjs compares the numbers with web/rules.mjs.

const ROUTES = { safe: '安全な道', short: '近道' }
// web/rules.mjs words its lines as the Elixir game does (web/vectors.json holds them); these are the Japanese of each.
const LINES_JA = [
  [/^Courier (\d): ok \((\w+)\)$/, (m) => `配達員 ${m[1]} が${ROUTES[m[2]]}で出発した。`],
  [/^Courier (\d): busy \(\w+\)$/, (m) => `配達員 ${m[1]} は配達の途中。`],
  [/^Bridge closed: (\d) parcel\(s\) lost; courier restarted READY\.$/, (m) => `橋が閉まった。荷物を ${m[1]} 個失い、配達員は待機に戻った。`],
  [/^Both couriers advanced\.$/, () => '2 人とも 1 つ進んだ。'],
  [/^#(\d+) C(\d): LOST tick (\d+): SHORT bridge closed \(sent (\d+)\)\.$/, (m) => `荷物 ${m[1]} (配達員 ${m[2]}): 時刻 ${m[3]} に橋が閉まり、失った(時刻 ${m[4]} に出発)。`],
  [
    /^#(\d+) C(\d): LATE tick (\d+): (\w+) needs (\d+) tick\(s\) \(sent (\d+)\)\.$/,
    (m) => `荷物 ${m[1]} (配達員 ${m[2]}): 時刻 ${m[3]} に間に合わず。${ROUTES[m[4]]}であと ${m[5]} 必要だった(時刻 ${m[6]} に出発)。`,
  ],
]
const lineJa = (text) => {
  for (const [pattern, words] of LINES_JA) {
    const m = pattern.exec(text)
    if (m) return words(m)
  }
  return text
}

export const WORDS = {
  en: {
    help: 'Help',
    records: 'Records',
    other: '日本語',
    lead: 'Deliver four parcels by tick 10 with two couriers. A safe route takes 3 ticks; a short route takes 2, but the bridge closes on two ticks and a courier on the short route then loses its parcel and restarts ready. Send couriers, then advance time for both.',
    c1: 'Courier 1: safe',
    c2: 'Courier 2: safe',
    c1s: 'Courier 1: short',
    c2s: 'Courier 2: short',
    tick: 'Advance both one tick',
    retry: 'Retry this seed',
    next: 'Next seed',
    won: (g, goal) => `All ${goal} parcels delivered by tick ${g.ticks}!`,
    lost: (g, goal, ticks) => `Tick ${ticks} reached with ${g.delivered} of ${goal} delivered.`,
    playing: (g, goal, ticks) =>
      `Tick ${g.ticks} of ${ticks} · delivered ${g.delivered} of ${goal} · lost ${g.lost} · seed ${g.seed} · bridge closed on ticks ${g.closures.join(' and ')}`,
    lane: (n, c) => `Courier ${n}: ${c.left ? `${c.route} route, ${c.left} tick${c.left === 1 ? '' : 's'} to go` : 'ready'}`,
    summary: (r) => `Delivered ${r.delivered} · late ${r.late} · lost ${r.lost} · short of the goal by ${r.shortfall}`,
    line: (text) => text,
  },
  ja: {
    help: '遊び方',
    records: '記録',
    other: 'English',
    lead: '配達員 2 人で、時刻 10 までに荷物を 4 個届ける。安全な道は 3、近道は 2 かかる。橋は 2 回閉まり、その時に近道にいる配達員は荷物を失って待機に戻る。配達員を送り出してから、2 人の時間を進める。',
    c1: '配達員 1: 安全な道',
    c2: '配達員 2: 安全な道',
    c1s: '配達員 1: 近道',
    c2s: '配達員 2: 近道',
    tick: '時間を 1 つ進める',
    retry: '同じ番号でもう一度',
    next: '次の番号へ',
    won: (g, goal) => `時刻 ${g.ticks} で荷物を ${goal} 個とも届けた!`,
    lost: (g, goal, ticks) => `時刻 ${ticks} になった。届いたのは ${goal} 個のうち ${g.delivered} 個。`,
    playing: (g, goal, ticks) =>
      `時刻 ${g.ticks} / ${ticks} · 届いた ${g.delivered} / ${goal} · 失った ${g.lost} · 番号 ${g.seed} · 橋が閉まる時刻 ${g.closures.join(' と ')}`,
    lane: (n, c) => `配達員 ${n}: ${c.left ? `${ROUTES[c.route]}、あと ${c.left}` : '待機'}`,
    summary: (r) => `届いた ${r.delivered} · 間に合わず ${r.late} · 失った ${r.lost} · 目標まであと ${r.shortfall}`,
    line: lineJa,
  },
}

/** The text of the how-to-play page (web/help.js draws it). */
export const HELP = {
  en: {
    goal: ['Deliver 4 parcels by tick 10.', 'You have 2 couriers, and each carries one parcel at a time.'],
    first: [
      'Press "Courier 1: safe" and "Courier 2: safe".',
      'Press "Advance both one tick" 3 times. Two parcels arrive.',
      'Do the same again. The fourth parcel arrives at tick 6 and you win.',
    ],
    loop: [
      'Read on which ticks the bridge closes',
      'Send every courier that is ready, by the safe or the short route',
      'Advance time. Both couriers move together',
      'Send them again until 4 parcels are delivered',
    ],
    controls: [
      ['Send by the safe route', '1 or 2', '"Courier 1: safe", "Courier 2: safe"'],
      ['Send by the short route', 'Q or W', '"Courier 1: short", "Courier 2: short"'],
      ['Advance time', 'T or Space', '"Advance both one tick"'],
      ['Play the same bridge again', 'Click "Retry this seed"', '"Retry this seed"'],
      ['Play another bridge', 'Click "Next seed"', '"Next seed"'],
    ],
    lose: [
      'At tick 10 with fewer than 4 parcels delivered, the round is lost. The lines below the buttons say why.',
      'A parcel is lost if its courier is on the short route when the bridge closes.',
      'The bridge closes on ticks 4 and 8 in the first round. A short trip sent at tick 2 or 3 is still on its way at tick 4, so take the safe route then.',
      'Do not let a ready courier wait: time runs for both.',
    ],
    unique: [
      ['Tick', 'One step of time. It passes only when you advance it.'],
      ['Safe route', 'Takes 3 ticks. The bridge does not matter.'],
      ['Short route', 'Takes 2 ticks, but a closing bridge takes the parcel.'],
      ['Seed', 'The number of the round. It decides when the bridge closes, so the same seed is the same round.'],
      ['A faster finish', 'Two short trips at tick 0, then two safe trips at tick 2, finish the first round at tick 5.'],
    ],
  },
  ja: {
    goal: ['時刻 10 までに、荷物を 4 個届ける。', '配達員は 2 人。1 人が 1 度に運ぶのは 1 個。'],
    first: [
      '「配達員 1: 安全な道」と「配達員 2: 安全な道」を押す。',
      '「時間を 1 つ進める」を 3 回押す。荷物が 2 個届く。',
      '同じ事をもう一度する。時刻 6 で 4 個目が届き、勝ち。',
    ],
    loop: ['橋が閉まる時刻を見る', '待機の配達員を、安全な道か近道で送り出す', '時間を進める。2 人が一緒に動く', '4 個届くまで、また送り出す'],
    controls: [
      ['安全な道で送る', '1 か 2', '「配達員 1: 安全な道」「配達員 2: 安全な道」'],
      ['近道で送る', 'Q か W', '「配達員 1: 近道」「配達員 2: 近道」'],
      ['時間を進める', 'T か Space', '「時間を 1 つ進める」'],
      ['同じ橋でもう一度', '「同じ番号でもう一度」をクリック', '「同じ番号でもう一度」'],
      ['別の橋で遊ぶ', '「次の番号へ」をクリック', '「次の番号へ」'],
    ],
    lose: [
      '時刻 10 で 4 個届いていなければ負け。ボタンの下に、荷物ごとの理由が出る。',
      '橋が閉まった時に近道にいると、荷物を失う。',
      '最初の回は、時刻 4 と 8 に橋が閉まる。時刻 2 か 3 に近道で出ると 4 にはまだ途中なので、その時は安全な道にする。',
      '待機の配達員を待たせない。時間は 2 人とも進む。',
    ],
    unique: [
      ['時刻', '時間の 1 目盛り。ボタンで進めた時だけ進む。'],
      ['安全な道', '3 かかる。橋が閉まっても関係ない。'],
      ['近道', '2 で着く。橋が閉まると荷物を失う。'],
      ['番号', '回の番号。橋が閉まる時刻を決める。同じ番号なら同じ回になる。'],
      ['もっと早く終える', '最初の回は、時刻 0 に 2 人とも近道、時刻 2 に 2 人とも安全な道で送ると、時刻 5 で終わる。'],
    ],
  },
}

const INK = '#f1edf5'
const LINE = '#6a6175'
const SAFE = '#5cc98a'
const SHORT = '#e8a33d'
const parcel = (x, y) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" rx="1.5" fill="#c89a5b"/><path d="M${x} ${y - 5}v10" stroke="#7a5626" stroke-width="2"/>`
const bar = (y, n, colour) => [0, 1, 2].map((i) => `<rect x="${14 + i * 16}" y="${y}" width="14" height="8" rx="2" fill="${i < n ? colour : '#352e3d'}"/>`).join('')
const bridge = '<path d="M4 28h56M12 28c4-14 36-14 40 0" fill="none" stroke="' + LINE + '" stroke-width="3"/>'

/** One picture per step of the round. */
export const ICONS = [
  `${bridge}<path d="m26 12 12 12m0-12-12 12" stroke="#ff8a7a" stroke-width="4"/>`,
  `${parcel(10, 20)}<path d="M18 17C28 4 42 4 54 12" fill="none" stroke="${SAFE}" stroke-width="3"/><path d="M18 24h36" stroke="${SHORT}" stroke-width="3" stroke-dasharray="5 3"/>`,
  `${bar(8, 2, SAFE)}${bar(24, 1, SHORT)}<path d="M4 8v24" stroke="${INK}" stroke-width="2"/>`,
  `${[12, 26, 40, 54].map((x) => parcel(x, 14)).join('')}<path d="m24 30 6 6 12-12" fill="none" stroke="${SAFE}" stroke-width="4"/>`,
]

/** Text for the Records page (web/records.mjs). Locked hints never contain item titles or descriptions. */
export const RECORDS_TEXT = {
  en: {
    title: 'Records',
    close: 'Close',
    newLabel: 'NEW',
    lockedAria: (hint) => `Locked: ${hint}`,
    shelves: {
      deliveries: 'Delivery Styles',
      speed: 'Speed and Timing',
      mastery: 'Dispatch Mastery',
    },
    items: {
      'deliv.first': { name: 'First Delivery', desc: 'Delivered your first parcel.', hint: 'Bring 1 package to its destination' },
      'deliv.safe_only': { name: 'Steady Hands', desc: 'Won a round using only safe routes.', hint: 'Finish a round with safe trips only' },
      'deliv.short_hit': { name: 'Shortcut Runner', desc: 'Delivered a parcel along the short route.', hint: 'Complete a 2-tick trip without a closure' },
      'deliv.clean': { name: 'Zero Losses', desc: 'Delivered all 4 parcels with none lost.', hint: 'Win a round without losing a single package' },
      'speed.tick6': { name: 'Right on Time', desc: 'Completed a round by tick 6 or earlier.', hint: 'Deliver all 4 packages by tick 6' },
      'speed.tick5': { name: 'Express Relay', desc: 'Completed a round by tick 5 or earlier.', hint: 'Deliver all 4 packages by tick 5' },
      'speed.comeback': { name: 'Bridge Survivor', desc: 'Won a round after losing a parcel to a closure.', hint: 'Win even after losing at least 1 package' },
      'feat.bridge_loss': { name: 'Bridge Closed', desc: 'Lost a parcel when the bridge closed.', hint: 'Get caught on a 2-tick trip during closure' },
      'feat.three_seeds': { name: 'Changing Bridges', desc: 'Won rounds across three different seeds.', hint: 'Win on 3 distinct seed numbers' },
      'feat.mixed': { name: 'Two-Track Dispatch', desc: 'Won using both safe and short deliveries.', hint: 'Combine both route types in one winning round' },
    },
  },
  ja: {
    title: '記録',
    close: '閉じる',
    newLabel: '新',
    lockedAria: (hint) => `まだ: ${hint}`,
    shelves: {
      deliveries: '配達の記録',
      speed: '速さと粘り',
      mastery: '運行の熟練',
    },
    items: {
      'deliv.first': { name: '初配達', desc: '初めて荷物を 1 個届けた。', hint: '荷物を 1 つ目的地へ届ける' },
      'deliv.safe_only': { name: '安全運転', desc: '安全な道だけを使って 4 個届けた。', hint: '3 刻みの道だけで 4 個届け切る' },
      'deliv.short_hit': { name: '近道成功', desc: '近道で荷物を 1 個届けた。', hint: '2 刻みの道で荷物を 1 個届ける' },
      'deliv.clean': { name: '無事故完走', desc: '1 個も失わずに 4 個届け切った。', hint: '損失 0 個のまま 4 個届けて勝つ' },
      'speed.tick6': { name: '定時配達', desc: '時刻 6 以下で 4 個届け切った。', hint: '時刻 6 までに 4 個届けて勝つ' },
      'speed.tick5': { name: '最速リレー', desc: '時刻 5 以下で 4 個届け切った。', hint: '時刻 5 までに 4 個届けて勝つ' },
      'speed.comeback': { name: '閉鎖からの立て直し', desc: '荷物を失いながらも 4 個届け切った。', hint: '1 個以上失った回で 4 個届けて勝つ' },
      'feat.bridge_loss': { name: '橋の閉鎖', desc: '橋が閉まった時に近道の荷物を失った。', hint: '閉鎖の時刻に 2 刻みの道で走る' },
      'feat.three_seeds': { name: '3 つの橋', desc: '異なる 3 つの番号で勝利した。', hint: '別々の番号で 3 回勝利する' },
      'feat.mixed': { name: '両道の使い分け', desc: '安全な道と近道の両方で届けて勝った。', hint: '1 回の勝利で両方の道から届ける' },
    },
  },
}
