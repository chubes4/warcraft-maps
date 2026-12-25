// Rosa's Cantina, straight out of "El Paso" by Marty Robbins (Chubes): an adobe cantina with its name in red, colored paper flags
// and lights over the patio, where Feleena whirls, desert plants, and a horse that looks like it could run.
// Built by scripts/models/kit.js: x is the front, which faces south in the game, and y is to the right seen from there.
// Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, noise, mix, shade } = require('../../scripts/models/textures')
const { wood, plain, halo, scales, blocks } = surfaces
const FILE = 'war3mapImported\\eg-rosa.mdx', files = {}, TEXTURES = {}

// Plaster, with patches where it fell off and the mud bricks show.
const adobe = texture(128, (x, y) => {
  const c = shade([226, 190, 142], 0.8 + rough(x, y, 128, 301) * 0.4), gone = noise(x, y, 128, 5, 302)
  if (gone < 0.8) return c
  const row = Math.floor(y / 11), brick = (x + (row % 2) * 16) % 32
  return y % 11 < 2 || brick < 2 ? [120, 84, 56] : shade([176, 112, 72], 0.75 + rough(x, y, 128, 303) * 0.5)
})
const LOOKS = {
  adobe: { t: adobe, tile: 110 }, trim: { t: plain([244, 226, 192], [214, 184, 140], 0.4, 304) }, roof: { t: plain([176, 138, 100], [140, 106, 76], 0.5, 305) },
  tile: { t: scales([190, 78, 44], [236, 140, 88], 306, 16) }, beam: { t: wood([98, 66, 42], 307, 3) }, teal: { t: wood([44, 140, 138], 308, 4) }, floor: { t: blocks([196, 122, 82], [150, 96, 66], 0.4, 309) },
  dirt: { t: plain([206, 166, 112], [180, 138, 90], 0.5, 310) }, sign: { t: plain([196, 28, 26], [226, 60, 40], 0.4, 311), unlit: true }, clay: { t: plain([186, 92, 54], [140, 64, 38], 0.4, 312) },
  green: { t: plain([92, 138, 70], [136, 172, 96], 0.5, 313) }, yucca: { t: plain([124, 156, 96], [180, 196, 130], 0.5, 314) }, bloom: { t: plain([240, 56, 84], [255, 130, 140], 0.4, 315) },
  lit: { t: plain([255, 180, 76], [255, 220, 130], 0.5, 316), unlit: true }, pink: { t: plain([244, 60, 150], [255, 110, 180], 0.4, 317) }, yellow: { t: plain([255, 206, 50], [255, 230, 110], 0.4, 318) }, blue: { t: plain([50, 120, 226], [100, 170, 250], 0.4, 319) },
  dress: { t: plain([206, 18, 34], [250, 60, 60], 0.4, 320) }, skin: { t: plain([190, 126, 86], [208, 146, 102], 0.4, 321) }, black: { t: plain([22, 16, 18], [44, 32, 34], 0.4, 322) }, horse: { t: plain([128, 70, 36], [156, 92, 50], 0.5, 323) },
  glow: { t: halo([255, 160, 60]), glow: true, pulse: [0.6, 0.9] },
}
const path = (name) => `war3mapImported\\eg-rosa-${name.toLowerCase()}.blp`
const m = new Model('EgRosasCantina')
for (const [look, { t, unlit, glow, pulse, tile = 64 }] of Object.entries(LOOKS)) {
  files[path(look)] = t.blp; TEXTURES[path(look)] = t
  m.material(look, { texture: path(look), tile, unlit, ...(glow ? { filter: 'glow', twoSided: true, pulse } : {}) })
}

const LEFT = -172, RIGHT = 122, BACK = -124, FRONT = 0, TOP = 98, MID = -25
m.tube('dirt', [[[-10, -4, 0], 206], [[-10, -4, 3], 196]], 16)
// The house: thick walls that lean in a little, a flat roof behind a low wall, and beams that stick out.
m.box('adobe', [BACK, LEFT, 0], [FRONT, RIGHT, TOP], [0.96, 0.98])
m.box('roof', [BACK + 14, LEFT + 14, TOP], [FRONT - 14, RIGHT - 14, TOP + 3])
for (const [a, b] of [[[BACK + 2, LEFT + 3], [BACK + 14, RIGHT - 3]], [[FRONT - 14, LEFT + 3], [FRONT - 2, RIGHT - 3]], [[BACK + 2, LEFT + 3], [FRONT - 2, LEFT + 15]], [[BACK + 2, RIGHT - 15], [FRONT - 2, RIGHT - 3]]]) m.box('adobe', [...a, TOP], [...b, TOP + 16])
for (let y = LEFT + 20; y < RIGHT; y += 26) m.tube('beam', [[[FRONT - 8, y, TOP - 9], 4.5], [[FRONT + 11, y, TOP - 9], 4.5]], 6)
// A shape on the front wall with a round top: center, half its width, height of the straight part.
const arch = (look, x, y, half, z, straight, deep = 4) => {
  const ring = [[y - half, z], [y + half, z], ...Array.from({ length: 9 }, (_, i) => [y + Math.cos((i / 8) * Math.PI) * half, z + straight + Math.sin((i / 8) * Math.PI) * half])]
  m.solid(look, ring.map(([a, b]) => [x, a, b]), ring.map(([a, b]) => [x + deep, a, b]))
}
// The curved gable of a mission carries the name, with a bell on top.
m.box('adobe', [FRONT - 14, MID - 112, TOP], [FRONT + 2, MID + 112, TOP + 46])
for (const k of [-1, 1]) arch('adobe', FRONT - 14, MID + k * 88, 24, TOP + 30, 16, 16)
arch('adobe', FRONT - 14, MID, 66, TOP + 40, 12, 16)
arch('trim', FRONT + 1, MID, 60, TOP + 48, 2, 3)
const X = FRONT + 6
const GLYPHS = {
  R: [[[0, 0], [0, 2]], [[0, 2], [0.9, 1.75], [0.9, 1.2], [0, 1]], [[0.3, 1], [1, 0]]], O: [[[0.5, 0], [0, 0.5], [0, 1.5], [0.5, 2], [1, 1.5], [1, 0.5], [0.5, 0]]],
  S: [[[0, 0.25], [0.5, 0], [1, 0.4], [0.9, 0.85], [0.1, 1.2], [0, 1.65], [0.5, 2], [1, 1.75]]], A: [[[0, 0], [0.5, 2]], [[0.5, 2], [1, 0]], [[0.22, 0.75], [0.78, 0.75]]], "'": [[[0.3, 2.1], [0.1, 1.5]]],
  C: [[[1, 1.7], [0.5, 2], [0, 1.5], [0, 0.5], [0.5, 0], [1, 0.3]]], N: [[[0, 0], [0, 2]], [[0, 2], [1, 0]], [[1, 0], [1, 2]]], T: [[[0.5, 0], [0.5, 2]], [[0, 2], [1, 2]]], I: [[[0.2, 0], [0.2, 2]]],
}
const WIDE = { "'": 0.4, I: 0.4 }
const write = (text, z, size, thick) => {
  const step = (c) => (WIDE[c] || 1) + 0.38, long = [...text].reduce((s, c) => s + step(c), -0.38)
  let y = MID - (long * size) / 2
  for (const c of text) { for (const s of GLYPHS[c]) m.tube('sign', s.map(([a, b]) => [[X, y + a * size, z + b * size], thick]), 5); y += step(c) * size }
}
write("ROSA'S", TOP + 52, 19, 3.4)
m.box('trim', [FRONT + 1, MID - 104, TOP + 4], [FRONT + 4, MID + 104, TOP + 42])
write('CANTINA', TOP + 9, 14.5, 2.8)
for (const k of [-1, 1]) m.box('adobe', [FRONT - 12, MID + k * 13 - 4, TOP + 114], [FRONT, MID + k * 13 + 4, TOP + 142])
m.box('tile', [FRONT - 18, MID - 24, TOP + 142], [FRONT + 6, MID + 24, TOP + 150], [0.5, 0.7])
m.tube('yellow', [[[FRONT - 6, MID, TOP + 120], 9], [[FRONT - 6, MID, TOP + 130], 6], [[FRONT - 6, MID, TOP + 138], 2]], 8)

// Door and windows with warm light inside, teal wood, and a little roof of clay tiles over each.
arch('trim', FRONT - 1, MID, 31, 0, 48, 5); arch('lit', FRONT + 1, MID, 24, 0, 47, 5)
for (const k of [-1, 1]) m.box('teal', [FRONT + 5, MID + k * 13 - 10, 16], [FRONT + 9, MID + k * 13 + 10, 46])
for (const y of [-126, 78]) {
  m.box('trim', [FRONT - 1, y - 26, 26], [FRONT + 4, y + 26, 70]).box('lit', [FRONT + 2, y - 20, 31], [FRONT + 6, y + 20, 66])
  for (const s of [-1, 0, 1]) m.box('teal', [FRONT + 5, y + s * 10 - 1.5, 31], [FRONT + 8, y + s * 10 + 1.5, 66])
  for (const k of [-1, 1]) m.box('teal', [FRONT + 3, y + k * 32 - 8, 27], [FRONT + 7, y + k * 32 + 8, 70])
  m.solid('tile', [[FRONT - 2, y - 38, 76], [FRONT + 24, y - 38, 70], [FRONT + 24, y + 38, 70], [FRONT - 2, y + 38, 76]], [[FRONT - 2, y - 36, 90], [FRONT + 24, y - 38, 74], [FRONT + 24, y + 38, 74], [FRONT - 2, y + 36, 90]])
  m.box('clay', [FRONT + 4, y - 20, 18], [FRONT + 16, y + 20, 27])
  for (let i = 0; i < 5; i++) m.ball('green', [FRONT + 10, y - 16 + i * 8, 29], [6, 5, 5], 6, 4).ball('bloom', [FRONT + 13, y - 15 + i * 7.5, 33], [3.4, 3.4, 3.4], 6, 4)
  m.halo('glow', [FRONT + 14, y, 48], 40)
}
m.halo('glow', [FRONT + 16, MID, 44], 50)

// The patio, with posts at the corners and strings of paper flags and lights.
m.box('floor', [FRONT, -132, 0], [132, 84, 5])
const P = [[126, -126], [126, 78]]
for (const [x, y] of P) m.tube('beam', [[[x, y, 0], 5], [[x, y, 86], 4]], 6).ball('lit', [x, y, 90], [6, 6, 7], 7, 5).halo('glow', [x, y, 90], 26)
const PAPER = ['pink', 'yellow', 'teal', 'dress', 'blue', 'green']
const string = ([x0, y0, z0], [x1, y1, z1], n, flags) => {
  const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - Math.sin(t * Math.PI) * 13]
  m.tube('black', Array.from({ length: 9 }, (_, i) => [at(i / 8), 0.8]), 3)
  for (let i = 0; i < n; i++) {
    const a = at((i + 0.15) / n), b = at((i + 0.85) / n), c = at((i + 0.5) / n)
    if (!flags) { m.ball('lit', [c[0], c[1], c[2] - 3], [2.8, 2.8, 3.4], 5, 4); continue }
    const low = (p, d) => [p[0] + 3, p[1], p[2] - d], flag = [a, b, low(b, 15), low(c, 20), low(a, 15)], look = PAPER[i % PAPER.length]
    for (const side of [-40, 40]) m.face(look, flag, [c[0] + side, c[1] + side, c[2]]) // seen from both sides
  }
}
string([126, -126, 86], [126, 78, 86], 15, true)
string([FRONT + 2, -166, 92], [126, -126, 86], 9, true); string([FRONT + 2, 116, 92], [126, 78, 86], 9, true)
string([FRONT + 4, MID - 60, 92], [126, -126, 88], 9, false); string([FRONT + 4, MID + 60, 92], [126, 78, 88], 9, false)

// Feleena whirls: a red dress with a wide hem, one arm up and one out, and a rose in her black hair.
const F = [74, MID]
m.joint([...F, 5], { loop: 2400, turns: [0, 90, 180, 270, 360].map((d) => [(d / 360) * 2400, [0, 0, 1], d]) }, () => m.place(([x, y, z]) => [x * 1.25 + F[0], y * 1.25 + F[1], z * 1.25 + 5], () => {
  const hem = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * Math.PI, r = i % 2 ? 27 : 23; return [Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 12 : 6] })
  const ring = (r, z) => hem.map((_, i) => [Math.cos((i / 14) * 2 * Math.PI) * r, Math.sin((i / 14) * 2 * Math.PI) * r, z])
  m.solid('black', hem.map(([x, y, z]) => [x * 0.96, y * 0.96, z - 2]), ring(16, 18), [false, true]).solid('dress', hem, ring(13, 21), [false, true]).solid('dress', ring(16, 19), ring(4.5, 34))
  for (const y of [-3, 3]) m.tube('skin', [[[0, y, 0], 2], [[0, y, 14], 2.4]], 5)
  m.tube('dress', [[[0, 0, 33], 4.6], [[0, 0, 40], 5.6], [[0, 0, 45], 5]], 8).tube('skin', [[[0, 0, 45], 4], [[0, 0, 50], 2]], 7).ball('skin', [0.6, 0, 54], [4.2, 4, 5], 8, 6)
  m.ball('black', [-1.6, 0, 55.5], [4.8, 4.8, 5], 8, 6).tube('black', [[[-4, 0, 55], 4], [[-8, 0, 46], 3.5], [[-11, 0, 37], 0]], 6).ball('bloom', [1, 4.6, 57], [2.6, 2.2, 2.6], 6, 4)
  m.tube('skin', [[[0, 5, 44], 1.9], [[2, 12, 52], 1.7], [[0, 9, 64], 1.3]], 5).tube('skin', [[[0, -5, 44], 1.9], [[3, -14, 40], 1.7], [[5, -22, 45], 1.3]], 5)
}))

// Two tables with bottles, for the cowboys.
for (const [x, y] of [[84, -100], [80, 54]]) {
  m.tube('beam', [[[x, y, 5], 4], [[x, y, 24], 4]], 6).tube('beam', [[[x, y, 24], 17], [[x, y, 28], 17]], 10)
  m.tube('yellow', [[[x + 4, y - 5, 28], 2.6], [[x + 4, y - 5, 37], 2.6], [[x + 4, y - 5, 44], 1]], 6).tube('clay', [[[x - 5, y + 5, 28], 3], [[x - 5, y + 5, 34], 3.4]], 6)
  for (const k of [-1, 1]) m.tube('teal', [[[x, y + k * 27, 5], 6], [[x, y + k * 27, 18], 7]], 7)
}

// The horse at the rail, saddled. It looks toward the front.
m.place(([x, y, z]) => [x * 1.15 - 20, y * 1.15 + 158, z * 1.15], () => {
  for (const [x, y] of [[-22, -6], [-20, 7], [20, -7], [22, 6]]) m.tube('horse', [[[x, y, 5], 2.6], [[x + 1, y, 18], 2.8], [[x, y, 36], 5.5]], 6).tube('black', [[[x, y, 0], 3.8], [[x, y, 6], 3]], 6)
  m.ball('horse', [0, 0, 44], [32, 12, 13], 10, 7).ball('horse', [-20, 0, 46], [14, 12, 13], 9, 6)
  m.tube('horse', [[[20, 0, 46], 11], [[34, 0, 62], 8], [[40, 0, 74], 6.5]], 8).tube('horse', [[[37, 0, 76], 7], [[50, 0, 70], 5.5], [[59, 0, 64], 4]], 7)
  for (const k of [-1, 1]) m.tube('horse', [[[37, k * 3.5, 80], 2.2], [[37, k * 4.5, 88], 0]], 5)
  m.tube('black', [[[14, 0, 57], 3], [[27, 0, 70], 4], [[35, 0, 82], 3]], 5).tube('black', [[[-32, 0, 50], 3], [[-41, 0, 40], 4.5], [[-43, 0, 16], 0]], 6)
  m.tube('dress', [[[-9, 0, 45], 13.4], [[9, 0, 45], 13.4]], 10).tube('beam', [[[-6, 0, 58], 5], [[0, 0, 57], 6], [[7, 0, 60], 3]], 7)
})
for (const y of [138, 180]) m.tube('beam', [[[62, y, 0], 4], [[62, y, 40], 4]], 6)
m.tube('beam', [[[62, 130, 36], 3.5], [[62, 188, 36], 3.5]], 6).tube('clay', [[[46, 159, 38], 0.9], [[62, 160, 38], 0.9]], 4)

// Yucca, prickly pear and pots of roses.
const yucca = (x, y, s) => { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = (10 + (i % 4) * 7) * s; m.tube('yucca', [[[x, y, 6 * s], 3 * s], [[x + Math.cos(a) * r, y + Math.sin(a) * r, (44 - (i % 4) * 8) * s], 0]], 4) }
  m.tube('green', [[[x, y, 0], 5 * s], [[x, y, 74 * s], 2 * s]], 5); for (let i = 0; i < 7; i++) m.ball('trim', [x + Math.cos(i * 2) * 4 * s, y + Math.sin(i * 2) * 4 * s, (50 + i * 5) * s], [4 * s, 4 * s, 4 * s], 5, 4) }
yucca(70, -168, 1); yucca(128, 122, 0.8)
const pear = (x, y, s) => { for (const [dy, z, r] of [[0, 14, 14], [-13, 32, 11], [12, 34, 12], [4, 54, 9], [-20, 48, 8]]) m.ball('green', [x + dy * 0.2, y + dy * s, z * s], [4.5 * s, r * 0.85 * s, r * s], 9, 6).ball('bloom', [x + dy * 0.2, y + dy * s, (z + r) * s], [3 * s, 3 * s, 3.4 * s], 6, 4) }
pear(148, -92, 1); pear(28, -184, 1.1); pear(112, 158, 0.9)
for (const y of [MID - 48, MID + 48]) { m.tube('clay', [[[18, y, 5], 8], [[18, y, 22], 11]], 9); for (let i = 0; i < 8; i++) { const a = i * 2.4; m.ball('green', [18 + Math.cos(a) * 6, y + Math.sin(a) * 6, 27 + (i % 3) * 5], [6, 6, 6], 6, 4).ball('dress', [19 + Math.cos(a) * 9, y + Math.sin(a) * 9, 32 + (i % 3) * 6], [3.6, 3.6, 3.6], 6, 4) } }

files[FILE] = m.save({ click: [[-124, -172, 0], [132, 185, 210]] })
module.exports = { FILE, files, TEXTURES }
