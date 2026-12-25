// Textures drawn by code. paint(x, y) gives [r, g, b] for a pixel. They repeat, so patterns should tile.
const blp = require('../blp')

// Smooth noise that tiles: cells per side, and a seed. 0 to 1.
const hash = (x, y, seed) => { const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v) }
const smooth = (t) => t * t * (3 - 2 * t)
const noise = (x, y, size, cells, seed) => {
  const u = (x / size) * cells, v = (y / size) * cells, i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j)
  const at = (p, q) => hash((i + p) % cells, (j + q) % cells, seed)
  return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b
}
const rough = (x, y, size, seed) => noise(x, y, size, 4, seed) * 0.4 + noise(x, y, size, 12, seed + 1) * 0.35 + noise(x, y, size, 40, seed + 2) * 0.25
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)))
const shade = (c, f) => c.map((v) => Math.max(0, Math.min(255, v * f)))

// 256 colors that fit the picture: keeps splitting the group with the widest range of a color.
function palette(colors) {
  const groups = [colors]
  while (groups.length < 256) {
    let best = [0]
    groups.forEach((g, i) => {
      if (g.length < 2) return
      for (let c = 0; c < 3; c++) {
        let low = 255, high = 0
        for (const p of g) { low = Math.min(low, p[c]); high = Math.max(high, p[c]) }
        if (high - low > best[0]) best = [high - low, i, c]
      }
    })
    if (!best[0]) break
    const [, i, c] = best, g = groups[i].sort((p, q) => p[c] - q[c]), half = g.length >> 1
    groups.splice(i, 1, g.slice(0, half), g.slice(half))
  }
  return groups.map((g) => [0, 1, 2].map((c) => Math.round(g.reduce((s, p) => s + p[c], 0) / g.length)))
}

function texture(size, paint) {
  const levels = [Array.from({ length: size * size }, (_, i) => paint(i % size, Math.floor(i / size)).map((v) => Math.max(0, Math.min(255, Math.round(v)))))]
  for (let s = size / 2; s >= 1; s /= 2) {
    const up = levels[levels.length - 1]
    levels.push(Array.from({ length: s * s }, (_, i) => {
      const x = (i % s) * 2, y = Math.floor(i / s) * 2, four = [up[y * s * 2 + x], up[y * s * 2 + x + 1], up[(y + 1) * s * 2 + x], up[(y + 1) * s * 2 + x + 1]]
      return [0, 1, 2].map((c) => Math.round(four.reduce((sum, p) => sum + p[c], 0) / 4))
    }))
  }
  const colors = palette(levels[0].slice()), known = new Map()
  const index = (p) => {
    const k = p.join()
    if (!known.has(k)) known.set(k, colors.reduce((best, c, i) => { const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2; return d < best[0] ? [d, i] : best }, [1e9, 0])[1])
    return known.get(k)
  }
  return { size, rgb: levels[0], blp: blp(size, size, colors, levels.map((l) => Buffer.from(l.map(index)))) }
}

// Noise with its own number of cells in each direction, for wood grain and the like.
const grain = (x, y, size, across, down, seed) => {
  const u = (x / size) * across, v = (y / size) * down, i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j)
  const at = (p, q) => hash((i + p) % across, (j + q) % down, seed)
  return (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b
}

// Ready-made surfaces. Each takes colors and gives a texture.
const surfaces = {
  // Cut stone in rows, with moss, frost or dirt of another color.
  blocks: (color, stain, amount = 0.4, seed = 1, rows = 4) => texture(128, (x, y) => {
    const h = 128 / rows, row = Math.floor(y / h), sx = (x + (row % 2) * 32) % 128, bx = sx % 64, by = y % h
    let c = shade(color, (0.66 + rough(x, y, 128, seed) * 0.6) * (0.86 + hash(Math.floor(sx / 64), row, seed) * 0.26))
    c = mix(c, stain, (noise(x, y, 128, 7, seed + 5) - 1 + amount) * 3)
    const edge = Math.min(bx, by, 63 - bx, h - 1 - by) + (noise(x, y, 128, 18, seed + 6) - 0.5) * 2
    return edge < 1 ? shade(c, 0.38) : by < 3 || bx < 3 ? shade(c, 1.25) : c
  }),
  // Boards or logs with upright grain.
  wood: (color, seed = 1, boards = 4) => texture(128, (x, y) => {
    const w = 128 / boards, board = Math.floor(x / w), bx = x % w
    const c = shade(color, (0.5 + grain(x, y, 128, 40, 4, seed) * 0.5 + grain(x, y, 128, 16, 8, seed + 1) * 0.35) * (0.8 + hash(board, 1, seed) * 0.4))
    return bx < 1.5 ? shade(c, 0.3) : bx < 4 ? shade(c, 1.2) : c
  }),
  // Rough bark, bone, coral or hide: ridges along the length.
  ridges: (dark, light, seed = 1, across = 14, down = 5) => texture(128, (x, y) => {
    const v = grain(x, y, 128, across, down, seed) * 0.6 + rough(x, y, 128, seed + 3) * 0.5
    return mix(dark, light, (v - 0.2) * 1.5)
  }),
  // Overlapping scales: roof tiles, fish, shells.
  scales: (color, edgeColor, seed = 1, size = 16) => texture(128, (x, y) => {
    const row = Math.floor(y / size), sx = (x + (row % 2) * (size / 2)) % 128, bx = (sx % size) - size / 2, by = y % size
    const round = Math.hypot(bx, Math.max(0, by - size / 2)) / (size / 2)
    const c = shade(color, (0.7 + rough(x, y, 128, seed) * 0.4) * (0.6 + (by / size) * 0.7) * (0.85 + hash(Math.floor(sx / size), row, seed) * 0.3))
    return round > 1 ? shade(color, 0.3) : round > 0.82 ? mix(c, edgeColor, 0.6) : c
  }),
  // Worn metal, plaster or anything else without a pattern.
  plain: (color, stain, amount = 0.3, seed = 1) => texture(64, (x, y) => mix(shade(color, 0.6 + rough(x, y, 64, seed) * 0.8), stain, (noise(x, y, 64, 5, seed + 4) - 1 + amount) * 3)),
  // Bright veins, for fire, crystals and runes.
  veins: (deep, bright, seed = 1) => texture(64, (x, y) => mix(deep, bright, 1 - Math.abs(noise(x, y, 64, 5, seed) * 0.65 + noise(x, y, 64, 11, seed + 1) * 0.35 - 0.5) * 5)),
  // Soft light, black at the edge.
  halo: (color) => texture(32, (x, y) => shade(color, Math.max(0, 1 - Math.hypot(x - 15.5, y - 15.5) / 15) ** 2 * 0.8)),
}

module.exports = { surfaces, grain, texture, noise, rough, hash, mix, shade }
