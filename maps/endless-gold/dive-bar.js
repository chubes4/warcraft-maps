// The Roadside Taverns: a crooked old wooden dive bar instead of the game's hero tavern (Chubes). Gray boards, a patched tin
// roof, a sagging porch, a neon BAR sign with a beer mug, and barrels and empties around it.
// Built by scripts/models/kit.js: x is the front, which faces south in the game, and y is to the right seen from there.
// Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, mix, shade } = require('../../scripts/models/textures')
const { wood, plain, halo } = surfaces
const FILE = 'war3mapImported\\eg-bar.mdx', files = {}, TEXTURES = {}

// Boards that lie across, with grain, gaps and stains. rusty: tin sheets with ribs that run down the roof.
const clapboard = texture(128, (x, y) => { const b = y % 16, row = Math.floor(y / 16); const c = mix(shade([134, 112, 86], (0.6 + rough(x, y * 3 % 128, 128, 201) * 0.65) * (0.84 + ((row * 37) % 10) * 0.03)), [84, 74, 64], (rough(x, y, 128, 202) - 0.55) * 3); return b < 2 ? shade(c, 0.35) : b < 4 ? shade(c, 1.2) : c })
const tin = texture(128, (x, y) => { const r = x % 12, c = mix(shade([128, 126, 120], 0.7 + rough(x, y, 128, 203) * 0.5), [142, 74, 36], (rough(x, y, 128, 204) - 0.42) * 4); return r < 2 ? shade(c, 0.55) : r < 5 ? shade(c, 1.2) : c })
const LOOKS = {
  board: { t: clapboard }, plank: { t: wood([112, 88, 62], 205, 6) }, beam: { t: wood([78, 58, 42], 206, 3) }, pale: { t: wood([164, 138, 98], 207, 4) }, tin: { t: tin },
  iron: { t: plain([72, 68, 66], [120, 66, 34], 0.5, 208) }, door: { t: wood([112, 44, 32], 209, 4) }, dark: { t: plain([20, 16, 14], [34, 26, 20], 0.3, 210) },
  dirt: { t: plain([98, 78, 54], [126, 104, 74], 0.5, 211) }, bottle: { t: plain([44, 104, 48], [110, 170, 90], 0.4, 212) }, brown: { t: plain([112, 62, 22], [170, 104, 40], 0.4, 213) },
  lit: { t: plain([255, 186, 84], [255, 222, 140], 0.5, 214), unlit: true }, red: { t: plain([255, 60, 50], [255, 120, 96], 0.5, 215), unlit: true },
  amber: { t: plain([255, 176, 30], [255, 214, 90], 0.5, 216), unlit: true }, foam: { t: plain([255, 250, 230], [255, 255, 255], 0.5, 217), unlit: true },
  glowRed: { t: halo([255, 50, 40]), glow: true, pulse: [0.45, 0.9] }, glowWarm: { t: halo([255, 160, 60]), glow: true, pulse: [0.6, 0.85] },
}
const path = (name) => `war3mapImported\\eg-bar-${name.toLowerCase()}.blp`
const m = new Model('EgDiveBar')
for (const [look, { t, unlit, glow, pulse }] of Object.entries(LOOKS)) {
  files[path(look)] = t.blp; TEXTURES[path(look)] = t
  m.material(look, { texture: path(look), tile: 64, unlit, ...(glow ? { filter: 'glow', twoSided: true, pulse } : {}) })
}
const puff = halo([150, 150, 150]); files[path('smoke')] = puff.blp; TEXTURES[path('smoke')] = puff

const LEFT = -128, RIGHT = 118, BACK = -104, FRONT = 34, EAVE = 92
// A slab with a slope: four corners of its top, and how thick it is.
const slab = (look, corners, thick = 5) => {
  const low = corners.map(([x, y, z]) => [x, y, z - thick]), middle = [0, 1, 2].map((c) => corners.reduce((s, p) => s + p[c], 0) / 4)
  const uv = (ps) => ps.map(([x, y]) => [y / 64, x / 64])
  // Bent slabs are two flat halves. Each looks away from a point far below or above it.
  for (const three of [[0, 1, 2], [0, 2, 3]]) {
    const top = three.map((i) => corners[i]), under = three.map((i) => low[i])
    m.face(look, top, [middle[0], middle[1], middle[2] - 500], uv(top)).face(look, under, [middle[0], middle[1], middle[2] + 500], uv(under))
  }
  corners.forEach((p, i) => { const j = (i + 1) % 4; m.face(look, [low[i], low[j], corners[j], p], [middle[0], middle[1], middle[2] - thick / 2]) })
}
const barrel = (x, y, r = 14, h = 36, z = 0) => {
  m.tube('plank', [[[x, y, z], r * 0.84], [[x, y, z + h * 0.5], r], [[x, y, z + h], r * 0.84]], 9)
  for (const k of [0.22, 0.78]) m.tube('iron', [[[x, y, z + h * k - 2], r * 0.98], [[x, y, z + h * k + 2], r * 0.98]], 9)
}
const bottle = (x, y, z, look = 'bottle') => m.tube(look, [[[x, y, z], 3], [[x, y, z + 9], 3], [[x, y, z + 12], 1.3], [[x, y, z + 17], 1.3]], 6)

m.tube('dirt', [[[-20, 0, 0], 172], [[-20, 0, 3], 164]], 14)
// The house leans a little to the right.
m.solid('board', [[BACK, LEFT, 0], [FRONT, LEFT, 0], [FRONT, RIGHT, 0], [BACK, RIGHT, 0]], [[BACK, LEFT + 7, EAVE + 8], [FRONT, LEFT + 7, EAVE + 8], [FRONT, RIGHT + 7, EAVE - 3], [BACK, RIGHT + 7, EAVE - 3]])
for (const [x, y] of [[FRONT, LEFT], [FRONT, RIGHT], [BACK, LEFT], [BACK, RIGHT]]) m.tube('beam', [[[x, y, 0], 6], [[x, y + 7, EAVE + (y < 0 ? 8 : -3)], 6]], 4)
// The roof: a ridge that sags in the middle, with gables of boards.
const RIDGE = -36, ridge = [[LEFT - 10, 158], [-6, 143], [RIGHT + 18, 150]], eave = [EAVE + 6, EAVE - 1, EAVE - 6]
for (const y of [LEFT + 8, RIGHT + 6]) m.solid('board', [[BACK, y - 2, EAVE - 6], [FRONT, y - 2, EAVE - 6], [RIDGE, y - 2, 146]], [[BACK, y + 2, EAVE - 6], [FRONT, y + 2, EAVE - 6], [RIDGE, y + 2, 146]])
for (let i = 0; i < 2; i++) for (const [x, low] of [[FRONT + 14, 0], [BACK - 16, 0]]) {
  const [y0, z0] = ridge[i], [y1, z1] = ridge[i + 1]
  slab('tin', [[RIDGE, y0, z0], [RIDGE, y1, z1], [x, y1, eave[i + 1] + low], [x, y0, eave[i] + low]])
}
// Patches that do not match, and a hole with boards over it.
const onRoof = (x, y, up) => { const t = (x - RIDGE) / (FRONT + 14 - RIDGE), k = y < -6 ? (y - ridge[0][0]) / (ridge[1][0] - ridge[0][0]) : 1 + (y + 6) / (ridge[2][0] + 6), i = k < 1 ? 0 : 1, f = k - i
  const top = ridge[i][1] + (ridge[i + 1][1] - ridge[i][1]) * f, low = eave[i] + (eave[i + 1] - eave[i]) * f; return [x, y, top + (low - top) * t + up] }
for (const [x, y, a, b, look] of [[-14, -96, 34, 38, 'pale'], [2, 62, 28, 44, 'plank'], [-24, 84, 20, 26, 'pale']]) slab(look, [onRoof(x, y, 4), onRoof(x, y + b, 4), onRoof(x + a, y + b - 5, 5), onRoof(x + a, y - 4, 5)], 4)
// The false front over the door carries the sign.
m.solid('plank', [[FRONT - 2, -74, 88], [FRONT + 8, -74, 88], [FRONT + 8, 74, 84], [FRONT - 2, 74, 84]], [[FRONT - 2, -70, 178], [FRONT + 8, -70, 178], [FRONT + 8, 78, 171], [FRONT - 2, 78, 171]])
slab('beam', [[FRONT - 6, -76, 185], [FRONT - 6, 84, 177], [FRONT + 14, 84, 177], [FRONT + 14, -76, 185]], 8)
for (const y of [-52, 58]) m.tube('beam', [[[FRONT - 2, y, 160], 4], [[RIDGE + 8, y, 146], 4]], 4)
// Neon: B, A, R as strokes, and a mug of beer.
const X = FRONT + 12, neon = (look, y0, z0, size, strokes) => { for (const s of strokes) m.tube(look, s.map(([y, z]) => [[X, y0 + y * size, z0 + z * size], 3.4]), 5) }
neon('red', -60, 112, 23, [[[0, 0], [0, 2]], [[0, 2], [0.8, 1.8], [0.8, 1.2], [0, 1]], [[0, 1], [1, 0.85], [1, 0.2], [0, 0]]])
neon('red', -28, 111, 23, [[[0, 0], [0.55, 2]], [[0.55, 2], [1.1, 0]], [[0.25, 0.75], [0.85, 0.75]]])
neon('red', 6, 110, 23, [[[0, 0], [0, 2]], [[0, 2], [0.9, 1.75], [0.9, 1.2], [0, 1]], [[0.3, 1], [1, 0]]])
m.box('amber', [X - 3, 40, 110], [X + 3, 62, 142]).tube('amber', [[[X, 62, 136], 3], [[X, 73, 134], 3], [[X, 73, 118], 3], [[X, 62, 116], 3]], 5)
for (const [y, r] of [[43, 7], [51, 9], [59, 7]]) m.ball('foam', [X, y, 145], [5, r, r], 7, 5)
m.halo('glowRed', [X + 4, -20, 134], 74, 52).halo('glowWarm', [X + 4, 54, 130], 40)

// The porch: a deck, posts that stand crooked, and a tin roof that hangs through.
const EDGE = 104
m.box('pale', [FRONT, LEFT + 4, 0], [EDGE, RIGHT - 2, 12])
m.box('plank', [EDGE, -34, 0], [EDGE + 16, 22, 6])
for (const [y, lean, top] of [[-118, 5, 76], [-44, -4, 71], [34, 6, 69], [110, 9, 73]]) m.tube('beam', [[[EDGE - 8, y, 12], 5], [[EDGE - 6, y + lean, top], 4.5]], 5)
const hang = [[-134, 80], [-42, 74], [36, 72], [130, 76]]
for (let i = 0; i < 3; i++) slab('tin', [[FRONT, hang[i][0], hang[i][1] + 15], [FRONT, hang[i + 1][0], hang[i + 1][1] + 15], [EDGE + 10, hang[i + 1][0], hang[i + 1][1]], [EDGE + 10, hang[i][0], hang[i][1]]], 4)
for (const [a, b] of [[-114, -46], [38, 114]]) m.tube('beam', [[[EDGE - 7, a, 38], 3], [[EDGE - 7, b, 34], 3]], 4)
// Swinging doors with light behind them, a lit window, and one that is boarded up.
m.box('lit', [FRONT - 1, -30, 12], [FRONT + 2, 18, 78])
for (const [a, b] of [[-29, -8], [-4, 17]]) m.box('door', [FRONT + 3, a, 26], [FRONT + 7, b, 60])
for (const y of [-34, 18]) m.box('beam', [FRONT, y, 12], [FRONT + 7, y + 5, 82])
for (const [y, look] of [[-100, 'lit'], [48, 'dark']]) { m.box('beam', [FRONT, y - 4, 32], [FRONT + 4, y + 48, 72]); m.box(look, [FRONT + 3, y, 36], [FRONT + 6, y + 44, 68]) }
m.box('beam', [FRONT + 5, -80, 36], [FRONT + 8, -76, 68])
for (const [z, tilt] of [[40, 8], [52, -7], [61, 5]]) m.solid('pale', [[FRONT + 6, 42, z], [FRONT + 9, 42, z], [FRONT + 9, 98, z + tilt], [FRONT + 6, 98, z + tilt]], [[FRONT + 6, 42, z + 7], [FRONT + 9, 42, z + 7], [FRONT + 9, 98, z + tilt + 7], [FRONT + 6, 98, z + tilt + 7]])
m.halo('glowWarm', [FRONT + 20, -6, 46], 52)

// A stovepipe with smoke, barrels, a bench, crates and the empties of last night.
m.tube('iron', [[[-70, 76, 100], 9], [[-70, 76, 164], 9], [[-66, 84, 186], 9]], 8).tube('iron', [[[-66, 84, 188], 15], [[-66, 84, 197], 3]], 8)
m.smoke(path('smoke'), [-66, 84, 196], { width: 8, speed: 34, life: 3.2, rate: 5, sizes: [9, 18, 30], color: [0.6, 0.58, 0.55], alpha: 90, spread: 12 })
barrel(120, -104); barrel(126, -72, 13, 34); barrel(116, 88, 15, 38); barrel(EDGE - 24, 100, 12, 30, 12)
m.tube('plank', [[[132, 40, 13], 11], [[132, 57, 13], 13], [[132, 74, 13], 11]], 9) // one that fell over
m.box('pale', [FRONT + 12, -98, 26], [FRONT + 28, -44, 30]); for (const y of [-94, -52]) m.box('beam', [FRONT + 14, y, 12], [FRONT + 26, y + 5, 26])
m.box('plank', [-64, RIGHT + 8, 0], [-34, RIGHT + 38, 26]).box('pale', [-60, RIGHT + 12, 26], [-38, RIGHT + 34, 46])
for (const [x, y, z, look] of [[122, -104, 36], [116, -100, 36, 'brown'], [116, 90, 38], [FRONT + 20, -62, 30, 'brown'], [140, -44, 2], [146, -54, 2, 'brown'], [136, 10, 2], [EDGE - 6, 28, 12, 'brown'], [EDGE - 12, 24, 12]]) bottle(x, y, z, look)
files[FILE] = m.save({ click: [[-110, -130, 0], [126, 130, 170]], reach: 60 })
module.exports = { FILE, files, TEXTURES }
