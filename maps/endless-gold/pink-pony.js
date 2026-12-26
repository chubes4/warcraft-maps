// The Pink Pony Club (Matt): a black and pink night club with its name in neon, a rearing pink pony on the roof, a disco ball and a
// lit dance floor full of dancers. Built by scripts/models/kit.js: x is the front, which faces south in the game, y is to the right from there.
// Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, shade } = require('../../scripts/models/textures')
const { plain, halo, blocks } = surfaces
const FILE = 'war3mapImported\\eg-pinkpony.mdx', files = {}, TEXTURES = {}

const LOOKS = {
  wall: { t: blocks([64, 34, 66], [40, 20, 46], 0.4, 401), tile: 90 }, trim: { t: plain([236, 72, 160], [255, 120, 190], 0.4, 402) }, roof: { t: plain([40, 26, 46], [60, 40, 66], 0.4, 403) },
  neon: { t: plain([255, 70, 180], [255, 150, 220], 0.4, 404), unlit: true }, white: { t: plain([255, 236, 246], [255, 255, 255], 0.3, 405), unlit: true }, gold: { t: plain([240, 190, 70], [255, 226, 130], 0.4, 406) },
  pony: { t: plain([255, 130, 196], [255, 170, 216], 0.4, 407) }, mane: { t: plain([255, 236, 246], [255, 200, 232], 0.4, 408) }, black: { t: plain([20, 14, 22], [40, 30, 42], 0.4, 409) },
  mirror: { t: texture(64, (x, y) => (x % 8 < 1 || y % 8 < 1 ? [90, 90, 110] : shade([226, 226, 244], 0.55 + rough(x >> 3, y >> 3, 8, 410) * 0.7))), tile: 24 },
  a: { t: plain([255, 80, 180], [255, 130, 210], 0.3, 411), unlit: true }, b: { t: plain([140, 80, 240], [180, 130, 255], 0.3, 412), unlit: true }, c: { t: plain([70, 190, 250], [140, 220, 255], 0.3, 413), unlit: true },
  skin: { t: plain([206, 150, 116], [226, 176, 140], 0.4, 414) }, hat: { t: plain([250, 220, 236], [255, 245, 250], 0.3, 415) }, glow: { t: halo([255, 80, 190]), glow: true, pulse: [0.5, 1] },
}
const path = (name) => `war3mapImported\\eg-pony-${name}.blp`
const m = new Model('EgPinkPonyClub')
for (const [look, { t, unlit, glow, pulse, tile = 64 }] of Object.entries(LOOKS)) {
  files[path(look)] = t.blp; TEXTURES[path(look)] = t
  m.material(look, { texture: path(look), tile, unlit, ...(glow ? { filter: 'glow', twoSided: true, pulse } : {}) })
}

const LEFT = -140, RIGHT = 140, BACK = -124, TOP = 104
m.box('wall', [BACK, LEFT, 0], [0, RIGHT, TOP]).box('trim', [BACK - 4, LEFT - 4, TOP], [4, RIGHT + 4, TOP + 7]).box('roof', [BACK + 6, LEFT + 6, TOP + 7], [-6, RIGHT - 6, TOP + 10]).box('trim', [-1, LEFT - 2, 0], [3, RIGHT + 2, 8])
// The door with a heart over it, and two windows with somebody dancing behind them.
m.box('neon', [0, -31, 0], [4, 31, 66]).box('black', [1, -26, 0], [6, 26, 61]).box('trim', [5, -23, 3], [8, -1.5, 57]).box('trim', [5, 1.5, 3], [8, 23, 57])
for (const k of [-1, 1]) {
  m.ball('gold', [9, k * 5, 30], [2, 2, 3], 6, 4).box('neon', [0, k * 84 - 31, 22], [4, k * 84 + 31, 72]).box('b', [1, k * 84 - 27, 26], [6, k * 84 + 27, 68])
  m.ball('black', [7, k * 84, 58], [2, 5, 6], 8, 5).tube('black', [[[7, k * 84, 52], 5], [[7, k * 84 + 4, 38], 4], [[7, k * 84 - 2, 27], 6]], 6).tube('black', [[[7, k * 84, 49], 2], [[7, k * 84 + k * 13, 63], 1.6]], 5).tube('black', [[[7, k * 84, 49], 2], [[7, k * 84 - k * 14, 44], 1.6]], 5)
  m.halo('glow', [16, k * 84, 48], 46)
}
const heart = (look, x, y, z, s, thick) => m.tube(look, Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * 2 * Math.PI; return [[x, y + 16 * Math.sin(t) ** 3 * s, z + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s], thick] }), 5)
heart('neon', 8, 0, 83, 0.85, 1.8); heart('white', 8, 0, 83, 0.45, 1.3)

// The sign: a tall black board on the roof with the name in neon.
m.box('black', [-16, -112, TOP + 7], [-4, 112, TOP + 76])
for (const [a, b] of [[[-17, -115, TOP + 7], [-2, -111, TOP + 78]], [[-17, 111, TOP + 7], [-2, 115, TOP + 78]], [[-17, -115, TOP + 76], [-2, 115, TOP + 80]]]) m.box('neon', a, b)
const GLYPHS = {
  P: [[[0, 0], [0, 2]], [[0, 2], [0.9, 1.8], [0.9, 1.1], [0, 0.95]]], I: [[[0.2, 0], [0.2, 2]]], N: [[[0, 0], [0, 2]], [[0, 2], [1, 0]], [[1, 0], [1, 2]]], K: [[[0, 0], [0, 2]], [[1, 2], [0, 0.95]], [[0.25, 1.15], [1, 0]]],
  O: [[[0.5, 0], [0, 0.5], [0, 1.5], [0.5, 2], [1, 1.5], [1, 0.5], [0.5, 0]]], Y: [[[0, 2], [0.5, 1]], [[1, 2], [0.5, 1]], [[0.5, 1], [0.5, 0]]], C: [[[1, 1.7], [0.5, 2], [0, 1.5], [0, 0.5], [0.5, 0], [1, 0.3]]],
  L: [[[0, 2], [0, 0]], [[0, 0], [0.9, 0]]], U: [[[0, 2], [0, 0.5], [0.5, 0], [1, 0.5], [1, 2]]], B: [[[0, 0], [0, 2]], [[0, 2], [0.85, 1.75], [0.75, 1.1], [0, 1.05]], [[0, 1.05], [1, 0.85], [0.9, 0.1], [0, 0]]],
}
const write = (look, text, z, size, thick) => {
  const step = (c) => (c === ' ' ? 0.6 : c === 'I' ? 0.8 : 1.42), long = [...text].reduce((s, c) => s + step(c), -0.42)
  let y = -(long * size) / 2
  for (const c of text) { for (const s of GLYPHS[c] || []) m.tube(look, s.map(([a, b]) => [[-1, y + a * size, z + b * size], thick]), 5); y += step(c) * size }
}
write('neon', 'PINK PONY', TOP + 41, 15, 2.7)
write('white', 'CLUB', TOP + 13, 11, 2.1)
for (const y of [-70, 0, 70]) m.halo('glow', [8, y, TOP + 44], 62)

// The pony rears on the roof, behind the sign, and rocks.
m.joint([-64, 0, TOP + 10], { loop: 2400, turns: [[0, [0, 1, 0], -5], [1200, [0, 1, 0], 7], [2400, [0, 1, 0], -5]] }, () => m.place(([x, y, z]) => [-64 + y * 1.5, x * 1.5, TOP + 10 + z * 1.5], () => {
  m.tube('gold', [[[-12, 0, 0], 20], [[-12, 0, 5], 18]], 14)
  m.tube('pony', [[[-14, 0, 50], 13], [[0, 0, 66], 14], [[12, 0, 84], 12]], 12).ball('pony', [-16, 0, 49], [14, 13, 14], 12, 8)
  for (const k of [-1, 1]) {
    m.tube('pony', [[[-15, k * 7, 46], 7.5], [[-8, k * 8, 28], 4.6], [[-16, k * 8, 8], 3.6]], 8).tube('black', [[[-16, k * 8, 10], 4], [[-15, k * 8, 4], 5]], 8)
    m.tube('pony', [[[12, k * 6, 78], 6], [[30, k * 7, 80 + k * 5], 4], [[33, k * 7, 64 + k * 5], 3.2]], 8).tube('black', [[[33, k * 7, 66 + k * 5], 3.6], [[33, k * 7, 59 + k * 5], 4.4]], 8)
    m.tube('pony', [[[19, k * 4, 118], 2.8], [[18, k * 5, 128], 0.4]], 6).ball('black', [29, k * 6, 112], [2.2, 1.6, 2.8], 7, 5)
  }
  m.tube('pony', [[[11, 0, 86], 10], [[17, 0, 100], 7.5], [[21, 0, 112], 7]], 10).ball('pony', [23, 0, 111], [9, 7.5, 8.5], 12, 8).tube('pony', [[[25, 0, 110], 7], [[40, 0, 102], 5.2]], 9).ball('pony', [40, 0, 102], [5, 5, 5], 9, 6)
  for (let i = 0; i < 9; i++) m.ball('mane', [15 - i * 2.6, Math.sin(i * 2) * 2.5, 122 - i * 5.6], [6.5, 5, 6], 8, 5)
  m.tube('mane', [[[-27, 0, 54], 4], [[-40, 0, 58], 7], [[-48, 0, 40], 6], [[-46, 0, 20], 0.5]], 8)
}))

// The dance floor: lit tiles in a black frame, a disco ball that turns between two posts, and people who dance.
m.box('black', [6, -100, 0], [130, 100, 4])
for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++) m.box(['a', 'b', 'c'][(i * 2 + j) % 3], [10 + i * 19.6, -96 + j * 19.4, 4], [27.6 + i * 19.6, -78.6 + j * 19.4, 6])
for (const k of [-1, 1]) m.tube('trim', [[[122, k * 104, 0], 5], [[122, k * 104, 128], 4]], 8).ball('gold', [122, k * 104, 131], [6.5, 6.5, 6.5], 9, 6)
m.tube('trim', [[[122, -104, 126], 2.6], [[122, 104, 126], 2.6]], 6).tube('gold', [[[122, 0, 126], 0.9], [[122, 0, 112], 0.9]], 5)
m.joint([122, 0, 96], { loop: 6000, turns: [0, 90, 180, 270, 360].map((d) => [(d / 360) * 6000, [0, 0, 1], d]) }, () => m.ball('mirror', [122, 0, 96], [17, 17, 17], 16, 12))
m.halo('glow', [122, 0, 96], 58)
const dancer = (x, y, dress, late) => m.joint([x, y, 6], { loop: 1200, moves: [[0, [0, 0, late ? 5 : 0]], [300, [0, 0, late ? 0 : 5]], [600, [0, 0, late ? 5 : 0]], [900, [0, 0, late ? 0 : 5]], [1200, [0, 0, late ? 5 : 0]]] }, () => {
  for (const k of [-1, 1]) m.tube('skin', [[[x, y + k * 4, 22], 2.8], [[x + 1, y + k * 5, 14], 2.4]], 6).tube('white', [[[x + 1, y + k * 5, 15], 3.2], [[x + 1, y + k * 5, 7], 3]], 6)
  m.tube(dress, [[[x, y, 19], 10], [[x, y, 32], 5.4], [[x, y, 42], 6.4], [[x, y, 47], 3]], 9).ball('skin', [x + 0.6, y, 54], [5.2, 5, 6], 9, 6)
  m.tube('hat', [[[x, y, 57], 10], [[x, y, 58.6], 10]], 12).tube('hat', [[[x, y, 58], 5.6], [[x, y, 65], 4.6]], 9) // a pink cowboy hat
  m.tube('skin', [[[x, y + 6, 44], 2], [[x + 3, y + 13, 52], 1.8], [[x, y + 11, 66], 1.5]], 5).tube('skin', [[[x, y - 6, 44], 2], [[x + 5, y - 14, 42], 1.8], [[x + 6, y - 17, 53], 1.5]], 5)
})
dancer(58, -58, 'trim', false); dancer(84, 46, 'b', true); dancer(40, 74, 'c', false); dancer(92, -20, 'gold', true)

files[FILE] = m.save({ click: [[-128, -144, 0], [132, 144, 250]] })
module.exports = { FILE, files, TEXTURES }
