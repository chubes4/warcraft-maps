// Our own models for walls, stubs, gates and towers, one style per race (Matt, Chubes). Built by scripts/models/kit.js.
// Look at them with: node scripts/preview-defenses.js <folder> [race letters]
// Every race has a post, a stretch of wall, a beam over the gate, a door and a tower. What stands on a tower tells its
// kind, and every race has its own five: see tower-weapons.js.
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, noise, rough, hash, mix, shade } = require('../../scripts/models/textures')
const { blocks, wood, ridges, scales, plain, veins, halo } = surfaces
const GAME = require('../../scripts/models/game-textures')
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

// Adds the same thing on the front and the back.
const both = (m, make) => { for (const side of [1, -1]) m.place(([x, y, z]) => [x * side, y, z], make) }
// Adds the same thing at every quarter turn around a line through the middle.
const quarters = (m, make, turns = 4, start = 0) => {
  for (let i = 0; i < turns; i++) {
    const a = start + (i / turns) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a)
    m.place(([x, y, z]) => [x * c - y * s, x * s + y * c, z], () => make(i))
  }
}
const at = (m, [x, y, z], size, make) => m.place(([a, b, c]) => [x + a * size, y + b * size, z + c * size], make)
const square = (r, z, y = 0) => [[-r, y - r, z], [r, y - r, z], [r, y + r, z], [-r, y + r, z]]
const spread = (count, from, to) => Array.from({ length: count }, (_, i) => from + ((to - from) * (i + 0.5)) / count)
const wobble = (n, seed) => hash(n, 3, seed) - 0.5
// Four-sided roof with eaves that may turn up at the corners.
function roof(m, material, y, r, z, height, lift = 0) {
  const low = square(r, z + lift, y), mid = square(r * 0.55, z + height * 0.4, y)
  m.solid(material, low, mid, [true, false])
  m.solid(material, mid, [[0, y, z + height]], [false, false])
}
const spike = (m, material, [x, y, z], r, tip) => m.solid(material, [[x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]], [tip], [false, false])
const banner = (m, x, y, top, w, long) => m.solid('team', [[x, y - w, top], [x, y + w, top], [x, y + w, top - long], [x, y, top - long - w], [x, y - w, top - long]],
  [[x + 1.5, y - w, top], [x + 1.5, y + w, top], [x + 1.5, y + w, top - long], [x + 1.5, y, top - long - w], [x + 1.5, y - w, top - long]])

// post(m, y, w, high, tier): y is its middle, w half its width.
// wall(m, inner, high, tier): between -inner and inner, about 40 thick.
// beam(m, inner, z, tier): over a gate, its underside at z.
// shaft(m, high, tier): a tower with a flat top at high, at most 58 from the middle.
// textures: door is for doors, metal and wood for weapons, fire and glow for light.
const SKINS = {
  // White stone and blue roofs.
  H: {
    textures: { stone: blocks([206, 202, 190], [120, 128, 100], 0.3, 11), roof: scales([52, 84, 168], [120, 150, 220], 12), gold: plain([214, 168, 66], [120, 80, 30], 0.3, 13), door: wood([128, 84, 46], 14), metal: plain([150, 154, 164], [80, 80, 90], 0.3, 15),
      fire: veins([255, 120, 20], [255, 236, 130], 16), glow: halo([255, 150, 40]) },
    post(m, y, w, high, tier) {
      m.box('stone', [-w - 3, y - w, 0], [w + 3, y + w, 20], [0.94, 1]).box('stone', [-w, y - w + 1, 20], [w, y + w - 1, high], [0.92, 0.94])
      m.box('gold', [-w - 3, y - w, high - 4], [w + 3, y + w, high + 4])
      roof(m, 'roof', y, w + 1, high + 4, 32 + tier * 9)
      m.tube('gold', [[[0, y, high + 32 + tier * 9], 3], [[0, y, high + 44 + tier * 9], 0]], 4)
      both(m, () => { if (tier > 1) banner(m, w, y, high - 8, 9, 26 + tier * 4) })
    },
    wall(m, inner, high, tier) {
      m.box('stone', [-24, -inner, 0], [24, inner, 24], [0.9, 1]).box('stone', [-19, -inner, 24], [19, inner, high - 14]).box('stone', [-24, -inner, high - 14], [24, inner, high - 4])
      for (const y of spread(4, -inner, inner)) both(m, () => m.box('stone', [12, y - 11, high - 4], [24, y + 11, high + 11]))
      both(m, () => {
        for (const y of spread(tier + 1, -inner, inner)) m.box('stone', [18, y - 6, 0], [27, y + 6, high - 14], [0.6, 0.9])
        if (tier === 3) { m.box('gold', [23, -inner, high - 12], [26, inner, high - 7]); banner(m, 20, 0, high - 16, 14, 40) }
      })
    },
    beam(m, inner, z, tier) {
      m.box('stone', [-20, -inner, z], [20, inner, z + 20]).box('gold', [-22, -inner, z + 20], [22, inner, z + 24])
      for (const y of spread(5, -inner, inner)) both(m, () => m.box('stone', [10, y - 8, z + 24], [22, y + 8, z + 36]))
      both(m, () => banner(m, 20, 0, z + 18, 12, 16 + tier * 4))
    },
    shaft(m, high, tier) {
      m.box('stone', [-50, -50, 0], [50, 50, 28], [0.9, 0.9]).box('stone', [-38, -38, 28], [38, 38, high - 30], [0.88, 0.88])
      m.solid('stone', square(33, high - 30), square(50, high - 12), [false, false]).box('stone', [-50, -50, high - 12], [50, 50, high])
      quarters(m, (i) => {
        for (const y of [-38, 0, 38]) m.box('stone', [38, y - 8, high], [50, y + 8, high + 14])
        m.box('door', [36, -7, 60], [38.5, 7, 88])
        if (tier > 1 && i < 2) banner(m, 50, 0, high - 6, 15, 40 + tier * 6)
        if (tier === 3) { m.box('stone', [36, 36, 0], [54, 54, high + 6], [0.8, 0.8]); at(m, [45, 45, high + 6], 1, () => roof(m, 'roof', 0, 14, 0, 40)) }
      })
    },
  },
  // Sharpened logs, hide and tusks.
  O: {
    textures: { log: wood([124, 82, 48], 21, 2), hide: ridges([92, 58, 34], [176, 124, 78], 22, 6, 6), rope: ridges([120, 92, 54], [190, 156, 100], 23, 4, 30), tusk: ridges([168, 148, 108], [236, 224, 190], 24, 8, 3), door: wood([104, 66, 38], 25, 4), metal: plain([112, 104, 98], [120, 60, 32], 0.45, 26),
      fire: veins([255, 96, 10], [255, 220, 90], 27), glow: halo([255, 120, 30]) },
    post(m, y, w, high, tier) {
      m.tube('log', [[[0, y, 0], w - 2], [[0, y, high + 4], w - 5], [[0, y, high + 26 + tier * 6], 0]], 7)
      for (const z of [22, high - 18]) m.tube('rope', [[[0, y, z], w], [[0, y, z + 9], w]], 7)
      both(m, () => {
        m.tube('tusk', [[[w - 6, y, high - 8], 7], [[w + 10, y, high + 2], 6], [[w + 17, y, high + 20], 4], [[w + 11, y, high + 34 + tier * 6], 0]], 5)
        if (tier > 1) m.solid('team', [[w - 1, y - 10, high - 22], [w - 1, y + 10, high - 22], [w + 1, y + 8, high - 46], [w + 1, y - 8, high - 46]], [[w + 1, y - 10, high - 22], [w + 1, y + 10, high - 22], [w + 3, y + 8, high - 46], [w + 3, y - 8, high - 46]])
      })
    },
    wall(m, inner, high, tier) {
      spread(8, -inner, inner).forEach((y, i) => {
        const h = high - 14 + wobble(i, 5) * 22, x = wobble(i, 6) * 6
        m.tube('log', [[[x, y, 0], 12], [[x, y, h], 10.5], [[x, y, h + 22], 0]], 6)
      })
      both(m, () => {
        for (const z of [26, high - 34]) m.tube('log', [[[13, -inner, z], 5], [[13, inner, z + 4], 5]], 5)
        for (const y of spread(tier, -inner, inner)) m.solid('hide', [[17, y - 17, high - 26], [17, y + 17, high - 26], [18, y + 13, 30], [18, y, 22], [18, y - 13, 30]], [[19, y - 17, high - 26], [19, y + 17, high - 26], [20, y + 13, 30], [20, y, 22], [20, y - 13, 30]])
        for (const y of spread(tier * 2, -inner, inner)) m.tube('tusk', [[[14, y, 22], 6], [[30, y, 26], 4], [[37 + tier * 2, y, 42], 0]], 5)
      })
    },
    beam(m, inner, z, tier) {
      m.tube('log', [[[0, -inner - 14, z + 10], 11], [[0, inner + 14, z + 10], 11]], 7)
      m.tube('log', [[[0, -inner, z + 26], 7], [[0, inner, z + 26], 7]], 6)
      for (const y of spread(4 + tier, -inner, inner)) spike(m, 'tusk', [0, y, z + 30], 5, [0, y, z + 50 + tier * 5])
      both(m, () => { for (const [y, s] of [[-14, -1], [14, 1]]) m.tube('tusk', [[[8, y, z + 12], 8], [[20, y + s * 16, z + 8], 6], [[24, y + s * 26, z + 24], 3.5], [[20, y + s * 24, z + 42], 0]], 5) })
    },
    shaft(m, high, tier) {
      quarters(m, () => {
        m.tube('log', [[[42, 42, 0], 10], [[28, 28, high], 8], [[25, 25, high + 28 + tier * 5], 0]], 6)
        m.tube('log', [[[38, -38, high * 0.35], 5], [[38, 38, high * 0.35], 5]], 5)
        m.solid('hide', [[36, -30, high * 0.38], [36, 30, high * 0.38], [30, 25, high * 0.85], [30, -25, high * 0.85]], [[37, -28, high * 0.4], [37, 28, high * 0.4], [31, 23, high * 0.83], [31, -23, high * 0.83]])
        for (const y of spread(1 + tier, -34, 34)) m.tube('tusk', [[[38, y, high - 10], 5], [[52, y, high - 4], 4], [[56, y, high + 14], 0]], 4)
      })
      m.box('log', [-42, -42, high - 12], [42, 42, high]).tube('rope', [[[0, 0, high - 22], 44], [[0, 0, high - 12], 46]], 8)
      if (tier > 1) quarters(m, () => banner(m, 42, 0, high - 4, 12, 26 + tier * 6), 2)
    },
  },
  // Living wood with leaves and moonlight.
  E: {
    textures: { bark: ridges([58, 44, 52], [138, 112, 104], 31, 16, 3), leaf: scales([62, 116, 74], [130, 196, 120], 32, 16), bloom: scales([112, 74, 158], [186, 140, 226], 33, 16), door: ridges([70, 50, 48], [160, 122, 92], 34, 20, 2), metal: plain([168, 190, 206], [90, 120, 160], 0.4, 35),
      fire: veins([60, 140, 230], [214, 246, 255], 36), glow: halo([70, 150, 255]) },
    post(m, y, w, high, tier) {
      m.tube('bark', [[[0, y, 0], w + 1], [[3, y + 2, 24], w - 6], [[-3, y - 2, high * 0.7], w - 8], [[0, y, high + 8], w - 6]], 7)
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) m.tube('bark', [[[a * 8, y + b * 6, 26], 7], [[a * 22, y + b * 15, 6], 5], [[a * 28, y + b * 20, 0], 0]], 5)
      m.ball('leaf', [0, y, high + 20], [w + 2, w + 2, 16 + tier * 3])
      m.ball('bloom', [2, y, high + 32 + tier * 4], [w - 6, w - 6, 12 + tier * 2])
      both(m, () => { m.crystal('fire', [w - 6, y, high * 0.42], 6, 24); if (tier > 1) m.halo('glow', [w - 2, y, high * 0.42 + 10], 20 + tier * 3) })
    },
    wall(m, inner, high, tier) {
      m.box('bark', [-15, -inner, 0], [15, inner, high - 24], [0.6, 1])
      both(m, () => {
        for (const [i, y] of spread(3 + tier, -inner - 6, inner + 6).entries()) {
          const s = i % 2 ? 1 : -1
          m.tube('bark', [[[24, y - s * 18, 0], 8], [[17, y - s * 6, high * 0.35], 6.5], [[17, y + s * 12, high * 0.7], 5.5], [[8, y + s * 4, high], 4]], 5)
        }
        for (const y of spread(tier, -inner, inner)) { m.crystal('fire', [18, y, high * 0.4], 5, 20); if (tier === 3) m.halo('glow', [22, y, high * 0.5], 18) }
      })
      spread(5, -inner, inner).forEach((y, i) => m.ball(i % 2 && tier > 1 ? 'bloom' : 'leaf', [wobble(i, 7) * 10, y, high - 6 + wobble(i, 8) * 10], [20 + tier, 17, 12 + tier * 2]))
    },
    beam(m, inner, z, tier) {
      for (const [x, h] of [[-9, 0], [9, 5]]) m.tube('bark', [[[x, -inner - 12, z], 9], [[-x, -inner / 2, z + 16 + h], 8], [[x, 0, z + 20], 8], [[-x, inner / 2, z + 16 - h], 8], [[x, inner + 12, z], 9]], 6)
      spread(5, -inner, inner).forEach((y, i) => m.ball(i % 2 ? 'bloom' : 'leaf', [0, y, z + 28 - Math.abs(y) * 0.12], [18, 18, 11 + tier * 2]))
      both(m, () => { m.crystal('fire', [12, 0, z - 6], 7, 30); m.halo('glow', [16, 0, z + 8], 22) })
    },
    shaft(m, high, tier) {
      m.tube('bark', [[[0, 0, 0], 40], [[4, 3, high * 0.25], 27], [[-4, -2, high * 0.6], 23], [[0, 0, high - 14], 28], [[0, 0, high], 42]], 9)
      quarters(m, (i) => {
        m.tube('bark', [[[26, 0, high * 0.26], 11], [[42, 6, high * 0.08], 8], [[56, 10, 0], 0]], 5)
        m.tube('bark', [[[20, 0, high * 0.62], 8], [[40, 4, high * 0.82], 6], [[50, 2, high + 6], 4]], 5)
        m.ball(i % 2 ? 'bloom' : 'leaf', [46, 0, high + 2], [15 + tier * 2, 20, 12 + tier * 2])
        m.crystal('fire', [27, 0, high * 0.42], 6, 26)
        if (tier > 1) m.halo('glow', [30, 0, high * 0.42 + 12], 20 + tier * 4)
      }, 3 + tier)
    },
  },
  // Black stone, bones and a green glow.
  U: {
    textures: { stone: blocks([74, 72, 86], [64, 96, 70], 0.25, 41, 4), bone: ridges([134, 126, 104], [226, 220, 196], 42, 8, 3), door: blocks([58, 56, 68], [110, 100, 80], 0.2, 43, 8), metal: plain([96, 96, 110], [60, 90, 70], 0.4, 44),
      fire: veins([30, 160, 60], [204, 255, 150], 45), glow: halo([50, 230, 80]) },
    post(m, y, w, high, tier) {
      const steps = [[0, w + 3], [high * 0.35, w - 3], [high * 0.7, w - 8]]
      steps.forEach(([z, r], i) => m.box('stone', [-r, y - Math.min(r, w), z], [r, y + Math.min(r, w), i < 2 ? steps[i + 1][0] : high], [0.86, 0.86]))
      m.crystal('fire', [0, y, high - 4], 9, 34 + tier * 8).halo('glow', [0, y, high + 14], 26 + tier * 4)
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) m.tube('bone', [[[a * 14, y + b * 13, high - 14], 4.5], [[a * 21, y + b * 17, high + 6], 3.5], [[a * 12, y + b * 9, high + 26 + tier * 5], 0]], 4)
    },
    wall(m, inner, high, tier) {
      m.box('stone', [-24, -inner, 0], [24, inner, 22], [0.9, 1]).box('stone', [-17, -inner, 22], [17, inner, high - 12], [0.85, 1]).box('stone', [-20, -inner, high - 12], [20, inner, high - 3], [0.9, 1])
      both(m, () => {
        for (const y of spread(3 + tier, -inner, inner)) m.tube('bone', [[[20, y, 14], 5], [[29, y, high * 0.4], 4.5], [[25, y, high * 0.8], 4], [[8, y, high + 14 + tier * 6], 0]], 5)
        for (const y of spread(2 + tier, -inner, inner)) m.box('fire', [15, y - 4, 34], [18.5, y + 4, 34 + 8 * tier], [0.9, 0.6])
        if (tier > 1) for (const y of spread(tier, -inner, inner)) m.halo('glow', [20, y, 44], 22)
      })
    },
    beam(m, inner, z, tier) {
      m.box('stone', [-17, -inner, z], [17, inner, z + 18])
      for (const y of spread(4 + tier, -inner, inner)) spike(m, 'bone', [0, y, z + 18], 5, [0, y, z + 36 + tier * 6])
      both(m, () => { // a skull
        m.ball('bone', [18, 0, z + 14], [12, 15, 14]).box('bone', [16, -8, z - 8], [27, 8, z + 4], [0.8, 0.9])
        for (const y of [-6, 6]) m.ball('fire', [28, y, z + 13], [4, 4, 4], 5, 3)
        m.halo('glow', [30, 0, z + 13], 20)
      })
    },
    shaft(m, high, tier) {
      const steps = [[0, 54], [high * 0.22, 44], [high * 0.48, 35], [high * 0.76, 28]]
      steps.forEach(([z, r], i) => m.box('stone', [-r, -r, z], [r, r, i < 3 ? steps[i + 1][0] : high - 10], [0.88, 0.88]))
      m.box('stone', [-40, -40, high - 12], [40, 40, high])
      quarters(m, () => {
        m.tube('bone', [[[46, 46, 0], 7], [[50, 50, high * 0.4], 6], [[42, 42, high * 0.8], 5], [[44, 44, high + 20 + tier * 8], 0]], 5)
        m.box('fire', [33, -6, high * 0.5], [35, 6, high * 0.68], [1, 0.6])
        if (tier > 1) { m.halo('glow', [38, 0, high * 0.58], 24 + tier * 4); m.tube('bone', [[[40, 0, high - 6], 5], [[54, 0, high], 4], [[56, 0, high + 20], 0]], 4) }
      })
    },
  },
  // Black iron, spikes and fel fire.
  B: {
    textures: { iron, rock, steel, door: iron, metal: steel, fire, glow: halo([235, 58, 16]) },
    post(m, y, w, high, tier) {
      m.box('rock', [-w - 4, y - w, 0], [w + 4, y + w, 26], [0.9, 0.98]).box('iron', [-w, y - w, 26], [w, y + w, high], [0.86, 0.86]).box('steel', [-w - 3, y - w, high - 6], [w + 3, y + w, high + 5], [0.9, 0.92])
      both(m, () => {
        m.solid('fire', [[w + 1, y - 7, 44], [w + 1, y + 7, 44], [w - 6, y + 7, 44], [w - 6, y - 7, 44]], [[w + 0.5, y, high - 22]])
        m.halo('glow', [w + 5, y, 62], 26, 34)
        if (tier > 1) m.tube('steel', [[[w - 4, y, high - 4], 7], [[w + 12, y, high + 8], 5.5], [[w + 18, y, high + 26], 3.5], [[w + 13, y, high + 44], 0]])
      })
      spike(m, 'steel', [0, y, high + 5], 9, [0, y, high + 30 + tier * 8])
      if (tier === 3) m.halo('glow', [0, y, high + 24], 40)
    },
    wall(m, inner, high, tier) {
      m.box('rock', [-28, -inner, 0], [28, inner, 30], [0.86, 1]).box('iron', [-21, -inner, 30], [21, inner, high - 10], [0.84, 1]).box('steel', [-24, -inner, high - 12], [24, inner, high - 4], [0.94, 1])
      for (const [i, y] of spread(3, -inner, inner).entries()) {
        for (const lean of tier === 1 ? [0] : [-1, 1]) spike(m, 'steel', [lean * 12, y, high - 4], 6, [lean * (14 + tier * 5), y, high + 14 + tier * 9])
        both(m, () => {
          m.box('steel', [17, y - 5, 26], [26, y + 5, high - 12], [0.7, 0.9]).tube('steel', [[[22, y, 54], 6], [[38 + tier * 3, y, 58], 0]], 4)
          if (tier > 1 && i < 2) { const mid = y + inner / 3; m.box('fire', [18, mid - 11, 42], [22, mid + 11, 48 + tier * 5], [0.9, 0.75]).halo('glow', [25, mid, 50], 24, 26) }
        })
      }
      both(m, () => m.solid('team', [[27, -10, 71], [27, 10, 71], [27, 7, 52], [27, 0, 45], [27, -7, 52]], [[30, -9, 70], [30, 9, 70], [30, 6, 53], [30, 0, 46], [30, -6, 53]]))
    },
    beam(m, inner, z, tier) {
      m.box('iron', [-20, -inner, z], [20, inner, z + 20]).box('steel', [-23, -inner, z + 18], [23, inner, z + 25], [0.92, 1])
      for (const y of spread(4 + tier, -inner, inner)) { spike(m, 'steel', [0, y, z + 25], 6, [0, y, z + 44 + tier * 8]); both(m, () => spike(m, 'steel', [16, y, z], 4, [19, y, z - 14])) }
      both(m, () => { m.box('fire', [18, -26, z + 5], [22, 26, z + 14], [1, 0.8]).halo('glow', [24, 0, z + 10], 34, 26) })
    },
    shaft(m, high, tier) {
      m.box('rock', [-54, -54, 0], [54, 54, 32], [0.86, 0.86]).box('iron', [-40, -40, 32], [40, 40, high - 12], [0.78, 0.78]).solid('steel', square(32, high - 16), square(48, high - 4), [true, false]).box('steel', [-48, -48, high - 4], [48, 48, high])
      quarters(m, () => {
        m.solid('fire', [[39, -12, 44], [39, 12, 44], [30, 12, 44], [30, -12, 44]], [[33, 0, high - 34]]).halo('glow', [42, 0, 70], 34, 44)
        m.tube('steel', [[[44, 44, high - 8], 8], [[56, 56, high + 2], 6], [[58, 58, high + 22], 4], [[50, 50, high + 38 + tier * 6], 0]], 5)
        if (tier > 1) for (const y of [-22, 22]) spike(m, 'steel', [46, y, high - 4], 6, [58, y, high + 14 + tier * 8])
        if (tier === 3) m.tube('steel', [[[38, 38, 40], 8], [[56, 56, 50], 5], [[62, 62, 74], 0]], 5)
      })
    },
  },
  // Coral and shells.
  N: {
    textures: { shell: ridges([70, 146, 150], [196, 236, 222], 51, 12, 3), coral: ridges([190, 78, 84], [255, 168, 140], 52, 12, 10), scale: scales([44, 118, 128], [120, 214, 200], 53, 16), door: scales([40, 96, 116], [150, 222, 208], 54, 32), metal: plain([200, 176, 96], [60, 140, 130], 0.5, 55),
      fire: veins([20, 150, 190], [190, 255, 246], 56), glow: halo([40, 200, 220]) },
    post(m, y, w, high, tier) {
      // A conch: every ring sits a little off the middle.
      const rings = 6 + tier
      for (let i = 0; i < rings; i++) {
        const t = i / rings, a = i * 1.1, r = (w - 1) * (1 - t * 0.72), z = (high + 24 + tier * 6) * t, next = (high + 24 + tier * 6) * ((i + 1.15) / rings)
        m.tube('shell', [[[Math.cos(a) * 3, y + Math.sin(a) * 1.5, z], r], [[Math.cos(a) * 3, y + Math.sin(a) * 1.5, next], r * 0.74]], 8)
      }
      m.tube('coral', [[[0, y, high + 18], 5], [[0, y, high + 40 + tier * 8], 0]], 5)
      both(m, () => m.ball('fire', [w - 4, y, 40], [7, 7, 7], 6, 4).halo('glow', [w, y, 40], 18 + tier * 3))
    },
    wall(m, inner, high, tier) {
      m.box('scale', [-19, -inner, 0], [19, inner, high - 18], [0.7, 1])
      both(m, () => {
        for (const y of spread(2 + tier, -inner, inner)) { // scallops
          const w = (inner / (2 + tier)) * 0.95, fan = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI; return [17, y + Math.cos(a) * w, high * 0.42 + Math.sin(a) * high * 0.42] })
          m.solid('shell', [[19, y, 14], ...fan], [[27, y, 20], ...fan.map(([x, b, c]) => [x + 4, y + (b - y) * 0.9, c - 3])])
          if (tier > 1) m.ball('fire', [26, y, 26], [5, 5, 5], 6, 4)
        }
      })
      spread(5 + tier, -inner, inner).forEach((y, i) => {
        const x = wobble(i, 9) * 18, h = high + 6 + wobble(i, 10) * 14 + tier * 4
        m.tube('coral', [[[x, y, high - 26], 7], [[x + 3, y + 2, h - 12], 5], [[x, y + 7, h + 8], 0]], 5)
        m.tube('coral', [[[x + 2, y, h - 18], 5], [[x + (i % 2 ? 14 : -14), y - 6, h + 2], 0]], 4)
      })
    },
    beam(m, inner, z, tier) {
      m.tube('coral', [[[0, -inner - 12, z - 2], 11], [[0, -inner / 2, z + 14], 10], [[0, 0, z + 20], 10], [[0, inner / 2, z + 14], 10], [[0, inner + 12, z - 2], 11]], 7)
      spread(5 + tier, -inner, inner).forEach((y, i) => m.tube('coral', [[[0, y, z + 14], 6], [[wobble(i, 11) * 24, y + 5, z + 40 + tier * 5 - Math.abs(y) * 0.15], 0]], 5))
      both(m, () => {
        const fan = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI; return [10, Math.cos(a) * 24, z + 14 + Math.sin(a) * 26] })
        m.solid('shell', [[10, 0, z - 4], ...fan], [[18, 0, z], ...fan.map(([, b, c]) => [14, b * 0.9, c - 2])]).ball('fire', [19, 0, z + 6], [7, 7, 7], 6, 4).halo('glow', [22, 0, z + 6], 24)
      })
    },
    shaft(m, high, tier) {
      const rings = 6 + tier
      m.tube('scale', [[[0, 0, 0], 54], [[0, 0, 16], 46]], 9)
      for (let i = 0; i < rings; i++) {
        const t = i / rings, a = i * 0.9, r = 46 - 18 * t, z = 10 + (high - 22) * t
        m.tube('shell', [[[Math.cos(a) * 5, Math.sin(a) * 5, z], r], [[Math.cos(a) * 5, Math.sin(a) * 5, z + ((high - 22) / rings) * 1.2], r * 0.82]], 9)
      }
      m.tube('scale', [[[0, 0, high - 14], 26], [[0, 0, high], 44]], 9)
      quarters(m, () => {
        m.tube('coral', [[[42, 0, 0], 9], [[52, 4, high * 0.3], 6], [[48, 10, high * 0.55], 0]], 5).tube('coral', [[[50, 3, high * 0.18], 5], [[56, -14, high * 0.38], 0]], 4)
        m.tube('coral', [[[38, 0, high - 6], 6], [[50, 0, high + 6], 5], [[48, 4, high + 24 + tier * 6], 0]], 5)
        if (tier > 1) m.ball('fire', [39, 20, high * 0.35], [7, 7, 7], 6, 4).halo('glow', [42, 21, high * 0.35], 20 + tier * 3)
      }, 3 + tier)
    },
  },
  // Driftwood, thatch and fish.
  M: {
    textures: { drift: wood([136, 122, 100], 61, 4), thatch: ridges([116, 92, 44], [214, 184, 104], 62, 34, 3), fish: scales([92, 156, 150], [204, 226, 190], 63, 16), door: wood([112, 98, 78], 64, 6), net: ridges([78, 98, 66], [150, 160, 104], 65, 10, 10), metal: plain([190, 178, 150], [90, 110, 90], 0.4, 66),
      fire: veins([90, 190, 40], [226, 255, 140], 67), glow: halo([110, 220, 60]) },
    fishAt(m, x, y, z, s) { // hangs by its tail
      m.ball('fish', [x, y, z], [3.5 * s, 6 * s, 11 * s], 6, 4).solid('fish', [[x - 1, y - 7 * s, z + 17 * s], [x + 1, y - 7 * s, z + 17 * s], [x + 1, y + 7 * s, z + 17 * s], [x - 1, y + 7 * s, z + 17 * s]], [[x, y, z + 8 * s]])
    },
    post(m, y, w, high, tier) {
      for (const [i, [a, b]] of [[-9, -8], [9, -9], [8, 9], [-9, 8]].entries()) m.tube('drift', [[[a * 1.4, y + b, 0], 7], [[a, y + b * 0.8, high + wobble(i, 12) * 12], 5.5]], 5)
      m.box('drift', [-w + 2, y - w + 2, high - 14], [w - 2, y + w - 2, high - 6])
      m.tube('thatch', [[[0, y, high - 4], w + 4], [[0, y, high + 12], w - 7], [[2, y + 2, high + 32 + tier * 7], 0]], 8)
      both(m, () => { this.fishAt(m, w - 2, y, high * 0.5, 0.8 + tier * 0.15); if (tier === 3) m.ball('fire', [w, y, 20], [6, 6, 6], 6, 4).halo('glow', [w + 2, y, 20], 22) })
    },
    wall(m, inner, high, tier) {
      spread(9, -inner, inner).forEach((y, i) => { // no two boards the same
        const h = high - 12 + wobble(i, 13) * 30, t = wobble(i, 14) * 10, x = wobble(i, 15) * 10
        m.solid('drift', [[x - 5, y - 10, 0], [x + 5, y - 10, 0], [x + 5, y + 10, 0], [x - 5, y + 10, 0]], [[x - 4, y - 9 + t, h], [x + 4, y - 9 + t, h], [x + 4, y + 8 + t, h + 9], [x - 4, y + 8 + t, h + 9]])
      })
      both(m, () => {
        m.tube('drift', [[[11, -inner, 30], 5], [[14, 0, 25], 5], [[11, inner, 32], 5]], 5).tube('drift', [[[11, -inner, high - 32], 5], [[14, 0, high - 26], 5], [[11, inner, high - 34], 5]], 5)
        for (const y of spread(tier, -inner, inner)) m.solid('net', [[15, y - 20, high - 28], [15, y + 20, high - 28], [22, y + 14, 34], [22, y - 14, 34]], [[17, y - 20, high - 28], [17, y + 20, high - 28], [25, y + 12, 32], [25, y - 12, 32]])
        for (const y of spread(1 + tier, -inner, inner)) this.fishAt(m, 21, y + 8, high * 0.46, 0.9)
        if (tier > 1) for (const y of spread(4, -inner, inner)) m.tube('metal', [[[14, y, 26], 4], [[34 + tier * 2, y, 34], 0]], 4)
      })
    },
    beam(m, inner, z, tier) {
      m.tube('drift', [[[0, -inner - 12, z + 4], 8], [[0, 0, z + 11], 8], [[0, inner + 12, z + 2], 8]], 6).tube('drift', [[[6, -inner - 8, z + 18], 5], [[-6, inner + 8, z + 24], 5]], 5)
      m.solid('thatch', [[-24, -inner, z + 20], [24, -inner, z + 20], [24, inner, z + 20], [-24, inner, z + 20]], [[-2, -inner + 6, z + 38 + tier * 4], [2, -inner + 6, z + 38 + tier * 4], [2, inner - 6, z + 38 + tier * 4], [-2, inner - 6, z + 38 + tier * 4]])
      both(m, () => { for (const y of spread(2 + tier, -inner, inner)) this.fishAt(m, 11, y, z - 6, 0.75) })
    },
    shaft(m, high, tier) {
      quarters(m, (i) => {
        m.tube('drift', [[[46, 40, 0], 7], [[34, 32, high - 10], 6]], 5).tube('drift', [[[45, -38, 10], 4], [[37, 33, high * 0.5], 4]], 4)
        if (tier > 1) this.fishAt(m, 42, wobble(i, 16) * 30, high * 0.52, 1.2)
        if (tier === 3) m.ball('fire', [50, 0, high - 18], [7, 7, 9], 6, 4).halo('glow', [52, 0, high - 18], 26)
      })
      const mid = high * 0.62
      m.box('drift', [-40, -40, mid], [40, 40, mid + 7]).box('drift', [-31, -31, mid + 7], [31, 31, high - 8], [1.08, 1.08])
      m.solid('thatch', square(52, high - 18), square(38, high), [true, true])
      quarters(m, () => m.solid('net', [[33, -22, high - 16], [33, 22, high - 16], [36, 16, mid + 6], [36, -16, mid + 6]], [[35, -22, high - 16], [35, 22, high - 16], [39, 14, mid + 6], [39, -14, mid + 6]]))
    },
  },
  // Pale stone and violet crystals.
  D: {
    textures: { stone: blocks([190, 184, 206], [128, 110, 170], 0.3, 71, 2), trim: plain([206, 164, 88], [130, 90, 60], 0.3, 72), crystal: veins([110, 40, 190], [236, 176, 255], 73), door: plain([128, 112, 170], [190, 160, 230], 0.4, 74), metal: plain([190, 176, 214], [120, 100, 170], 0.3, 75),
      fire: veins([140, 60, 220], [246, 206, 255], 76), glow: halo([160, 70, 250]) },
    post(m, y, w, high, tier) {
      m.tube('stone', [[[0, y, 0], w + 1], [[0, y, 16], w - 1], [[0, y, high * 0.55], w - 8], [[0, y, high - 8], w - 5]], 6).tube('trim', [[[0, y, high - 8], w - 2], [[0, y, high], w - 2]], 6)
      m.crystal('crystal', [0, y, high + 2], 11 + tier, 42 + tier * 8).halo('glow', [0, y, high + 24], 30 + tier * 5)
      if (tier > 1) both(m, () => { for (const s of [-1, 1]) m.crystal('crystal', [w - 10, y + s * 9, high], 4.5, 24 + tier * 4, [7, s * 5]) })
    },
    wall(m, inner, high, tier) {
      const side = [[-24, 0], [24, 0], [17, high * 0.5], [21, high - 16], [12, high - 2], [-12, high - 2], [-21, high - 16], [-17, high * 0.5]]
      m.solid('stone', side.map(([x, z]) => [x, -inner, z]), side.map(([x, z]) => [x, inner, z]), [false, false]) // the ends are inside the posts
      both(m, () => {
        m.box('trim', [17, -inner, high * 0.48], [20, inner, high * 0.54])
        for (const y of spread(1 + tier, -inner, inner)) { m.solid('crystal', [[19, y - 11, 34], [19, y, 20], [19, y + 11, 34], [19, y, high * 0.74]], [[26, y, 38]]); if (tier > 1) m.halo('glow', [26, y, 42], 24) }
      })
      spread(3 + tier, -inner, inner).forEach((y, i) => m.crystal('crystal', [0, y, high - 10], 6 + tier, 30 + tier * 5 + (i % 2) * 10, [wobble(i, 17) * 16, wobble(i, 18) * 10]))
    },
    beam(m, inner, z, tier) {
      const arch = [-1, -0.5, 0, 0.5, 1].map((t) => [t * inner, z + 14 * (1 - t * t)])
      for (let i = 0; i < 4; i++) { const [[a, h], [b, k]] = [arch[i], arch[i + 1]], end = (y, q) => [[-17, y, q], [17, y, q], [13, y, q + 20], [-13, y, q + 20]]; m.solid('stone', end(a, h), end(b, k)) }
      m.crystal('crystal', [0, 0, z + 28], 12, 44 + tier * 8).halo('glow', [0, 0, z + 50], 40)
      for (const y of [-inner * 0.55, inner * 0.55]) m.crystal('crystal', [0, y, z + 24], 7, 26 + tier * 5, [0, y * 0.12])
      both(m, () => m.solid('crystal', [[14, -12, z + 22], [14, 0, z + 10], [14, 12, z + 22], [14, 0, z + 34]], [[22, 0, z + 22]]))
    },
    shaft(m, high, tier) {
      m.tube('stone', [[[0, 0, 0], 54], [[0, 0, 18], 48], [[0, 0, high * 0.5], 27], [[0, 0, high * 0.8], 26], [[0, 0, high - 8], 44]], 8).tube('trim', [[[0, 0, high - 8], 47], [[0, 0, high], 47]], 8)
      quarters(m, () => {
        m.crystal('crystal', [44, 0, 0], 10, high * 0.4 + tier * 8, [6, 0])
        m.solid('crystal', [[27, -7, high * 0.6], [27, 0, high * 0.48], [27, 7, high * 0.6], [27, 0, high * 0.78]], [[33, 0, high * 0.6]])
        if (tier > 1) m.crystal('crystal', [44, 0, high], 5, 26 + tier * 6, [6, 0]).halo('glow', [34, 0, high * 0.6], 26)
      }, 4, Math.PI / 8)
    },
  },
  // Red wood, white plaster, green tiles and lanterns.
  P: {
    textures: { red: wood([172, 44, 34], 81, 4), plaster: plain([226, 214, 186], [170, 150, 116], 0.35, 82), tile: scales([44, 122, 92], [130, 196, 150], 83, 16), stone: blocks([142, 146, 142], [96, 124, 84], 0.35, 84), door: wood([150, 38, 30], 85, 4), metal: plain([222, 178, 74], [140, 90, 30], 0.3, 86),
      fire: veins([255, 100, 30], [255, 226, 120], 87), glow: halo([255, 130, 40]) },
    lantern(m, x, y, z, s = 1) {
      m.ball('fire', [x, y, z], [7 * s, 7 * s, 8 * s], 6, 4).box('metal', [x - 4 * s, y - 4 * s, z + 7 * s], [x + 4 * s, y + 4 * s, z + 10 * s]).box('metal', [x - 3 * s, y - 3 * s, z - 10 * s], [x + 3 * s, y + 3 * s, z - 7 * s]).halo('glow', [x, y, z], 20 * s)
    },
    // Tiles with corners that turn up.
    eaves(m, y, r, z, height, top = 0.3) {
      const low = [[-1, -1], [0, -0.86], [1, -1], [0.86, 0], [1, 1], [0, 0.86], [-1, 1], [-0.86, 0]].map(([a, b], i) => [a * r, y + b * r, z + (i % 2 ? 0 : r * 0.28)])
      // In triangles, because the edge goes up and down. The point behind a face is below it for the top, above it for the underside.
      const high = low.map(([a, b]) => [a * top, y + (b - y) * top, z + height]), below = [0, y, z - 100], above = [0, y, z + 200]
      low.forEach((p, i) => {
        const j = (i + 1) % 8
        m.face('tile', [p, low[j], high[i]], below).face('tile', [low[j], high[j], high[i]], below).face('tile', [p, low[j], [0, y, z]], above).face('tile', [high[i], high[j], [0, y, z + height]], below)
      })
    },
    post(m, y, w, high, tier) {
      m.box('stone', [-w, y - w, 0], [w, y + w, 16], [0.92, 0.92]).tube('red', [[[0, y, 16], w - 6], [[0, y, high], w - 8]], 8).tube('metal', [[[0, y, high - 14], w - 6], [[0, y, high - 8], w - 6]], 8)
      this.eaves(m, y, w + 4, high - 2, 20 + tier * 3)
      if (tier > 1) { m.tube('red', [[[0, y, high + 12], 9], [[0, y, high + 34], 9]], 6); this.eaves(m, y, w - 5, high + 32, 18) }
      const top = high + (tier > 1 ? 50 : 20)
      m.ball('metal', [0, y, top + 5], [5, 5, 7], 6, 4)
      both(m, () => this.lantern(m, w + 4, y, high - 24, 0.8 + tier * 0.1))
    },
    wall(m, inner, high, tier) {
      m.box('stone', [-20, -inner, 0], [20, inner, 24], [0.92, 1]).box('plaster', [-13, -inner, 24], [13, inner, high - 16])
      both(m, () => {
        for (const y of spread(2 + tier, -inner, inner)) m.box('red', [12, y - 4, 24], [16.5, y + 4, high - 16])
        m.box('red', [12, -inner, high - 24], [16, inner, high - 16])
        m.solid('tile', [[-0.1, -inner, high + 12], [29, -inner, high - 14], [29, inner, high - 14], [-0.1, inner, high + 12]], [[-0.1, -inner, high + 16], [31, -inner, high - 9], [31, inner, high - 9], [-0.1, inner, high + 16]])
        if (tier === 3) for (const y of spread(2, -inner, inner)) this.lantern(m, 25, y, high - 26, 0.75)
      })
      m.tube('metal', [[[0, -inner, high + 16], 4], [[0, inner, high + 16], 4]], 5)
    },
    beam(m, inner, z, tier) {
      m.box('red', [-10, -inner - 6, z], [10, inner + 6, z + 12]).box('plaster', [-7, -inner, z + 12], [7, inner, z + 22])
      both(m, () => {
        for (const s of [-1, 1]) { // each half from the middle to an end, which turns up
          const low = [[-0.1, 0, z + 38], [28, 0, z + 18], [30, s * (inner + 12), z + 25], [-0.1, s * (inner + 4), z + 45]]
          m.solid('tile', low, low.map(([x, y, h]) => [x, y, h + 6]))
        }
        m.box('metal', [9, -16, z + 1], [12, 16, z + 11])
        for (const y of tier > 1 ? [-inner * 0.6, inner * 0.6] : [0]) this.lantern(m, 15, y, z - 8, 0.85)
      })
      m.tube('metal', [[[0, -inner, z + 48], 4], [[0, inner, z + 48], 4]], 5)
    },
    shaft(m, high, tier) { // a pagoda with a roof more for every tier
      const floors = tier + 1, h = (high - 20) / floors
      m.box('stone', [-52, -52, 0], [52, 52, 20], [0.92, 0.92])
      for (let i = 0; i < floors; i++) {
        const r = 36 - i * 4, z = 20 + i * h
        m.box('plaster', [-r, -r, z], [r, r, z + h])
        quarters(m, () => { m.box('red', [r - 5, r - 5, z], [r + 3, r + 3, z + h]).box('red', [r - 1, -7, z], [r + 2, 7, z + h * 0.62]) })
        if (i < floors - 1) this.eaves(m, 0, r + 17, z + h - 12, 16, 0.66)
        quarters(m, () => { if (i < 2) this.lantern(m, r + 9, r + 9, z + h - 22, 0.7) })
      }
      this.eaves(m, 0, 50, high - 12, 12, 0.8)
    },
  },
  // Pale stone under violet roofs, gold that sweeps up like wings, and light of the Sunwell in the windows.
  Y: {
    textures: { fire: veins([255, 176, 50], [255, 250, 200], 402), glow: halo([255, 190, 80]) },
    // A flaring roof that ends in a gold needle.
    cap(m, y, z, r, h) {
      m.tube('gold', [[[0, y, z - 4], r * 1.02], [[0, y, z + 2], r * 1.25]], 10).tube('roof', [[[0, y, z + 2], r * 1.28], [[0, y, z + h * 0.2], r * 0.9], [[0, y, z + h * 0.55], r * 0.42], [[0, y, z + h], 2]], 10)
      m.tube('gold', [[[0, y, z + h - 3], 3.5], [[0, y, z + h + 16], 0]], 5)
    },
    window(m, x, y, z, w, h) {
      for (const [look, k, out] of [['gold', 1.45, 0], ['fire', 1, 1.5]]) m.solid(look, [[x + out, y - w * k, z], [x + out + 2, y - w * k, z], [x + out + 2, y + w * k, z], [x + out, y + w * k, z]], [[x + out, y - w * k, z + h * 0.6 * k], [x + out + 2, y - w * k, z + h * 0.6 * k], [x + out + 2, y + w * k, z + h * 0.6 * k], [x + out, y + w * k, z + h * 0.6 * k]])
        .solid(look, [[x + out, y - w * k, z + h * 0.6 * k], [x + out + 2, y - w * k, z + h * 0.6 * k], [x + out + 2, y + w * k, z + h * 0.6 * k], [x + out, y + w * k, z + h * 0.6 * k]], [[x + out + 1, y, z + h * k]])
    },
    wing(m, x, y, z, s, k) { m.tube('gold', [[[x, y, z], 4 * k], [[x + 3, y + s * 14 * k, z + 12 * k], 4 * k], [[x + 2, y + s * 20 * k, z + 34 * k], 2.5 * k], [[x, y + s * 14 * k, z + 54 * k], 0]], 6) },
    post(m, y, w, high, tier) {
      m.tube('base', [[[0, y, 0], w + 1], [[0, y, 14], w - 2]], 10).tube('stone', [[[0, y, 14], w - 5], [[0, y, high - 22], w - 8]], 10).tube('gold', [[[0, y, high - 24], w - 5], [[0, y, high - 18], w - 5]], 10).tube('fret', [[[0, y, high - 18], w - 8], [[0, y, high], w - 6]], 10)
      this.cap(m, y, high, w - 5, 34 + tier * 11)
      both(m, () => { this.window(m, w - 7, y, high * 0.38, 3.5, 24); if (tier > 2) for (const s of [-1, 1]) this.wing(m, w - 8, y + s * 8, high - 20, s, 0.6) })
    },
    wall(m, inner, high, tier) {
      m.box('base', [-20, -inner, 0], [20, inner, 14], [0.92, 1]).box('stone', [-12, -inner, 14], [12, inner, high - 16]).box('gold', [-15, -inner, high - 16], [15, inner, high - 11]).box('stone', [-14, -inner, high - 11], [14, inner, high - 4])
      const teeth = 3 + tier
      for (const y of spread(teeth, -inner, inner)) m.solid('stone', [[-6, y - 9, high - 4], [6, y - 9, high - 4], [6, y + 9, high - 4], [-6, y + 9, high - 4]], [[-3, y - 5, high + 9], [3, y - 5, high + 9], [3, y + 5, high + 9], [-3, y + 5, high + 9]]).solid('gold', [[-3, y - 5, high + 9], [3, y - 5, high + 9], [3, y + 5, high + 9], [-3, y + 5, high + 9]], [[0, y, high + 20 + tier * 3]])
      both(m, () => {
        m.box('arch', [11, -inner, 16], [15, inner, high - 26])
        for (const y of spread(tier + 1, -inner, inner)) m.tube('stone', [[[15, y, 10], 6], [[13, y, high - 18], 4]], 8)
        if (tier > 1) for (const y of spread(tier, -inner, inner)) this.window(m, 15, y, high * 0.34, 4, 28)
      })
    },
    beam(m, inner, z, tier) {
      m.box('stone', [-13, -inner, z], [13, inner, z + 16]).box('gold', [-16, -inner, z + 16], [16, inner, z + 21])
      both(m, () => { m.ball('fire', [15, 0, z + 12], [4, 9, 9], 10, 6); m.halo('glow', [19, 0, z + 12], 18); for (const s of [-1, 1]) this.wing(m, 12, s * 8, z + 12, s, 0.8 + tier * 0.12) })
      if (tier > 1) this.cap(m, 0, z + 21, 14, 24 + tier * 8)
    },
    shaft(m, high, tier) {
      m.tube('base', [[[0, 0, 0], 54], [[0, 0, 14], 48]], 12).tube('gold', [[[0, 0, 14], 45], [[0, 0, 18], 44]], 12).tube('stone', [[[0, 0, 18], 40], [[0, 0, high * 0.3], 32], [[0, 0, high * 0.68], 29]], 12)
      m.tube('gold', [[[0, 0, high * 0.68], 33], [[0, 0, high * 0.68 + 5], 33]], 12).tube('fret', [[[0, 0, high * 0.68 + 5], 29], [[0, 0, high - 12], 36]], 12).tube('gold', [[[0, 0, high - 12], 42], [[0, 0, high - 6], 47]], 12).tube('base', [[[0, 0, high - 6], 46], [[0, 0, high], 46]], 12)
      quarters(m, () => {
        this.window(m, 31, 0, high * 0.28, 5, 40)
        if (tier > 1) for (const s of [-1, 1]) this.wing(m, 30, s * 14, high * 0.62, s, 0.62)
        if (tier > 2) m.tube('stone', [[[40, 0, 12], 11], [[36, 0, high * 0.24], 7]], 8).tube('gold', [[[36, 0, high * 0.24], 8], [[34, 0, high * 0.24 + 18], 0]], 8)
      })
    },
  },
  // Whatever the forest gave and the road brought by: sharpened logs, patched canvas, and shields of people who should have paid the toll.
  Z: {
    textures: { fire: veins([230, 90, 20], [255, 225, 130], 505), glow: halo([255, 160, 70]) },
    stake(m, x, y, z, r, lean = 0) { m.tube('log', [[[x, y, 0], r], [[x + lean, y, z], r * 0.88], [[x + lean, y, z + r * 2.2], 0]], 7) },
    shield(m, x, y, z, r, look) { m.tube('metal', [[[x, y, z], r], [[x + 3, y, z], r]], 10).tube(look, [[[x + 3, y, z], r * 0.84], [[x + 6, y, z], r * 0.6]], 10).ball('metal', [x + 6, y, z], [4, r * 0.26, r * 0.26], 7, 4) },
    post(m, y, w, high, tier) {
      for (const [x, s] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) m.tube('log', [[[x * (w - 9), y + s * (w - 9), 0], 9], [[x * (w - 10), y + s * (w - 10), high], 8], [[x * (w - 10), y + s * (w - 10), high + 14 + tier * 5], 0]], 7)
      m.tube('stone', [[[0, y, 0], w], [[0, y, 16], w - 5]], 8).box('door', [-w + 10, y - w + 10, 12], [w - 10, y + w - 10, high - 6])
      for (const z of [high * 0.36, high * 0.8]) m.tube('canvas', [[[0, y, z], w - 1], [[0, y, z + 7], w - 1]], 8)
      if (tier > 1) both(m, () => { m.box('metal', [w - 5, y - 5, high * 0.56 - 7], [w + 3, y + 5, high * 0.56 + 9]).ball('fire', [w + 1, y, high * 0.56], [4, 5, 6], 7, 5); m.halo('glow', [w + 4, y, high * 0.56], 16) })
    },
    wall(m, inner, high, tier) {
      m.box('stone', [-19, -inner, 0], [19, inner, 14], [0.8, 1])
      spread(9, -inner, inner).forEach((y, i) => this.stake(m, wobble(i, 5) * 3, y, high - 12 + (i % 3) * 6, 10.5))
      both(m, () => {
        for (const z of [high * 0.3, high * 0.68]) m.tube('log', [[[12, -inner, z], 5], [[13, inner, z + 3], 5]], 6)
        spread(tier + 1, -inner, inner).forEach((y, i) => { if (Math.abs(y) > 14) this.shield(m, 17, y * 0.86, high * 0.5, 13, i % 2 ? 'canvas' : 'door') })
        if (tier > 1) for (const y of spread(tier + 1, -inner, inner)) m.tube('log', [[[12, y, 12], 5], [[36, y, 34], 4], [[46, y, 44], 0]], 6)
      })
    },
    beam(m, inner, z, tier) {
      m.tube('log', [[[0, -inner - 6, z + 6], 11], [[0, inner + 6, z + 6], 11]], 8).solid('roof', [[-24, -inner - 4, z + 16], [24, -inner - 4, z + 16], [24, inner + 4, z + 16], [-24, inner + 4, z + 16]], [[-3, -inner, z + 32 + tier * 5], [3, -inner, z + 32 + tier * 5], [3, inner, z + 32 + tier * 5], [-3, inner, z + 32 + tier * 5]])
      both(m, () => { this.shield(m, 11, 0, z + 6, 16, 'canvas'); if (tier > 1) for (const s of [-1, 1]) { m.box('metal', [11, s * 40 - 4, z - 14], [18, s * 40 + 4, z - 2]).ball('fire', [15, s * 40, z - 9], [4, 5, 5], 7, 5); m.halo('glow', [18, s * 40, z - 9], 18) } })
    },
    shaft(m, high, tier) {
      m.tube('stone', [[[0, 0, 0], 54], [[0, 0, 16], 47]], 9).box('door', [-24, -24, 12], [24, 24, high * 0.62])
      quarters(m, () => {
        m.tube('log', [[[40, 40, 0], 8], [[30, 30, high - 10], 7]], 7).tube('log', [[[38, -36, 18], 4], [[31, 31, high * 0.6], 4]], 6)
        if (tier > 1) this.shield(m, 26, 0, high * 0.4, 14, 'canvas')
        if (tier > 2) m.tube('log', [[[34, 0, 8], 6], [[56, 0, 34], 5], [[66, 0, 46], 0]], 6)
      })
      m.box('door', [-42, -42, high - 12], [42, 42, high])
      quarters(m, () => m.box('log', [38, -42, high], [42, 42, high + 5]).box('canvas', [42, -26, high - 30 - tier * 3], [44, 26, high - 4]))
    },
  },
  // A grove gone bad: bent trunks, ram horns and violet mushrooms on old stones.
  S: {
    textures: { fire: veins([30, 130, 40], [200, 255, 130], 311), cap: plain([112, 58, 148], [176, 110, 200], 0.5, 312), glow: halo([120, 255, 90]) },
    shroom(m, x, y, z, s) { m.tube('horn', [[[x, y, z], 4 * s], [[x, y, z + 12 * s], 3 * s]], 6).tube('cap', [[[x, y, z + 10 * s], 12 * s], [[x, y, z + 15 * s], 9 * s], [[x, y, z + 21 * s], 0]], 8) },
    eyes(m, x, y, z, s) { for (const k of [-1, 1]) m.solid('fire', [[x, y + k * 4 * s, z], [x + 3, y + k * 4 * s, z], [x + 3, y + k * 15 * s, z + 6 * s], [x, y + k * 15 * s, z + 6 * s]], [[x, y + k * 5 * s, z + 5 * s], [x + 3, y + k * 5 * s, z + 5 * s], [x + 3, y + k * 15 * s, z + 11 * s], [x, y + k * 15 * s, z + 11 * s]]) },
    post(m, y, w, high, tier) {
      m.tube('stone', [[[0, y, 0], w + 1], [[0, y, 16], w - 3]], 8).tube('trunk', [[[0, y, 14], w - 5], [[0, y, high * 0.5], w - 9], [[0, y, high], w - 6]], 9)
      for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * Math.PI + 0.78, c = Math.cos(a), s = Math.sin(a); m.tube('horn', [[[c * (w - 8), y + s * (w - 8), high - 8], 4.5], [[c * (w + 2), y + s * (w + 2), high + 8 + tier * 3], 3.5], [[c * (w - 10), y + s * (w - 10), high + 22 + tier * 6], 0]], 6) }
      if (tier > 1) both(m, () => this.eyes(m, w - 7, y, high - 32, 0.8))
    },
    wall(m, inner, high, tier) {
      m.solid('stone', [[-20, -inner, 0], [20, -inner, 0], [20, inner, 0], [-20, inner, 0]], [[-12, -inner, high * 0.55], [12, -inner, high * 0.55], [12, inner, high * 0.55], [-12, inner, high * 0.55]])
      spread(5 + tier, -inner, inner).forEach((y, i) => m.tube('trunk', [[[0, y, high * 0.4], 11], [[wobble(i, 5) * 5, y, high - 14], 9], [[wobble(i, 6) * 10, y + wobble(i, 7) * 8, high + 12 + (i % 3) * 7], 0]], 7))
      both(m, () => {
        m.tube('trunk', [[[18, -inner, high * 0.42], 7], [[14, 0, high * 0.6], 8], [[16, inner, high * 0.45], 7]], 7)
        for (const y of spread(tier, -inner, inner)) this.shroom(m, 24, y * 0.9, 0, 0.9)
        if (tier > 1) for (const y of spread(tier, -inner, inner)) m.tube('horn', [[[12, y, high * 0.62], 6], [[32, y, high * 0.66], 5], [[36, y, high * 0.92], 0]], 6)
      })
    },
    beam(m, inner, z, tier) {
      m.tube('trunk', [[[0, -inner - 6, z], 10], [[0, 0, z + 16], 12], [[0, inner + 6, z], 10]], 8)
      both(m, () => { this.eyes(m, 11, 0, z + 12, 1.1); for (const s of [-1, 1]) m.tube('horn', [[[4, s * 14, z + 22], 8], [[4, s * 40, z + 44], 7], [[10, s * 54, z + 22], 5], [[18, s * 44, z + 6], 0]], 7) })
      if (tier > 1) for (const s of [-1, 1]) m.tube('trunk', [[[0, s * inner * 0.7, z + 6], 6], [[0, s * inner * 0.8, z + 34], 4], [[0, s * inner * 0.6, z + 50 + tier * 4], 0]], 6)
    },
    shaft(m, high, tier) {
      m.tube('stone', [[[0, 0, 0], 54], [[0, 0, 20], 47]], 9).tube('trunk', [[[0, 0, 16], 42], [[0, 0, high * 0.35], 27], [[0, 0, high * 0.75], 25], [[0, 0, high - 8], 42]], 10).tube('door', [[[0, 0, high - 8], 45], [[0, 0, high], 45]], 10)
      quarters(m, (i) => {
        m.tube('trunk', [[[24, 0, high * 0.22], 12], [[44, 8, 14], 8], [[58, 14, 0], 0]], 7)
        m.tube('horn', [[[38, 8, high - 8], 7], [[58, 10, high + 4], 6], [[54, 8, high + 26 + tier * 5], 0]], 7)
        if (tier > 1) this.shroom(m, 46, -22, 12, 0.9)
      })
      if (tier === 3) this.eyes(m, 25, 0, high * 0.55, 1.4)
    },
  },
  // Living brambles that hold up mud, tusks and skulls.
  Q: {
    textures: { fire: veins([210, 60, 10], [255, 220, 100], 97), glow: halo([255, 90, 40]) },
    vine(m, line, size = 1) {
      m.tube('bramble', line, 7)
      for (let i = 0; i + 1 < line.length; i++) {
        const [p, r] = line[i], [q, s] = line[i + 1], c = p.map((v, k) => (v + q[k]) / 2), w = (r + s) / 2, a = i * 2.3 + p[1] * 0.1, out = [Math.cos(a), Math.sin(a), 0.5]
        m.tube('thorn', [[c.map((v, k) => v + out[k] * w * 0.5), 3.5 * size], [c.map((v, k) => v + out[k] * (w + 15 * size)), 0]], 5)
      }
    },
    skull(m, x, y, z, s) {
      m.ball('bone', [x, y, z], [12 * s, 14 * s, 12 * s], 8, 5).tube('bone', [[[x + 6 * s, y, z - 2 * s], 9 * s], [[x + 25 * s, y, z - 9 * s], 6 * s]], 7)
      for (const k of [-1, 1]) { m.ball('fire', [x + 9 * s, y + k * 8 * s, z + 3 * s], [3 * s, 3 * s, 3 * s], 6, 4).tube('bone', [[[x + 16 * s, y + k * 6 * s, z - 9 * s], 3 * s], [[x + 25 * s, y + k * 15 * s, z - 5 * s], 2.5 * s], [[x + 23 * s, y + k * 16 * s, z + 9 * s], 0]], 5) }
    },
    post(m, y, w, high, tier) {
      m.tube('stone', [[[0, y, 0], w + 1], [[0, y, 14], w - 3]], 8).tube('mud', [[[0, y, 12], w - 4], [[0, y, high * 0.6], w - 9], [[0, y, high - 6], w - 7]], 8)
      for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * Math.PI + 0.6, c = Math.cos(a), s = Math.sin(a); this.vine(m, [[[c * (w - 5), y + s * (w - 5), 0], 5], [[c * (w - 7), y + s * (w - 7), high * 0.5], 5], [[c * (w - 9), y + s * (w - 9), high], 4], [[c * (w - 3), y + s * (w - 3), high + 14 + tier * 6], 0]], 0.6) }
      if (tier > 1) both(m, () => this.skull(m, w - 10, y, high - 14, 0.62 + tier * 0.06))
    },
    wall(m, inner, high, tier) {
      m.solid('mud', [[-21, -inner, 0], [21, -inner, 0], [21, inner, 0], [-21, inner, 0]], [[-10, -inner, high - 26], [10, -inner, high - 26], [10, inner, high - 26], [-10, inner, high - 26]])
      both(m, () => {
        for (const [i, z] of (tier > 1 ? [26, 50, 74] : [30, 62]).entries()) { // brambles woven along the wall
          const line = Array.from({ length: 7 }, (_, n) => [[18 - z * 0.1 + (n + i) % 2 * 5, -inner + (n / 6) * inner * 2, z + ((n + i) % 2 ? 9 : -9)], 7 - i])
          this.vine(m, line, 0.7)
        }
        for (const y of spread(1 + tier, -inner, inner)) m.tube('bone', [[[17, y, 4], 5], [[31, y, 26], 4], [[33, y, 48], 0]], 6)
        if (tier === 3) for (const y of spread(2, -inner, inner)) this.skull(m, 16, y * 1.1, high - 34, 0.6)
      })
      spread(4 + tier, -inner, inner).forEach((y, i) => m.tube(i % 2 ? 'bramble' : 'door', [[[0, y, high - 32], 7], [[wobble(i, 5) * 8, y, high - 4], 6], [[wobble(i, 6) * 14, y + wobble(i, 7) * 10, high + 14 + (i % 3) * 5], 0]], 6))
    },
    beam(m, inner, z, tier) {
      for (const s of [-1, 1]) this.vine(m, [[[s * 8, -inner - 4, z - 4], 9], [[s * 9, -inner * 0.4, z + 16], 10], [[-s * 8, inner * 0.4, z + 18], 10], [[-s * 8, inner + 4, z - 4], 9]], 0.8)
      both(m, () => { this.skull(m, 10, 0, z + 20, 1); for (const s of [-1, 1]) m.tube('bone', [[[4, s * inner * 0.5, z + 18], 6], [[8, s * inner * 0.55, z + 44], 5], [[4, s * inner * 0.32, z + 60 + tier * 4], 0]], 6) })
    },
    shaft(m, high, tier) {
      m.tube('stone', [[[0, 0, 0], 54], [[0, 0, 18], 48]], 9).tube('mud', [[[0, 0, 16], 42], [[0, 0, high * 0.45], 30], [[0, 0, high * 0.8], 28], [[0, 0, high - 10], 42]], 10).tube('door', [[[0, 0, high - 10], 46], [[0, 0, high], 46]], 10)
      quarters(m, (i) => {
        this.vine(m, [[[50, -10, 0], 8], [[38, 0, high * 0.3], 8], [[32, 12, high * 0.6], 7], [[44, 4, high * 0.88], 6], [[56, -6, high + 12], 0]], 0.9)
        if (tier > 1) m.tube('bone', [[[40, 18, high - 8], 6], [[56, 20, high + 6], 5], [[54, 18, high + 30], 0]], 6)
      }, 3 + tier, 0.5)
      if (tier === 3) this.skull(m, 34, 0, high * 0.62, 1)
    },
  },
}

const WEAPONS = require('./tower-weapons')
// The body of a tower by kind (Chubes: they must differ): [width, height] of the race's own tower. Slim for arrows, low
// and broad under a siege engine, tall against flyers.
const BODY = [[0.84, 1.1], [1.06, 0.68], [0.98, 0.88], [0.88, 0.98], [0.74, 1.24]]
const KIND_NAMES = ['shot', 'siege', 'splash', 'slow', 'air']

// Player color for races whose own style has none: a pennant on towers and a small banner on walls.
const PLAIN = 'EUNMDPQSYZ'
const pennant = (m, z) => {
  m.tube('door', [[[-38, 34, z - 6], 2.5], [[-38, 34, z + 62], 2]], 4)
  m.solid('team', [[-38, 34, z + 60], [-38, 34, z + 34], [-32, 74, z + 47]], [[-36, 34, z + 60], [-36, 34, z + 34], [-30, 74, z + 47]])
}

// The custom races wear the game's own painted textures (Matt), as their buildings do.
const PAINTED = {
  B: { rock: GAME.masonry, iron: GAME.iron, steel: GAME.steel, door: GAME.beam, metal: GAME.steel },
  N: { shell: GAME.shell, coral: GAME.redshell, scale: GAME.serpent, door: GAME.scales, metal: GAME.tide },
  M: { drift: GAME.bamboo, thatch: GAME.reed, fish: GAME.scales, door: GAME.driftwood, net: GAME.moss, metal: GAME.bone },
  D: { stone: GAME.crag, trim: GAME.bronze, door: GAME.post, metal: GAME.bronze },
  P: { red: GAME.redwood, plaster: GAME.plaster, tile: GAME.jade, stone: GAME.cobble, door: GAME.planks, metal: GAME.gold },
  Y: { stone: GAME.ivory, roof: GAME.violet, fret: GAME.lattice, arch: GAME.arcade, base: GAME.marbled, gold: GAME.gold, door: GAME.planks, metal: GAME.steel },
  Z: { log: GAME.log, canvas: GAME.hide, stone: GAME.boulder, roof: GAME.thatch, door: GAME.planks, metal: GAME.steel },
  S: { trunk: GAME.bark, moss: GAME.moss, horn: GAME.bone, stone: GAME.boulder, door: GAME.planks, metal: GAME.steel },
  Q: { bramble: GAME.bark, thorn: GAME.bone, mud: GAME.cliff, bone: GAME.bone, hide: GAME.leather, stone: GAME.masonry, door: GAME.planks, metal: GAME.iron },
}
const files = {}, TEXTURES = {}
const add = (name, t) => { const path = `${FOLDER}eg-${name}.blp`; TEXTURES[path] = t; files[path] = t.blp; return path }
const COMMON = { ice: add('ice', veins([70, 150, 220], [236, 252, 255], 91)), cold: add('cold', halo([70, 160, 255])) }
const LIGHT = { fire: { unlit: true, tile: 48 }, ice: { unlit: true, tile: 48 }, crystal: { unlit: true, tile: 56 }, glow: { filter: 'glow', twoSided: true, pulse: [0.45, 1] }, cold: { filter: 'glow', twoSided: true, pulse: [0.45, 1] } }
const heights = [92, 106, 120], POST = 24, INNER = 128 - POST * 2

// Models by race letter and name: wall1-3 (along x in the game), side1-3 (along y), stub1-3, gate1-3 (the door), gatewide1-3 and gatedeep1-3 (its building, along x and y), and the kinds of tower with 1-3.
const MODELS = {}, launch = {}
for (const [race, skin] of Object.entries(SKINS)) {
  const paths = { ...COMMON }, known = new Map()
  for (const [name, t] of Object.entries(skin.textures)) { if (PAINTED[race]?.[name]) continue; if (!known.has(t)) known.set(t, add(`${race}-${name}`, t)); paths[name] = known.get(t) }
  const start = (name) => {
    const m = new Model(`Eg${race}${name}`)
    m.birth = true
    for (const [part, path] of Object.entries(paths)) m.material(part, { texture: path, ...LIGHT[part] })
    for (const [part, piece] of Object.entries(PAINTED[race] || {})) m.material(part, piece)
    return m.material('team', PAINTED[race] ? GAME.cloth : { team: true, twoSided: true })
  }
  const keep = (name, m) => { MODELS[`${race}-${name}`] = m; files[fileOf(race, name)] = m.save() }
  for (const tier of [1, 2, 3]) {
    const high = heights[tier - 1], wall = start('Wall' + tier), side = start('Side' + tier), stub = start('Stub' + tier), gate = start('Gate' + tier)
    const make = (m) => { skin.wall(m, INNER, high, tier); for (const end of [-1, 1]) skin.post(m, end * (128 - POST), POST, high + 10, tier); if (PLAIN.includes(race)) both(m, () => banner(m, 32, 0, high * 0.72, 9, 22)) }
    make(wall)
    side.place(([x, y, z]) => [y, -x, z], () => make(side)) // the same wall turned a quarter, because buildings always face the same way
    skin.post(stub, 0, POST, high + 10, tier)
    const under = high - 12, width = 16, half = 128 - width * 2
    // still: true for the building, which is only seen shut, while it is placed and built. The door that opens takes over then.
    const makeGate = (gate, still) => {
      // Doors belong to no player, so a gate has no team color.
      gate.materials.set('team', { tile: 64, filter: 'solid', ...(PAINTED[race]?.metal || { texture: paths.metal }), team: false, twoSided: true })
      for (const end of [-1, 1]) {
        gate.place(([x, y, z]) => [x, end * (128 - width) + y, z], () => skin.post(gate, 0, width, high + 10, tier))
        const leaf = () => {
          const y = (v) => end * (half - v), slab = (material, x, a, b, low, up) => gate.box(material, [-x, Math.min(y(a), y(b)), low], [x, Math.max(y(a), y(b)), up])
          slab('door', 5, 1, half - 1, 3, under - 2)
          for (const z of [16, under - 24]) slab('metal', 7, 0, half * 0.86, z, z + 9)
          slab('metal', 7, half - 7, half - 1, 3, under - 2)
          if (tier > 1) for (const z of spread(tier, 30, under - 26)) both(gate, () => gate.tube('metal', [[[6, y(half * 0.45), z], 5], [[17, y(half * 0.45), z], 0]], 5))
        }
        if (still) leaf()
        else gate.leaf([0, end * half, 0], end * 84, leaf)
      }
      skin.beam(gate, half, under, tier)
    }
    gate.birth = false
    makeGate(gate, false)
    const wide = start('GateWide' + tier), deep = start('GateDeep' + tier)
    makeGate(wide, true)
    deep.place(([x, y, z]) => [y, -x, z], () => makeGate(deep, true))
    keep('gatewide' + tier, wide); keep('gatedeep' + tier, deep)
    keep('wall' + tier, wall); keep('side' + tier, side); keep('stub' + tier, stub); keep('gate' + tier, gate)
  }
  const tower = (name, tier, tall, kind) => {
    const m = start(name), [wide, up] = BODY[kind] || [1, 1], high = Math.round(tall * up)
    m.place(([x, y, z]) => [x * wide, y * wide, z], () => skin.shaft(m, high, tier))
    if (PLAIN.includes(race) || race === 'B') pennant(m, high)
    if (kind !== undefined) at(m, [0, 0, high], 0.85 + tier * 0.15, () => WEAPONS[race][kind](m, tier))
    launch[`${race}-${name}`] = high + 40
    keep(name, m)
  }
  KIND_NAMES.forEach((name, kind) => { for (const tier of [1, 2, 3]) tower(name + tier, tier, [128, 152, 178][tier - 1], kind) })
}
function fileOf(race, name) { return `${FOLDER}eg-${race.toLowerCase()}-${name}.mdx` }

module.exports = { MODELS, TEXTURES, KIND_NAMES, RACES: Object.keys(SKINS), files, fileOf, launch }
