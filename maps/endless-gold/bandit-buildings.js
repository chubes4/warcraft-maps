// Our own models for the Bandit buildings (Martinglage: every new race is unique and complete in its own right).
// Built by scripts/models/kit.js: x is the front, which faces south in the game. A camp in the greenwood: rough logs, patched canvas in the
// player's color, mossy roofs, great oaks with rope bridges, and other people's gold lying about.
// Look at them with: node scripts/preview-bandit.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces } = require('../../scripts/models/textures')
const GAME = require('../../scripts/models/game-textures')
const { plain, veins, halo } = surfaces
const FOLDER = 'war3mapImported\\'
const files = {}, TEXTURES = {}
const TAU = 2 * Math.PI

const LOOKS = {
  dark: plain([20, 17, 14], [38, 31, 24], 0.3, 501), fire: veins([230, 90, 20], [255, 225, 130], 502), leaves: plain([44, 72, 32], [68, 100, 42], 0.35, 503),
  autumn: plain([122, 84, 32], [154, 108, 40], 0.35, 504), glow: halo([255, 160, 70]),
}
// Most is painted with the game's own textures, so that it looks like the game's own buildings (Matt).
const PAINTED = {
  log: GAME.log, plank: GAME.planks, beam: GAME.beam, bark: GAME.bark, thatch: GAME.thatch, moss: GAME.moss, stone: GAME.cobble, rock: GAME.boulder,
  leather: GAME.leather, hide: GAME.hide, iron: GAME.iron, steel: GAME.steel, gold: GAME.gold, team: GAME.cloth, plaster: GAME.plaster,
}
const path = (name) => `${FOLDER}eg-bd-${name}.blp`, fileOf = (name) => `${FOLDER}eg-bandit-${name}.mdx`
for (const [name, t] of Object.entries(LOOKS)) { files[path(name)] = t.blp; TEXTURES[path(name)] = t }
function make(name, build) {
  const m = new Model('EgBandit' + name)
  for (const look of Object.keys(LOOKS)) m.material(look, { texture: path(look), unlit: look === 'fire', ...(look === 'glow' ? { filter: 'glow', twoSided: true, pulse: [0.4, 0.85] } : {}) })
  for (const [look, piece] of Object.entries(PAINTED)) m.material(look, piece)
  m.birth = true
  build(m)
  files[fileOf(name)] = m.save()
}
const at = (m, [x, y, z], angle, build, size = 1) => { const c = Math.cos(angle) * size, s = Math.sin(angle) * size; return m.place(([a, b, d]) => [x + a * c - b * s, y + a * s + b * c, z + d * size], build) }
const around = (m, n, r, build, from = 0) => { for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; at(m, [Math.cos(a) * r, Math.sin(a) * r, 0], a, () => build(i)) } }
const sides = (make) => { for (const s of [-1, 1]) make(s) }

const ground = (m, r, n = 13) => m.tube('moss', [[[0, 0, 0], r], [[0, 0, 7], r - 8]], n)
// A sharpened log.
const stake = (m, x, y, high, r = 8, lean = 0) => m.tube('log', [[[x, y, 0], r], [[x + lean, y, high], r * 0.85], [[x + lean * 1.2, y, high + r * 2.4], 0]], 7)
const palisade = (m, r, from, to, n, high = 62) => { for (let i = 0; i < n; i++) { const a = from + (to - from) * i / (n - 1); stake(m, Math.cos(a) * r, Math.sin(a) * r, high + (i * 7 % 4) * 5, 9) } }
// An oak. Its branches carry the leaves.
const oak = (m, s, crown = 'leaves') => {
  m.tube('bark', [[[0, 0, 0], 36 * s], [[0, 0, 18 * s], 23 * s], [[4 * s, 0, 100 * s], 17 * s], [[0, 4 * s, 170 * s], 13 * s]], 9)
  for (const [a, h, out] of [[0.4, 128, 62], [2.4, 140, 66], [4.3, 120, 60]]) {
    const x = Math.cos(a) * out * s, y = Math.sin(a) * out * s
    m.tube('bark', [[[0, 0, h * s], 10 * s], [[x, y, (h + 42) * s], 5 * s]], 6).ball(crown, [x * 1.1, y * 1.1, (h + 62) * s], [50 * s, 48 * s, 32 * s], 9, 5)
  }
  m.ball(crown, [0, 0, 220 * s], [66 * s, 62 * s, 44 * s], 10, 6)
}
// A roof with its ridge along y.
const roof = (m, look, [x0, x1], [y0, y1], z, high) => {
  const x = (x0 + x1) / 2
  m.solid(look, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[x - 3, y0 + 5, z + high], [x + 3, y0 + 5, z + high], [x + 3, y1 - 5, z + high], [x - 3, y1 - 5, z + high]])
  m.tube('beam', [[[x, y0 - 4, z + high], 5], [[x, y1 + 4, z + high], 5]], 6)
}
const door = (m, x, y, w, high, z = 6) => m.box('beam', [x - 2, y - w - 6, z], [x + 4, y + w + 6, z + high + 7]).box('dark', [x, y - w, z], [x + 6, y + w, z + high])
const lantern = (m, x, y, z) => m.box('iron', [x - 5, y - 5, z + 11], [x + 5, y + 5, z + 14]).ball('fire', [x, y, z + 4], [5, 5, 7], 7, 5).halo('glow', [x, y, z + 4], 34)
const flag = (m, [x, y, z], high) => {
  m.tube('log', [[[x, y, z], 4.5], [[x, y, z + high], 3]], 6)
  m.solid('team', [[x - 1, y, z + high - 48], [x + 1, y, z + high - 48], [x + 1, y + 52, z + high - 30], [x - 1, y + 52, z + high - 30]], [[x - 1, y, z + high - 4], [x + 1, y, z + high - 4], [x + 1, y + 56, z + high - 10], [x - 1, y + 56, z + high - 10]])
}
const crate = (m, x, y, z, w) => m.box('plank', [x - w, y - w, z], [x + w, y + w, z + w * 1.8]).box('beam', [x - w - 1, y - w - 1, z + w * 0.75], [x + w + 1, y + w + 1, z + w * 1.05])
const barrel = (m, x, y, z, s = 1) => m.tube('plank', [[[x, y, z], 11 * s], [[x, y, z + 14 * s], 14 * s], [[x, y, z + 29 * s], 11 * s]], 9).tube('iron', [[[x, y, z + 7 * s], 13.6 * s], [[x, y, z + 10 * s], 14 * s]], 9).tube('iron', [[[x, y, z + 19 * s], 14 * s], [[x, y, z + 22 * s], 13.6 * s]], 9)
// An open chest full of gold.
const chest = (m, s = 1) => {
  m.box('plank', [-14 * s, -22 * s, 0], [14 * s, 22 * s, 20 * s]).box('iron', [-15 * s, -4 * s, 0], [15 * s, 4 * s, 21 * s]).ball('gold', [0, 0, 20 * s], [12 * s, 19 * s, 9 * s], 9, 5)
  m.solid('plank', [[-18 * s, -22 * s, 20 * s], [-13 * s, -22 * s, 20 * s], [-13 * s, 22 * s, 20 * s], [-18 * s, 22 * s, 20 * s]], [[-28 * s, -22 * s, 42 * s], [-22 * s, -22 * s, 44 * s], [-22 * s, 22 * s, 44 * s], [-28 * s, 22 * s, 42 * s]])
}
const fireplace = (m) => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; m.ball('rock', [Math.cos(a) * 20, Math.sin(a) * 20, 4], [7, 7, 6], 6, 4) } for (const a of [0, 1.05, 2.1]) m.tube('log', [[[Math.cos(a) * 15, Math.sin(a) * 15, 5], 4], [[-Math.cos(a) * 15, -Math.sin(a) * 15, 10], 4]], 6); m.crystal('fire', [0, 0, 8], 9, 34).crystal('fire', [6, 4, 8], 6, 22).halo('glow', [0, 0, 24], 80) }
const tent = (m, w, deep, high) => { // open at the front
  m.solid('team', [[-deep, -w, 4], [deep, -w, 4], [deep, -w + 5, 4], [-deep, -w + 5, 4]], [[-deep, -2, high], [deep, -2, high], [deep, 3, high], [-deep, 3, high]])
  m.solid('team', [[-deep, w - 5, 4], [deep, w - 5, 4], [deep, w, 4], [-deep, w, 4]], [[-deep, -3, high], [deep, -3, high], [deep, 2, high], [-deep, 2, high]])
  m.solid('dark', [[-deep, -w + 5, 4], [deep - 14, -w + 5, 4], [deep - 14, w - 5, 4], [-deep, w - 5, 4]], [[-deep, -1, high - 6], [deep - 14, -1, high - 6], [deep - 14, 1, high - 6], [-deep, 1, high - 6]])
  for (const x of [-deep, deep]) sides((s) => m.tube('log', [[[x, s * w, 0], 4], [[x, -s * 8, high + 14], 3]], 6))
}
const hut = (m, [x0, x1], [y0, y1], z, wall, high, look = 'thatch') => {
  m.box('plank', [x0, y0, z], [x1, y1, z + wall])
  for (const x of [x0, x1]) for (const y of [y0, y1]) m.tube('log', [[[x, y, z - 2], 6.5], [[x, y, z + wall + 3], 6.5]], 7)
  roof(m, look, [x0 - 15, x1 + 15], [y0 - 12, y1 + 12], z + wall, high)
}

for (const tier of [1, 2, 3]) make('hall' + tier, (m) => { // a hall under an oak: first a camp, then a lodge, then a court in the branches
  ground(m, 196, 16)
  const wall = 62 + tier * 12
  hut(m, [-74, 74], [-96, 96], 6, wall, 78 + tier * 8, tier > 1 ? 'moss' : 'thatch')
  m.box('plank', [70, -36, 6], [118, 36, wall]); m.solid('hide', [[64, -48, wall], [130, -48, wall], [130, 48, wall], [64, 48, wall]], [[60, -3, wall + 48], [124, -3, wall + 48], [124, 3, wall + 48], [60, 3, wall + 48]])
  door(m, 118, 0, 20, 48); sides((s) => { lantern(m, 128, s * 36, 48); m.box('fire', [75, s * 68 - 9, 34], [78, s * 68 + 9, 54]) })
  palisade(m, 172, 0.55, 2.2, 13); palisade(m, 172, -2.2, -0.55, 13)
  at(m, [-122, 0, 0], 0.4, () => oak(m, 1.15 + tier * 0.18))
  at(m, [150, -72, 5], 0, () => fireplace(m)); at(m, [140, 74, 6], 0.4, () => chest(m, 1.1)); flag(m, [104, 118, 0], 150)
  if (tier > 1) sides((s) => { // watch posts on stilts
    at(m, [44, s * 138, 0], 0, () => { for (const x of [-22, 22]) for (const y of [-22, 22]) m.tube('log', [[[x * 1.25, y * 1.25, 0], 6], [[x, y, 118], 5]], 6); m.box('plank', [-32, -32, 116], [32, 32, 123]); for (const y of [-30, 30]) m.box('beam', [-32, y - 2, 123], [32, y + 2, 142]); m.box('beam', [30, -32, 123], [34, 32, 142]); roof(m, 'thatch', [-38, 38], [-38, 38], 166, 38); for (const x of [-26, 26]) for (const y of [-26, 26]) m.tube('log', [[[x, y, 122], 3.5], [[x, y, 168], 3.5]], 5) })
  })
  if (tier > 2) { // a court up in the oak, a rope bridge, and the treasury in plain sight
    at(m, [-60, 0, 196], 0, () => { m.box('plank', [-46, -58, 0], [46, 58, 9]); hut(m, [-32, 24], [-40, 40], 9, 46, 48, 'moss'); door(m, 24, 0, 12, 32, 9); lantern(m, 36, 26, 38); for (const y of [-54, 54]) m.box('beam', [-44, y - 2, 9], [44, y + 2, 28]) })
    sides((s) => { for (let i = 0; i <= 7; i++) { const t = i / 7, y = s * (58 + t * 58), x = -50 + t * 90, z = 200 - t * 76 - Math.sin(t * Math.PI) * 16; m.box('plank', [x - 12, y - 4, z], [x + 12, y + 4, z + 4]) } })
    at(m, [156, 8, 6], 0, () => { m.ball('gold', [0, 0, 0], [34, 40, 22], 11, 6); chest(m, 0.8) }); for (const [x, y] of [[140, 40], [166, -28]]) m.tube('gold', [[[x, y, 6], 6], [[x, y, 13], 2], [[x, y, 19], 7]], 8)
  }
})

make('barracks', (m) => { // a den dug into a hill, with a tent and stolen shields
  ground(m, 156)
  m.ball('moss', [-46, 0, 0], [96, 118, 104], 14, 8); for (const [x, y, r] of [[26, -92, 26], [32, 84, 30], [-90, -84, 24]]) m.ball('rock', [x, y, 10], [r, r, r * 0.9], 7, 5)
  m.box('beam', [30, -46, 6], [62, -32, 84]).box('beam', [30, 32, 6], [62, 46, 84]).box('beam', [24, -56, 82], [66, 56, 98]).box('dark', [28, -32, 6], [52, 32, 82]); lantern(m, 68, 0, 62)
  for (const [y, look] of [[-48, 'steel'], [48, 'team']]) at(m, [68, y, 90], 0, () => m.tube(look, [[[0, 0, 0], 17], [[5, 0, 0], 13], [[9, 0, 0], 4]], 10))
  at(m, [92, -92, 0], 0.45, () => tent(m, 38, 40, 66)); at(m, [104, 78, 5], 0, () => fireplace(m)); at(m, [-60, 40, 88], 0, () => oak(m, 0.62, 'autumn'))
  barrel(m, 84, 40, 5); barrel(m, 70, 122, 5, 0.9); crate(m, 110, 122, 5, 14); palisade(m, 142, 1.9, 4.3, 14, 48); flag(m, [16, 0, 96], 96)
})

make('forge', (m) => { // a shed where stolen steel gets a new owner
  ground(m, 132)
  for (const x of [-84, 6]) for (const y of [-78, 0, 78]) m.tube('log', [[[x, y, 0], 7], [[x, y, x < 0 ? 78 : 96], 6]], 7)
  m.solid('thatch', [[-104, -94, 74], [26, -94, 100], [26, 94, 100], [-104, 94, 74]], [[-104, -94, 84], [26, -94, 110], [26, 94, 110], [-104, 94, 84]]).box('plank', [-90, -80, 4], [-82, 80, 78])
  m.box('stone', [-72, -66, 5], [-22, -14, 44]).box('fire', [-24, -54, 14], [-20, -26, 36]).tube('stone', [[[-50, -40, 44], 20], [[-50, -40, 146], 13]], 8).halo('glow', [-12, -40, 28], 80)
  m.tube('log', [[[38, -10, 4], 18], [[38, -10, 26], 17]], 9).box('iron', [24, -20, 26], [52, 0, 36]).tube('iron', [[[38, 0, 32], 6], [[38, 18, 34], 0]], 6)
  m.box('plank', [-66, 22, 5], [-16, 70, 32]); for (const [i, y] of [30, 40, 50, 60].entries()) m.tube('steel', [[[-60, y, 34], 2.5], [[-18 + i * 3, y, 38], 2.5], [[-6 + i * 3, y, 39], 0]], 5)
  crate(m, 70, 62, 5, 18); crate(m, 72, 60, 37, 13); barrel(m, 40, 84, 5, 1.1); barrel(m, 82, -64, 5); at(m, [74, -98, 0], 0, () => oak(m, 0.62)); flag(m, [20, 84, 0], 144)
})

make('altar', (m) => { // the oak they were to hang from, with the ropes cut
  ground(m, 130, 14); around(m, 9, 104, (i) => m.solid('rock', [[-9, -15, 0], [9, -15, 0], [9, 15, 0], [-9, 15, 0]], [[-6, -10, 40 + i % 3 * 12], [6, -10, 44 + i % 3 * 12], [6, 10, 40 + i % 3 * 12], [-6, 10, 38 + i % 3 * 12]]), TAU / 18)
  at(m, [-22, 0, 4], 0.3, () => oak(m, 1.28, 'autumn'))
  for (const [x, y, z, low] of [[34, 48, 176, 118], [48, -20, 182, 132], [10, -62, 172, 126]]) m.tube('leather', [[[x, y, z], 2.2], [[x + 2, y, low], 2.2], [[x + 5, y + 2, low - 5], 3.5]], 5)
  m.tube('stone', [[[58, 0, 5], 34], [[58, 0, 20], 30]], 9).tube('team', [[[58, 0, 20], 26], [[58, 0, 23], 25]], 9); m.tube('steel', [[[58, 0, 22], 0], [[58, 0, 34], 4], [[58, 0, 78], 4]], 5).box('gold', [55, -14, 76], [61, 14, 81]).tube('leather', [[[58, 0, 80], 3], [[58, 0, 96], 3]], 6).ball('gold', [58, 0, 99], [5, 5, 5], 7, 5)
  sides((s) => { lantern(m, 86, s * 34, 12); m.ball('gold', [70, s * 26, 7], [12, 10, 5], 7, 4) }); m.halo('glow', [58, 0, 60], 110)
})

make('farm', (m) => { // a hideout: a door in a mossy bank
  m.tube('moss', [[[0, 0, 0], 66], [[0, 0, 6], 60]], 12).ball('moss', [-10, 0, 2], [50, 52, 50], 11, 7)
  m.box('beam', [28, -20, 4], [44, -13, 42]).box('beam', [28, 13, 4], [44, 20, 42]).box('beam', [26, -25, 40], [47, 25, 48]).box('dark', [28, -13, 4], [41, 13, 41]); lantern(m, 48, 0, 26)
  at(m, [-24, 14, 34], 0, () => oak(m, 0.42)); m.tube('stone', [[[-6, -26, 32], 8], [[-6, -26, 66], 7]], 7); barrel(m, 44, 38, 3, 0.75); crate(m, 42, -40, 3, 10)
  m.solid('team', [[27, -30, 50], [50, -30, 46], [50, 30, 46], [27, 30, 50]], [[27, -30, 54], [50, -30, 49], [50, 30, 49], [27, 30, 54]])
})

make('lodge', (m) => { // a small chapel in the woods. The friar asks no questions
  ground(m, 124)
  m.box('stone', [-70, -44, 5], [46, 44, 72]); m.solid('moss', [[-80, -56, 72], [56, -56, 72], [56, 56, 72], [-80, 56, 72]], [[-76, -3, 134], [50, -3, 134], [50, 3, 134], [-76, 3, 134]])
  door(m, 46, 0, 16, 46); m.tube('fire', [[[46, 0, 86], 13], [[52, 0, 86], 12]], 10); sides((s) => { for (const x of [-46, -10, 24]) { m.box('fire', [x - 7, s * 44 - 2, 28], [x + 7, s * 44 + 2, 56]); m.box('stone', [x + 13, s * 48 - 6, 4], [x + 21, s * 48 + 6, 52]) } })
  m.box('stone', [-14, -17, 118], [18, 17, 156]).box('dark', [-7, -18, 130], [11, 18, 150]).ball('gold', [2, 0, 138], [8, 8, 9], 8, 6); m.solid('thatch', [[-22, -25, 156], [26, -25, 156], [26, 25, 156], [-22, 25, 156]], [[2, 0, 206]])
  m.box('gold', [0, -2, 200], [4, 2, 232]).box('gold', [0, -10, 216], [4, 10, 221])
  at(m, [-60, 84, 0], 0, () => oak(m, 0.78)); for (const [x, y] of [[74, -58], [92, -34], [66, -88]]) m.solid('rock', [[x - 4, y - 9, 4], [x + 4, y - 9, 4], [x + 4, y + 9, 4], [x - 4, y + 9, 4]], [[x - 3, y - 7, 28], [x + 3, y - 7, 28], [x + 3, y + 7, 28], [x - 3, y + 7, 28]])
  at(m, [82, 52, 5], 0.3, () => chest(m, 0.8)); flag(m, [64, 84, 0], 122)
})

make('elite', (m) => { // a toll gate over the king's road, with stables behind it
  ground(m, 144)
  sides((s) => at(m, [30, s * 84, 0], 0, () => { m.box('stone', [-32, -32, 4], [32, 32, 66]).box('plank', [-28, -28, 66], [28, 28, 128]); for (const x of [-28, 28]) for (const y of [-28, 28]) m.tube('log', [[[x, y, 64], 6], [[x, y, 132], 6]], 6); roof(m, 'thatch', [-42, 42], [-40, 40], 130, 50); m.box('fire', [28, -8, 88], [31, 8, 108]) }))
  m.box('beam', [20, -56, 112], [40, 56, 126]); for (const y of [-38, -19, 0, 19, 38]) m.tube('log', [[[30, y, 112], 5], [[30, y, 58], 5], [[30, y, 46], 0]], 6)
  m.solid('team', [[42, -34, 84], [44, -34, 84], [44, 34, 84], [42, 34, 84]], [[42, -34, 122], [44, -34, 122], [44, 34, 122], [42, 34, 122]])
  hut(m, [-104, -44], [-84, 84], 5, 56, 46, 'moss'); for (const y of [-52, 0, 52]) m.box('dark', [-46, y - 17, 6], [-40, y + 17, 50])
  at(m, [96, -30, 5], 0.2, () => chest(m, 1.1)); m.tube('log', [[[82, 26, 0], 5], [[82, 26, 40], 5]], 6).tube('team', [[[82, 20, 38], 3.5], [[82, 118, 42], 3.5]], 6)
  barrel(m, 84, -84, 4); at(m, [-104, -106, 0], 0, () => oak(m, 0.72, 'autumn')); flag(m, [30, 84, 172], 74); flag(m, [30, -84, 172], 74)
})

make('shop', (m) => { // a covered wagon. Everything on it fell off another one
  ground(m, 100)
  m.box('plank', [-34, -62, 24], [34, 62, 46]); for (const y of [-44, 44]) for (const x of [-40, 40]) m.tube('beam', [[[x - 4, y, 24], 24], [[x + 4, y, 24], 24]], 12).tube('iron', [[[x - 6, y, 24], 6], [[x + 6, y, 24], 6]], 8)
  m.tube('team', [[[0, -66, 58], 38], [[0, 0, 62], 42], [[0, 66, 58], 38]], 12); for (const y of [-64, 0, 64]) m.tube('log', Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [[Math.cos(a) * 45, y, 58 + Math.sin(a) * 45], 2.5] }), 5)
  m.box('plank', [54, -52, 5], [78, 52, 32]).box('hide', [50, -56, 32], [82, 56, 36])
  m.tube('gold', [[[66, -36, 36], 7], [[66, -36, 42], 2], [[66, -36, 50], 8]], 8).crystal('fire', [66, -14, 36], 5, 20).ball('gold', [66, 10, 38], [11, 12, 7], 8, 5).tube('steel', [[[66, 28, 39], 2.5], [[66, 52, 39], 0]], 5)
  crate(m, 40, 88, 4, 13); barrel(m, 62, -84, 4, 0.9); lantern(m, 48, -58, 72); at(m, [-66, -58, 0], 0, () => oak(m, 0.6))
})

module.exports = { files, TEXTURES, fileOf, NAMES: ['hall1', 'hall2', 'hall3', 'barracks', 'forge', 'altar', 'farm', 'lodge', 'elite', 'shop'] }
