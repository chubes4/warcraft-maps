// The Spring Lounge, an old New York dive bar (Matt): a narrow brick house from a corner in Little Italy, a dark green bar front with a
// red neon sign, a stuffed shark over the door, a fire escape, a water tank on the roof, a hydrant and trash on the sidewalk.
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
  green: { t: wood([24, 58, 44], 406, 3) }, iron: { t: plain([30, 30, 34], [54, 52, 54], 0.4, 407) }, dark: { t: plain([20, 18, 20], [38, 32, 30], 0.3, 408) }, plank: { t: wood([112, 78, 48], 409, 5) },
  lit: { t: plain([255, 176, 74], [255, 214, 122], 0.5, 410), unlit: true }, night: { t: plain([44, 54, 72], [70, 84, 104], 0.5, 411) }, red: { t: plain([255, 48, 40], [255, 110, 84], 0.4, 412), unlit: true },
  amber: { t: plain([255, 180, 40], [255, 214, 90], 0.4, 413), unlit: true }, foam: { t: plain([255, 250, 230], [255, 255, 255], 0.5, 414), unlit: true }, blue: { t: plain([70, 150, 255], [130, 200, 255], 0.4, 415), unlit: true },
  shark: { t: plain([92, 112, 130], [126, 146, 162], 0.5, 416) }, belly: { t: plain([222, 226, 226], [246, 246, 244], 0.4, 417) }, hydrant: { t: plain([196, 34, 28], [226, 66, 48], 0.4, 418) }, tin: { t: plain([146, 148, 152], [186, 188, 192], 0.5, 419) },
  bag: { t: plain([26, 26, 30], [60, 60, 68], 0.4, 420) }, glowRed: { t: halo([255, 50, 40]), glow: true, pulse: [0.5, 0.9] }, glowWarm: { t: halo([255, 160, 60]), glow: true, pulse: [0.6, 0.85] },
}
const path = (name) => `war3mapImported\\eg-spring-${name.toLowerCase()}.blp`
const m = new Model('EgSpringLounge')
for (const [look, { t, unlit, glow, pulse, tile = 64 }] of Object.entries(LOOKS)) {
  files[path(look)] = t.blp; TEXTURES[path(look)] = t
  m.material(look, { texture: path(look), tile, unlit, ...(glow ? { filter: 'glow', twoSided: true, pulse } : {}) })
}

const LEFT = -112, RIGHT = 112, BACK = -120, FRONT = 20, STORE = 84, TOP = 226
m.box('walk', [BACK - 12, LEFT - 44, 0], [118, RIGHT + 44, 5])
m.box('brick', [BACK, LEFT, 0], [FRONT, RIGHT, TOP])
m.box('tar', [BACK + 6, LEFT + 6, TOP], [FRONT - 6, RIGHT - 6, TOP + 2])
for (const [a, b] of [[[BACK, LEFT], [BACK + 8, RIGHT]], [[BACK, LEFT], [FRONT, LEFT + 8]], [[BACK, RIGHT - 8], [FRONT, RIGHT]]]) m.box('brick', [...a, TOP], [...b, TOP + 14])
// The cornice of an old tenement, on brackets.
m.box('green', [FRONT - 8, LEFT - 5, TOP - 2], [FRONT + 14, RIGHT + 5, TOP + 10]).box('green', [FRONT - 8, LEFT - 9, TOP + 10], [FRONT + 20, RIGHT + 9, TOP + 18])
for (let y = LEFT + 8; y <= RIGHT - 8; y += 26) m.box('green', [FRONT, y - 3, TOP - 18], [FRONT + 10, y + 3, TOP - 2])

// Two floors of windows, some lit. The sides have a few as well.
const pane = (y, z, look) => {
  m.box('stone', [FRONT - 1, y - 17, z - 5], [FRONT + 5, y + 17, z]).box('stone', [FRONT - 1, y - 17, z + 42], [FRONT + 6, y + 17, z + 49])
  m.box('dark', [FRONT - 1, y - 14, z], [FRONT + 2, y + 14, z + 42]).box(look, [FRONT + 1, y - 11.5, z + 2.5], [FRONT + 3, y + 11.5, z + 39.5]).box('dark', [FRONT + 2, y - 12, z + 19.5], [FRONT + 4, y + 12, z + 22.5])
}
const LIGHTS = [['night', 'lit', 'night', 'night'], ['lit', 'night', 'night', 'lit']]
for (const [floor, z] of [[0, 104], [1, 164]]) [-81, -27, 27, 81].forEach((y, i) => pane(y, z, LIGHTS[floor][i]))
for (const [side, out] of [[LEFT, -1], [RIGHT, 1]]) for (const [x, z, look] of [[-30, 106, 'lit'], [-84, 106, 'night'], [-30, 166, 'night'], [-84, 166, 'lit']]) {
  const [a, b] = [side - out, side + out * 3].sort((p, q) => p - q), [c, d] = [side, side + out * 4].sort((p, q) => p - q)
  m.box('dark', [x - 14, a, z], [x + 14, b, z + 42]).box(look, [x - 11, c, z + 3], [x + 11, d, z + 39])
}

// The fire escape: a landing on each floor, rails, and a stair between them.
const E0 = 0, E1 = 106, OUT = FRONT + 34
for (const z of [97, 157]) {
  for (let x = FRONT + 4; x < OUT; x += 7) m.box('iron', [x, E0, z], [x + 4, E1, z + 2.5])
  for (const h of [12, 24]) { m.tube('iron', [[[OUT, E0, z + h], 1.3], [[OUT, E1, z + h], 1.3]], 4); for (const y of [E0, E1]) m.tube('iron', [[[FRONT, y, z + h], 1.3], [[OUT, y, z + h], 1.3]], 4) }
  for (let y = E0; y <= E1 + 1; y += 13.25) m.tube('iron', [[[OUT, y, z], 1.1], [[OUT, y, z + 24], 1.1]], 4)
  for (const y of [E0, E1]) m.tube('iron', [[[FRONT, y, z - 20], 1.8], [[OUT, y, z], 1.8]], 4)
}
for (const x of [FRONT + 14, FRONT + 28]) m.tube('iron', [[[x, 14, 98], 1.8], [[x, 84, 158], 1.8]], 4)
for (let i = 1; i < 10; i++) m.box('iron', [FRONT + 14, 12 + i * 7, 97 + i * 6], [FRONT + 28, 18 + i * 7, 98.6 + i * 6])

// The bar front: dark green wood, two wide windows with warm light and beer signs, and the door in the middle.
m.box('green', [FRONT - 1, LEFT - 2, 0], [FRONT + 9, RIGHT + 2, STORE]).box('green', [FRONT - 1, LEFT - 5, STORE], [FRONT + 16, RIGHT + 5, STORE + 6])
for (const y of [LEFT + 4, -29, 29, RIGHT - 4]) m.box('green', [FRONT + 8, y - 5, 0], [FRONT + 13, y + 5, STORE])
for (const k of [-1, 1]) {
  const y = k * 68
  m.box('dark', [FRONT + 8, y - 32, 20], [FRONT + 10.5, y + 32, 56]).box('lit', [FRONT + 10, y - 29.5, 22.5], [FRONT + 11.5, y + 29.5, 53.5])
  for (const s of [-10, 10]) m.box('green', [FRONT + 11, y + s - 1, 22], [FRONT + 13, y + s + 1, 54])
  m.halo('glowWarm', [FRONT + 26, y, 38], 52)
}
m.box('dark', [FRONT + 8, -20, 5], [FRONT + 10.5, 20, 58]).box('plank', [FRONT + 10, -16, 5], [FRONT + 13, 16, 55]).box('lit', [FRONT + 12, -10, 28], [FRONT + 14, 10, 50]).ball('amber', [FRONT + 15, 12, 25], [1.8, 1.8, 1.8], 6, 4)
m.box('stone', [FRONT + 8, -22, 4], [FRONT + 26, 22, 9])
// A mug of beer in neon in one window, BEER in blue in the other.
const N = FRONT + 15
m.tube('amber', [[[N, -76, 28], 1.5], [[N, -76, 46], 1.5], [[N, -61, 46], 1.5], [[N, -61, 28], 1.5], [[N, -76, 28], 1.5]], 5).tube('amber', [[[N, -61, 42], 1.3], [[N, -54, 40], 1.3], [[N, -54, 33], 1.3], [[N, -61, 31], 1.3]], 5)
m.tube('foam', [[[N, -78, 48], 2], [[N, -72, 50], 2.4], [[N, -66, 48], 2.4], [[N, -59, 49], 2]], 5)
for (const [i, strokes] of [[[[0, 0], [0, 2], [0.8, 1.9], [0.9, 1.4], [0, 1], [1, 0.6], [0.8, 0], [0, 0]]], ...[0, 1].map(() => [[[1, 0], [0, 0], [0, 2], [1, 2]], [[0, 1], [0.8, 1]]]), [[[0, 0], [0, 2], [0.85, 1.85], [0.95, 1.3], [0, 1]], [[0.35, 1], [1, 0]]]].entries()) {
  for (const s of strokes) m.tube('blue', s.map(([a, b]) => [[N, 45 + i * 12.5 + a * 8, 31 + b * 8], 1.4]), 5)
}

// The name in red neon on a black board.
const GLYPHS = {
  S: [[[0, 0.25], [0.5, 0], [1, 0.4], [0.9, 0.85], [0.1, 1.2], [0, 1.65], [0.5, 2], [1, 1.75]]], P: [[[0, 0], [0, 2], [0.85, 1.85], [0.95, 1.3], [0, 1]]], R: [[[0, 0], [0, 2], [0.85, 1.85], [0.95, 1.3], [0, 1]], [[0.35, 1], [1, 0]]],
  I: [[[0.2, 0], [0.2, 2]]], N: [[[0, 0], [0, 2], [1, 0], [1, 2]]], G: [[[1, 1.7], [0.5, 2], [0, 1.5], [0, 0.5], [0.5, 0], [1, 0.3], [1, 0.95], [0.6, 0.95]]], L: [[[0, 2], [0, 0], [0.9, 0]]],
  O: [[[0.5, 0], [0, 0.5], [0, 1.5], [0.5, 2], [1, 1.5], [1, 0.5], [0.5, 0]]], U: [[[0, 2], [0, 0.5], [0.5, 0], [1, 0.5], [1, 2]]], E: [[[1, 0], [0, 0], [0, 2], [1, 2]], [[0, 1], [0.8, 1]]], ' ': [],
}
const step = (c) => ({ I: 0.4, ' ': 0.7 }[c] || 1) + 0.42
const write = (text, x, z, size, thick) => {
  let y = -([...text].reduce((s, c) => s + step(c), -0.42) * size) / 2
  for (const c of text) { for (const s of GLYPHS[c]) m.tube('red', s.map(([a, b]) => [[x, y + a * size, z + b * size], thick]), 5); y += step(c) * size }
}
m.box('dark', [FRONT + 12, -106, 58], [FRONT + 20, 106, 86])
write('SPRING LOUNGE', FRONT + 23, 63, 9.2, 1.9)
for (const y of [-66, 0, 66]) m.halo('glowRed', [FRONT + 32, y, 72], 58)

// The stuffed shark, the bar's mascot, hangs over the sign. Its nose points to the left.
m.place(([x, y, z]) => [x + FRONT + 26, y - 58, z + 116], () => {
  m.tube('shark', [[[0, -52, 2], 0], [[0, -40, 1], 7], [[0, -18, 0], 13], [[0, 6, 1], 13], [[0, 30, 3], 7.5], [[0, 48, 6], 3]], 9)
  m.tube('belly', [[[1.5, -42, -3], 3], [[2, -18, -5], 9.6], [[2, 6, -4], 9.6], [[1, 30, 0], 5]], 8)
  const fin = (points, thick) => m.solid('shark', points.map(([x, y, z]) => [x - thick, y, z]), points.map(([x, y, z]) => [x + thick, y, z]))
  fin([[0, -6, 11], [0, 12, 11], [0, 14, 29]], 1.6); fin([[0, 44, 5], [0, 52, 6], [0, 65, 27]], 1.4); fin([[0, 44, 6], [0, 60, -11], [0, 52, 7]], 1.4)
  m.solid('shark', [[8, -14, -3], [8, 0, -3], [27, 6, -12]], [[8, -14, -6], [8, 0, -6], [27, 6, -14]])
  m.ball('dark', [8.4, -34, 4], [1.8, 1.8, 1.8], 6, 4).tube('red', [[[9, -38, -3], 0.9], [[11.5, -29, -5], 0.9], [[12, -21, -3], 0.9]], 4)
  for (const y of [-34, -30, -26, -22]) m.tube('foam', [[[11, y, -3.5], 1.3], [[11.5, y, -7], 0]], 4)
  for (const y of [-20, 20]) m.tube('iron', [[[0, y, 8], 0.8], [[-22, y, 26], 0.8]], 4)
})

// On the roof: a water tank on legs, a chimney, a TV antenna.
for (const [dx, dy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) m.tube('iron', [[[-62 + dx * 17, -50 + dy * 17, TOP], 2.4], [[-62 + dx * 14, -50 + dy * 14, TOP + 26], 2.4]], 4)
m.tube('plank', [[[-62, -50, TOP + 26], 25], [[-62, -50, TOP + 66], 23]], 12).tube('tar', [[[-62, -50, TOP + 66], 27], [[-62, -50, TOP + 84], 0]], 12)
for (const z of [32, 44, 57]) m.tube('iron', [[[-62, -50, TOP + z], 25.4], [[-62, -50, TOP + z + 2], 25.4]], 12)
m.box('brick', [-86, 52, TOP], [-60, 78, TOP + 40]).box('stone', [-89, 49, TOP + 40], [-57, 81, TOP + 45])
m.tube('iron', [[[-30, 20, TOP], 1.2], [[-30, 20, TOP + 46], 1]], 4); for (const [z, w] of [[32, 15], [38, 12], [44, 9]]) m.tube('iron', [[[-30, 20 - w, TOP + z], 0.9], [[-30, 20 + w, TOP + z], 0.9]], 4)

// The sidewalk: a hydrant, trash cans and bags, a lamp post, and a barrel for the smokers.
m.tube('hydrant', [[[96, -96, 5], 7], [[96, -96, 8], 7], [[96, -96, 9], 5], [[96, -96, 25], 5], [[96, -96, 26], 6.4], [[96, -96, 29], 5], [[96, -96, 33], 1.5]], 8).tube('hydrant', [[[96, -105, 20], 2.8], [[96, -87, 20], 2.8]], 6).tube('tin', [[[96, -96, 19], 3.4], [[104, -96, 19], 3.4]], 6)
for (const [x, y] of [[46, 128], [68, 136]]) { m.tube('tin', [[[x, y, 5], 9], [[x, y, 32], 10.5]], 10).tube('tin', [[[x, y, 32], 11.5], [[x, y, 36], 5]], 10); for (const z of [13, 23]) m.tube('iron', [[[x, y, z], 10.4], [[x, y, z + 1.2], 10.4]], 10) }
for (const [x, y, r] of [[90, 124, 12], [30, 142, 13], [100, 140, 10]]) m.ball('bag', [x, y, 5 + r * 0.7], [r, r, r * 0.85], 7, 5).tube('bag', [[[x, y, 5 + r * 1.4], 2], [[x + 1, y, 10 + r * 1.6], 3]], 5)
m.tube('iron', [[[92, -138, 5], 6], [[92, -138, 14], 3.4], [[92, -138, 118], 2.6], [[90, -130, 130], 2.2], [[88, -114, 132], 2]], 7).tube('iron', [[[88, -112, 126], 9], [[88, -112, 133], 3]], 8).ball('lit', [88, -112, 124], [6.5, 6.5, 5], 8, 5).halo('glowWarm', [88, -112, 120], 46)
m.tube('plank', [[[66, 70, 5], 10], [[66, 70, 20], 12], [[66, 70, 36], 10]], 10); for (const z of [11, 28]) m.tube('iron', [[[66, 70, z], 11.8], [[66, 70, z + 2], 11.8]], 10)
for (const [dx, dy] of [[-3, -4], [4, 3]]) m.tube('amber', [[[66 + dx, 70 + dy, 36], 2.4], [[66 + dx, 70 + dy, 43], 2.8]], 6).tube('foam', [[[66 + dx, 70 + dy, 43], 2.9], [[66 + dx, 70 + dy, 45], 2.4]], 6)

files[FILE] = m.save({ click: [[BACK, LEFT, 0], [50, RIGHT, TOP + 20]] })
module.exports = { FILE, files, TEXTURES }
