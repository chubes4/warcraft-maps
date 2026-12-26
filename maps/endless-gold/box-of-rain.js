// Phil's Box of Rain (Chubes): an open wooden box with a cloud in it, that floats and turns slowly while rain falls out of it.
// The script lets it drift. Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, shade } = require('../../scripts/models/textures')
const { wood, plain, halo } = surfaces
const FILE = 'war3mapImported\\eg-box-of-rain.mdx', files = {}, TEXTURES = {}
const LOOKS = {
  wood: { t: wood([150, 104, 62], 821, 4) }, edge: { t: plain([214, 170, 70], [250, 220, 130], 0.5, 822) }, water: { t: texture(64, (x, y) => shade([70, 150, 220], 0.7 + rough(x, y, 64, 823) * 0.7)) },
  cloud: { t: plain([196, 206, 226], [244, 248, 255], 0.5, 824) }, drop: { t: plain([120, 200, 255], [214, 240, 255], 0.5, 825), unlit: true }, rose: { t: plain([206, 28, 48], [250, 80, 90], 0.5, 826) }, glow: { t: halo([90, 170, 255]), glow: true },
}
const path = (name) => `war3mapImported\\eg-rainbox-${name}.blp`
const m = new Model('EgBoxOfRain')
for (const [look, { t, unlit, glow }] of Object.entries(LOOKS)) {
  files[path(look)] = t.blp; TEXTURES[path(look)] = t
  m.material(look, { texture: path(look), tile: 64, unlit, ...(glow ? { filter: 'glow', twoSided: true, pulse: [0.4, 0.8] } : {}) })
}
const Z = 170, S = 46
m.joint([0, 0, Z], { loop: 9000, turns: [0, 1, 2, 3, 4].map((i) => [i * 2250, [0, 0, 1], i * 90]) }, () => {
  m.box('wood', [-S, -S, Z - 36], [S, S, Z - 30])
  for (const k of [-1, 1]) {
    m.box('wood', [-S, k * (S - 3) - 3, Z - 30], [S, k * (S - 3) + 3, Z + 26]).box('wood', [k * (S - 3) - 3, -S, Z - 30], [k * (S - 3) + 3, S, Z + 26])
    m.box('edge', [-S - 2, k * S - 3, Z + 24], [S + 2, k * S + 3, Z + 30]).box('edge', [k * S - 3, -S - 2, Z + 24], [k * S + 3, S + 2, Z + 30])
    for (const j of [-1, 1]) m.box('edge', [k * S - 3, j * S - 3, Z - 38], [k * S + 3, j * S + 3, Z + 30])
    m.ball('rose', [0, k * (S + 3), Z - 4], [11, 4, 11], 8, 5).ball('rose', [k * (S + 3), 0, Z - 4], [4, 11, 11], 8, 5)
  }
  m.box('water', [-S + 6, -S + 6, Z - 30], [S - 6, S - 6, Z + 16])
  for (const [x, y, z, r] of [[-16, -10, 36, 24], [16, 8, 38, 26], [-6, 20, 34, 20], [14, -20, 33, 20], [0, 0, 52, 20]]) m.ball('cloud', [x, y, Z + z], [r, r, r * 0.75], 10, 6)
})
// Rain: two layers that fall one after the other, so it never stops.
for (const half of [0, 1]) for (let i = 0; i < 14; i++) {
  const a = i * 2.4 + half, r = 12 + Math.sqrt((i + 1) / 14) * 62, x = Math.cos(a) * r, y = Math.sin(a) * r, top = Z - 42, wait = half * 450
  m.joint([x, y, top], { loop: 900, moves: half ? [[0, [0, 0, -60]], [wait, [0, 0, -118]], [wait + 1, [0, 0, 0]], [900, [0, 0, -60]]] : [[0, [0, 0, 0]], [900, [0, 0, -118]]] }, () => m.tube('drop', [[[x, y, top - 9], 1.6], [[x, y, top + 9], 0]], 5))
}
m.halo('glow', [0, 0, Z], 110, 110)
files[FILE] = m.save({ click: [[-50, -50, 100], [50, 50, 240]] })
module.exports = { FILE, files, TEXTURES }
