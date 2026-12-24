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

module.exports = { texture, noise, rough, hash, mix, shade }
