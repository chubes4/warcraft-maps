// Our own models for the Murloc buildings, because the game has only two small huts for them, which all looked the same (Matt).
// Each has a shape and a color of its own. Built by scripts/models/kit.js: x is the front, which faces south in the game.
// hall1-3: a giant conch on a raft, with a hut and then a beacon on top. barracks: a nest of eggs under ribs. forge: a turning
// grindstone. altar: a clam with a pearl. farm: a hut on stilts with drying fish. lodge: a pool of slime. elite: an anglerfish.
// Look at them with: node scripts/preview-murlocs.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, mix, shade } = require('../../scripts/models/textures')
const { blocks, wood, ridges, scales, plain, veins, halo } = surfaces
const FOLDER = 'war3mapImported\\'
const files = {}, TEXTURES = {}
const TAU = 2 * Math.PI

const LOOKS = {
  drift: { t: wood([142, 124, 98], 161, 4) }, dark: { t: wood([92, 72, 54], 162, 4) }, thatch: { t: ridges([126, 96, 44], [226, 192, 108], 163, 34, 3) },
  shell: { t: texture(128, (x, y) => mix(shade([244, 172, 128], 0.75 + rough(x, y, 128, 164) * 0.45), [255, 236, 208], (y % 22) < 6 ? 0.75 : 0)), tile: 90 },
  lip: { t: plain([250, 140, 150], [255, 206, 200], 0.4, 165) }, sand: { t: plain([206, 180, 126], [232, 212, 164], 0.4, 166) },
  egg: { t: veins([30, 130, 150], [150, 250, 220], 167), unlit: true }, bone: { t: ridges([184, 172, 138], [244, 236, 208], 168, 8, 3) },
  stone: { t: blocks([112, 120, 124], [70, 104, 78], 0.45, 169) }, grit: { t: plain([150, 146, 138], [190, 184, 170], 0.5, 170) }, steel: { t: plain([176, 190, 204], [110, 120, 134], 0.4, 171) },
  ember: { t: veins([220, 60, 10], [255, 226, 110], 172), unlit: true }, clam: { t: ridges([64, 96, 168], [170, 206, 246], 173, 18, 3) }, flesh: { t: plain([232, 130, 170], [255, 190, 210], 0.4, 174) },
  pearl: { t: plain([232, 240, 255], [255, 255, 255], 0.5, 175), unlit: true }, coral: { t: ridges([206, 60, 70], [255, 150, 120], 176, 10, 6) },
  fish: { t: scales([70, 142, 168], [214, 236, 214], 177, 16) }, slime: { t: veins([40, 150, 20], [206, 255, 90], 178), unlit: true }, moss: { t: plain([74, 110, 52], [120, 160, 70], 0.5, 179) },
  hide: { t: scales([112, 58, 148], [196, 120, 224], 180, 16) }, belly: { t: plain([188, 142, 196], [226, 190, 220], 0.4, 181) }, maw: { t: plain([70, 12, 40], [120, 24, 60], 0.4, 182) }, black: { t: plain([16, 12, 20], [30, 24, 36], 0.3, 183) },
  aqua: { t: halo([60, 200, 190]), glow: true }, green: { t: halo([110, 230, 50]), glow: true }, warm: { t: halo([255, 150, 50]), glow: true }, white: { t: halo([170, 200, 255]), glow: true }, violet: { t: halo([210, 90, 255]), glow: true },
}
const path = (name) => `${FOLDER}eg-mb-${name}.blp`
for (const [name, { t }] of Object.entries(LOOKS)) { files[path(name)] = t.blp; TEXTURES[path(name)] = t }
function make(name, build, options) {
  const m = new Model('EgMurloc' + name)
  for (const [look, { unlit, glow, tile = 64 }] of Object.entries(LOOKS)) m.material(look, { texture: path(look), tile, unlit, ...(glow ? { filter: 'glow', twoSided: true, pulse: [0.4, 0.9] } : {}) })
  m.material('team', { team: true, twoSided: true })
  m.birth = true
  build(m)
  files[fileOf(name)] = m.save(options)
}
const fileOf = (name) => `${FOLDER}eg-murloc-${name}.mdx`
const at = (m, [x, y, z], angle, build, size = 1) => { const c = Math.cos(angle) * size, s = Math.sin(angle) * size; return m.place(([a, b, d]) => [x + a * c - b * s, y + a * s + b * c, z + d * size], build) }
const around = (m, n, r, build, from = 0) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; at(m, [Math.cos(a) * r, Math.sin(a) * r, 0], a, () => build(i)) } }
const flag = (m, [x, y, z], high, size = 1) => {
  m.tube('dark', [[[x, y, z], 4], [[x, y, z + high], 3]], 5)
  m.face('team', [[x, y, z + high], [x, y + 58 * size, z + high - 16 * size], [x, y, z + high - 40 * size]], [x - 9, y, z + high - 20])
}
const fishOn = (m, [x, y, z], s) => m.ball('fish', [x, y, z], [4 * s, 8 * s, 14 * s], 7, 5).solid('fish', [[x - 1, y - 9 * s, z + 23 * s], [x + 1, y - 9 * s, z + 23 * s], [x + 1, y + 9 * s, z + 23 * s], [x - 1, y + 9 * s, z + 23 * s]], [[x, y, z + 10 * s]])
const hut = (m, r, high, roof, wall = 'drift') => {
  m.tube(wall, [[[0, 0, 0], r], [[0, 0, high], r * 0.9]], 9).tube('thatch', [[[0, 0, high - 8], r * 1.35], [[0, 0, high + roof * 0.45], r * 0.8], [[0, 0, high + roof], 0]], 10)
  m.box('black', [r * 0.8, -r * 0.32, 0], [r + 2, r * 0.32, high * 0.72])
}

for (const tier of [1, 2, 3]) make('hall' + tier, (m) => {
  m.tube('sand', [[[0, 0, 0], 208], [[0, 0, 12], 196]], 14)
  around(m, 14, 188, (i) => m.tube('drift', [[[0, 0, 0], 11], [[6, 0, 40 + (i % 3) * 14], 9], [[8, 0, 62 + (i % 3) * 14], 0]], 6), TAU / 28)
  // The conch lies with its mouth to the front and its spire up and back: whorls that get smaller.
  const whorls = [[10, 0, 88, 128], [-22, 0, 168, 98], [-44, 0, 228, 70], [-60, 0, 272, 46], [-72, 0, 304, 27]]
  for (const [i, [x, y, z, r]] of whorls.entries()) {
    m.ball('shell', [x, y, z], [r, r, r * 0.68], 16, 8)
    const n = 9 - i
    if (i < 4) for (let k = 0; k < n; k++) { const a = (k / n) * TAU + i * 0.4; m.crystal(i % 2 ? 'lip' : 'shell', [x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84, z + r * 0.12], r * 0.14, r * 0.5, [Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36], 5) }
  }
  m.tube('shell', [[[-72, 0, 312], 18], [[-84, 0, 362], 0]], 8)
  m.place(([x, y, z]) => [x + 118, y, z + 72], () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = ((i + 1) / 12) * TAU; m.tube('lip', [[[0, Math.cos(a) * 58, Math.sin(a) * 60], 14], [[0, Math.cos(b) * 58, Math.sin(b) * 60], 14]], 6) } })
  m.ball('black', [100, 0, 72], [24, 56, 58], 12, 6)
  for (const k of [-1, 1]) { m.tube('dark', [[[170, k * 74, 0], 7], [[170, k * 74, 86], 5]], 6).ball('aqua', [170, k * 74, 98], [1, 1, 1]).ball('egg', [170, k * 74, 96], [13, 13, 15], 8, 6).halo('aqua', [170, k * 74, 96], 40) }
  flag(m, [40, -140, 0], 190, 1.3); flag(m, [40, 140, 0], 190, 1.3)
  if (tier > 1) for (const k of [-1, 1]) at(m, [-92, k * 128, 10], k * 0.5, () => { hut(m, 42, 62, 74); fishOn(m, [46, 34, 34], 1) })
  if (tier > 2) {
    around(m, 8, 118, (i) => m.tube('coral', [[[24, 0, 0], 13], [[32, 6, 70], 9], [[22, i % 2 ? 22 : -18, 122], 0]], 6), TAU / 16)
    m.ball('pearl', [-84, 0, 372], [26, 26, 26], 12, 8).halo('white', [-84, 0, 372], 90)
    around(m, 6, 0, () => m.place(([x, y, z]) => [x - 84, y, z], () => m.tube('bone', [[[8, 0, 322], 7], [[34, 0, 350], 6], [[40, 0, 404], 0]], 5)))
  }
})

make('barracks', (m) => {
  m.tube('sand', [[[0, 0, 0], 156], [[0, 0, 10], 150]], 14)
  around(m, 20, 122, (i) => m.tube(i % 2 ? 'drift' : 'dark', [[[0, -34, 10 + (i % 4) * 9], 9], [[8, 0, 24 + (i % 3) * 10], 10], [[0, 34, 12 + (i % 5) * 8], 8]], 6))
  m.tube('moss', [[[0, 0, 8], 118], [[0, 0, 34], 96]], 14)
  for (const [x, y, s] of [[0, 0, 1.5], [62, 8, 1], [30, 62, 1.1], [-34, 58, 1.15], [-68, 0, 1], [-34, -58, 1.1], [34, -58, 1.05]]) m.ball('egg', [x, y, 30 + 40 * s], [32 * s, 32 * s, 46 * s], 12, 8)
  for (const x of [-84, -28, 28, 84]) for (const k of [-1, 1]) m.tube('bone', [[[x, k * 130, 0], 12], [[x, k * 122, 100], 10], [[x, k * 72, 176], 8], [[x, k * 4, 204], 5]], 7)
  m.tube('bone', [[[-128, 0, 196], 11], [[0, 0, 210], 12], [[118, 0, 198], 9], [[150, 0, 176], 0]], 7)
  m.halo('aqua', [0, 0, 90], 170, 120)
  flag(m, [112, -112, 0], 190); flag(m, [112, 112, 0], 190)
})

make('forge', (m) => {
  m.tube('stone', [[[0, 0, 0], 142], [[0, 0, 14], 134]], 12)
  for (const k of [-1, 1]) m.tube('dark', [[[-52, k * 40 - 20, 10], 11], [[-6, k * 40 - 20, 116], 10]], 6).tube('dark', [[[44, k * 40 - 20, 10], 11], [[-6, k * 40 - 20, 116], 10]], 6)
  m.joint([-6, -20, 112], { loop: 4000, turns: [0, 90, 180, 270, 360].map((d) => [(d / 360) * 4000, [0, 1, 0], d]) }, () => { // the grindstone
    m.tube('grit', [[[-6, -42, 112], 88], [[-6, 2, 112], 88]], 20).tube('dark', [[[-6, -76, 112], 9], [[-6, 36, 112], 9]], 8)
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; m.tube('stone', [[[-6 + Math.cos(a) * 60, -45, 112 + Math.sin(a) * 60], 9], [[-6 + Math.cos(a) * 60, 5, 112 + Math.sin(a) * 60], 9]], 6) }
  })
  const fin = (x, y, h, lean) => m.solid('steel', [[x - 26, y - 4, 12], [x + 26, y - 4, 12], [x + 26, y + 4, 12], [x - 26, y + 4, 12]], [[x + lean, y, h]], [true, false])
  for (const [x, h] of [[-70, 120], [-20, 150], [30, 130], [76, 96]]) fin(x, -108, h, -20) // sharpened fins, on show
  at(m, [30, 84, 14], 0, () => { m.tube('stone', [[[0, 0, 0], 44], [[0, 0, 52], 36]], 9).ball('ember', [0, 0, 54], [34, 34, 14], 10, 5).halo('warm', [0, 0, 70], 72); for (let i = 0; i < 6; i++) m.crystal('ember', [Math.cos(i) * 16, Math.sin(i * 2) * 16, 54], 9, 44 + i * 5) })
  at(m, [-74, 88, 12], 0, () => { m.tube('coral', [[[0, 0, 0], 30], [[0, 0, 130], 20], [[0, 0, 176], 24]], 8); m.ball('ember', [0, 0, 176], [18, 18, 8], 8, 4) })
  flag(m, [104, 30, 0], 150)
})

make('altar', (m) => {
  m.tube('stone', [[[0, 0, 0], 142], [[0, 0, 18], 136]], 8).tube('stone', [[[0, 0, 18], 108], [[0, 0, 36], 102]], 8)
  m.ball('clam', [0, 0, 62], [96, 108, 30], 18, 6).ball('flesh', [4, 0, 82], [78, 90, 16], 16, 5)
  // The upper half stands open behind the pearl.
  const n = 14, rim = (i, r) => { const a = ((i / n) - 0.5) * Math.PI, q = r * (1 + (i % 2 ? 0.07 : 0)); return [-64 - Math.cos(a) * q * 0.36, Math.sin(a) * q, 78 + Math.cos(a) * q * 1.12] }
  for (let i = 0; i < n; i++) {
    m.solid('clam', [[-58, 0, 70], rim(i, 118), rim(i + 1, 118)], [[-80, 0, 70], rim(i, 118), rim(i + 1, 118)].map(([x, y, z]) => [x - 14, y, z]))
    m.face('flesh', [[-55, 0, 74], rim(i, 104), rim(i + 1, 104)].map(([x, y, z]) => [x + 4, y, z]), [-150, 0, 90])
  }
  m.joint([10, 0, 128], { loop: 4000, moves: [[0, [0, 0, 0]], [2000, [0, 0, 14]], [4000, [0, 0, 0]]] }, () => m.ball('pearl', [10, 0, 122], [34, 34, 34], 14, 10).halo('white', [10, 0, 122], 100))
  around(m, 4, 122, (i) => { m.tube('coral', [[[0, 0, 0], 15], [[4, 4, 60], 11], [[-6, -4, 116], 7], [[-2, 8, 146], 0]], 7).tube('coral', [[[4, 4, 60], 8], [[16, 26, 104], 0]], 6).tube('coral', [[[0, 0, 80], 7], [[2, -28, 122], 0]], 6) }, TAU / 8)
  flag(m, [128, 0, 0], 96, 0.8)
})

make('farm', (m) => {
  for (const x of [-44, 44]) for (const y of [-60, 20]) m.tube('drift', [[[x * 1.15, y * 1.1, 0], 8], [[x, y, 54], 7]], 6)
  m.box('drift', [-62, -80, 50], [62, 40, 60])
  at(m, [-4, -20, 60], 0, () => hut(m, 40, 48, 62))
  for (let i = 0; i < 5; i++) m.box('dark', [62 + i * 7, -36, 44 - i * 10], [72 + i * 7, -4, 49 - i * 10]) // steps
  for (const y of [8, 112]) m.tube('dark', [[[84, y, 0], 6], [[84, y, 104], 5]], 6) // the rack
  m.tube('dark', [[[84, -4, 98], 5], [[84, 124, 100], 5]], 6)
  for (let i = 0; i < 4; i++) fishOn(m, [84, 24 + i * 24, 62 + (i % 2) * 5], 1.25)
  at(m, [0, -20, 176], Math.PI / 2, () => { m.ball('fish', [0, 0, 14], [40, 15, 19], 10, 7).solid('fish', [[-34, -3, 14], [-34, 3, 14], [-66, 3, 36], [-66, -3, 36]], [[-34, -3, 12], [-34, 3, 12], [-66, 3, -8], [-66, -3, -8]]); for (const k of [-1, 1]) m.ball('pearl', [24, k * 12, 20], [5, 4, 5], 6, 4) }) // the sign on the roof
  flag(m, [56, -72, 58], 62, 0.6)
})

make('lodge', (m) => {
  around(m, 15, 126, (i) => m.ball('stone', [0, 0, 20], [28, 32, 26 + (i % 3) * 9], 7, 5))
  m.tube('slime', [[[0, 0, 0], 122], [[0, 0, 32], 118]], 18).halo('green', [0, 0, 60], 170, 80)
  for (const [i, [x, y, r]] of [[36, 28, 26], [-44, 44, 20], [-20, -52, 30], [58, -40, 16], [0, 0, 18], [-74, -10, 14]].entries()) {
    m.joint([x, y, 32], { loop: 1800 + i * 260, moves: [[0, [0, 0, -r]], [1200, [0, 0, 6]], [1800 + i * 260, [0, 0, -r]]] }, () => m.ball('slime', [x, y, 32], [r, r, r], 10, 7))
  }
  at(m, [-108, 0, 0], 0, () => { // a fish skull on a post that drools into the pool
    m.tube('dark', [[[-6, 0, 0], 15], [[0, 0, 150], 11]], 7).ball('bone', [20, 0, 176], [54, 36, 34], 10, 7)
    for (const k of [-1, 1]) m.ball('black', [38, k * 25, 186], [13, 11, 13], 8, 5)
    for (let i = -2; i < 3; i++) m.crystal('bone', [58, i * 11, 134], 5, 34, [0, 0], 4)
    m.tube('slime', [[[56, 0, 158], 12], [[62, 0, 90], 7], [[60, 0, 28], 14]], 7)
  })
  for (const [x, y, h] of [[88, 112, 84], [-40, 134, 110], [100, -106, 66], [-50, -132, 92]]) m.tube('bone', [[[x, y, 0], 11], [[x, y, h], 8]], 7).tube('moss', [[[x, y, h - 8], 40], [[x, y, h + 12], 30], [[x, y, h + 28], 0]], 10)
  flag(m, [-126, 70, 0], 170)
})

make('elite', (m) => {
  // The head of a giant anglerfish that lies on the ground. The way in is through its teeth.
  m.tube('sand', [[[0, 0, 0], 158], [[0, 0, 8], 150]], 14)
  m.ball('hide', [-40, 0, 92], [118, 116, 104], 18, 11).ball('belly', [6, 0, 26], [120, 112, 30], 16, 6).ball('maw', [52, 0, 84], [62, 86, 58], 14, 8)
  const lip = (z, up) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * 2.5; return [[36 + Math.cos(a) * 92, Math.sin(a) * 104, z + up * Math.cos(a) * 26], 15] })
  for (const [z, up, tooth] of [[118, 1, -1], [40, -0.4, 1]]) {
    m.tube(up > 0 ? 'hide' : 'belly', lip(z, up), 8)
    lip(z, up).slice(1, 10).forEach(([[x, y, h]], i) => m.tube('bone', [[[x, y, h], 8], [[x + 8, y, h + tooth * (i % 2 ? 30 : 46)], 0]], 5))
  }
  for (const k of [-1, 1]) {
    m.ball('hide', [18, k * 74, 170], [32, 30, 30], 10, 7).ball('pearl', [34, k * 80, 176], [21, 20, 21], 10, 7).ball('black', [51, k * 84, 180], [8, 9, 11], 7, 5)
    m.solid('hide', [[-60, k * 104, 60], [-104, k * 92, 60], [-104, k * 92, 130], [-60, k * 104, 130]], [[-110, k * 158, 40], [-150, k * 150, 50], [-160, k * 160, 150], [-116, k * 164, 130]])
  }
  for (let i = 0; i < 5; i++) m.crystal('coral', [-10 - i * 30, 0, 172 - i * i * 4], 15, 74 - i * 7, [-32, 0], 5)
  m.tube('hide', [[[0, 0, 190], 12], [[24, 0, 250], 9], [[84, 0, 278], 6], [[128, 0, 246], 4]], 7)
  m.joint([128, 0, 246], { loop: 3000, turns: [[0, [0, 1, 0], -12], [1500, [0, 1, 0], 12], [3000, [0, 1, 0], -12]] }, () => m.ball('egg', [130, 0, 224], [22, 22, 24], 10, 7).halo('violet', [130, 0, 224], 90))
  flag(m, [84, -138, 0], 170); flag(m, [84, 138, 0], 170)
})

module.exports = { files, TEXTURES, fileOf, NAMES: ['hall1', 'hall2', 'hall3', 'barracks', 'forge', 'altar', 'farm', 'lodge', 'elite'] }
