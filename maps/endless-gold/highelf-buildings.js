// Our own models for the High Elf buildings (Martinglage: every new race is unique and complete in its own right).
// Built by scripts/models/kit.js: x is the front, which faces south in the game. Slender ivory spires with violet roofs, gold
// that sweeps up like wings, pale glass, and light of the Sunwell in the middle of everything.
// Look at them with: node scripts/preview-highelf.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces } = require('../../scripts/models/textures')
const GAME = require('../../scripts/models/game-textures')
const { plain, veins, halo } = surfaces
const FOLDER = 'war3mapImported\\'
const files = {}, TEXTURES = {}
const TAU = 2 * Math.PI

const LOOKS = {
  dark: plain([26, 24, 44], [46, 42, 76], 0.3, 401), sun: veins([255, 176, 50], [255, 250, 200], 402), arcane: veins([60, 130, 230], [220, 245, 255], 403),
  bloom: plain([214, 120, 170], [250, 200, 220], 0.5, 404), gold: halo([255, 190, 80]), blue: halo([90, 160, 255]),
}
// Most is painted with the game's own textures, so that it looks like the game's own buildings (Matt).
const PAINTED = {
  ivory: GAME.ivory, rose: GAME.rose, roof: GAME.violet, arcade: GAME.arcade, crescent: GAME.crescent, scroll: GAME.scroll, lattice: GAME.lattice, slab: GAME.marbled,
  filigree: GAME.filigree, pearl: GAME.pearl, stairs: GAME.stairs, leaf: GAME.jade, trim: GAME.gold, plank: GAME.planks, steel: GAME.steel, moss: GAME.moss, bark: GAME.bark, team: GAME.cloth,
}
const UNLIT = ['sun', 'arcane'], GLOW = ['gold', 'blue']
const path = (name) => `${FOLDER}eg-he-${name}.blp`, fileOf = (name) => `${FOLDER}eg-highelf-${name}.mdx`
for (const [name, t] of Object.entries(LOOKS)) { files[path(name)] = t.blp; TEXTURES[path(name)] = t }
function make(name, build) {
  const m = new Model('EgHighElf' + name)
  for (const look of Object.keys(LOOKS)) m.material(look, { texture: path(look), unlit: UNLIT.includes(look), ...(GLOW.includes(look) ? { filter: 'glow', twoSided: true, pulse: [0.4, 0.85] } : {}) })
  for (const [look, piece] of Object.entries(PAINTED)) m.material(look, piece)
  m.birth = true
  build(m)
  files[fileOf(name)] = m.save()
}
const at = (m, [x, y, z], angle, build, size = 1) => { const c = Math.cos(angle) * size, s = Math.sin(angle) * size; return m.place(([a, b, d]) => [x + a * c - b * s, y + a * s + b * c, z + d * size], build) }
const around = (m, n, r, build, from = 0) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; at(m, [Math.cos(a) * r, Math.sin(a) * r, 0], a, () => build(i)) } }
const sides = (make) => { for (const s of [-1, 1]) make(s) }
const spin = (m, pivot, loop, build) => m.joint(pivot, { loop, turns: [0, 1, 2, 3].map((i) => [i * loop / 3, [0, 0, 1], i * 120]) }, build)
const float = (m, pivot, loop, high, build) => m.joint(pivot, { loop, moves: [[0, [0, 0, 0]], [loop / 2, [0, 0, high]], [loop, [0, 0, 0]]] }, build)

const ground = (m, r, n = 14) => m.tube('slab', [[[0, 0, 0], r], [[0, 0, 10], r - 4]], n).tube('trim', [[[0, 0, 10], r - 10], [[0, 0, 13], r - 11]], n).tube('slab', [[[0, 0, 13], r - 18], [[0, 0, 16], r - 19]], n)
// A roof that flares at the eaves and ends in a gold needle.
const cap = (m, z, r, high, look = 'roof') => m.tube('trim', [[[0, 0, z - 5], r * 1.02], [[0, 0, z + 3], r * 1.3]], 10).tube(look, [[[0, 0, z + 2], r * 1.32], [[0, 0, z + high * 0.18], r * 0.95], [[0, 0, z + high * 0.45], r * 0.56], [[0, 0, z + high * 0.75], r * 0.22], [[0, 0, z + high], r * 0.07]], 10)
  .tube('trim', [[[0, 0, z + high - 4], r * 0.13], [[0, 0, z + high + 3], r * 0.16], [[0, 0, z + high + 10], r * 0.05], [[0, 0, z + high + 34], 0]], 6)
// A pointed window or door on a wall that faces x.
const ogive = (m, look, [x, y, z], w, high, thick = 4) => {
  const row = (h, v) => [[x - thick, y - v, h], [x + thick, y - v, h], [x + thick, y + v, h], [x - thick, y + v, h]]
  return m.solid(look, row(z, w), row(z + high * 0.62, w)).solid(look, row(z + high * 0.62, w), row(z + high, 0.5))
}
const spire = (m, r, high, roof, { windows = 4, from = 16 } = {}) => {
  m.tube('ivory', [[[0, 0, from], r * 1.3], [[0, 0, from + r * 0.5], r * 1.02], [[0, 0, high * 0.62], r * 0.86], [[0, 0, high * 0.7], r * 0.86]], 10)
  m.tube('trim', [[[0, 0, high * 0.62], r * 0.95], [[0, 0, high * 0.62 + 6], r * 0.95]], 10)
  m.tube('lattice', [[[0, 0, high * 0.62 + 6], r * 0.84], [[0, 0, high], r * 0.98]], 10)
  cap(m, high, r, roof)
  around(m, windows, 0, () => { ogive(m, 'trim', [r * 0.93, 0, high * 0.3], r * 0.23, high * 0.25, 3); ogive(m, 'sun', [r * 0.97, 0, high * 0.32], r * 0.15, high * 0.2, 3) }, TAU / windows / 2)
}
// Gold that sweeps up and out like a wing. It stands at the origin and opens along x.
const wing = (m, s = 1) => {
  const low = [[-6, -4, 0], [18, -4, 0], [18, 4, 0], [-6, 4, 0]], mid = [[14, -3, 52], [34, -3, 44], [34, 3, 44], [14, 3, 52]], k = (list) => list.map((p) => p.map((v) => v * s))
  m.solid('trim', k(low), k(mid)).solid('trim', k(mid), k([[6, -1, 104], [10, -1, 104], [10, 1, 104], [6, 1, 104]])).solid('trim', k([[18, -2, 30], [30, -2, 40], [30, 2, 40], [18, 2, 30]]), k([[46, 0, 78]]))
}
const ringOf = (m, look, [x, y, z], r, thick, n = 18) => m.tube(look, Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU; return [[x, y + Math.cos(a) * r, z + Math.sin(a) * r], thick] }), 6)
const banner = (m, [x, y, z], high) => {
  const row = (h) => [[x + 3, y - 18, h], [x + 5, y - 18, h], [x + 5, y + 18, h], [x + 3, y + 18, h]]
  m.tube('trim', [[[x, y, z], 4], [[x, y, z + high], 3]], 6).crystal('arcane', [x, y, z + high - 2], 6, 22)
  m.solid('team', row(z + high - 8), row(z + high - 62)).solid('team', row(z + high - 62), [[x + 4, y, z + high - 84]])
}
const steps = (m, x, w, high, n = 4) => { for (let i = 0; i < n; i++) m.box('stairs', [x + i * 13, -w - i * 3, 0], [x + (i + 1) * 13 + 2, w + i * 3, high * (n - i) / (n + 1)]) }
// A birch with a pink or green crown.
const tree = (m, s, crown = 'bloom') => m.tube('bark', [[[0, 0, 0], 8 * s], [[3 * s, 0, 40 * s], 5 * s], [[0, 3 * s, 74 * s], 3 * s]], 7).ball(crown, [0, 0, 84 * s], [32 * s, 30 * s, 24 * s], 9, 5).ball(crown, [16 * s, 14 * s, 68 * s], [20 * s, 20 * s, 15 * s], 8, 4).ball(crown, [-12 * s, -18 * s, 66 * s], [20 * s, 18 * s, 15 * s], 8, 4)
const phoenix = (m) => { // golden, wings up, looking along x
  m.ball('trim', [0, 0, 40], [17, 15, 26], 10, 6).tube('trim', [[[4, 0, 58], 9], [[14, 0, 78], 6], [[22, 0, 86], 7], [[38, 0, 82], 0]], 7).tube('trim', [[[-8, 0, 26], 10], [[-26, 0, 6], 6], [[-34, 0, -22], 0]], 7)
  for (const [y, z] of [[-5, 104], [0, 110], [5, 104]]) m.tube('sun', [[[16, 0, 86], 2.5], [[8, y * 1.6, z], 0]], 5)
  sides((s) => { for (let i = 0; i < 5; i++) m.tube('trim', [[[0, s * 10, 50 - i * 5], 5], [[-6 + i * 2, s * (44 + i * 9), 92 - i * 9], 7], [[-8 + i * 2, s * (56 + i * 8), 130 - i * 20], 0]], 5) })
}

for (const tier of [1, 2, 3]) make('hall' + tier, (m) => { // a spire over a stair, more spires each tier, at last a sun in a ring of gold
  const high = 176 + tier * 26
  ground(m, 200, 16)
  m.tube('ivory', [[[0, 0, 16], 142], [[0, 0, 74], 132]], 12).tube('arcade', [[[0, 0, 74], 136], [[0, 0, 104], 136]], 12).tube('trim', [[[0, 0, 104], 141], [[0, 0, 110], 141]], 12).tube('roof', [[[0, 0, 110], 143], [[0, 0, 124], 112], [[0, 0, 150], 78]], 12)
  spire(m, 68, high + 40, 150 + tier * 14, { windows: 6 })
  around(m, 8, 128, (i) => i && at(m, [0, 0, 16], 0, () => wing(m, 0.95)))
  m.box('ivory', [104, -44, 16], [150, 44, 104]).solid('roof', [[96, -54, 104], [158, -54, 104], [158, 54, 104], [96, 54, 104]], [[92, -5, 158], [150, -5, 158], [150, 5, 158], [92, 5, 158]])
  ogive(m, 'trim', [151, 0, 16], 30, 88, 3); ogive(m, 'dark', [154, 0, 16], 23, 76, 3); m.crystal('sun', [156, 0, 104], 9, 38).halo('gold', [160, 0, 122], 40); steps(m, 150, 30, 20, 3)
  sides((s) => { banner(m, [158, s * 82, 12], 128); at(m, [120, s * 134, 10], 0, () => tree(m, 0.8)); if (tier === 1) at(m, [-120, s * 126, 10], 0, () => tree(m, 1, 'leaf')) })
  if (tier > 1) sides((s) => at(m, [-20, s * 158, 0], 0, () => spire(m, 32, 176 + tier * 10, 96)))
  if (tier > 2) {
    sides((s) => { at(m, [-132, s * 92, 0], 0, () => spire(m, 34, 250, 120)); at(m, [58, s * 40, high - 14], s * 0.5, () => wing(m, 1.25)) })
    const z = high + 126
    float(m, [96, 0, z], 4000, 10, () => {
      m.ball('sun', [96, 0, z], [25, 25, 25], 12, 8); ringOf(m, 'trim', [96, 0, z], 44, 4)
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, y = Math.cos(a), k = Math.sin(a), r = i % 2 ? 64 : 78; m.tube('trim', [[[96, y * 46, z + k * 46], 4], [[96, y * r, z + k * r], 0]], 5) }
    })
    m.halo('gold', [100, 0, z], 110)
  }
})

make('barracks', (m) => { // an archery range: an open hall at the back, targets in front
  ground(m, 156, 12)
  m.box('ivory', [-122, -112, 16], [-52, 112, 92]).box('arcade', [-124, -114, 92], [-50, 114, 112])
  m.solid('roof', [[-138, -126, 112], [-34, -126, 112], [-34, 126, 112], [-138, 126, 112]], [[-90, -94, 172], [-84, -94, 172], [-84, 94, 172], [-90, 94, 172]])
  for (const y of [-78, -26, 26, 78]) { ogive(m, 'trim', [-51, y, 16], 21, 72, 2); ogive(m, 'dark', [-49, y, 16], 16, 64, 2) }
  sides((s) => at(m, [-88, s * 118, 0], 0, () => spire(m, 25, 164, 78, { windows: 3 })))
  for (const [x, y, z] of [[86, -72, 62], [100, 0, 66], [86, 72, 62]]) at(m, [x, y, 14], y / 400, () => { // a target, turned to the front
    sides((s) => m.tube('plank', [[[-6, s * 20, 0], 3], [[0, s * 5, z + 22], 3]], 5)); m.tube('plank', [[[-22, 0, 0], 3], [[0, 0, z + 18], 3]], 5)
    for (const [look, r, k] of [['pearl', 27, 0], ['team', 20, 2], ['pearl', 13, 4], ['sun', 6, 6]]) m.tube(look, [[[k, 0, z], r], [[k + 4, 0, z], r]], 14)
    m.tube('plank', [[[8, 4, z + 3], 1.2], [[34, 9, z + 9], 1.2]], 4).solid('team', [[27, 6, z + 5], [36, 8, z + 7], [36, 9, z + 14], [27, 8, z + 12]], [[27, 8, z + 5], [36, 10, z + 7], [36, 11, z + 14], [27, 10, z + 12]])
  })
  // a great golden bow over the hall
  at(m, [-26, 0, 150], 0, () => { m.tube('trim', Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.5; return [[0, Math.sin(a) * 74, Math.cos(a) * 52 - 12], i === 0 || i === 12 ? 1 : 5] }), 6); m.tube('arcane', [[[0, -70, 4], 1.3], [[0, 70, 4], 1.3]], 4).tube('trim', [[[0, 0, -14], 2.5], [[0, 0, 62], 2.5], [[0, 0, 63], 7], [[0, 0, 84], 0]], 5) })
  sides((s) => { banner(m, [40, s * 128, 10], 118); at(m, [-6, s * 122, 10], 0, () => tree(m, 0.7, s > 0 ? 'bloom' : 'leaf')) })
})

make('forge', (m) => { // a lens that gathers sunlight and burns the metal under it
  ground(m, 130, 12)
  m.box('ivory', [-104, -84, 16], [-24, 84, 84]).box('trim', [-106, -86, 84], [-22, 86, 90]).solid('roof', [[-116, -96, 90], [-12, -96, 90], [-12, 96, 90], [-116, 96, 90]], [[-66, -64, 144], [-60, -64, 144], [-60, 64, 144], [-66, 64, 144]])
  ogive(m, 'trim', [-23, 0, 16], 27, 70, 2); ogive(m, 'sun', [-21, 0, 16], 20, 60, 2)
  sides((s) => { ogive(m, 'trim', [-23, s * 56, 32], 13, 42, 2); ogive(m, 'sun', [-21, s * 56, 34], 9, 36, 2) })
  m.tube('steel', [[[56, 0, 14], 24], [[56, 0, 34], 14], [[56, 0, 44], 24], [[56, 0, 52], 25]], 8).tube('steel', [[[56, 18, 46], 8], [[56, 50, 50], 0]], 6).box('sun', [48, -14, 52], [58, 14, 56])
  sides((s) => m.tube('trim', [[[56, s * 62, 14], 7], [[56, s * 68, 70], 5], [[56, s * 54, 126], 4], [[56, s * 42, 142], 5]], 7))
  m.tube('trim', Array.from({ length: 19 }, (_, i) => { const a = i / 18 * TAU; return [[56 + Math.cos(a) * 40, Math.sin(a) * 40, 142 + Math.cos(a) * 12], 5] }), 6)
  m.ball('arcane', [56, 0, 142], [36, 36, 7], 14, 6).tube('gold', [[[56, 0, 138], 24], [[56, 0, 58], 4]], 10).halo('gold', [58, 0, 64], 70).halo('blue', [56, 0, 146], 90)
  at(m, [-76, 92, 0], 0, () => spire(m, 22, 150, 66, { windows: 3 }))
  m.box('plank', [2, 84, 14], [46, 92, 60]); for (const y of [0, 1, 2]) m.tube('steel', [[[10 + y * 14, 81, 18], 2], [[10 + y * 14, 81, 76], 2], [[10 + y * 14, 81, 92], 0]], 5)
  banner(m, [84, -90, 10], 112)
})

make('altar', (m) => { // a golden phoenix over a pool of light
  ground(m, 132, 14)
  m.tube('ivory', [[[0, 0, 16], 98], [[0, 0, 34], 92]], 14).tube('trim', [[[0, 0, 34], 94], [[0, 0, 40], 94]], 14).tube('sun', [[[0, 0, 40], 80], [[0, 0, 42], 79]], 14).halo('gold', [0, 0, 62], 190)
  around(m, 6, 102, () => { m.tube('pearl', [[[0, 0, 12], 12], [[0, 0, 22], 8], [[0, 0, 100], 7], [[0, 0, 108], 12]], 8); at(m, [0, 0, 108], 0, () => wing(m, 0.55)) }, TAU / 12)
  m.tube('ivory', [[[-14, 0, 40], 34], [[-14, 0, 88], 20], [[-14, 0, 96], 30]], 9).tube('trim', [[[-14, 0, 96], 31], [[-14, 0, 101], 31]], 9)
  float(m, [-14, 0, 150], 3600, 9, () => at(m, [-14, 0, 122], 0, () => phoenix(m), 1.05)); m.halo('gold', [-6, 0, 178], 150)
  steps(m, 92, 24, 34, 3)
})

make('farm', (m) => { // a garden house
  m.tube('slab', [[[0, 0, 0], 68], [[0, 0, 8], 65]], 12).tube('ivory', [[[-8, 0, 8], 42], [[-8, 0, 58], 38]], 10).tube('arcade', [[[-8, 0, 44], 41], [[-8, 0, 60], 41]], 10)
  at(m, [-8, 0, 0], 0, () => cap(m, 62, 38, 72))
  ogive(m, 'trim', [30, 0, 8], 14, 42, 3); ogive(m, 'dark', [33, 0, 8], 10, 35, 2)
  sides((s) => { m.box('plank', [28, s * 38 - 15, 6], [60, s * 38 + 15, 13]); for (let i = 0; i < 4; i++) m.ball(i % 2 ? 'bloom' : 'leaf', [34 + i * 7, s * 38 + (i % 2 ? 7 : -7), 17], [7, 7, 7], 6, 4) })
  at(m, [-34, 46, 4], 0, () => tree(m, 0.75)); m.tube('team', [[[-8, 0, 62], 47], [[-8, 0, 66], 43]], 10)
})

make('lodge', (m) => { // a tower of glass, with books and crystals around it
  ground(m, 122, 12)
  m.tube('ivory', [[[0, 0, 16], 78], [[0, 0, 54], 66]], 10).tube('trim', [[[0, 0, 54], 69], [[0, 0, 60], 69]], 10).tube('lattice', [[[0, 0, 60], 56], [[0, 0, 158], 48]], 10).tube('trim', [[[0, 0, 106], 55], [[0, 0, 112], 55]], 10)
  cap(m, 162, 52, 104); around(m, 5, 68, () => at(m, [0, 0, 14], 0, () => wing(m, 1.2)), TAU / 10)
  ogive(m, 'trim', [72, 0, 16], 22, 62, 4); ogive(m, 'arcane', [76, 0, 16], 16, 54, 2); steps(m, 76, 20, 16, 2)
  spin(m, [0, 0, 130], 14000, () => around(m, 6, 92, (i) => i % 2 ? m.crystal('arcane', [0, 0, 118 + i * 4], 8, 36) : at(m, [0, 0, 124 + i * 6], 0.4, () => m.solid('roof', [[-9, -13, 0], [9, -13, 0], [9, 13, 0], [-9, 13, 0]], [[-9, -13, 6], [9, -13, 6], [9, 13, 6], [-9, 13, 6]]).box('pearl', [-7, -11, 6], [7, 11, 9]))))
  m.halo('blue', [0, 0, 128], 170); banner(m, [70, 84, 10], 116); at(m, [48, -88, 10], 0, () => tree(m, 0.7))
})

make('elite', (m) => { // an aerie: three landing platforms up a tall tower
  ground(m, 142, 12); spire(m, 50, 262, 124, { windows: 4 })
  for (const [a, r, z, w] of [[0.5, 88, 84, 50], [2.7, 88, 132, 44], [-1.35, 86, 176, 42]]) at(m, [Math.cos(a) * r, Math.sin(a) * r, 0], a, () => {
    m.tube('ivory', [[[-36, 0, z - 46], 7], [[0, 0, z - 10], 14]], 7).tube('crescent', [[[0, 0, z - 10], w * 0.6], [[0, 0, z], w]], 12).tube('trim', [[[0, 0, z], w + 3], [[0, 0, z + 5], w + 3]], 12).tube('slab', [[[0, 0, z + 5], w - 3], [[0, 0, z + 7], w - 4]], 12)
    for (const b of [-0.8, 0.8]) at(m, [Math.cos(b) * w, Math.sin(b) * w, z], b, () => wing(m, 0.42))
  })
  at(m, [Math.cos(0.5) * 88, Math.sin(0.5) * 88, 92], 0.2, () => { m.tube('bark', [[[0, 0, 0], 24], [[0, 0, 12], 31], [[0, 0, 13], 20]], 9); for (const [x, y] of [[-7, -6], [8, 0], [-4, 9]]) m.ball('sun', [x, y, 17], [8, 8, 11], 8, 5) })
  ogive(m, 'trim', [54, 0, 16], 24, 66, 4); ogive(m, 'dark', [58, 0, 16], 17, 56, 3)
  sides((s) => banner(m, [104, s * 78, 10], 122)); at(m, [-86, -70, 10], 0, () => tree(m, 0.9, 'leaf'))
})

make('shop', (m) => { // a pavilion of silk
  ground(m, 100, 12)
  around(m, 6, 62, () => m.tube('pearl', [[[0, 0, 14], 8], [[0, 0, 24], 5], [[0, 0, 92], 5], [[0, 0, 98], 9]], 8), TAU / 12)
  m.tube('team', [[[0, 0, 92], 86], [[0, 0, 112], 58], [[0, 0, 128], 30]], 12).tube('trim', [[[0, 0, 90], 87], [[0, 0, 94], 87]], 12); at(m, [0, 0, 0], 0, () => cap(m, 128, 23, 54))
  m.box('plank', [34, -44, 14], [56, 44, 40]).box('scroll', [32, -48, 40], [60, 48, 45])
  m.crystal('arcane', [46, -30, 45], 6, 24).crystal('sun', [46, -10, 45], 5, 18).ball('arcane', [46, 11, 53], [8, 8, 8], 10, 6).tube('trim', [[[46, 31, 45], 8], [[46, 31, 52], 3], [[46, 31, 60], 9]], 8)
  m.halo('gold', [50, 0, 62], 70); at(m, [-40, 74, 8], 0, () => tree(m, 0.75)); banner(m, [-34, -80, 8], 122)
})

module.exports = { files, TEXTURES, fileOf, NAMES: ['hall1', 'hall2', 'hall3', 'barracks', 'forge', 'altar', 'farm', 'lodge', 'elite', 'shop'] }
