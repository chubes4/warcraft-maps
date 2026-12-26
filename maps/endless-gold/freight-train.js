// The freight train of Bobby's Terrapin Station Suite (Chubes): a steam locomotive with its tender, a boxcar with a terrapin on
// each side, and a piece of track. The script puts them in a row. x is the front, as for everything the script turns.
// Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, shade } = require('../../scripts/models/textures')
const { wood, plain, halo } = surfaces
const files = {}, TEXTURES = {}, FILE = {}
const LOOKS = {
  iron: { t: plain([34, 34, 40], [62, 62, 70], 0.5, 801) }, black: { t: plain([16, 16, 18], [34, 34, 36], 0.4, 802) }, steel: { t: plain([120, 124, 134], [190, 194, 204], 0.5, 803) },
  red: { t: plain([150, 28, 24], [196, 52, 40], 0.5, 804) }, brass: { t: plain([206, 156, 48], [252, 214, 110], 0.5, 805) }, coal: { t: texture(64, (x, y) => shade([44, 44, 48], 0.4 + rough(x, y, 64, 806) * 1.4)) },
  board: { t: texture(64, (x, y) => shade([142, 58, 36], (x % 8 === 0 ? 0.6 : 1) * (0.7 + rough(x, y, 64, 807) * 0.55))) }, tie: { t: wood([96, 68, 44], 808, 4) },
  shell: { t: plain([62, 140, 58], [120, 196, 84], 0.5, 809) }, skin: { t: plain([164, 204, 96], [206, 232, 140], 0.5, 810) }, lamp: { t: plain([255, 236, 170], [255, 252, 224], 0.4, 811), unlit: true }, beam: { t: halo([255, 226, 140]), glow: true },
}
const path = (name) => `war3mapImported\\eg-train-${name}.blp`
for (const [look, { t }] of Object.entries(LOOKS)) { files[path(look)] = t.blp; TEXTURES[path(look)] = t }
const puff = halo([210, 210, 210]); files[path('steam')] = puff.blp; TEXTURES[path('steam')] = puff
function build(name, looks, make) {
  const m = new Model('Eg' + name)
  for (const look of looks) { const { unlit, glow } = LOOKS[look]; m.material(look, { texture: path(look), tile: 64, unlit, ...(glow ? { filter: 'glow', twoSided: true } : {}) }) }
  make(m)
  FILE[name] = `war3mapImported\\eg-${name.toLowerCase()}.mdx`
  files[FILE[name]] = m.save({ click: [[-120, -40, 0], [120, 40, 110]] })
}
// A pair of wheels on one axle, turning forward.
const wheels = (m, x, r, spokes) => m.joint([x, 0, r + 6], { loop: 600, turns: [0, 1, 2, 3, 4].map((i) => [i * 150, [0, 1, 0], i * 90]) }, () => {
  m.tube('black', [[[x, -26, r + 6], 3], [[x, 26, r + 6], 3]], 6)
  for (const k of [-1, 1]) {
    m.tube('iron', [[[x, k * 23, r + 6], r], [[x, k * 29, r + 6], r]], 14)
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI; m.tube('red', [[[x - Math.cos(a) * r * 0.85, k * 30, r + 6 - Math.sin(a) * r * 0.85], 1.8], [[x + Math.cos(a) * r * 0.85, k * 30, r + 6 + Math.sin(a) * r * 0.85], 1.8]], 4) }
  }
})

build('Locomotive', ['iron', 'black', 'steel', 'red', 'brass', 'coal', 'lamp', 'beam'], (m) => {
  m.box('black', [-122, -20, 22], [104, 20, 34])
  m.tube('iron', [[[-30, 0, 62], 27], [[84, 0, 62], 27]], 16).tube('black', [[[84, 0, 62], 28.5], [[100, 0, 62], 28.5], [[104, 0, 62], 22]], 16) // the boiler
  for (const x of [-10, 20, 50]) m.tube('brass', [[[x, 0, 62], 28], [[x + 3, 0, 62], 28]], 16)
  m.tube('black', [[[80, 0, 86], 9], [[80, 0, 108], 9], [[80, 0, 122], 16], [[80, 0, 126], 16]], 12) // the smokestack
  m.ball('brass', [46, 0, 90], [11, 11, 13], 10, 6).ball('brass', [14, 0, 90], [10, 10, 11], 10, 6)
  m.box('red', [-66, -30, 34], [-28, 30, 100]).box('black', [-60, -31, 68], [-36, 31, 92]).box('black', [-74, -35, 100], [-22, 35, 106]) // the cab
  m.tube('brass', [[[102, 0, 90], 10], [[110, 0, 90], 10]], 12).tube('lamp', [[[109, 0, 90], 8.5], [[111.5, 0, 90], 8.5]], 12).halo('beam', [116, 0, 90], 44, 44)
  m.tube('brass', [[[103, 0, 62], 9], [[106, 0, 62], 7]], 12)
  m.box('red', [98, -28, 24], [108, 28, 36])
  for (let i = -4; i <= 4; i++) m.tube('steel', [[[108, i * 6, 32], 2.2], [[134 - Math.abs(i) * 5, i * 6.5, 5], 2.2]], 5) // the cowcatcher
  for (const x of [-12, 26, 64]) wheels(m, x, 17, 4)
  for (const x of [-46, 92]) wheels(m, x, 10, 3)
  for (const k of [-1, 1]) m.box('steel', [-14, k * 33 - 1.5, 19], [66, k * 33 + 1.5, 24]).box('iron', [66, k * 30 - 7, 16], [92, k * 30 + 7, 32]) // rods and cylinders
  m.box('iron', [-124, -28, 28], [-76, 28, 74]).box('coal', [-120, -24, 74], [-80, 24, 84], [0.7, 0.6]) // the tender
  for (const x of [-112, -88]) wheels(m, x, 10, 3)
  m.smoke(path('steam'), [80, 0, 128], { width: 8, speed: 130, life: 1.6, rate: 34, sizes: [16, 38, 64], colors: [[0.35, 0.35, 0.38], [0.6, 0.6, 0.62], [0.8, 0.8, 0.8]], alphas: [200, 130, 0], spread: 14 })
})

build('Boxcar', ['iron', 'black', 'steel', 'red', 'board', 'shell', 'skin'], (m) => {
  m.box('black', [-116, -24, 24], [116, 24, 32]).box('board', [-112, -31, 32], [112, 31, 98]).box('iron', [-115, -34, 98], [115, 34, 103], [1, 0.8]).box('steel', [-112, -6, 103], [112, 6, 105])
  for (const x of [-124, 116]) m.box('iron', [x, -4, 25], [x + 8, 4, 31]) // couplings
  for (const k of [-1, 1]) {
    for (let x = -110; x <= 110; x += 22) if (Math.abs(x) > 34) m.box('iron', [x - 1.5, k * 32 - 1.5, 32], [x + 1.5, k * 32 + 1.5, 98])
    m.box('iron', [-32, k * 32 - 1.5, 34], [32, k * 32 + 1.5, 96]) // the door
    m.ball('shell', [0, k * 33, 64], [19, 4, 15], 12, 6).ball('skin', [24, k * 33, 69], [7, 4, 6], 8, 5) // the terrapin
    for (const [x, z] of [[-13, 50], [13, 50], [-15, 79], [13, 80]]) m.ball('skin', [x, k * 33, z], [5, 3, 5], 7, 4)
  }
  for (const x of [-92, -68, 68, 92]) wheels(m, x, 11, 3)
})

build('Track', ['tie', 'steel'], (m) => {
  for (let x = -112; x < 120; x += 32) m.box('tie', [x - 7, -42, 0], [x + 7, 42, 3])
  for (const k of [-1, 1]) m.box('steel', [-128, k * 26 - 2, 3], [128, k * 26 + 2, 7])
})
module.exports = { FILE, files, TEXTURES }
