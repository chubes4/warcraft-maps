// Our own models for the Satyr buildings (Martinglage: every new race is unique and complete in its own right).
// Built by scripts/models/kit.js: x is the front, which faces south in the game. A night elf grove gone bad: dead trees that
// curl like horns, violet mushrooms, green pools and curved blades.
// hall1-3: a hollow tree with a horned face, more trunks and horns each tier. barracks: a ring of blades around a fighting floor.
// forge: a grindstone under a dead tree. altar: a horned idol over a pool. farm: a tainted well. lodge: standing stones around a
// hex sign. elite: a gate of two horns with the nightmare in it. shop: goods in a hollow stump.
// Look at them with: node scripts/preview-satyr.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces } = require('../../scripts/models/textures')
const GAME = require('../../scripts/models/game-textures')
const { plain, veins, halo } = surfaces
const FOLDER = 'war3mapImported\\'
const files = {}, TEXTURES = {}
const TAU = 2 * Math.PI

const LOOKS = {
  black: plain([18, 14, 24], [34, 26, 44], 0.3, 301), cap: plain([112, 58, 148], [176, 110, 200], 0.5, 302),
  pool: veins([30, 120, 40], [190, 255, 120], 303), dream: veins([70, 20, 120], [220, 130, 255], 304), eye: veins([120, 220, 40], [240, 255, 170], 305),
  green: halo([120, 255, 90]), violet: halo([190, 90, 255]),
}
// Most is painted with the game's own textures, so that it looks like the game's own buildings (Matt).
const PAINTED = { trunk: GAME.bark, moss: GAME.moss, horn: GAME.bone, stone: GAME.boulder, slab: GAME.cobble, plank: GAME.planks, hide: GAME.leather, blade: GAME.steel, iron: GAME.iron, gold: GAME.gold, team: GAME.cloth }
const UNLIT = ['pool', 'dream', 'eye'], GLOW = ['green', 'violet']
const path = (name) => `${FOLDER}eg-sa-${name}.blp`, fileOf = (name) => `${FOLDER}eg-satyr-${name}.mdx`
for (const [name, t] of Object.entries(LOOKS)) { files[path(name)] = t.blp; TEXTURES[path(name)] = t }
function make(name, build) {
  const m = new Model('EgSatyr' + name)
  for (const look of Object.keys(LOOKS)) m.material(look, { texture: path(look), unlit: UNLIT.includes(look), ...(GLOW.includes(look) ? { filter: 'glow', twoSided: true, pulse: [0.35, 0.9] } : {}) })
  for (const [look, piece] of Object.entries(PAINTED)) m.material(look, piece)
  m.birth = true
  build(m)
  files[fileOf(name)] = m.save()
}
const at = (m, [x, y, z], angle, build, size = 1) => { const c = Math.cos(angle) * size, s = Math.sin(angle) * size; return m.place(([a, b, d]) => [x + a * c - b * s, y + a * s + b * c, z + d * size], build) }
const around = (m, n, r, build, from = 0) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; at(m, [Math.cos(a) * r, Math.sin(a) * r, 0], a, () => build(i)) } }
const sides = (make) => { for (const s of [-1, 1]) make(s) }
const banner = (m, [x, y, z], high) => {
  m.tube('trunk', [[[x, y, z], 5], [[x, y, z + high], 4]], 5).tube('horn', [[[x, y, z + high - 4], 6], [[x, y, z + high + 20], 0]], 5)
  m.solid('team', [[x + 3, y - 20, z + high - 8], [x + 5, y - 20, z + high - 8], [x + 5, y + 20, z + high - 8], [x + 3, y + 20, z + high - 8]], [[x + 3, y - 12, z + high - 70], [x + 5, y - 12, z + high - 70], [x + 5, y + 12, z + high - 60], [x + 3, y + 12, z + high - 60]])
}
// A dead tree that leans along x and curls in at the top, with bare branches.
const tree = (m, high, thick, curl = 60) => {
  m.tube('trunk', [[[0, 0, 0], thick * 1.5], [[-6, 0, high * 0.15], thick], [[-14, 4, high * 0.5], thick * 0.78], [[curl * 0.2, 0, high * 0.82], thick * 0.5], [[curl, -4, high], thick * 0.25], [[curl * 1.5, -6, high * 0.94], 0]], 9)
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.5, z = high * (0.42 + i * 0.11), c = Math.cos(a), s = Math.sin(a), l = thick * (2.6 - i * 0.3); m.tube('trunk', [[[-8, 0, z], thick * 0.36], [[c * l * 0.6, s * l * 0.6, z + l * 0.3], thick * 0.24], [[c * l, s * l, z + l * 0.95], 0]], 6) }
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.4; m.tube('trunk', [[[Math.cos(a) * thick, Math.sin(a) * thick, thick * 0.7], thick * 0.4], [[Math.cos(a) * thick * 2.1, Math.sin(a) * thick * 2.1, 2], 0]], 6) }
}
const shroom = (m, x, y, z, s) => m.tube('horn', [[[x, y, z], 4 * s], [[x, y, z + 15 * s], 3 * s]], 6).tube('cap', [[[x, y, z + 12 * s], 14 * s], [[x, y, z + 18 * s], 11 * s], [[x, y, z + 25 * s], 0]], 9)
// A pair of ram horns on a head at the origin that looks along x.
const horns = (m, s = 1) => sides((k) => m.tube('horn', [[[0, k * 12 * s, 10 * s], 8 * s], [[-10 * s, k * 34 * s, 28 * s], 7 * s], [[-4 * s, k * 48 * s, 6 * s], 5.5 * s], [[14 * s, k * 44 * s, -12 * s], 4 * s], [[26 * s, k * 34 * s, -4 * s], 0]], 7))
const face = (m, s = 1) => { // two slanted eyes and a mouth
  sides((k) => m.solid('eye', [[0, k * 7 * s, 0], [3 * s, k * 7 * s, 0], [3 * s, k * 24 * s, 9 * s], [0, k * 24 * s, 9 * s]], [[0, k * 9 * s, 7 * s], [3 * s, k * 9 * s, 7 * s], [3 * s, k * 24 * s, 16 * s], [0, k * 24 * s, 16 * s]]).halo('green', [8 * s, k * 15 * s, 8 * s], 22 * s))
}
// A curved blade that stands on its tang and bends along x.
const blade = (m, s = 1) => m.tube('hide', [[[0, 0, 0], 4 * s], [[0, 0, 24 * s], 4 * s]], 6).solid('blade', [[-5 * s, -1.5, 24 * s], [9 * s, -1.5, 24 * s], [9 * s, 1.5, 24 * s], [-5 * s, 1.5, 24 * s]], [[6 * s, -1, 66 * s], [22 * s, -1, 62 * s], [22 * s, 1, 62 * s], [6 * s, 1, 66 * s]]).solid('blade', [[6 * s, -1, 66 * s], [22 * s, -1, 62 * s], [22 * s, 1, 62 * s], [6 * s, 1, 66 * s]], [[40 * s, 0, 96 * s]])
const ground = (m, r) => m.tube('moss', [[[0, 0, 0], r], [[0, 0, 8], r - 8]], 14)
const pool = (m, x, y, z, r) => m.tube('stone', [[[x, y, 0], r + 14], [[x, y, z], r + 10]], 11).tube('pool', [[[x, y, z], r], [[x, y, z + 2], r - 2]], 11).halo('green', [x, y, z + 22], r * 1.5)

for (const tier of [1, 2, 3]) make('hall' + tier, (m) => {
  ground(m, 204)
  const high = 170 + tier * 30
  m.tube('trunk', [[[-20, 0, 0], 132], [[-20, 0, 34], 102], [[-24, 0, 110], 84], [[-20, 0, high], 92]], 13).tube('black', [[[-20, 0, high], 76], [[-20, 0, high + 3], 74]], 12)
  around(m, 9, 0, (i) => m.place(([x, y, z]) => [x - 20, y, z], () => m.tube('trunk', [[[78, 0, high - 14], 17], [[104, 0, high + 36], 11], [[74, 10, high + 74 + (i % 3) * 16], 0]], 7)))
  m.solid('black', [[70, -28, 6], [112, -28, 6], [112, 28, 6], [70, 28, 6]], [[50, -14, 70], [76, -14, 70], [76, 14, 70], [50, 14, 70]]) // the door is its mouth
  at(m, [62, 0, 92], 0, () => { face(m, 1.7); horns(m, 1.75) })
  around(m, 8, 128, (i) => i && m.tube('trunk', [[[-20, 0, 30], 20], [[24, 6, 12], 13], [[58, 12, 2], 0]], 7))
  for (const [x, y, s] of [[98, 98, 1.6], [124, 74, 1], [80, -122, 1.3], [-60, 150, 1.8], [-90, -140, 1.4]]) shroom(m, x, y, 4, s)
  sides((s) => banner(m, [128, s * 116, 0], 150))
  if (tier > 1) sides((s) => at(m, [-50, s * 146, 0], s * -1.3, () => tree(m, 220, 22, 70)))
  if (tier > 1) pool(m, 142, 0, 10, 26)
  if (tier > 2) {
    at(m, [-150, 0, 0], 0, () => tree(m, 400, 38, 130))
    around(m, 5, 176, (i) => i && m.tube('horn', [[[0, 0, 0], 16], [[22, 0, 76], 12], [[-6, 0, 146], 0]], 8), 0)
    m.joint([-20, 0, high + 46], { loop: 6000, turns: [[0, [0, 0, 1], 0], [2000, [0, 0, 1], 120], [4000, [0, 0, 1], 240], [6000, [0, 0, 1], 360]] }, () => m.crystal('dream', [-20, 0, high + 20], 24, 92)).halo('violet', [-20, 0, high + 62], 120)
  }
})

make('barracks', (m) => {
  ground(m, 156)
  m.tube('slab', [[[0, 0, 8], 92], [[0, 0, 14], 88]], 8)
  around(m, 10, 112, (i) => { if (i) at(m, [0, 0, 0], Math.PI, () => blade(m, 1)) })
  sides((s) => at(m, [-92, s * 74, 0], s * -0.5, () => tree(m, 210, 20, 84)))
  sides((s) => m.tube('horn', [[[112, s * 58, 0], 15], [[126, s * 64, 70], 12], [[114, s * 34, 128], 8], [[104, s * 10, 134], 0]], 8))
  at(m, [-14, 0, 14], 0, () => { m.tube('trunk', [[[0, 0, 0], 11], [[0, 0, 78], 9]], 7).tube('trunk', [[[0, -32, 56], 6], [[0, 32, 56], 6]], 6).ball('hide', [0, 0, 48], [15, 18, 24], 9, 6).ball('hide', [0, 0, 90], [12, 12, 14], 8, 5) })
  m.solid('team', [[-104, -58, 96], [-100, -58, 96], [-100, 58, 96], [-104, 58, 96]], [[-96, -54, 168], [-92, -54, 168], [-92, 54, 168], [-96, 54, 168]])
  shroom(m, 70, 118, 4, 1.2); shroom(m, 90, -112, 4, 1.5)
})

make('forge', (m) => {
  ground(m, 146)
  at(m, [-70, -46, 0], 0.3, () => tree(m, 240, 28, 96))
  m.tube('slab', [[[20, 26, 6], 74], [[20, 26, 14], 70]], 9)
  sides((s) => m.solid('plank', [[-14, 26 + s * 24, 14], [54, 26 + s * 24, 14], [54, 26 + s * 32, 14], [-14, 26 + s * 32, 14]], [[12, 26 + s * 24, 66], [28, 26 + s * 24, 66], [28, 26 + s * 32, 66], [12, 26 + s * 32, 66]]))
  m.joint([20, 26, 62], { loop: 1200, turns: [[0, [0, 1, 0], 0], [400, [0, 1, 0], 120], [800, [0, 1, 0], 240], [1200, [0, 1, 0], 360]] }, () => m.tube('stone', [[[20, 12, 62], 42], [[20, 40, 62], 42]], 14)) // the grindstone
  m.tube('iron', [[[20, -10, 62], 6], [[20, 62, 62], 6]], 7).halo('green', [58, 26, 74], 44)
  pool(m, 86, -58, 12, 24)
  m.box('plank', [-30, 92, 8], [58, 104, 62])
  for (let i = 0; i < 4; i++) at(m, [-20 + i * 22, 90, 30], 0, () => blade(m, 0.8))
  at(m, [-52, -20, 124], 0, () => horns(m, 0.9)); banner(m, [82, 106, 0], 140); shroom(m, -20, -118, 4, 1.7); shroom(m, 14, -122, 4, 1)
})

make('altar', (m) => {
  m.tube('stone', [[[0, 0, 0], 146], [[0, 0, 16], 136]], 9).tube('slab', [[[0, 0, 16], 110], [[0, 0, 30], 104]], 9)
  pool(m, 58, 0, 34, 34)
  m.tube('stone', [[[-44, 0, 30], 40], [[-44, 0, 90], 30], [[-40, 0, 128], 38], [[-30, 0, 160], 27], [[-28, 0, 188], 15]], 9) // the idol
  at(m, [-10, 0, 150], 0, () => { face(m, 1.05) }); at(m, [-28, 0, 164], 0, () => horns(m, 1.7))
  sides((s) => m.tube('stone', [[[-40, s * 32, 122], 13], [[-8, s * 50, 92], 11], [[24, s * 24, 82], 9]], 7))
  m.crystal('dream', [28, 0, 78], 13, 44).halo('violet', [28, 0, 102], 64)
  around(m, 6, 122, (i) => i && m.tube('horn', [[[0, 0, 10], 12], [[14, 0, 70], 9], [[-14, 0, 122], 0]], 7))
  sides((s) => banner(m, [76, s * 104, 12], 116))
})

make('farm', (m) => {
  ground(m, 98); pool(m, 0, 0, 30, 46)
  around(m, 5, 60, () => m.tube('trunk', [[[8, 0, 0], 11], [[14, 6, 50], 8], [[-14, 4, 100], 5], [[-46, 0, 116], 0]], 7), 0.6)
  m.joint([0, 0, 44], { loop: 2400, moves: [[0, [0, 0, -4]], [1200, [0, 0, 10]], [2400, [0, 0, -4]]] }, () => m.crystal('eye', [0, 0, 40], 9, 30))
  shroom(m, 76, 22, 4, 0.9); shroom(m, 66, -44, 4, 1.2); shroom(m, -60, 62, 4, 1); banner(m, [-66, -52, 0], 116)
})

make('lodge', (m) => {
  ground(m, 142); m.tube('slab', [[[0, 0, 8], 84], [[0, 0, 13], 80]], 12)
  around(m, 5, 66, () => m.solid('dream', [[-66, -3, 13], [58, -3, 13], [58, 3, 13], [-66, 3, 13]], [[-66, -2, 15], [58, -2, 15], [58, 2, 15], [-66, 2, 15]])) // the hex sign
  around(m, 7, 108, (i) => { if (!i) return; m.solid('stone', [[-14, -22, 0], [14, -22, 0], [14, 22, 0], [-14, 22, 0]], [[-10, -14, 96 + (i % 3) * 20], [6, -14, 104 + (i % 3) * 20], [6, 14, 96 + (i % 3) * 20], [-10, 14, 90 + (i % 3) * 20]]); m.solid('eye', [[-16, -5, 50], [-13, -5, 50], [-13, 5, 50], [-16, 5, 50]], [[-14, 0, 76]]) })
  m.tube('iron', [[[0, 0, 13], 12], [[0, 0, 26], 28], [[0, 0, 44], 24], [[0, 0, 48], 28]], 11).tube('pool', [[[0, 0, 46], 23], [[0, 0, 49], 22]], 10).halo('violet', [0, 0, 78], 96)
  m.joint([0, 0, 92], { loop: 5000, turns: [[0, [0, 0, 1], 0], [1666, [0, 0, 1], 120], [3333, [0, 0, 1], 240], [5000, [0, 0, 1], 360]] }, () => around(m, 3, 26, () => m.ball('horn', [0, 0, 92], [8, 8, 9], 7, 5)))
  at(m, [-104, 0, 0], 0, () => tree(m, 230, 22, 100)); banner(m, [70, 108, 0], 132); banner(m, [70, -108, 0], 132)
})

make('elite', (m) => {
  m.tube('stone', [[[0, 0, 0], 154], [[0, 0, 14], 144]], 10)
  sides((s) => {
    m.tube('horn', [[[0, s * 96, 8], 34], [[-6, s * 122, 90], 29], [[0, s * 104, 190], 21], [[6, s * 56, 260], 12], [[10, s * 14, 276], 0]], 10)
    for (const z of [44, 104]) m.tube('iron', [[[-3, s * (102 + z * 0.12), z], 36], [[-4, s * (104 + z * 0.12), z + 13], 35]], 10)
    at(m, [-78, s * 104, 0], s * -0.7, () => tree(m, 200, 20, 60)); banner(m, [104, s * 92, 10], 140)
  })
  m.solid('dream', [[-5, -78, 14], [5, -78, 14], [5, 78, 14], [-5, 78, 14]], [[-3, -86, 120], [3, -86, 120], [3, 86, 120], [-3, 86, 120]]).solid('dream', [[-3, -86, 120], [3, -86, 120], [3, 86, 120], [-3, 86, 120]], [[-2, -30, 228], [2, -30, 228], [2, 30, 228], [-2, 30, 228]])
  m.halo('violet', [24, 0, 120], 210); at(m, [10, 0, 130], 0, () => face(m, 1.8))
  for (const [x, w] of [[52, 84], [80, 100], [108, 112]]) m.box('slab', [x, -w * 0.6, 8], [x + 30, w * 0.6, 34 - (x - 52) * 0.35])
})

make('shop', (m) => {
  ground(m, 100)
  m.tube('trunk', [[[-24, 0, 0], 74], [[-24, 0, 26], 58], [[-24, 0, 104], 54]], 11).tube('black', [[[-24, 0, 104], 44], [[-24, 0, 106], 43]], 10)
  around(m, 7, 0, (i) => m.place(([x, y, z]) => [x - 24, y, z], () => m.tube('trunk', [[[48, 0, 94], 12], [[56, 0, 126 + (i % 3) * 14], 0]], 6)))
  m.solid('black', [[24, -30, 26], [35, -30, 26], [35, 30, 26], [24, 30, 26]], [[22, -24, 80], [33, -24, 80], [33, 24, 80], [22, 24, 80]])
  m.box('plank', [32, -46, 30], [62, 46, 37]).box('plank', [36, -42, 6], [44, -36, 30]).box('plank', [36, 36, 6], [44, 42, 30])
  m.solid('team', [[28, -50, 92], [72, -50, 74], [72, 50, 74], [28, 50, 92]], [[28, -50, 95], [72, -50, 77], [72, 50, 77], [28, 50, 95]])
  m.crystal('dream', [46, -26, 37], 6, 20).crystal('eye', [46, -8, 37], 5, 16).ball('gold', [47, 12, 42], [9, 9, 6], 8, 5); at(m, [46, 32, 26], 0, () => blade(m, 0.45))
  shroom(m, 52, 78, 4, 1.4); shroom(m, 30, -84, 4, 1.1); m.halo('violet', [50, 0, 58], 50); banner(m, [-40, 76, 0], 130)
})

module.exports = { files, TEXTURES, fileOf, NAMES: ['hall1', 'hall2', 'hall3', 'barracks', 'forge', 'altar', 'farm', 'lodge', 'elite', 'shop'] }
