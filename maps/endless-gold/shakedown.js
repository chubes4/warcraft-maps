// Shakedown Street (Chubes): the lot that comes and goes with Furthur. The shop is a tie-dye tent with a nitrous tank and balloons;
// a shirt stand, a griddle and a blanket of glass are only for looks. x is the front, y is to the right seen from there.
// Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, mix, shade } = require('../../scripts/models/textures')
const { wood, plain, halo } = surfaces
const files = {}, TEXTURES = {}
const path = (name) => `war3mapImported\\eg-lot-${name.toLowerCase()}`
const DYES = [[232, 36, 60], [255, 132, 24], [255, 224, 40], [60, 196, 70], [36, 130, 236], [130, 56, 206]]
const dye = texture(128, (x, y) => {
  const dx = x - 64, dy = y - 64, t = ((((Math.atan2(dy, dx) / (2 * Math.PI)) * 2 + Math.hypot(dx, dy) / 40 + rough(x, y, 128, 601) * 0.2) % 1 + 1) % 1) * 6, i = Math.floor(t)
  return shade(mix(DYES[i], DYES[(i + 1) % 6], Math.max(0, (t - i - 0.5) * 2)), 0.85 + rough(x, y, 128, 602) * 0.25)
})
const LOOKS = {
  dye: { t: dye, tile: 128 }, wood: { t: wood([132, 92, 54], 603, 4) }, steel: { t: plain([150, 156, 166], [226, 232, 240], 0.5, 604) }, black: { t: plain([20, 18, 22], [36, 32, 38], 0.4, 605) },
  white: { t: plain([250, 248, 240], [255, 255, 255], 0.4, 606), unlit: true }, red: { t: plain([226, 40, 50], [255, 90, 90], 0.4, 607) }, blue: { t: plain([40, 110, 230], [90, 160, 255], 0.4, 608) },
  gold: { t: plain([244, 196, 40], [255, 232, 110], 0.4, 609) }, green: { t: plain([50, 180, 80], [110, 226, 120], 0.4, 610) }, pink: { t: plain([240, 90, 170], [255, 150, 210], 0.4, 611) },
  toast: { t: plain([196, 128, 54], [236, 176, 90], 0.5, 612) }, rug: { t: texture(64, (x, y) => shade([[150, 34, 44], [226, 170, 70], [40, 60, 120], [226, 170, 70]][((x >> 3) + (y >> 3)) % 4], 0.8 + rough(x, y, 64, 613) * 0.4)) },
  glow: { t: halo([255, 190, 80]), glow: true },
}
for (const [look, { t }] of Object.entries(LOOKS)) { files[path(look) + '.blp'] = t.blp; TEXTURES[path(look) + '.blp'] = t }
const puff = halo([200, 200, 200]); files[path('puff') + '.blp'] = puff.blp; TEXTURES[path('puff') + '.blp'] = puff
function make(name, looks, reach, build) {
  const m = new Model('Eg' + name)
  for (const look of looks) { const { tile = 64, unlit, glow } = LOOKS[look]; m.material(look, { texture: path(look) + '.blp', tile, unlit, ...(glow ? { filter: 'glow', twoSided: true, pulse: [0.5, 0.85] } : {}) }) }
  build(m)
  const file = `war3mapImported\\eg-${name.toLowerCase()}.mdx`
  files[file] = m.save({ click: [[-reach, -reach, 0], [reach, reach, 150]], reach: 60 })
  return file
}
// A pop-up tent: four poles and a roof with a point.
const tent = (m, roof, w, high, peak) => {
  for (const x of [-w, w]) for (const y of [-w, w]) m.tube('steel', [[[x, y, 0], 2.4], [[x, y, high], 2.4]], 6)
  const square = (r, z) => [[-r, -r, z], [r, -r, z], [r, r, z], [-r, r, z]]
  m.solid(roof, square(w + 7, high - 13), square(w + 7, high)).solid(roof, square(w + 7, high), [[0, 0, peak]])
}
const COLORS = ['red', 'blue', 'gold', 'green', 'pink']
const S = { S: [[0.8, 0.9, 0.5, 1, 0.1, 0.9, 0.1, 0.6, 0.7, 0.42, 0.8, 0.15, 0.5, 0, 0, 0.1]], H: [[0, 0, 0, 1], [0.8, 0, 0.8, 1], [0, 0.5, 0.8, 0.5]], A: [[0, 0, 0.4, 1, 0.8, 0], [0.15, 0.36, 0.65, 0.36]], K: [[0, 0, 0, 1], [0.8, 1, 0, 0.45, 0.8, 0]],
  E: [[0.8, 1, 0, 1, 0, 0, 0.8, 0], [0, 0.5, 0.6, 0.5]], D: [[0, 0, 0, 1, 0.5, 1, 0.8, 0.7, 0.8, 0.3, 0.5, 0, 0, 0]], O: [[0.25, 0, 0, 0.25, 0, 0.75, 0.25, 1, 0.55, 1, 0.8, 0.75, 0.8, 0.25, 0.55, 0, 0.25, 0]], W: [[0, 1, 0.2, 0, 0.4, 0.7, 0.6, 0, 0.8, 1]],
  N: [[0, 0, 0, 1, 0.8, 0, 0.8, 1]], T: [[0, 1, 0.8, 1], [0.4, 1, 0.4, 0]], R: [[0, 0, 0, 1, 0.6, 1, 0.8, 0.78, 0.6, 0.52, 0, 0.5], [0.35, 0.5, 0.8, 0]] }
const write = (m, text, size, x, z) => [...text].forEach((c, i) => { for (const s of S[c] || []) for (let k = 0; k + 3 < s.length; k += 2) { const at = (a, b) => [x, (i - text.length / 2) * size * 1.15 + a * size, z + b * size]; m.tube('white', [[at(s[k], s[k + 1]), 1.3], [at(s[k + 2], s[k + 3]), 1.3]], 4) } })

const FILE = make('shakedown', ['dye', 'wood', 'steel', 'black', 'white', ...COLORS, 'glow'], 90, (m) => {
  tent(m, 'dye', 74, 112, 164)
  m.box('black', [82, -80, 100], [86, 80, 136]); write(m, 'SHAKEDOWN', 12, 88, 120); write(m, 'STREET', 12, 88, 104)
  m.box('wood', [44, -66, 34], [72, 30, 39]); for (const y of [-62, 24]) for (const x of [47, 66]) m.box('wood', [x, y, 0], [x + 3, y + 3, 34])
  for (let i = 0; i < 8; i++) m.tube(COLORS[i % 5], [[[52 + (i % 2) * 11, -58 + i * 11, 39], 3.6], [[52 + (i % 2) * 11, -58 + i * 11, 47], 3.6], [[52 + (i % 2) * 11, -58 + i * 11, 53], 1.4]], 7)
  // The tank, with a balloon on the valve, and the bunch that sways above it.
  m.tube('steel', [[[62, 54, 0], 13], [[62, 54, 58], 13], [[62, 54, 68], 6], [[62, 54, 76], 4]], 14).tube('blue', [[[62, 54, 36], 13.6], [[62, 54, 48], 13.6]], 14).tube('black', [[[62, 54, 74], 2], [[74, 54, 78], 2]], 6).ball('pink', [84, 54, 82], [11, 10, 10], 10, 7)
  m.joint([70, 70, 60], { loop: 4000, turns: [[0, [1, 0, 0], -5], [2000, [1, 0, 0], 6], [4000, [1, 0, 0], -5]] }, () => {
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 5 + i * 3, p = [78 + Math.cos(a) * r * 0.8, 92 + Math.sin(a) * r, 176 - i * 5]; m.tube('white', [[[70, 70, 60], 0.5], [[p[0], p[1], p[2] - 13], 0.5]], 3).ball(COLORS[i % 5], p, [11, 11, 13.5], 10, 7) }
  })
  m.halo('glow', [50, 0, 84], 60, 50)
})
const SHIRTS = make('lotshirts', ['dye', 'steel', 'wood', ...COLORS], 60, (m) => {
  tent(m, 'gold', 46, 92, 124)
  m.tube('steel', [[[50, -46, 78], 1.2], [[50, 46, 78], 1.2]], 5)
  for (const y of [-30, 0, 30]) m.box('dye', [49, y - 9, 44], [52, y + 9, 76]).box('dye', [49, y - 15, 65], [52, y + 15, 76])
  m.box('wood', [-20, -40, 24], [10, 40, 28]); for (let i = 0; i < 4; i++) m.box(COLORS[i], [-16, -36 + i * 19, 28], [6, -22 + i * 19, 36])
})
const GRIDDLE = make('lotgriddle', ['steel', 'black', 'toast', 'gold', 'red', 'white'], 50, (m) => {
  m.box('steel', [-16, -36, 30], [18, 36, 38]).box('black', [-13, -33, 38], [15, 33, 40]); for (const x of [-14, 13]) for (const y of [-34, 31]) m.box('steel', [x, y, 0], [x + 3, y + 3, 30])
  for (let i = 0; i < 6; i++) { const x = i % 2 ? 7 : -6, y = -24 + Math.floor(i / 2) * 22; m.box('toast', [x - 5, y - 6, 40], [x + 5, y + 6, 42]).box('gold', [x - 6, y - 7, 42], [x + 6, y + 7, 43]).box('red', [x - 6, y - 3, 43], [x + 6, y + 3, 44]).box('toast', [x - 5, y - 6, 44], [x + 5, y + 6, 46.5]) }
  m.box('red', [-8, 46, 0], [18, 80, 20]).box('white', [-9, 45, 20], [19, 81, 26]) // the cooler
  m.smoke(path('puff') + '.blp', [0, 0, 46], { width: 24, speed: 30, life: 2.4, rate: 6, sizes: [8, 18, 30], color: [0.8, 0.8, 0.8], alpha: 80 })
})
const GLASS = make('lotglass', ['rug', 'glow', 'wood', 'white', ...COLORS], 55, (m) => {
  m.box('rug', [-34, -48, 0], [34, 48, 2])
  for (let i = 0; i < 12; i++) { const x = -22 + (i % 3) * 20, y = -38 + Math.floor(i / 3) * 21, look = COLORS[i % 5]; m.ball(look, [x, y, 7], [5.5, 5.5, 5.5], 8, 5).tube(look, [[[x, y, 9], 2.4], [[x + 5, y, 19], 2]], 6) }
  m.tube('wood', [[[-24, 40, 2], 9], [[-24, 40, 24], 11]], 10).tube('white', [[[-24, 40, 24], 11.4], [[-24, 40, 26], 11.4]], 10).halo('glow', [0, 0, 16], 50, 26)
})
// The disco ball of Donna Jean's Dancin' in the Streets: it turns above a ring of lights.
make('disco', ['steel', 'white', 'glow', ...COLORS], 60, (m) => {
  m.joint([0, 0, 190], { loop: 3000, turns: [[0, [0, 0, 1], 0], [1000, [0, 0, 1], 120], [2000, [0, 0, 1], 240], [3000, [0, 0, 1], 360]] }, () => {
    m.ball('steel', [0, 0, 190], [30, 30, 30], 14, 10)
    for (let i = 0; i < 40; i++) { const z = 1 - (i + 0.5) / 20, a = i * 2.4, r = Math.sqrt(1 - z * z) * 30; m.ball(i % 3 ? COLORS[i % 5] : 'white', [Math.cos(a) * r, Math.sin(a) * r, 190 + z * 30], [4, 4, 4], 5, 3) }
    for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; m.ball(COLORS[i % 5], [Math.cos(a) * 280, Math.sin(a) * 280, 6], [16, 16, 4], 8, 3) }
  })
  m.halo('glow', [0, 0, 190], 130)
})
module.exports = { FILE, SHIRTS, GRIDDLE, GLASS, files, TEXTURES }
