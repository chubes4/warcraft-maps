// Our own models for the Quilboar buildings (Martinglage: every new race is unique and complete in its own right).
// Built by scripts/models/kit.js: x is the front, which faces south in the game. Everything grows out of giant brambles.
// hall1-3: a root mound with a boar skull for a gate, and more vines each tier. barracks: a fighting pit in a ring of thorns.
// forge: a mud kiln with tusks on a rack. altar: a great boar skull on a cairn. farm: a sty with pigs and a mud hole.
// lodge: a hide tent with herbs and a cauldron. elite: a hollow thorn trunk. shop: a loaded cart under an awning.
// Look at them with: node scripts/preview-quilboar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces } = require('../../scripts/models/textures')
const GAME = require('../../scripts/models/game-textures')
const { plain, veins, halo } = surfaces
const FOLDER = 'war3mapImported\\'
const files = {}, TEXTURES = {}
const TAU = 2 * Math.PI

const LOOKS = {
  wet: plain([62, 42, 28], [104, 78, 54], 0.35, 264), leaf: plain([78, 104, 44], [132, 150, 62], 0.5, 271), pig: plain([206, 140, 124], [160, 96, 84], 0.35, 270),
  black: plain([20, 14, 12], [36, 26, 22], 0.3, 273), ember: veins([210, 60, 10], [255, 220, 100], 274), brew: veins([120, 40, 130], [240, 150, 230], 275),
  warm: halo([255, 140, 50]), red: halo([255, 60, 40]), haze: halo([200, 90, 220]),
}
// Most is painted with the game's own textures, so that it looks like the game's own buildings (Matt).
const PAINTED = { bramble: GAME.bark, thorn: GAME.bone, bone: GAME.bone, mud: GAME.cliff,  hide: GAME.leather, wood: GAME.log, plank: GAME.planks, stone: GAME.masonry, rock: GAME.rock, straw: GAME.thatch, steel: GAME.iron, team: GAME.cloth }
const UNLIT = ['ember', 'brew'], GLOW = ['warm', 'red', 'haze']
const path = (name) => `${FOLDER}eg-qb-${name}.blp`, fileOf = (name) => `${FOLDER}eg-quilboar-${name}.mdx`
for (const [name, t] of Object.entries(LOOKS)) { files[path(name)] = t.blp; TEXTURES[path(name)] = t }
function make(name, build) {
  const m = new Model('EgQuilboar' + name)
  for (const look of Object.keys(LOOKS)) m.material(look, { texture: path(look), unlit: UNLIT.includes(look), ...(GLOW.includes(look) ? { filter: 'glow', twoSided: true, pulse: [0.4, 0.9] } : {}) })
  for (const [look, piece] of Object.entries(PAINTED)) m.material(look, piece)
  m.birth = true
  build(m)
  files[fileOf(name)] = m.save()
}
const at = (m, [x, y, z], angle, build, size = 1) => { const c = Math.cos(angle) * size, s = Math.sin(angle) * size; return m.place(([a, b, d]) => [x + a * c - b * s, y + a * s + b * c, z + d * size], build) }
const around = (m, n, r, build, from = 0) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; at(m, [Math.cos(a) * r, Math.sin(a) * r, 0], a, () => build(i)) } }
const sides = (make) => { for (const s of [-1, 1]) make(s) }
// A vine along [point, radius] with thorns that stand off it, turning around as they go.
const vine = (m, line, size = 1) => {
  m.tube('bramble', line, 7)
  for (let i = 0; i + 1 < line.length; i++) for (const part of [0.25, 0.75]) {
    const [p, r] = line[i], [q, s] = line[i + 1], c = p.map((v, k) => v + (q[k] - v) * part), w = r + (s - r) * part, a = i * 2.1 + part * 5
    const out = [Math.cos(a), Math.sin(a), 0.45]
    m.tube('thorn', [[c.map((v, k) => v + out[k] * w * 0.6), 4.5 * size], [c.map((v, k) => v + out[k] * (w + 24 * size)), 0]], 5)
  }
}
const banner = (m, [x, y, z], high) => {
  m.tube('wood', [[[x, y, z], 5], [[x, y, z + high], 4]], 5).tube('bone', [[[x, y, z + high - 4], 6], [[x, y, z + high + 20], 0]], 5)
  m.solid('team', [[x + 3, y - 20, z + high - 8], [x + 5, y - 20, z + high - 8], [x + 5, y + 20, z + high - 8], [x + 3, y + 20, z + high - 8]], [[x + 3, y - 12, z + high - 70], [x + 5, y - 12, z + high - 70], [x + 5, y + 12, z + high - 60], [x + 3, y + 12, z + high - 60]])
}
// A boar's skull that looks along x. Its jaw is open wide enough to be a door when it is large.
const skull = (m, eyes = 'red') => {
  m.ball('bone', [-10, 0, 40], [34, 32, 28], 10, 7).tube('bone', [[[10, 0, 36], 23], [[44, 0, 26], 16], [[62, 0, 22], 14]], 8)
  sides((s) => {
    m.ball('black', [14, s * 19, 46], [9, 8, 9], 7, 5).ball('ember', [18, s * 21, 46], [4, 4, 4], 6, 4).halo(eyes, [22, s * 23, 46], 14)
    m.ball('black', [62, s * 6, 24], [4, 4, 5], 6, 4)
    m.tube('bone', [[[36, s * 14, 16], 6], [[50, s * 30, 14], 5.5], [[58, s * 36, 34], 4], [[54, s * 34, 54], 0]], 6)
    m.tube('bone', [[[-18, s * 22, 58], 7], [[-28, s * 38, 74], 0]], 5)
  })
}
const pig = (m) => {
  m.ball('pig', [0, 0, 17], [21, 13, 12], 9, 6).ball('pig', [20, 0, 21], [10, 9, 9], 8, 5).tube('pig', [[[27, 0, 19], 5], [[33, 0, 18], 5]], 7)
  sides((s) => { for (const x of [-11, 10]) m.tube('pig', [[[x, s * 7, 0], 3], [[x, s * 7, 12], 4]], 5); m.tube('pig', [[[18, s * 6, 27], 4], [[21, s * 10, 35], 0]], 4).ball('black', [27, s * 5, 24], [1.8, 1.8, 1.8], 5, 3) })
}
const hoop = (r, high, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [[0, Math.cos(a) * r, Math.sin(a) * high], 13 - 4 * Math.sin(a)] })

for (const tier of [1, 2, 3]) make('hall' + tier, (m) => {
  m.tube('mud', [[[0, 0, 0], 206], [[0, 0, 14], 190]], 14).ball('mud', [-26, 0, 20], [138, 146, 128 + tier * 12], 14, 8)
  around(m, 11, 176, (i) => i > 0 && i < 10 && vine(m, [[[14, -26, 0], 15], [[-8, 0, 54 + (i % 3) * 18], 13], [[-44, 18, 118 + (i % 2) * 24], 10], [[-92, 34, 158 + tier * 14], 6]], 1.15), TAU / 22)
  at(m, [96, 0, 4], 0, () => skull(m), 2.1)
  m.box('black', [108, -26, 0], [142, 26, 46])
  sides((s) => banner(m, [150, s * 112, 0], 150))
  // Every tier sends taller brambles up from the middle.
  if (tier > 1) around(m, 5, 52, (i) => vine(m, [[[0, 0, 110], 16], [[34, 10, 190], 13], [[22, 34, 252 + (i % 2) * 26], 9], [[-22, 40, 300], 0]], 1.3), 0.3)
  if (tier > 1) sides((s) => at(m, [-60, s * 158, 0], s * 0.6, () => m.tube('hide', [[[0, 0, 0], 48], [[0, 0, 40], 40], [[0, 0, 92], 0]], 9).box('black', [38, -12, 0], [47, 12, 30])))
  if (tier > 2) {
    vine(m, [[[-20, 0, 130], 34], [[-34, 8, 230], 28], [[-12, -8, 320], 20], [[20, 0, 384], 12], [[60, 0, 408], 0]], 2)
    at(m, [10, 0, 262], 0, () => skull(m), 1.1)
    around(m, 6, 196, () => m.tube('bone', [[[0, 0, 0], 13], [[18, 0, 70], 10], [[-4, 0, 136], 0]], 7))
  }
})

make('barracks', (m) => {
  m.tube('mud', [[[0, 0, 0], 152], [[0, 0, 8], 148]], 16).tube('straw', [[[0, 0, 8], 86], [[0, 0, 11], 82]], 14)
  around(m, 12, 122, (i) => { if (i !== 0) vine(m, [[[0, -40, 0], 12], [[8, -30, 46], 11], [[8, 0, 80 + (i % 3) * 10], 9], [[2, 30, 52], 9], [[-4, 42, 0], 9]]) })
  around(m, 16, 142, (i) => { if (i % 16 > 1 && i % 16 < 15) m.tube('wood', [[[-6, 0, 0], 7], [[14, 0, 66], 6], [[24, 0, 92], 0]], 6) }, 0)
  sides((s) => m.tube('bone', [[[126, s * 44, 0], 14], [[138, s * 52, 84], 11], [[130, s * 24, 142], 8], [[122, s * 6, 154], 0]], 7)) // the way in
  at(m, [0, 0, 8], 0, () => { m.tube('wood', [[[0, 0, 0], 9], [[0, 0, 96], 8]], 7).tube('wood', [[[0, -34, 70], 5], [[0, 34, 70], 5]], 6).ball('straw', [0, 0, 60], [17, 20, 28], 9, 6).ball('straw', [0, 0, 104], [13, 13, 14], 8, 5) }) // straw man
  banner(m, [-112, -56, 0], 170); banner(m, [-112, 56, 0], 170)
})

make('forge', (m) => {
  m.tube('stone', [[[0, 0, 0], 138], [[0, 0, 12], 130]], 11)
  m.tube('mud', [[[-34, -30, 8], 78], [[-34, -30, 74], 70], [[-34, -30, 122], 38], [[-34, -30, 176], 26]], 11).tube('black', [[[-34, -30, 176], 19], [[-34, -30, 178], 18]], 9)
  m.ball('black', [36, -30, 40], [14, 27, 28], 9, 6).ball('ember', [42, -30, 32], [13, 21, 17], 8, 5).halo('warm', [58, -30, 40], 70)
  sides((s) => m.tube('bone', [[[34, -30 + s * 32, 14], 9], [[50, -30 + s * 38, 54], 7], [[46, -30 + s * 14, 86], 0]], 6))
  for (const y of [32, 116]) m.tube('wood', [[[-8, y, 8], 8], [[-8, y, 108], 7]], 6)
  m.tube('wood', [[[-8, 20, 100], 6], [[-8, 128, 100], 6]], 6)
  for (let i = 0; i < 5; i++) m.tube(i % 2 ? 'steel' : 'bone', [[[-2, 40 + i * 17, 98], 6], [[8, 40 + i * 17, 62], 5], [[24, 40 + i * 17, 36], 0]], 6) // tusks to choose from
  at(m, [78, 62, 12], 0.4, () => m.tube('wood', [[[0, 0, 0], 23], [[0, 0, 26], 20]], 9).box('steel', [-26, -11, 26], [26, 11, 42]).tube('steel', [[[24, 0, 35], 8], [[46, 0, 37], 0]], 6))
  around(m, 5, 118, () => vine(m, [[[0, -30, 0], 11], [[6, 0, 54], 9], [[-8, 34, 74], 0]]), 2.2)
  banner(m, [70, -104, 0], 130)
})

make('altar', (m) => {
  m.tube('stone', [[[0, 0, 0], 144], [[0, 0, 18], 134]], 9).tube('stone', [[[-10, 0, 18], 98], [[-10, 0, 44], 86]], 8)
  at(m, [-22, 0, 34], 0, () => skull(m), 2)
  around(m, 6, 118, (i) => { if (i) vine(m, [[[6, 0, 8], 14], [[18, 10, 86], 12], [[-14, 4, 162], 8], [[-54, 0, 196], 0]], 1.2) })
  around(m, 9, 122, (i) => { m.tube('bone', [[[0, 0, 16], 7], [[0, 0, 32 + (i % 3) * 8], 6]], 7).ball('ember', [0, 0, 38 + (i % 3) * 8], [3.5, 3.5, 8], 6, 4).halo('warm', [0, 0, 40 + (i % 3) * 8], 20) }, 0.2)
  sides((s) => banner(m, [64, s * 112, 10], 118))
})

make('farm', (m) => {
  m.tube('mud', [[[0, 0, 0], 98], [[0, 0, 6], 94]], 12).tube('wet', [[[30, 26, 6], 44], [[30, 26, 9], 40]], 11)
  m.box('wood', [-78, -72, 4], [-22, 34, 54])
  m.solid('straw', [[-88, -82, 50], [-10, -82, 50], [-10, 44, 50], [-88, 44, 50]], [[-52, -76, 98], [-46, -76, 98], [-46, 38, 98], [-52, 38, 98]])
  m.box('black', [-23, -44, 4], [-20, -8, 40])
  for (let i = 0; i < 13; i++) { const a = -1.6 + i * 0.29, x = Math.cos(a) * 86, y = Math.sin(a) * 86; m.tube('wood', [[[x, y, 0], 5], [[x, y, 38 + (i % 3) * 5], 4]], 5); if (i < 12) { const b = a + 0.29; for (const z of [16, 30]) m.tube('wood', [[[x, y, z], 3], [[Math.cos(b) * 86, Math.sin(b) * 86, z], 3]], 4) } }
  at(m, [34, 30, 5], 0.5, () => pig(m), 1.15); at(m, [32, -34, 5], -0.7, () => pig(m)); at(m, [2, 62, 5], 2.2, () => pig(m), 0.7)
  vine(m, [[[-84, 40, 0], 11], [[-92, 10, 72], 9], [[-70, -30, 116], 7], [[-40, -56, 124], 0]])
  banner(m, [-20, -80, 0], 104)
})

make('lodge', (m) => {
  m.tube('mud', [[[0, 0, 0], 136], [[0, 0, 8], 130]], 12)
  m.tube('hide', [[[-30, 0, 6], 94], [[-30, 0, 64], 74], [[-30, 0, 150], 14]], 9)
  around(m, 5, 0, () => m.place(([x, y, z]) => [x - 30, y, z], () => m.tube('wood', [[[64, 0, 66], 5], [[8, 0, 156], 5], [[-20, 0, 204], 3]], 5)))
  m.solid('black', [[62, -22, 6], [66, -22, 6], [66, 22, 6], [62, 22, 6]], [[46, 0, 70]])
  at(m, [82, -58, 8], 0, () => { // the cauldron
    around(m, 3, 30, () => m.tube('bone', [[[0, 0, 0], 5], [[-6, 0, 22], 5]], 5))
    m.tube('black', [[[0, 0, 14], 18], [[0, 0, 30], 32], [[0, 0, 50], 27], [[0, 0, 56], 31]], 11).tube('brew', [[[0, 0, 53], 25], [[0, 0, 57], 24]], 10).halo('haze', [0, 0, 74], 58)
    m.joint([0, 0, 58], { loop: 1500, moves: [[0, [0, 0, -9]], [900, [0, 0, 8]], [1500, [0, 0, -9]]] }, () => m.ball('brew', [5, 4, 58], [9, 9, 9], 8, 5))
  })
  for (const y of [30, 116]) m.tube('wood', [[[70, y, 6], 6], [[70, y, 100], 5]], 6)
  m.tube('wood', [[[70, 20, 94], 4], [[70, 126, 94], 4]], 5)
  for (let i = 0; i < 5; i++) m.tube('leaf', [[[70, 40 + i * 16, 92], 2], [[70, 40 + i * 16, 70], 9], [[70, 40 + i * 16, 50 + (i % 2) * 8], 0]], 6) // herbs to dry
  at(m, [-24, 0, 150], 0, () => skull(m, 'haze'), 0.7)
  banner(m, [-70, 104, 0], 160)
})

make('elite', (m) => {
  m.tube('mud', [[[0, 0, 0], 156], [[0, 0, 10], 148]], 14)
  m.tube('bramble', [[[-16, 0, 0], 112], [[-20, 0, 50], 82], [[-14, 6, 150], 70], [[-22, 0, 226], 78]], 12).tube('black', [[[-22, 0, 226], 60], [[-22, 0, 229], 58]], 11)
  around(m, 9, 0, (i) => m.place(([x, y, z]) => [x - 18, y, z], () => m.tube('thorn', [[[66, 0, 206], 14], [[96, 0, 246 + (i % 2) * 20], 9], [[78, 0, 300 + (i % 3) * 18], 0]], 6))) // a crown of thorns
  around(m, 8, 104, (i) => i > 0 && i < 7 && vine(m, [[[42, -10, 0], 9], [[8, 0, 22], 15], [[-34, 6, 96 + (i % 2) * 30], 12], [[-30, 26, 190], 8]], 1.2), TAU / 16)
  m.ball('black', [66, 0, 44], [18, 34, 44], 10, 7)
  at(m, [92, 0, 92], 0, () => skull(m), 1.25)
  sides((s) => { m.tube('bone', [[[84, s * 42, 0], 14], [[108, s * 54, 60], 11], [[96, s * 34, 116], 0]], 7); banner(m, [112, s * 92, 0], 150) })
})

make('shop', (m) => {
  m.tube('mud', [[[0, 0, 0], 100], [[0, 0, 6], 96]], 12).box('wood', [-44, -62, 30], [36, 62, 40])
  for (const x of [-36, 28]) sides((s) => m.tube('wood', [[[x, s * 62, 27], 26], [[x, s * 72, 27], 26]], 12).tube('steel', [[[x, s * 72, 27], 7], [[x, s * 77, 27], 6]], 8))
  for (const x of [-40, 32]) sides((s) => m.tube('wood', [[[x, s * 56, 40], 4], [[x, s * 56, x < 0 ? 124 : 102], 4]], 5))
  m.solid('hide', [[-54, -70, 122], [48, -70, 98], [48, 70, 98], [-54, 70, 122]], [[-54, -70, 127], [48, -70, 103], [48, 70, 103], [-54, 70, 127]])
  for (const [x, y, r] of [[6, -36, 15], [-20, -6, 17]]) m.tube('wood', [[[x, y, 40], r * 0.85], [[x, y, 56], r], [[x, y, 74], r * 0.85]], 9)
  m.ball('straw', [8, 6, 52], [16, 16, 14], 8, 5); for (let i = 0; i < 4; i++) m.tube('bone', [[[10, 30 + i * 6, 40], 3], [[16, 30 + i * 6, 68], 0]], 5)
  at(m, [82, 34, 5], 2.6, () => pig(m), 1.1)
  vine(m, [[[-84, 40, 0], 10], [[-70, 10, 80], 9], [[-62, -34, 134], 6], [[-30, -60, 142], 0]])
  banner(m, [52, -78, 0], 112)
})

module.exports = { files, TEXTURES, fileOf, NAMES: ['hall1', 'hall2', 'hall3', 'barracks', 'forge', 'altar', 'farm', 'lodge', 'elite', 'shop'] }
