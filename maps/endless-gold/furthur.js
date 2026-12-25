// Furthur (Matt, Chubes): the bus of the Merry Pranksters, an old school bus, here in tie dye. One big spiral covers each side.
// Its name on the destination sign and above the awning, a lookout on the roof, speakers, a peace sign and a table with wares.
// x is the front, which faces south in the game, and y is to the right seen from there. The nose of the bus points right.
// Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, mix, shade } = require('../../scripts/models/textures')
const { wood, plain, halo } = surfaces
const FILE = 'war3mapImported\\eg-furthur.mdx', files = {}, TEXTURES = {}

const DYES = [[232, 36, 60], [255, 132, 24], [255, 224, 40], [60, 196, 70], [36, 130, 236], [130, 56, 206], [240, 70, 170]]
const dye = (h) => { const t = ((h % 1) + 1) % 1 * DYES.length, i = Math.floor(t); return mix(DYES[i], DYES[(i + 1) % DYES.length], Math.max(0, (t - i - 0.55) / 0.45)) }
// One texture is 256 units wide, so its spiral covers a side of the bus once. Its middle is 66 units above the ground.
const tieDye = (seed, mx, my, arms) => texture(256, (x, y) => {
  const wrap = (v) => ((v + 384) % 256) - 128, dx = wrap(x - mx), dy = wrap(y - my), r = Math.hypot(dx, dy)
  const c = dye((Math.atan2(dy, dx) / (2 * Math.PI)) * arms + r / 62 + (rough(x, y, 256, seed) - 0.5) * 0.22)
  const white = Math.max(0, rough(x * 2 % 256, y * 2 % 256, 256, seed + 1) - 0.62) * 1.8
  return shade(mix(c, [255, 250, 240], white), 0.82 + rough(x, y, 256, seed + 2) * 0.3)
})
const LOOKS = {
  dye: { t: tieDye(301, 0, 190, 1), tile: 256 }, roof: { t: tieDye(311, 0, 0, 2), tile: 256 },
  tire: { t: plain([24, 24, 26], [44, 44, 46], 0.5, 303) }, chrome: { t: plain([176, 180, 188], [236, 240, 246], 0.5, 304) }, black: { t: plain([20, 18, 22], [36, 32, 38], 0.4, 305) },
  glass: { t: plain([54, 74, 104], [120, 150, 180], 0.5, 306) }, wood: { t: wood([132, 92, 54], 307, 4) }, bag: { t: plain([120, 70, 40], [160, 100, 60], 0.5, 308) },
  pink: { t: plain([240, 90, 170], [255, 150, 210], 0.5, 309) }, green: { t: plain([70, 190, 80], [130, 230, 120], 0.5, 310) }, gold: { t: plain([240, 190, 50], [255, 230, 120], 0.5, 312) },
  white: { t: plain([250, 248, 240], [255, 255, 255], 0.4, 313), unlit: true }, lamp: { t: plain([255, 230, 150], [255, 250, 210], 0.4, 314), unlit: true }, red: { t: plain([255, 60, 40], [255, 120, 90], 0.4, 315), unlit: true },
  glowPink: { t: halo([255, 60, 190]), glow: true, pulse: [0.3, 0.8] }, glowWarm: { t: halo([255, 190, 80]), glow: true, pulse: [0.5, 0.85] },
}
const path = (name) => `war3mapImported\\eg-furthur-${name.toLowerCase()}.blp`
const m = new Model('EgFurthur')
for (const [look, { t, tile = 64, unlit, glow, pulse }] of Object.entries(LOOKS)) {
  files[path(look)] = t.blp; TEXTURES[path(look)] = t
  m.material(look, { texture: path(look), tile, unlit, ...(glow ? { filter: 'glow', twoSided: true, pulse } : {}) })
}
const puff = halo([200, 200, 200]); files[path('smoke')] = puff.blp; TEXTURES[path('smoke')] = puff

const W = 38, TAIL = -122, CAB = 84, NOSE = 126, FLOOR = 22, SILL = 70, ROOF = 112
m.box('dye', [-W, TAIL, FLOOR], [W, CAB, ROOF]) // the body
for (let i = 0; i < 6; i++) { // the rounded roof, in slices
  const slice = (n) => { const a = (n / 6) * Math.PI; return [-Math.cos(a) * W, ROOF + Math.sin(a) * 15] }
  const [x0, z0] = slice(i), [x1, z1] = slice(i + 1)
  m.face('roof', [[x0, TAIL, z0], [x1, TAIL, z1], [x1, CAB, z1], [x0, CAB, z0]], [0, 0, 60])
  for (const y of [TAIL, CAB]) m.face('roof', [[0, y, ROOF], [x0, y, z0], [x1, y, z1]], [0, 0, ROOF])
}
m.box('dye', [-30, CAB, FLOOR], [30, NOSE, 66], [0.94, 0.97]) // the hood
m.box('chrome', [-24, NOSE - 1, 28], [24, NOSE + 3, 56]); for (let z = 32; z < 54; z += 6) m.box('black', [-21, NOSE + 2, z], [21, NOSE + 4, z + 3])
m.box('chrome', [-40, NOSE + 1, 16], [40, NOSE + 9, 25]).box('chrome', [-36, TAIL - 8, 16], [36, TAIL, 25])
for (const k of [-1, 1]) {
  m.ball('chrome', [k * 26, NOSE + 1, 58], [8, 5, 8], 10, 6).ball('lamp', [k * 26, NOSE + 4, 58], [6, 4, 6], 10, 6)
  m.box('red', [k * 28 - 5, TAIL - 2, 50], [k * 28 + 5, TAIL, 58])
  m.box('black', [k * W - 0.8, TAIL, 62], [k * W + 0.8, CAB, 65]) // the stripe of a school bus
  for (const y of [-80, 98]) { // wheels and their arches
    m.tube('black', [[[k * 30, y, 20], 25], [[k * 39.5, y, 20], 25]], 16).tube('tire', [[[k * 24, y, 19], 19], [[k * 43, y, 19], 19]], 16).tube('gold', [[[k * 40, y, 19], 10], [[k * 45, y, 19], 8]], 10)
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI; m.ball('pink', [k * 44, y + Math.cos(a) * 10, 19 + Math.sin(a) * 10], [2, 4.5, 4.5], 6, 4) }
  }
  for (let i = 0; i < 6; i++) { // windows with curtains
    const y = TAIL + 12 + i * 29
    if (k === 1 && i === 5) continue // the door is there
    m.box('white', [k * W - 1.2, y - 2, SILL - 2], [k * W + 1.2, y + 24, 104]).box('glass', [k * W - 2, y, SILL], [k * W + 2, y + 22, 102])
    const cloth = ['pink', 'gold', 'green'][i % 3]
    for (const [a, b] of [[y, y + 7], [y + 15, y + 22]]) m.box(cloth, [k * W - 2.8, a, SILL + 3], [k * W + 2.8, b, 102])
  }
}
m.box('white', [-32, CAB - 1, 72], [32, CAB + 1.5, 106]).box('glass', [-30, CAB, 74], [30, CAB + 2.5, 104]).box('white', [-1.5, CAB + 1, 74], [1.5, CAB + 3.5, 104]) // windscreen
m.box('glass', [-26, TAIL - 1.5, 74], [26, TAIL + 1, 102])
m.box('white', [W - 1, 54, 24], [W + 1.4, 80, 106]).box('black', [W, 56, 26], [W + 2, 78, 104]).box('wood', [W, 54, 8], [W + 16, 80, 13]) // the open door and a step
for (const [y, z] of [[CAB - 6, 124], [TAIL + 6, 124]]) for (const x of [-20, 20]) m.ball('red', [x, y, z], [5, 5, 5], 8, 5) // warning lights

// A flat ring standing up, seen from the front (along = 'x') or from the nose.
const ring = (look, at, r, thick, n = 18) => { for (let i = 0; i < n; i++) { const p = (j) => { const a = (j / n) * 2 * Math.PI; return at(Math.cos(a) * r, Math.sin(a) * r) }; m.tube(look, [[p(i), thick], [p(i + 1), thick]], 5) } }
const peace = (at, r, thick) => { ring('white', at, r, thick); for (const [a, b] of [[0, 1], [0, -1], [-0.7, -0.7], [0.7, -0.7]]) m.tube('white', [[at(0, 0), thick], [at(a * r, b * r), thick]], 5) }
peace((a, b) => [W + 3, -28 + a, 44 + b], 14, 1.8)
peace((a, b) => [a, NOSE + 6, 43 + b], 11, 1.8)

// The roof rack: speakers, bags, a rolled carpet and a big peace sign that turns.
for (const x of [-26, 26]) m.tube('chrome', [[[x, TAIL + 14, 130], 1.6], [[x, 52, 130], 1.6]], 5)
for (let y = TAIL + 14; y <= 52; y += 29) m.tube('chrome', [[[-26, y, 130], 1.4], [[26, y, 130], 1.4]], 5)
for (const y of [-104, 22]) m.box('black', [-16, y, 131], [18, y + 28, 172]).tube('chrome', [[[17, y + 14, 145], 10], [[20, y + 14, 145], 9]], 12).tube('chrome', [[[17, y + 14, 163], 5.5], [[20, y + 14, 163], 5]], 10)
m.tube('dye', [[[-4, -62, 126], 17], [[-4, -62, 152], 17]], 12).tube('chrome', [[[-4, -62, 152], 18.5], [[-4, -62, 155], 18.5]], 12) // the lookout
m.tube('green', [[[-22, 6, 137], 7], [[22, 6, 137], 7]], 9)
m.tube('chrome', [[[0, -20, 127], 3], [[0, -20, 158], 2.4]], 6)
m.joint([0, -20, 184], { loop: 6000, turns: [[0, [0, 0, 1], 0], [1500, [0, 0, 1], 90], [3000, [0, 0, 1], 180], [4500, [0, 0, 1], 270], [6000, [0, 0, 1], 360]] }, () => peace((a, b) => [0, -20 + a, 184 + b], 26, 3))
m.halo('glowPink', [0, -20, 184], 62, 62)

// The awning on the side of the shop, with a table of jars and bottles below it.
for (let i = 0; i < 8; i++) { const y = -108 + i * 19; m.face(i % 2 ? 'gold' : 'pink', [[W, y, 106], [W, y + 19, 106], [W + 46, y + 19, 84], [W + 46, y, 84]], [W, y, 0]).face(i % 2 ? 'gold' : 'pink', [[W, y, 105], [W, y + 19, 105], [W + 46, y + 19, 83], [W + 46, y, 83]], [W, y, 200]).box(i % 2 ? 'gold' : 'pink', [W + 45, y, 76], [W + 47, y + 19, 85]) }
for (const y of [-106, 42]) m.tube('wood', [[[W + 44, y, 0], 2.4], [[W + 44, y, 84], 2.4]], 6)
m.box('wood', [W + 16, -96, 26], [W + 40, 6, 30]); for (const y of [-92, 0]) for (const x of [W + 19, W + 36]) m.box('wood', [x, y, 0], [x + 3, y + 3, 26])
for (let i = 0; i < 9; i++) m.tube(['pink', 'green', 'gold'][i % 3], [[[W + 22 + (i % 2) * 11, -90 + i * 11, 30], 4], [[W + 22 + (i % 2) * 11, -90 + i * 11, 38], 4], [[W + 22 + (i % 2) * 11, -90 + i * 11, 44], 1.6]], 8)
m.halo('glowWarm', [W + 26, -40, 62], 60, 40)
m.smoke(path('smoke'), [20, 66, 108], { width: 12, speed: 26, life: 3.4, rate: 7, sizes: [10, 22, 38], colors: [[0.9, 0.5, 0.9], [0.6, 0.6, 1], [0.5, 0.9, 0.7]], alphas: [90, 70, 0], spread: 16 }) // out of the door
// The name, spelled the way the Pranksters did.
const GLYPHS = { F: [[[0, 0], [0, 1]], [[0, 1], [0.8, 1]], [[0, 0.52], [0.65, 0.52]]], U: [[[0, 1], [0, 0.2], [0.25, 0], [0.55, 0], [0.8, 0.2], [0.8, 1]]], R: [[[0, 0], [0, 1], [0.6, 1], [0.8, 0.78], [0.6, 0.52], [0, 0.52]], [[0.4, 0.52], [0.8, 0]]],
  T: [[[0, 1], [0.8, 1]], [[0.4, 1], [0.4, 0]]], H: [[[0, 0], [0, 1]], [[0.8, 0], [0.8, 1]], [[0, 0.52], [0.8, 0.52]]] }
const write = (size, thick, at) => [...'FURTHUR'].forEach((c, i) => { for (const s of GLYPHS[c]) m.tube('white', s.map(([a, b]) => [at((i - 3.5) * size * 1.2 + (a + 0.2) * size, b * size), thick]), 5) })
m.box('black', [W + 1, -106, 107], [W + 5, 42, 131]); write(16, 1.9, (u, up) => [W + 7, -32 + u, 111 + up])
m.box('black', [-31, CAB - 2, 107], [31, CAB + 4, 121]); write(7, 1, (u, up) => [-u, CAB + 5.5, 110.5 + up]) // the destination sign
files[FILE] = m.save({ click: [[-46, -130, 0], [86, 136, 200]], reach: 60 })
module.exports = { FILE, files, TEXTURES }
