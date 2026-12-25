// The Spring Lounge, an old New York dive bar (Matt), after his photo of the real one: a brick corner house with four floors over the bar,
// tan corner stones, arched windows, a black cornice, black awnings with the name in gold on both streets, and zigzag fire escapes.
// The shark over the awning is the bar's mascot. The water tank, the hydrant, the barrel and the trash are extra.
// Built by scripts/models/kit.js: x is the front, which faces south in the game, and y is to the right seen from there.
// Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, noise, shade } = require('../../scripts/models/textures')
const { wood, plain, halo, blocks } = surfaces
const FILE = 'war3mapImported\\eg-spring.mdx', files = {}, TEXTURES = {}

// Old red brick with soot.
const brick = texture(128, (x, y) => {
  const row = Math.floor(y / 8), bx = (x + (row % 2) * 8) % 16, soot = noise(x, y, 128, 4, 402) < 0.75 ? 0.75 : 1
  if (y % 8 < 1 || bx < 1) return shade([128, 104, 92], soot)
  return shade([158, 66, 48], soot * (0.72 + rough(x, y, 128, 401) * 0.4 + ((row * 7 + Math.floor((x + (row % 2) * 8) / 16) * 5) % 6) * 0.04))
})
const LOOKS = {
  brick: { t: brick, tile: 80 }, stone: { t: plain([186, 170, 146], [150, 136, 116], 0.5, 403) }, walk: { t: blocks([132, 132, 134], [104, 104, 108], 0.4, 404) }, tar: { t: plain([54, 52, 54], [74, 70, 70], 0.5, 405) },
  trim: { t: plain([34, 38, 42], [56, 62, 66], 0.4, 406) }, tan: { t: plain([204, 164, 104], [170, 132, 82], 0.5, 421) }, cloth: { t: plain([26, 28, 32], [44, 46, 52], 0.3, 422) }, gold: { t: plain([236, 190, 92], [255, 222, 140], 0.4, 423), unlit: true },
  maroon: { t: plain([98, 28, 30], [130, 44, 42], 0.4, 424) }, yellow: { t: plain([214, 164, 30], [240, 196, 60], 0.4, 425) }, leaf: { t: plain([60, 220, 110], [120, 250, 160], 0.4, 426), unlit: true },
  iron: { t: plain([30, 30, 34], [54, 52, 54], 0.4, 407) }, dark: { t: plain([20, 18, 20], [38, 32, 30], 0.3, 408) }, plank: { t: wood([112, 78, 48], 409, 5) },
  lit: { t: plain([255, 176, 74], [255, 214, 122], 0.5, 410), unlit: true }, night: { t: plain([44, 54, 72], [70, 84, 104], 0.5, 411) }, red: { t: plain([255, 48, 40], [255, 110, 84], 0.4, 412), unlit: true },
  amber: { t: plain([255, 180, 40], [255, 214, 90], 0.4, 413), unlit: true }, foam: { t: plain([255, 250, 230], [255, 255, 255], 0.5, 414), unlit: true },
  shark: { t: plain([92, 112, 130], [126, 146, 162], 0.5, 416) }, belly: { t: plain([222, 226, 226], [246, 246, 244], 0.4, 417) }, hydrant: { t: plain([196, 34, 28], [226, 66, 48], 0.4, 418) }, tin: { t: plain([146, 148, 152], [186, 188, 192], 0.5, 419) },
  bag: { t: plain([26, 26, 30], [60, 60, 68], 0.4, 420) }, glowRed: { t: halo([255, 50, 40]), glow: true, pulse: [0.5, 0.9] }, glowWarm: { t: halo([255, 160, 60]), glow: true, pulse: [0.6, 0.85] },
}
const path = (name) => `war3mapImported\\eg-spring-${name.toLowerCase()}.blp`
const m = new Model('EgSpringLounge')
for (const [look, { t, unlit, glow, pulse, tile = 64 }] of Object.entries(LOOKS)) {
  files[path(look)] = t.blp; TEXTURES[path(look)] = t
  m.material(look, { texture: path(look), tile, unlit, ...(glow ? { filter: 'glow', twoSided: true, pulse } : {}) })
}

// The house stands turned a little, so that both streets show from the game's camera.
const TURN = 35 * Math.PI / 180
m.move = ([x, y, z]) => [x * Math.cos(TURN) - y * Math.sin(TURN), x * Math.sin(TURN) + y * Math.cos(TURN), z]

const LEFT = -112, RIGHT = 112, BACK = -120, FRONT = 20, STORE = 90, FLOOR = 44, TOP = STORE + 4 * FLOOR
m.box('walk', [BACK - 12, LEFT - 62, 0], [118, RIGHT + 44, 5])
m.box('brick', [BACK, LEFT, 0], [FRONT, RIGHT, TOP])
m.box('tar', [BACK + 6, LEFT + 6, TOP], [FRONT - 6, RIGHT - 6, TOP + 2])
for (const [a, b] of [[[BACK, LEFT], [BACK + 8, RIGHT]], [[BACK, RIGHT - 8], [FRONT, RIGHT]]]) m.box('brick', [...a, TOP], [...b, TOP + 14])

// Both streets are built the same way: d is out of the wall, u is to the right seen from the street, 0 in the middle of the wall.
const street = (make) => ([[([d, u, z]) => [FRONT + d, u, z], 112, true], [([d, u, z]) => [(BACK + FRONT) / 2 + u, LEFT - d, z], 70, false]]).forEach(([move, half, front]) => m.place(move, () => make(half, front)))
const slab = (look, points, d0, d1) => m.solid(look, points.map(([u, z]) => [d0, u, z]), points.map(([u, z]) => [d1, u, z]))
const arc = (u, z, w, rise) => [-1, -0.5, 0, 0.5, 1].map((k) => [u + k * w, z + rise * (1 - k * k)])
const pane = (u, z, look) => {
  const shape = (w, low, high) => [[u + w, low], ...arc(u, high, w, 4).reverse(), [u - w, low]]
  slab('trim', shape(11, z, z + 27), -1, 2)
  slab(look, shape(8.8, z + 2, z + 25), 1, 3)
  m.box('trim', [2, u - 9, z + 13.5], [4, u + 9, z + 15.5]).box('tan', [-1, u - 13, z - 4], [5, u + 13, z])
  const low = arc(u, z + 27, 11.5, 4), high = arc(u, z + 32, 14, 5)
  for (let i = 0; i < 4; i++) slab('tan', [low[i], low[i + 1], high[i + 1], high[i]], -1, 5)
}
const LIT = ['0010', '1000', '0001', '0100']

// A fire escape: a landing with rails on every floor, and stairs that all climb the same way.
const escape = (from, to) => {
  for (let floor = 0; floor < 4; floor++) {
    const z = STORE + 7 + floor * FLOOR, out = 22
    for (let d = 3; d < out; d += 6) m.box('iron', [d, from, z], [d + 3.6, to, z + 2])
    for (const h of [9, 18]) { m.tube('iron', [[[out, from, z + h], 1.1], [[out, to, z + h], 1.1]], 4); for (const u of [from, to]) m.tube('iron', [[[0, u, z + h], 1.1], [[out, u, z + h], 1.1]], 4) }
    const posts = Math.round((to - from) / 9)
    for (let i = 0; i <= posts; i++) { const u = from + (to - from) * i / posts; m.tube('iron', [[[out, u, z], 0.9], [[out, u, z + 18], 0.9]], 4) }
    if (floor === 3) continue
    const at = (k) => [from + 10 + (to - from - 20) * k, z + 2 + FLOOR * k]
    for (const d of [9, 19]) m.tube('iron', [[[d, ...at(0)], 1.5], [[d, ...at(1)], 1.5]], 4)
    for (let i = 1; i < 8; i++) { const [u, h] = at(i / 8); m.box('iron', [9, u - 2.5, h], [19, u + 2.5, h + 1.4]) }
  }
}

const GLYPHS = {
  S: [[[0, 0.25], [0.5, 0], [1, 0.4], [0.9, 0.85], [0.1, 1.2], [0, 1.65], [0.5, 2], [1, 1.75]]], P: [[[0, 0], [0, 2], [0.85, 1.85], [0.95, 1.3], [0, 1]]], R: [[[0, 0], [0, 2], [0.85, 1.85], [0.95, 1.3], [0, 1]], [[0.35, 1], [1, 0]]],
  I: [[[0.2, 0], [0.2, 2]]], N: [[[0, 0], [0, 2], [1, 0], [1, 2]]], G: [[[1, 1.7], [0.5, 2], [0, 1.5], [0, 0.5], [0.5, 0], [1, 0.3], [1, 0.95], [0.6, 0.95]]], L: [[[0, 2], [0, 0], [0.9, 0]]],
  O: [[[0.5, 0], [0, 0.5], [0, 1.5], [0.5, 2], [1, 1.5], [1, 0.5], [0.5, 0]]], U: [[[0, 2], [0, 0.5], [0.5, 0], [1, 0.5], [1, 2]]], E: [[[1, 0], [0, 0], [0, 2], [1, 2]], [[0, 1], [0.8, 1]]], T: [[[0, 2], [1, 2]], [[0.5, 2], [0.5, 0]]], H: [[[0, 0], [0, 2]], [[1, 0], [1, 2]], [[0, 1], [1, 1]]], ' ': [],
}
const step = (c) => ({ I: 0.4, ' ': 0.7 }[c] || 1) + 0.42
// Writes with tubes. at turns a place in the text (to the right, up) into a point.
const write = (look, text, size, thick, at) => {
  let u = -([...text].reduce((s, c) => s + step(c), -0.42) * size) / 2
  for (const c of text) { for (const s of GLYPHS[c]) m.tube(look, s.map(([a, b]) => [at(u + a * size, b * size), thick]), 5); u += step(c) * size }
}

// An awning: a quarter round of black cloth with a pale hem and a string of lights below it.
const OUT = 27, DROP = 26, bend = (k, more = 0) => [Math.sin(k * Math.PI / 2) * (OUT + more), STORE - DROP + Math.cos(k * Math.PI / 2) * (DROP + more)]
const awning = (from, to) => {
  const side = (u) => [[0, STORE - DROP - 5], ...[0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => bend(k)), [OUT, STORE - DROP - 5]].map(([d, z]) => [d, u, z])
  m.solid('cloth', side(from), side(to)).box('stone', [OUT - 0.5, from, STORE - DROP - 1], [OUT + 0.8, to, STORE - DROP + 0.4])
  for (let u = from + 6; u < to; u += 13) m.ball('amber', [OUT - 1, u, STORE - DROP - 8], [1.9, 1.9, 2.3], 5, 4)
}
// Along the curve of the awning, so that the letters lie on the cloth.
const onCloth = (middle, low) => (u, up) => { const [d, z] = bend(low - up / (OUT * Math.PI / 2), 1); return [d, middle + u, z] }

street((half, front) => {
  // The black cornice on brackets.
  m.box('trim', [-8, -half - 2, TOP - 6], [6, half + 2, TOP + 6]).box('trim', [-8, -half - (front ? 10 : 2), TOP + 6], [14, half + (front ? 4 : 10), TOP + 13]).box('trim', [-8, -half - (front ? 16 : 2), TOP + 13], [20, half + (front ? 4 : 16), TOP + 19])
  for (let u = -half + 6; u < half; u += 14) m.box('trim', [0, u - 2, TOP - 12], [10, u + 2, TOP + 6])
  const columns = front ? [-80, -28, 28, 80] : [-50, -16, 20, 48]
  for (let floor = 0; floor < 4; floor++) columns.forEach((u, i) => pane(u, STORE + 9 + floor * FLOOR, LIT[(floor + (front ? 0 : 2)) % 4][i] === '1' ? 'lit' : 'night'))
  if (front) escape(-46, 46); else escape(-66, 0)
  // The bar: black wood, wide windows, a dark red ledge over the awnings.
  m.box('trim', [-1, -half - 1, 0], [6, half + 1, STORE]).box('maroon', [-1, -half - 3, STORE], [9, half + 3, STORE + 4])
  for (const [u, w] of front ? [[-72, 30], [38, 20], [89, 16]] : [[-40, 24], [40, 20]]) {
    m.box('lit', [5, u - w, 18], [7, u + w, 58])
    for (let k = -1; k <= 1; k++) m.box('trim', [6, u + k * w * 0.5 - 1, 18], [8.5, u + k * w * 0.5 + 1, 58])
    m.halo('glowWarm', [30, u, 30], 28)
  }
  const door = front ? -16 : 4
  m.box('plank', [5, door - 14, 5], [8, door + 14, 58]).box('lit', [7, door - 8, 28], [9, door + 8, 52]).box('stone', [5, door - 18, 4], [20, door + 18, 8])
  if (front) { awning(-106, 62); awning(68, 112) } else awning(-70, 64)
  write('gold', front ? 'SPRING LOUNGE' : 'THE SPRING LOUNGE', front ? 9 : 5.4, front ? 1.7 : 1.2, onCloth(front ? -22 : -3, front ? 0.88 : 0.78))
})
// The red neon hangs on a dark board under the awning, where the game's camera sees it.
m.box('dark', [FRONT + 21, -104, 25], [FRONT + 23.5, -40, 53])
for (const [text, z] of [['SPRING', 41], ['LOUNGE', 28]]) write('red', text, 4.6, 1.1, (u, up) => [FRONT + 25, -72 + u, z + up])
m.halo('glowRed', [FRONT + 32, -72, 38], 26)

// The corner: tan stones, long and short by turns, and a dark red iron column below them.
for (let z = STORE + 5, i = 0; z < TOP - 12; z += 11, i++) { const long = i % 2 ? 9 : 14; m.box('tan', [FRONT - long, LEFT - 3, z], [FRONT + 3, LEFT + long, Math.min(z + 10, TOP - 6)]) }
m.tube('maroon', [[[FRONT + 5, LEFT - 5, 5], 7], [[FRONT + 5, LEFT - 5, 11], 5], [[FRONT + 5, LEFT - 5, STORE - 8], 5], [[FRONT + 5, LEFT - 5, STORE], 8]], 10)
// Air conditioners in two windows of the side street.
for (const [x, floor] of [[-30, 2], [-2, 1]]) m.box('tin', [x - 7, LEFT - 11, STORE + 10 + floor * FLOOR], [x + 7, LEFT, STORE + 20 + floor * FLOOR])

// The stuffed shark, the bar's mascot, hangs over the awning. Its nose points to the left.
m.place(([x, y, z]) => [x * 0.8 + FRONT + 24, y * 0.8 - 66, z * 0.8 + 108], () => {
  m.tube('shark', [[[0, -52, 2], 0], [[0, -40, 1], 7], [[0, -18, 0], 13], [[0, 6, 1], 13], [[0, 30, 3], 7.5], [[0, 48, 6], 3]], 9)
  m.tube('belly', [[[1.5, -42, -3], 3], [[2, -18, -5], 9.6], [[2, 6, -4], 9.6], [[1, 30, 0], 5]], 8)
  const fin = (points, thick) => m.solid('shark', points.map(([x, y, z]) => [x - thick, y, z]), points.map(([x, y, z]) => [x + thick, y, z]))
  fin([[0, -6, 11], [0, 12, 11], [0, 14, 29]], 1.6); fin([[0, 44, 5], [0, 52, 6], [0, 65, 27]], 1.4); fin([[0, 44, 6], [0, 60, -11], [0, 52, 7]], 1.4)
  m.solid('shark', [[8, -14, -3], [8, 0, -3], [27, 6, -12]], [[8, -14, -6], [8, 0, -6], [27, 6, -14]])
  m.ball('dark', [8.4, -34, 4], [1.8, 1.8, 1.8], 6, 4).tube('red', [[[9, -38, -3], 0.9], [[11.5, -29, -5], 0.9], [[12, -21, -3], 0.9]], 4)
  for (const y of [-34, -30, -26, -22]) m.tube('foam', [[[11, y, -3.5], 1.3], [[11.5, y, -7], 0]], 4)
  for (const y of [-20, 20]) m.tube('iron', [[[0, y, 8], 0.8], [[-22, y, 26], 0.8]], 4)
})

// On the roof: a water tank on legs and a chimney.
for (const [dx, dy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) m.tube('iron', [[[-68 + dx * 15, 46 + dy * 15, TOP], 2.2], [[-68 + dx * 12, 46 + dy * 12, TOP + 14], 2.2]], 4)
m.tube('plank', [[[-68, 46, TOP + 14], 21], [[-68, 46, TOP + 46], 19.5]], 12).tube('tar', [[[-68, 46, TOP + 46], 23], [[-68, 46, TOP + 60], 0]], 12)
for (const z of [19, 29, 39]) m.tube('iron', [[[-68, 46, TOP + z], 21.4], [[-68, 46, TOP + z + 2], 21.4]], 12)
m.box('brick', [-90, -70, TOP], [-66, -46, TOP + 30]).box('stone', [-93, -73, TOP + 30], [-63, -43, TOP + 35])

// The street light on the corner, with a traffic light on its arm and a one-way sign.
const PX = 98, PY = -150
m.tube('tin', [[[PX, PY, 5], 6], [[PX, PY, 16], 5], [[PX, PY, 18], 2.8], [[PX, PY, 150], 2.2], [[PX - 6, PY + 10, 164], 1.9], [[PX - 14, PY + 28, 170], 1.8]], 7).ball('lit', [PX - 16, PY + 32, 168], [5, 9, 3], 8, 4).halo('glowWarm', [PX - 16, PY + 32, 162], 36)
m.tube('tin', [[[PX, PY, 122], 1.8], [[PX - 58, PY, 128], 1.6]], 5).box('yellow', [PX - 58, PY - 6, 92], [PX - 46, PY + 6, 126])
;['red', 'amber', 'leaf'].forEach((look, i) => m.ball(look, [PX - 45, PY, 119 - i * 10.5], [2.5, 3.8, 3.8], 8, 5))
m.box('trim', [PX + 2, PY - 16, 96], [PX + 4, PY + 16, 106]).box('foam', [PX + 3.5, PY - 10, 100], [PX + 5, PY + 13, 102.4])
slab('foam', [[PY - 14, 101.2], [PY - 8, 97.6], [PY - 8, 104.8]], PX + 3.5, PX + 5)

// The sidewalk: a hydrant, trash cans and bags, and a barrel for the smokers.
m.tube('hydrant', [[[100, -70, 5], 7], [[100, -70, 8], 7], [[100, -70, 9], 5], [[100, -70, 25], 5], [[100, -70, 26], 6.4], [[100, -70, 29], 5], [[100, -70, 33], 1.5]], 8).tube('hydrant', [[[100, -79, 20], 2.8], [[100, -61, 20], 2.8]], 6).tube('tin', [[[100, -70, 19], 3.4], [[108, -70, 19], 3.4]], 6)
for (const [x, y] of [[46, 128], [68, 136]]) { m.tube('tin', [[[x, y, 5], 9], [[x, y, 32], 10.5]], 10).tube('tin', [[[x, y, 32], 11.5], [[x, y, 36], 5]], 10); for (const z of [13, 23]) m.tube('iron', [[[x, y, z], 10.4], [[x, y, z + 1.2], 10.4]], 10) }
for (const [x, y, r] of [[90, 124, 12], [30, 142, 13], [100, 140, 10]]) m.ball('bag', [x, y, 5 + r * 0.7], [r, r, r * 0.85], 7, 5).tube('bag', [[[x, y, 5 + r * 1.4], 2], [[x + 1, y, 10 + r * 1.6], 3]], 5)
m.tube('plank', [[[66, 70, 5], 10], [[66, 70, 20], 12], [[66, 70, 36], 10]], 10); for (const z of [11, 28]) m.tube('iron', [[[66, 70, z], 11.8], [[66, 70, z + 2], 11.8]], 10)
for (const [dx, dy] of [[-3, -4], [4, 3]]) m.tube('amber', [[[66 + dx, 70 + dy, 36], 2.4], [[66 + dx, 70 + dy, 43], 2.8]], 6).tube('foam', [[[66 + dx, 70 + dy, 43], 2.9], [[66 + dx, 70 + dy, 45], 2.4]], 6)

files[FILE] = m.save({ click: [[BACK, LEFT, 0], [50, RIGHT, TOP + 20]] })
module.exports = { FILE, files, TEXTURES }
