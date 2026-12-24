// Our own wall models, built by scripts/models/kit.js. Blood Orcs so far (Chubes, Matt: wall styles per race).
// Look at them with: node scripts/preview-walls.js <file.png>
const { Model } = require('../../scripts/models/kit')
const { texture, noise, rough, hash, mix, shade } = require('../../scripts/models/textures')
const FOLDER = 'war3mapImported\\'

// Black iron plates with rivets, scratches and rust.
const iron = texture(128, (x, y) => {
  const px = x % 64, py = y % 64, r = rough(x, y, 128, 3)
  let c = shade([74, 70, 74], 0.65 + r * 0.7)
  c = mix(c, [122, 52, 28], (noise(x, y, 128, 6, 9) - 0.55) * 2.2 * (0.5 + py / 90))
  if (hash(x >> 4, y, 5) > 0.93) c = shade(c, 1.35)
  const edge = Math.min(px, py, 63 - px, 63 - py)
  if (edge < 1) c = shade(c, 0.25)
  else if (px === 1 || py === 1 || px === 2 || py === 2) c = shade(c, 1.55)
  else if (px > 60 || py > 60) c = shade(c, 0.55)
  const rx = Math.min(Math.abs(px - 9), Math.abs(px - 54)), ry = Math.min(Math.abs(py - 9), Math.abs(py - 54)), d = Math.hypot(rx, ry)
  if (d < 4) c = shade([150, 140, 136], 1.25 - ((py % 45) - 5) * 0.09)
  else if (d < 5.5) c = shade(c, 0.4)
  return c
})
// Blackrock: big rough blocks with dark joints.
const rock = texture(128, (x, y) => {
  const row = Math.floor(y / 32), shift = row % 2 ? 32 : 0, bx = (x + shift) % 64, by = y % 32, block = Math.floor(((x + shift) % 128) / 64)
  let c = shade([84, 66, 62], (0.55 + rough(x, y, 128, 21) * 0.85) * (0.8 + hash(block, row, 8) * 0.4))
  const edge = Math.min(bx, by, 63 - bx, 31 - by) + (noise(x, y, 128, 16, 4) - 0.5) * 3
  if (edge < 1) c = shade(c, 0.3)
  else if (by < 4 || bx < 3) c = shade(c, 1.35)
  return c
})
// Dark worn steel for caps and spikes, with old blood on it.
const steel = texture(64, (x, y) => mix(shade([112, 104, 106], 0.55 + rough(x, y, 64, 31) * 0.9), [104, 30, 18], (noise(x, y, 64, 5, 33) - 0.6) * 2))
// Fel fire: yellow veins in red.
const fire = texture(64, (x, y) => {
  const v = 1 - Math.abs(noise(x, y, 64, 5, 41) * 0.65 + noise(x, y, 64, 11, 42) * 0.35 - 0.5) * 5
  return mix([190, 22, 6], [255, 214, 90], v)
})
// Soft red light, black at the edge.
const halo = texture(64, (x, y) => shade([235, 58, 16], Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 31) ** 2 * 0.8))
const TEXTURES = Object.fromEntries(Object.entries({ iron, rock, steel, fire, halo }).map(([name, t]) => [`${FOLDER}blood-${name}.blp`, t]))

const skin = (name) => {
  const m = new Model(name)
  for (const part of ['iron', 'rock', 'steel']) m.material(part, { texture: `${FOLDER}blood-${part}.blp`, tile: part === 'steel' ? 32 : 64 })
  m.material('team', { team: true })
  m.material('fire', { texture: `${FOLDER}blood-fire.blp`, unlit: true, tile: 48 })
  return m.material('halo', { texture: `${FOLDER}blood-halo.blp`, filter: 'glow', twoSided: true, pulse: [0.45, 1] })
}

// A post: rock foot, iron body, fire in its front and back, spikes on top. y is its middle, w half its width.
function post(m, y, w, high, tier) {
  m.box('rock', [-w - 4, y - w - 0.1, 0], [w + 4, y + w + 0.1, 26], [0.9, 0.98])
  m.box('iron', [-w, y - w, 26], [w, y + w, high], [0.86, 0.86])
  m.box('steel', [-w - 3, y - w, high - 6], [w + 3, y + w, high + 5], [0.9, 0.92])
  for (const side of [-1, 1]) {
    m.place(([a, b, c]) => [a * side, b, c], () => {
      m.solid('fire', [[w + 1, y - 7, 44], [w + 1, y + 7, 44], [w - 6, y + 7, 44], [w - 6, y - 7, 44]], [[w + 0.5, y, high - 22]])
      m.halo('halo', [w + 5, y, 62], 26, 34)
      if (tier > 1) m.tube('steel', [[[w - 4, y, high - 4], 7], [[w + 12, y, high + 8], 5.5], [[w + 18, y, high + 26], 3.5], [[w + 13, y, high + 44], 0]])
    })
  }
  m.solid('steel', [[-9, y - 9, high + 5], [9, y - 9, high + 5], [9, y + 9, high + 5], [-9, y + 9, high + 5]], [[0, y, high + 30 + tier * 8]])
  if (tier === 3) m.halo('halo', [0, y, high + 24], 40)
}

// The wall between the posts, 256 long, along y.
function wall(tier) {
  const m = skin('BloodWall' + tier), high = [92, 106, 120][tier - 1], w = 25, inner = 128 - w * 2
  m.box('rock', [-28, -inner, 0], [28, inner, 30], [0.86, 1])
  m.box('iron', [-21, -inner, 30], [21, inner, high - 10], [0.84, 1])
  m.box('steel', [-24, -inner, high - 12], [24, inner, high - 4], [0.94, 1])
  const ribs = 3
  for (let i = 0; i < ribs; i++) {
    const y = -inner + (inner * 2 * (i + 0.5)) / ribs
    // Blades along the top. Every tier has longer ones, leaning outwards.
    for (const lean of tier === 1 ? [0] : [-1, 1]) {
      const x = lean * 12, tip = [lean * (14 + tier * 5), y, high + 14 + tier * 9]
      m.solid('steel', [[x - 5, y - 8, high - 4], [x + 5, y - 8, high - 4], [x + 5, y + 8, high - 4], [x - 5, y + 8, high - 4]], [tip])
    }
    for (const side of [-1, 1]) {
      m.place(([a, b, c]) => [a * side, b, c], () => {
        // Iron ribs with a spike towards the enemy, and slits of fire between them.
        m.box('steel', [17, y - 5, 26], [26, y + 5, high - 12], [0.7, 0.9])
        m.solid('steel', [[23, y - 5, 48], [23, y + 5, 48], [22, y + 5, 60], [22, y - 5, 60]], [[36 + tier * 3, y, 58]])
        if (tier > 1 && i < ribs - 1) {
          const z = inner * 2 / ribs / 2, mid = y + z
          m.box('fire', [18, mid - 11, 42], [22, mid + 11, 48 + tier * 5], [0.9, 0.75])
          m.halo('halo', [25, mid, 50], 24, 26)
        }
      })
    }
  }
  // A shield in the player's color in the middle of both sides.
  for (const side of [-1, 1]) {
    m.place(([a, b, c]) => [a * side, b, c], () => {
      m.solid('steel', [[25, -13, 74], [25, 13, 74], [25, 9, 50], [25, 0, 40], [25, -9, 50]], [[28, -12, 73], [28, 12, 73], [28, 8, 51], [28, 0, 42], [28, -8, 51]])
      m.solid('team', [[28, -10, 71], [28, 10, 71], [28, 7, 52], [28, 0, 45], [28, -7, 52]], [[30, -9, 70], [30, 9, 70], [30, 6, 53], [30, 0, 46], [30, -6, 53]])
    })
  }
  for (const end of [-1, 1]) post(m, end * (128 - w), w, high + 12, tier)
  return m
}
// The same wall turned a quarter, because buildings always face the same way.
function turned(m, name) {
  const t = skin(name)
  for (const [part, mesh] of m.meshes) t.meshes.set(part, { ...mesh, points: mesh.points.map(([x, y, z]) => [y, -x, z]), normals: mesh.normals.map(([x, y, z]) => [y, -x, z]) })
  return t
}
function stub(tier) {
  const m = skin('BloodStub' + tier)
  post(m, 0, 25, [92, 106, 120][tier - 1] + 12, tier)
  return m
}

// By kind of wall, as in objects.js: WH lies along x in the game, WV along y, WS is a stub.
const BLOOD = Object.fromEntries([1, 2, 3].flatMap((n) => {
  const along = wall(n)
  return [[`WH${n}`, along], [`WV${n}`, turned(along, 'BloodWallTurned' + n)], [`WS${n}`, stub(n)]]
}))
const fileOf = (code) => `${FOLDER}blood-${code.toLowerCase()}.mdx`
const files = {
  ...Object.fromEntries(Object.entries(BLOOD).map(([code, m]) => [fileOf(code), m.save()])),
  ...Object.fromEntries(Object.entries(TEXTURES).map(([path, t]) => [path, t.blp])),
}
module.exports = { BLOOD, TEXTURES, files, fileOf }
