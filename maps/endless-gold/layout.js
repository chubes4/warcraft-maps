// The ground plan: a star (Matt, Chubes). Ten bases around the arena in the middle, each with its own straight stone road to it, all
// of the same length, and the enemy fortress top right with the eleventh. Everything is in tiles of 128 units.
// An elevated wall with ramps on the inside runs all the way around each base. Forest fills the land between the roads.
const assert = require('assert')

const SIZE = 224 // the game wants a multiple of 32, so the edge takes what is left over
const EDGE = { left: 6, right: 6, bottom: 4, top: 8 } // unplayable tiles
const LEFT = EDGE.left - SIZE / 2, RIGHT = SIZE / 2 - EDGE.right, BOTTOM = EDGE.bottom - SIZE / 2, TOP = SIZE / 2 - EDGE.top
const RING = 6 // thickness of the wall. The outer tiles are cliff, the four between are the walkway.
const ROAD = 6 // half the width of a road
const MINE = [6, 6.5] // from hall to mine, middle to middle. The game's own melee maps use 6.0 to 6.5.
const CENTER = [0, -2] // the playable area is 2 tiles off center

// bases.json lists them counterclockwise from the fortress. level: 1 easy, 2 medium, 3 hard. Harder bases have wider entrances (Matt).
const BASES = require('./bases.json')

// The enemy fortress is a hill: a terrace one level up, a rampart around it two levels up, and a keep in the
// middle that is also two levels up. w and h are the half size of the hill.
// The ramps of the keep are not in line with the ramps outside, so attackers cross the terrace under fire.
const KING = { name: 'Enemy fortress', region: 'wasteland', center: [79, 77], w: 23, h: 23, gates: [['s', 4, 7], ['w', 4, 7]], halls: [], mines: [], platforms: [] }
const RAMPART = 4 // points across
const KEEP = 9 // half size
const KEEP_RAMP = [-5, 2] // first and last point

const middle = (b) => b.center
const grid = new Map() // 'x,y' to 'T' or '#'; anything else is open ground
const key = (x, y) => x + ',' + y
const point = (k) => k.split(',').map(Number)
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const AROUND = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i, j]))

// A few overlapping waves: natural looking, and the same in every build. About -1 to 1.
const wave = (x, y, size, seed) => (Math.sin(x / size + seed + Math.sin(y / size * 0.8 + seed * 2) * 1.4) + Math.sin(y / size * 1.1 - seed + Math.sin(x / size * 0.7 - seed) * 1.4)) / 2

// The star. The plane around the palace is cut into equal sectors: number 0 is the fortress, the others are the bases.
const HUB = 30 // radius of the open middle
const REACH = 54 // from the palace to every entrance
const FAR = 118 // bases end here, so that those in the corners are not much larger than the others
const SECTOR = 2 * Math.PI / (BASES.length + 1), AXIS = Math.PI / 4
const sectorOf = (x, y) => { const a = (Math.atan2(y - CENTER[1], x - CENTER[0]) - AXIS + SECTOR / 2 + 4 * Math.PI) % (2 * Math.PI); return Math.min(BASES.length, Math.floor(a / SECTOR)) }
BASES.forEach((b, i) => {
  const a = AXIS + (i + 1) * SECTOR, c = Math.cos(a), s = Math.sin(a)
  b.way = [c, s]
  b.door = [Math.round(CENTER[0] + c * REACH), Math.round(CENTER[1] + s * REACH)]
  b.front = Math.abs(c) > Math.abs(s) ? (c > 0 ? 'w' : 'e') : (s > 0 ? 's' : 'n') // the side of the entrance
})
const inKingLand = (x, y) => x > KING.center[0] - KING.w - 10 && y > KING.center[1] - KING.h - 10
// The roads. Each narrows halfway to the middle, a natural choke point.
const NARROW = 4.5
const isRoad = (x, y) => {
  const dx = x + 0.5 - CENTER[0], dy = y + 0.5 - CENTER[1], r = Math.hypot(dx, dy)
  if (r < HUB) return true
  if (dx > 0 && dy > 0 && Math.abs(dx - dy) / Math.SQRT2 < ROAD && dx < 54 && dy < 54) return true
  const [kx, ky] = KING.center, u = x - kx, v = y - ky
  if (u >= -KING.w - 10 && u < 14 && v >= -KING.h - 10 && v < -KING.h - 1 || v >= -KING.h - 10 && v < 14 && u >= -KING.w - 10 && u < -KING.w - 1) return true
  const b = BASES[sectorOf(x, y) - 1]
  if (!b) return false
  const along = dx * b.way[0] + dy * b.way[1], aside = Math.abs(dy * b.way[0] - dx * b.way[1])
  return along < REACH + 4 && aside < (Math.abs(along - (HUB + REACH) / 2) < 3 ? NARROW : ROAD)
}
const ownerAt = (x, y) => {
  if (x < LEFT || x >= RIGHT || y < BOTTOM || y >= TOP) return null
  if (inKingLand(x, y)) return KING
  const b = BASES[sectorOf(x, y) - 1]
  if (!b || Math.hypot(x - CENTER[0], y - CENTER[1]) > FAR) return null
  const [dx, dy] = b.door
  return { s: y >= dy, n: y < dy, w: x >= dx, e: x < dx }[b.front] ? b : null
}

// The biggest piece of a set of tiles that hangs together.
function biggest(tiles) {
  const left = new Set(tiles)
  let best = []
  while (left.size) {
    const [first] = left, piece = [first]
    left.delete(first)
    for (let n = 0; n < piece.length; n++) {
      const [x, y] = point(piece[n])
      for (const [i, j] of STEPS) if (left.delete(key(x + i, y + j))) piece.push(key(x + i, y + j))
    }
    if (piece.length > best.length) best = piece
  }
  return new Set(best)
}

const disc = (radius) => { const d = []; for (let i = -radius; i <= radius; i++) for (let j = -radius; j <= radius; j++) if (Math.hypot(i, j) < radius + 0.5) d.push([i, j]); return d }
const spread = (tiles, shape) => { // everything within reach of a set of tiles
  const to = new Set()
  for (const k of tiles) { const [x, y] = point(k); for (const [i, j] of shape) to.add(key(x + i, y + j)) }
  return to
}
const RIM = disc(RING)
const squares = new Set() // the open ground in front of the entrances, see below
function makeRoom(b) {
  // The room inside the wall: land that is far enough from everybody else's.
  const own = new Set(), foreign = new Set()
  for (let x = LEFT; x < RIGHT; x++) for (let y = BOTTOM; y < TOP; y++) if (ownerAt(x, y) === b) own.add(key(x, y))
  for (const k of own) { const [x, y] = point(k); for (const [i, j] of STEPS) if (!own.has(key(x + i, y + j))) foreign.add(key(x + i, y + j)) }
  const near = spread(foreign, disc(RING + 1))
  for (const k of spread(squares, RIM)) near.add(k)
  let room = new Set([...own].filter((k) => !near.has(k)))
  // Drop spikes and fill nicks, so the cliffs run smoothly.
  for (let i = 0; i < 6; i++) {
    const count = (k) => { const [x, y] = point(k); return STEPS.filter(([p, q]) => room.has(key(x + p, y + q))).length }
    const fill = [...spread(room, STEPS)].filter((k) => !room.has(k) && count(k) >= 3 && !(squares.size && near.has(k))), drop = [...room].filter((k) => count(k) <= 1)
    fill.forEach((k) => room.add(k)); drop.forEach((k) => room.delete(k))
  }
  b.room = biggest(room)
  b.wall = wallOf(b)
  assert(b.room.size > 500, b.name + ' has no room: ' + b.room.size)
}
const wallOf = (b) => {
  const border = [...b.room].filter((k) => { const [x, y] = point(k); return !AROUND.every(([i, j]) => b.room.has(key(x + i, y + j))) })
  return new Set([...spread(border, RIM)].filter((k) => !b.room.has(k)))
}
BASES.forEach(makeRoom)
let walls = new Set(BASES.flatMap((b) => [...b.wall]))
const inside = (b, x, y) => b.room.has(key(x, y)) // tiles of the map

// Straight pieces of wall. side is where the outside is, edge the row or column of the first wall tile.
// out counts tiles away from the base: 0 is that first tile, -1 the last one inside.
const tileAt = (side, edge, along, out) => ({ n: [along, edge + out], s: [along, edge - out], e: [edge + out, along], w: [edge - out, along] })[side]
const pointAt = (side, edge, along, out) => ({ n: [along, edge + out], s: [along, edge + 1 - out], e: [edge + out, along], w: [edge + 1 - out, along] })[side]
const gateTiles = (b, { side, edge, start, width }) => Array.from({ length: width * RING }, (_, i) => tileAt(side, edge, start + (i % width), Math.floor(i / width)))
const OUT = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0] }
// Places for a straight piece of this length: the border may bend there by up to `most` tiles, which are
// filled up with room. An entrance also needs open road in front of it.
function straights(b, length, most, needsRoad) {
  const found = []
  for (const k of b.room) {
    const [x, y] = point(k)
    for (const side of 'nesw') {
      const [ox, oy] = OUT[side], upright = ox !== 0
      if (inside(b, x + ox, y + oy)) continue
      const along = upright ? y : x, edge = upright ? x + ox : y + oy
      for (const start of [along, along - Math.floor(length / 2), along - length + 1]) {
        const fill = []
        let ok = true
        for (let a = start; ok && a < start + length; a++) {
          let bend = 0
          while (bend <= most && !b.room.has(key(...tileAt(side, edge, a, -1 - bend)))) fill.push(key(...tileAt(side, edge, a, -1 - bend++)))
          ok = bend <= most
          for (let out = -most - 5; ok && out < -bend; out++) ok = b.room.has(key(...tileAt(side, edge, a, out)))
          for (let out = 0; ok && out < RING; out++) {
            const [tx, ty] = tileAt(side, edge, a, out)
            ok = !b.room.has(key(tx, ty)) && tx >= LEFT && tx < RIGHT && ty >= BOTTOM && ty < TOP
          }
          if (needsRoad) for (let out = RING; ok && out < RING + 6; out++) {
            const [tx, ty] = tileAt(side, edge, a, out)
            ok = !walls.has(key(tx, ty)) && !inFort(tx, ty) && tx >= LEFT && tx < RIGHT && ty >= BOTTOM && ty < TOP
          }
        }
        if (ok) found.push({ side, edge, start, fill })
      }
    }
  }
  return found
}
const inFort = (x, y) => Math.max(Math.abs(x - KING.center[0]), Math.abs(y - KING.center[1])) < KING.w + 3
const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])

const ramps = new Set() // map points that belong to a ramp
const fortTile = (side, along, out) => { const [x, y] = { s: [along, -KING.h - 1 - out], w: [-KING.w - 1 - out, along] }[side]; return [x + KING.center[0], y + KING.center[1]] }
const DOOR = [0, 7, 8, 10] // width of an entrance by level (Chubes: about 15% less than 8, 10 and 12)
const RAMP = 8 // length of straight wall for a ramp
const doorMiddle = (g) => tileAt(g.side, g.edge, g.start + Math.floor(g.width / 2), 0)
const foot = (s) => tileAt(s.side, s.edge, s.start + 4, 0)
// In front of the entrance the road widens a little. The armies of the base appear there.
const SQUARE = { along: 16, deep: 9 }
const squareOf = (d) => Array.from({ length: SQUARE.along * SQUARE.deep }, (_, i) =>
  tileAt(d.side, d.edge, d.start + Math.floor((d.width - SQUARE.along) / 2) + (i % SQUARE.along), RING + Math.floor(i / SQUARE.along)))
const onMap = ([x, y]) => x >= LEFT && x < RIGHT && y >= BOTTOM && y < TOP && !inFort(x, y)
// One entrance per base (Chubes), at the end of its road.
for (const b of BASES) {
  const width = DOOR[b.level]
  const options = straights(b, width + 4, 2, true).filter((d) => d.side === b.front).map((d) => ({ ...d, start: d.start + 2, width }))
  const off = (d) => far(doorMiddle(d), b.door) + d.fill.length / 4
  b.main = options.sort((p, q) => off(p) - off(q))[0]
  assert(b.main, b.name + ' has no place for an entrance')
  for (const t of squareOf(b.main)) if (onMap(t)) squares.add(key(...t))
}
for (const b of BASES) b.main.fill.forEach((k) => b.room.add(k))

// Passages (Chubes): a straight way through the walls between neighboring bases, with a gate in the middle that only the script opens.
// The two bases beside the fortress have none between them. across: how the way runs, line: its first row or column, from and to: its first and last tile.
const PASS = 4 // tiles wide
const passages = []
BASES.slice(1).forEach((b, i) => {
  const a = BASES[i], found = []
  for (const across of [true, false]) for (const [m, n] of [[a, b], [b, a]]) for (let line = BOTTOM; line < TOP - PASS; line++) {
    const rows = Array.from({ length: PASS }, (_, w) => line + w), tile = (t, r) => (across ? [t, r] : [r, t])
    const has = (o, t) => rows.every((r) => inside(o, ...tile(t, r)))
    for (let from = LEFT; from < RIGHT; from++) {
      if (!has(m, from - 1) || rows.every((r) => inside(m, ...tile(from, r)))) continue
      let to = from
      while (to < from + 32 && !has(n, to + 1)) to++
      if (to === from + 32) continue
      // Room to walk at both ends, and nothing else in the way.
      const ends = [...Array(6).keys()].every((d) => [-1, 0, 1, 2, 3, 4].every((w) => inside(m, ...tile(from - 2 - d, line + w)) && inside(n, ...tile(to + 2 + d, line + w))))
      const middle = tile((from + to) / 2, line + 1.5)
      if (!ends || [a, b].some((o) => far(doorMiddle(o.main), middle) < 26)) continue
      const rim = Math.min(...[a, b].map((o) => Math.min(...[...o.room].filter((k) => { const [x, y] = point(k); return (across ? y < line - 8 || y > line + 12 : x < line - 8 || x > line + 12) }).map((k) => far(point(k), middle)))))
      found.push({ a, b, across, line, from, to, score: to - from + Math.abs(rim - 12) / 4 })
    }
  }
  const way = found.sort((p, q) => p.score - q.score)[0]
  assert(way, a.name + ' and ' + b.name + ' have no place for a passage')
  const tile = (t, r) => (way.across ? [t, r] : [r, t]), room = (k) => a.room.has(k) || b.room.has(k)
  way.tiles = []; way.sides = []; way.mouths = []
  for (let t = way.from - 6; t <= way.to + 6; t++) for (let w = -3; w < PASS + 3; w++) {
    const k = key(...tile(t, way.line + w)), inner = w >= 0 && w < PASS
    if (room(k)) { if (w >= -1 && w <= PASS) way.mouths.push(k) } else if (inner) way.tiles.push(k); else if (t >= way.from && t <= way.to) way.sides.push(k)
  }
  way.middle = tile(Math.round((way.from + way.to + 1) / 2), way.line + PASS / 2)
  passages.push(way)
})
const passageTiles = new Set(passages.flatMap((p) => p.tiles)), mouths = new Set(passages.flatMap((p) => p.mouths))

for (const b of BASES) {
  const width = DOOR[b.level]
  b.gates = [b.main]
  for (const g of b.gates) g.fill.forEach((k) => b.room.add(k))

  // Ramps: one on both sides of each entrance, then more all the way around.
  b.platforms = []
  let candidates = straights(b, RAMP, 2, false)
  const spots = () => candidates = candidates.filter((s) => {
    const mine = Array.from({ length: RAMP }, (_, i) => tileAt(s.side, s.edge, s.start + i, 0))
    const clear = (t, side, edge, from, to) => mine.every((p) => { for (let a = from; a <= to; a++) if (far(p, tileAt(side, edge, a, 0)) < 2) return false; return true })
    return mine.every((p) => passages.every((way) => way.tiles.every((k) => far(p, point(k)) >= 4))) && b.gates.every((g) => clear(s, g.side, g.edge, g.start, g.start + width - 1)) && b.platforms.every((p) => clear(s, p.side, p.edge, p.start, p.start + RAMP - 1) && far(foot(p), foot(s)) > 11)
  })
  const add = (s) => { s.fill.forEach((k) => b.room.add(k)); b.platforms.push(s) }
  for (const g of b.gates) {
    for (const dir of [-1, 1]) {
      const [gx, gy] = doorMiddle(g), upright = 'ew'.includes(g.side)
      const beside = spots().filter((s) => ((upright ? foot(s)[1] - gy : foot(s)[0] - gx)) * dir > 0 && far(foot(s), [gx, gy]) < 24)
      const next = beside.sort((p, q) => far(foot(p), [gx, gy]) + p.fill.length - far(foot(q), [gx, gy]) - q.fill.length)[0]
      if (next) add(next)
    }
  }
  // A passage cuts the walkway, so it has a ramp on both sides too.
  for (const way of passages.filter((w) => w.a === b || w.b === b)) {
    const past = (s) => foot(s)[way.across ? 1 : 0] - way.middle[way.across ? 1 : 0], near = (s) => far(foot(s), way.middle)
    for (const dir of [-1, 1]) {
      if (b.platforms.some((s) => past(s) * dir > 0 && near(s) < 26)) continue
      const next = spots().filter((s) => past(s) * dir > 0 && near(s) < 40).sort((p, q) => near(p) - near(q))[0]
      if (next) add(next)
    }
  }
  for (;;) {
    const gap = (s) => Math.min(99, ...b.platforms.map((p) => far(foot(p), foot(s)))) - s.fill.length / 4
    const next = spots().map((s) => [gap(s), s]).sort((p, q) => q[0] - p[0])[0]
    if (!next || next[0] < 20) break
    add(next[1])
  }
}

for (const b of BASES) b.wall = wallOf(b)
// Rock closes the gap between the two walls beside a passage.
for (const way of passages) for (const k of [...way.tiles, ...way.sides]) if (!BASES.some((b) => b.wall.has(k) || b.room.has(k))) way.a.wall.add(k)
walls = new Set(BASES.flatMap((b) => [...b.wall]))
const doorway = new Set(BASES.flatMap((b) => b.gates.flatMap((g) => gateTiles(b, g))).map(([x, y]) => key(x, y)))
for (const k of passageTiles) doorway.add(k)
for (const b of BASES) {
  const width = DOOR[b.level], gates = doorway, at = doorMiddle
  const xs = [...b.room].map((k) => point(k)[0]), ys = [...b.room].map((k) => point(k)[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1
  b.center = [Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2)]
  b.w = Math.ceil((x1 - x0) / 2)
  b.h = Math.ceil((y1 - y0) / 2)
  for (const k of b.wall) {
    const [x, y] = point(k)
    if (!gates.has(k)) grid.set(k, AROUND.every(([i, j]) => b.wall.has(key(x + i, y + j)) && !gates.has(key(x + i, y + j))) ? '^' : '#')
  }
  const used = new Set(mouths) // tiles inside that must stay open
  for (const { side, edge, start } of b.platforms) {
    for (let i = 1; i < 7; i++) {
      const slope = i >= 2 && i <= 4
      grid.set(key(...tileAt(side, edge, start + i, -1)), slope ? 'r' : 'x')
      if (slope) grid.set(key(...tileAt(side, edge, start + i, 0)), 'R')
      for (let out = -5; out < 0; out++) used.add(key(...tileAt(side, edge, start + i, out)))
    }
    // A ramp is four points wide and three long: one high and two low.
    for (let i = 2; i <= 5; i++) for (let out = -1; out <= 1; out++) ramps.add(key(...pointAt(side, edge, start + i, out)))
  }
  for (const g of b.gates) for (let i = -1; i <= width; i++) for (let out = -9; out < 0; out++) used.add(key(...tileAt(g.side, g.edge, g.start + i, out)))

  // Halls, mines and groves find their own places. Offsets are from the middle.
  const free = (x, y) => b.room.has(key(x, y)) && !used.has(key(x, y))
  const fits = (x, y, half, half2 = half) => {
    for (let i = -half; i < half; i++) for (let j = -half2; j < half2; j++) if (!free(x + i, y + j)) return false
    return true
  }
  const toGates = (p) => Math.min(...b.gates.map((g) => far(p, at(g))))
  const space = (x, y) => { let n = 3; while (n < 10 && fits(x, y, n + 1)) n++; return n } // open ground around a spot
  const sites = [...b.room].map(point).filter(([x, y]) => (x + y * 2) % 3 === 0 && fits(x, y, 4)).map((p) => [p, space(...p) * 1.5 + Math.min(toGates(p), 22) * 0.5])
  let pair = [-1]
  for (const [p, a] of sites) {
    for (const [q, c] of sites) {
      const apart = far(p, q)
      if (apart < 17) continue
      const score = (a * 1.7 + c * 0.3) + Math.min(apart, 24)
      if (score > pair[0]) pair = [score, p, q]
    }
  }
  assert(pair[1], b.name + ' has no place for two halls')
  const halls = pair.slice(1)
  const take = (x0, y0, x1, y1) => { for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) used.add(key(x, y)) }
  for (const [x, y] of halls) take(x - 3, y - 5, x + 3, y + 3)
  const mines = halls.map((h) => {
    const options = []
    for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
      const p = [h[0] + i, h[1] + j], d = Math.hypot(i, j)
      if (d < MINE[0] || d > MINE[1] || !fits(...p, 2)) continue
      options.push([toGates(p) - Math.min(Math.abs(i), Math.abs(j)) + Math.min(...halls.filter((o) => o !== h).map((o) => far(o, p)), 14), p])
    }
    assert(options.length, b.name + ' has no place for a mine')
    const p = options.sort((s, t) => t[0] - s[0])[0][1]
    take(p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3)
    // Keep the way between hall and mine open.
    for (let t = 0; t <= 1; t += 0.1) { const x = Math.round(h[0] + (p[0] - h[0]) * t), y = Math.round(h[1] + (p[1] - h[1]) * t); take(x - 2, y - 2, x + 2, y + 2) }
    return p
  })
  b.groves = halls.map((h) => {
    const options = []
    for (const [w2, h2] of [[5, 2], [2, 5], [4, 2], [2, 4], [3, 2], [2, 3], [2, 2]]) {
      for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) {
        const p = [h[0] + i, h[1] + j], gap = Math.max(Math.abs(i) - w2, Math.abs(j) - h2)
        if (gap < 4 || gap > 6 || far(p, h) > 11 || !fits(...p, w2, h2)) continue
        options.push([w2 * h2 * 4 + toGates(p) - gap * 3, p, w2, h2])
      }
    }
    assert(options.length, b.name + ' has no place for trees')
    const [, [x, y], w2, h2] = options.sort((s, t) => t[0] - s[0])[0]
    take(x - w2 - 1, y - h2 - 1, x + w2 + 1, y + h2 + 1)
    return [x - w2, y - h2, x + w2, y + h2]
  })
  for (const [x0, y0, x1, y1] of b.groves) for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) grid.set(key(x, y), 'T')
  // More trees in the corners, where they are in nobody's way.
  for (const k of b.room) {
    const [x, y] = point(k)
    if (!free(x, y)) continue
    const wallsNear = (dx, dy) => [1, 2, 3, 4, 5].some((d) => b.wall.has(key(x + d * dx, y + d * dy)) && !gates.has(key(x + d * dx, y + d * dy)))
    if ((wallsNear(1, 0) || wallsNear(-1, 0)) && (wallsNear(0, 1) || wallsNear(0, -1))) grid.set(k, 'T')
  }
  const offset = ([x, y]) => [x - b.center[0], y - b.center[1]]
  b.halls = halls.map(offset)
  b.mines = mines.map((m) => [offset(m)])
  b.double = Boolean(b.double)
}

// Forest along the roads, three trees deep, and woods here and there behind it. Every single tree costs the game something.
{
  const rooms = new Set(BASES.flatMap((b) => [...b.room])), open = new Set()
  for (let x = LEFT; x < RIGHT; x++) for (let y = BOTTOM; y < TOP; y++) if (isRoad(x, y) || squares.has(key(x, y))) open.add(key(x, y))
  for (const k of doorway) for (const [i, j] of disc(3)) { const [x, y] = point(k); open.add(key(x + i, y + j)) }
  const beside = spread(open, disc(3))
  for (let x = LEFT; x < RIGHT; x++) for (let y = BOTTOM; y < TOP; y++) {
    const k = key(x, y)
    if (open.has(k) || walls.has(k) || rooms.has(k) || inFort(x, y)) continue
    if (beside.has(k) || wave(x, y, 6, 9) > 0.45) grid.set(k, 'T')
  }
}

const isRamp = (x, y) => ramps.has(key(x, y))
const WALKABLE = '^Rr'
const blocks = (k) => grid.has(k) && !WALKABLE.includes(grid.get(k))

// A map point rises when all four tiles around it are high.
const raised = (x, y) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].every(([i, j]) => '#^R'.includes(grid.get(key(x + i, y + j)) || '-'))

// How high a point of the fortress is, counted from the middle.
function fortHeight(x, y) {
  const ax = Math.abs(x), ay = Math.abs(y)
  if (Math.max(ax, ay) <= KEEP && ax + ay <= 2 * KEEP - 2) return 2
  if (Math.max(ax, ay) > KING.w || ax + ay > 2 * KING.w - 6) return 0
  // The rampart opens at the gatehouses, three points to each side of a ramp.
  const opening = KING.gates.some(([side, start, width]) => {
    const [along, out] = side === 's' ? [x, -y] : [y, -x]
    return out > KEEP && along >= start - 3 && along <= start + width + 3
  })
  if (opening) return 1
  const edge = KING.w - RAMPART
  return Math.max(ax, ay) > edge || ax + ay > 2 * edge - 3 ? 2 : 1
}
{
  const [cx, cy] = middle(KING), slope = new Map()
  const addRamp = (side, from, to, edge) => {
    for (let along = from; along <= to; along++) {
      for (let out = 0; out <= 2; out++) ramps.add(side === 's' ? key(cx + along, cy - edge - out) : key(cx - edge - out, cy + along))
    }
    for (let along = from - 1; along <= to; along++) {
      for (let out = 1; out <= 2; out++) {
        const on = along >= from && along < to
        if (!on && out === 1) continue // the cliff beside the ramp
        slope.set(side === 's' ? key(along, -edge - out) : key(-edge - out, along), on ? (out === 1 ? 'R' : 'r') : 'x')
      }
    }
  }
  for (const [side, start, width] of KING.gates) {
    addRamp(side, start, start + width, KING.w)
    addRamp(side, KEEP_RAMP[0], KEEP_RAMP[1], KEEP)
  }
  for (let x = -KING.w - 3; x <= KING.w + 1; x++) {
    for (let y = -KING.h - 3; y <= KING.h + 1; y++) {
      const corners = [fortHeight(x, y), fortHeight(x + 1, y), fortHeight(x, y + 1), fortHeight(x + 1, y + 1)]
      const low = Math.min(...corners), high = Math.max(...corners)
      const outer = Math.max(Math.abs(x + 0.5), Math.abs(y + 0.5)) > KEEP + 1
      // Nobody walks on the rampart, or attackers would stand below it aiming at things they cannot reach.
      const kind = slope.get(key(x, y)) || (low !== high || (low === 2 && outer) ? '#' : low ? '^' : null)
      if (kind) grid.set(key(cx + x, cy + y), kind)
    }
  }
}
// The level of a map point: 0 is the ground.
function height(x, y) {
  const [cx, cy] = middle(KING)
  if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) <= KING.w + 3) return fortHeight(x - cx, y - cy)
  return raised(x, y) ? 1 : 0
}

// Regions give each part of the map its own ground and trees. ground is the main tile, a tile
// mixed into it, and the tile at entrances. A map can use 16 ground tiles and 2 cliff looks.
for (const b of BASES) b.big = BASES.filter((o) => o.room.size > b.room.size).length < 6 // the six largest

const REGIONS = {
  grassland: { ground: ['Lgrs', 'Ldrt', 'Ldrt'], cliff: 'CLdi', tree: 'LTlt', looks: 10 },
  forest: { ground: ['Agrs', 'Avin', 'Ldrt'], cliff: 'CLdi', tree: 'ATtr', looks: 5 },
  felwood: { ground: ['Cgrs', 'Cpos', 'Cpos'], cliff: 'CLdi', tree: 'CTtr', looks: 5 },
  autumn: { ground: ['Fgrs', 'Fdrt', 'Fdrt'], cliff: 'CLdi', tree: 'FTtw', looks: 10 },
  winter: { ground: ['Wsnw', 'Wsng', 'Wsng'], cliff: 'CWsn', tree: 'WTst', looks: 10 },
  desert: { ground: ['Zsan', 'Bdsr', 'Bdsr'], cliff: 'CLdi', tree: 'BTtw', looks: 10 },
  badlands: { ground: ['Bdrh', 'Bdsr', 'Ldrt'], cliff: 'CLdi', tree: 'BTtw', looks: 10 },
  ruins: { ground: ['Zgrs', 'Zsan', 'Zsan'], cliff: 'CLdi', tree: 'ZTtw', looks: 10 },
  wasteland: { ground: ['Idki', 'Bdrh', 'Idki'], cliff: 'CLdi', tree: 'ITtw', looks: 10 },
}
const PAVING = 'Ysqd' // light square stones, for the roads (Matt)
const GROUND = [...new Set([...Object.values(REGIONS).flatMap((r) => r.ground), PAVING])]
const CLIFFS = [...new Set(Object.values(REGIONS).map((r) => r.cliff))]
assert(GROUND.length <= 16 && CLIFFS.length <= 2, 'too many ground or cliff tiles')

// Borders wander a little, but stay in the lanes between bases.
function regionAt(x, y) {
  // Bent far more than the borders, and frayed at the edges, so regions run into each other (Matt).
  const fray = (Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) * 7 - 3.5
  const wx = x + wave(x, y, 9, 2) * 9 + fray, wy = y + wave(x, y, 9, 6) * 9 - fray
  if (inKingLand(x, y)) return REGIONS.wasteland
  const b = BASES[sectorOf(wx, wy) - 1]
  return REGIONS[b ? b.region : 'wasteland']
}

// The tiles of every entrance. The gates of the fortress are [side, start, width] from its middle.
const doorsOf = (b) => (b === KING ? KING.gates.map(([side, start, width]) => Array.from({ length: width * 7 }, (_, i) => fortTile(side, start + (i % width), Math.floor(i / width)))) : b.gates.map((g) => gateTiles(b, g)))
const doorTiles = (b) => doorsOf(b).flat()
const worn = new Set(passageTiles) // bare ground around entrances
for (const b of [...BASES, KING]) {
  for (const [x, y] of doorTiles(b)) {
    for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) worn.add(key(x + i, y + j))
  }
}
// Patches come from a few overlapping waves, so they look natural and never change between builds.
// A giant pot leaf under the arena (Chubes, Matt): frosted edge, green inside, dark veins, teeth along the sides. Only paint on the ground: nothing stands or moves
// differently because of it. The game's minimap shows it too, because build.js draws that from the ground.
const LEAF = [CENTER[0], CENTER[1] - 6] // where the seven leaflets meet
const LEAFLETS = [[90, 31], [57, 27], [123, 27], [24, 21], [156, 21], [-12, 13], [192, 13]] // direction, length
const inLeaf = (x, y) => {
  const dx = x - LEAF[0], dy = y - LEAF[1]
  if (Math.abs(dx) <= 0.5 && dy <= 0 && dy >= -11) return true // the stem
  return LEAFLETS.some(([angle, length]) => {
    const c = Math.cos(angle * Math.PI / 180), s = Math.sin(angle * Math.PI / 180), t = (dx * c + dy * s) / length
    const teeth = 1.12 - 0.34 * ((t * length / 4.5) % 1) // wide at the start of each tooth
    return t >= 0 && t <= 1 && Math.abs(dy * c - dx * s) <= length * 0.17 * Math.sin(Math.PI * t ** 0.8) * teeth + 0.3
  })
}
const onLeafEdge = (x, y) => STEPS.some(([i, j]) => inLeaf(x + i, y + j) !== inLeaf(x, y))
const onVein = (x, y) => LEAFLETS.some(([angle, length]) => {
  const c = Math.cos(angle * Math.PI / 180), s = Math.sin(angle * Math.PI / 180), dx = x - LEAF[0], dy = y - LEAF[1], t = (dx * c + dy * s) / length
  return t >= 0 && t < 0.88 && Math.abs(dy * c - dx * s) <= 0.55
})
// Which part of the leaf a tile is: edge, vein, green or null.
function leafAt(x, y) {
  if (inArena(x, y)) return null
  if (onLeafEdge(x, y)) return 'edge'
  if (!inLeaf(x, y)) return null
  return onVein(x, y) ? 'vein' : 'green'
}
const LEAF_GROUND = { edge: 'Wsnw', vein: 'Cgrs', green: 'Lgrs' } // snow stands out on every ground there

// The arena's floor: stone under the fountain and a stone ring around the fight.
const inArena = (x, y) => { const r = Math.hypot(x - CENTER[0], y - CENTER[1]); return r < 5 || Math.abs(r - 15) < 1 }
function groundAt(x, y) {
  if (inArena(x, y)) return GROUND.indexOf(PAVING)
  const leaf = leafAt(x, y)
  if (leaf) return GROUND.indexOf(LEAF_GROUND[leaf])
  const { ground } = regionAt(x, y)
  if (Math.hypot(x - CENTER[0], y - CENTER[1]) > HUB - 6 && !inFort(x, y) && (isRoad(x, y) || squares.has(key(x, y)))) return GROUND.indexOf(PAVING)
  const patch = Math.sin(x / 2.3 + Math.sin(y / 3.1) * 2) + Math.sin(y / 2.7 + Math.sin(x / 3.7) * 2)
  if (worn.has(key(x, y)) || Math.hypot(x - CENTER[0], y - CENTER[1]) < 7) return GROUND.indexOf(ground[2])
  return GROUND.indexOf(ground[patch > 1.1 ? 1 : 0])
}
const cliffAt = (x, y) => CLIFFS.indexOf(regionAt(x, y).cliff)

// Checks. A broken base stops the build.
function flood(from, blocked) {
  const seen = new Set([key(...from)]), queue = [from]
  while (queue.length) {
    const [x, y] = queue.pop()
    for (const [i, j] of STEPS) {
      const nx = x + i, ny = y + j, k = key(nx, ny)
      if (nx < EDGE.left - SIZE / 2 || nx >= SIZE / 2 - EDGE.right || ny < EDGE.bottom - SIZE / 2 || ny >= SIZE / 2 - EDGE.top || seen.has(k) || blocks(k) || blocked.has(k)) continue
      seen.add(k)
      queue.push([nx, ny])
    }
  }
  return seen
}

const problems = []
const report = []
for (const b of [...BASES, KING]) {
  const check = (ok, text) => { if (!ok) problems.push(b.name + ': ' + text) }
  const [cx, cy] = middle(b)
  const blocked = new Set(passageTiles)
  for (const [sx, sy] of [...b.halls, ...b.mines.flat()]) {
    for (let i = -2; i < 2; i++) {
      for (let j = -2; j < 2; j++) {
        const k = key(cx + sx + i, cy + sy + j)
        check(inside(b, cx + sx + i, cy + sy + j) && !grid.has(k), 'something stands at ' + key(sx + i, sy + j))
        check(!blocked.has(k), 'overlap at ' + key(sx + i, sy + j))
        blocked.add(k)
      }
    }
  }
  const gates = doorsOf(b).map((tiles) => tiles.map(([x, y]) => key(x, y)))
  const heart = b.halls[0] ? [cx + b.halls[0][0], cy + b.halls[0][1] - 3] : [cx, cy]
  check(!blocks(key(...heart)) && !blocked.has(key(...heart)), 'no room below the hall')
  const sealed = new Set([...blocked, ...gates.flat()])
  check(!flood(CENTER, sealed).has(key(...heart)), 'the ring leaks')
  gates.forEach((_, i) => {
    const others = gates.filter((g, j) => j !== i).flat()
    check(flood(CENTER, new Set([...blocked, ...others])).has(key(...heart)), 'entrance ' + (i + 1) + ' is blocked')
  })
  const reach = flood(heart, sealed)
  if (b !== KING) check(b.platforms.length >= 3, 'only ' + b.platforms.length + ' ramps')
  for (const k of b.wall || []) if (grid.get(k) === '^') check(reach.has(k), 'the wall is out of reach at ' + k)
  const count = b.halls.length
  if (count) check(gates.length === 1, 'every base has one entrance (Chubes)')
  b.halls.forEach((hall, n) => {
    for (const mine of b.mines[n]) {
      const d = Math.hypot(hall[0] - mine[0], hall[1] - mine[1])
      check(d >= MINE[0] && d <= MINE[1], 'mine ' + mine + ' is ' + d.toFixed(1) + ' tiles from its hall')
      check([[0, 2], [0, -3], [2, 0], [-3, 0]].some(([x, y]) => reach.has(key(cx + mine[0] + x, cy + mine[1] + y))), 'mine ' + mine + ' is out of reach')
    }
    const trees = [...grid].filter(([k, v]) => {
      if (v !== 'T') return false
      const [x, y] = point(k)
      return Math.hypot(x - cx - hall[0], y - cy - hall[1]) < 12 && STEPS.some(([i, j]) => reach.has(key(x + i, y + j)))
    }).length
    check(trees >= 10, 'hall ' + (n + 1) + ' has only ' + trees + ' trees close by')
    report.push([b.name, 'level ' + b.level, 'ramps ' + b.platforms.length, 'hall ' + (n + 1), 'room ' + reach.size, 'trees ' + trees, 'entrances ' + gates.length].join(', '))
  })
}
for (const { a, b, tiles } of passages) {
  const hall = (o) => [o.center[0] + o.halls[0][0], o.center[1] + o.halls[0][1] - 3], own = new Set(tiles)
  const reach = flood(hall(a), new Set([...doorway].filter((k) => !own.has(k))))
  if (!reach.has(key(...hall(b)))) problems.push(a.name + ': no way through to ' + b.name)
  if (reach.has(key(...CENTER))) problems.push(a.name + ': the passage to ' + b.name + ' leaks')
}
for (let x = LEFT; x < RIGHT; x++) {
  for (let y = BOTTOM; y < TOP; y++) {
    const [a, c, d, e] = [height(x, y), height(x + 1, y), height(x, y + 1), height(x + 1, y + 1)]
    if (a === e && c === d && a !== c) problems.push('cliffs touch at a corner at ' + key(x, y))
  }
}
assert(!problems.length, problems.join('\n'))

// Where computer players build: yards for buildings, four tiles wide with a tile between them, and guards for towers beside
// the entrance. The ways from the hall to the mine, the trees and the entrance stay open.
for (const b of BASES) {
  const [cx, cy] = b.center, hall = [cx + b.halls[0][0], cy + b.halls[0][1]], [mx, my] = b.mines[0][0], mine = [cx + mx, cy + my]
  const door = tileAt(b.main.side, b.main.edge, b.main.start + Math.floor(b.main.width / 2), -3)
  const grove = b.groves[0], woods = [(grove[0] + grove[2]) / 2, (grove[1] + grove[3]) / 2]
  const ways = [[mine, 4.5], [door, 4], [woods, 4.5]]
  const toWay = (p, to) => { const [ux, uy] = [to[0] - hall[0], to[1] - hall[1]], t = Math.max(0, Math.min(1, ((p[0] - hall[0]) * ux + (p[1] - hall[1]) * uy) / (ux * ux + uy * uy))); return Math.hypot(p[0] - hall[0] - ux * t, p[1] - hall[1] - uy * t) }
  const clear = (p, half) => { for (let i = -half; i < half; i++) for (let j = -half; j < half; j++) { const k = key(p[0] + i, p[1] + j); if (!b.room.has(k) || grid.has(k) || mouths.has(k)) return false } return true }
  const spots = [...b.room].map(point).sort((p, q) => far(p, hall) - far(q, hall) || p[0] - q[0] || p[1] - q[1])
  const apart = (p, list, d) => list.every((q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) >= d)
  const inWay = (p, more) => ways.some(([to, d]) => toWay(p, to) < d - more)
  b.guards = []
  for (const p of [...spots].sort((p, q) => far(p, door) - far(q, door))) if (b.guards.length < 6 && far(p, door) > 4 && clear(p, 1) && !inWay(p, 1) && apart(p, b.guards, 3)) b.guards.push(p)
  b.yards = []
  for (const p of spots) if (b.yards.length < 24 && far(p, hall) >= 6 && clear(p, 2) && !inWay(p, 0) && apart(p, [mine], 5) && apart(p, b.yards, 5) && apart(p, b.guards, 4)) b.yards.push(p)
  assert(b.guards.length === 6 && b.yards.length >= 14, b.name + ': a computer player has only ' + b.yards.length + ' yards and ' + b.guards.length + ' tower spots')
}

// What the script needs. Positions are in game units, trees are rows of [x, y, length, type, looks].
const T = 128
const spot = (b, [x, y]) => '{ ' + (middle(b)[0] + x) * T + '.0, ' + (middle(b)[1] + y) * T + '.0 }'
const place = (t) => list(t.map((v) => v * T + '.0'))
const list = (items) => '{ ' + items.join(', ') + ' }'
const treeRows = []
for (let y = -SIZE / 2; y < SIZE / 2; y++) {
  for (let x = -SIZE / 2; x < SIZE / 2; x++) {
    if (grid.get(key(x, y)) !== 'T') continue
    const { tree, looks } = regionAt(x, y)
    const from = x
    while (grid.get(key(x + 1, y)) === 'T' && regionAt(x + 1, y).tree === tree) x++
    treeRows.push(list([from * T + 64 + '.0', y * T + 64 + '.0', x - from + 1, JSON.stringify(tree), looks]))
  }
}
// Lanes: the roads to every entrance, from the center, in both modes (lanes and fronts are the same). They go around all bases,
// so nobody takes a shortcut through one. Each is a list of tiles with a straight, open line between them.
// The first is where it starts. The last two are just outside and just inside the entrance.
const roadblock = new Set()
for (const k of grid.keys()) {
  const [x, y] = point(k)
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) roadblock.add(key(x + i, y + j))
}
for (const b of [...BASES, KING]) {
  for (const [x, y] of doorTiles(b)) roadblock.add(key(x, y))
  for (const k of b.room || []) roadblock.add(k)
}
const onRoad = (x, y) => x > EDGE.left - SIZE / 2 && x < SIZE / 2 - EDGE.right - 1 && y > EDGE.bottom - SIZE / 2 && y < SIZE / 2 - EDGE.top - 1 && !roadblock.has(key(x, y))
// Checkpoints: long stretches are cut up, so creeps and armies on the same road keep meeting on it.
const CHECKPOINT = 24 // tiles apart at most
const withCheckpoints = (road) => road.flatMap((to, i) => {
  if (!i) return [to]
  const from = road[i - 1], n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / CHECKPOINT)
  return Array.from({ length: n }, (_, k) => [0, 1].map((c) => Math.round(from[c] + (to[c] - from[c]) * (k + 1) / n)))
})
// From where the search started to a tile, in straight lines.
function trace(cameFrom, end) {
  assert(cameFrom.has(key(...end)), 'no road to ' + end)
  const steps = []
  for (let t = end; t; t = cameFrom.get(key(...t))) steps.unshift(t)
  const road = [steps[0]]
  for (let i = 0; i < steps.length - 1;) {
    let next = steps.length - 1
    while (next > i + 1 && !straight(steps[i], steps[next])) next--
    road.push(steps[next])
    i = next
  }
  return withCheckpoints(road)
}
function explore(starts) {
 const cameFrom = new Map(starts.map((t) => [key(...t), null]))
 for (const queue = [...starts]; queue.length;) {
  const [x, y] = queue.shift()
  for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const k = key(x + i, y + j)
    if (cameFrom.has(k) || !onRoad(x + i, y + j) || !onRoad(x + i, y) || !onRoad(x, y + j)) continue
    cameFrom.set(k, [x, y])
    queue.push([x + i, y + j])
  }
 }
 return cameFrom
}
function straight([x0, y0], [x1, y1]) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4))
  for (let i = 0; i <= steps; i++) if (!onRoad(Math.round(x0 + (x1 - x0) * i / steps), Math.round(y0 + (y1 - y0) * i / steps))) return false
  return true
}
const kingDoors = KING.gates.map(([side, start, width]) => {
  return fortTile(side, start + Math.floor(width / 2), 7)
})
for (const [name, starts] of [['lanes', [CENTER]], ['fronts', [CENTER]]]) {
  const cameFrom = explore(starts)
  for (const b of BASES) {
    b[name] = b.gates.map(({ side, edge, start, width }) => {
      const at = (out) => tileAt(side, edge, start + Math.floor(width / 2), out)
      const mouth = [7, 6, 5, 4, 3, 2].map((out) => at(RING + out)).find((t) => cameFrom.has(key(...t))) // in the square, where the armies appear
      assert(mouth, b.name + ': no road to the ' + side + ' entrance')
      return [...trace(cameFrom, mouth), at(-3)]
    })
  }
}
// Creeps go from the fortress to the center, then along the lanes that the armies use.
const fromCenter = explore([CENTER])
const kingLanes = kingDoors.map((door) => trace(fromCenter, door).reverse())
const frontLane = trace(fromCenter, kingDoors[0]).reverse()
// Taverns (Matt) beside the lanes: two between the middle and the fortress, four on the way to the bases. Each stands at the
// closest open spot that leaves the lane free, with room to walk around it.
const lanePoints = [...BASES.flatMap((b) => [...b.lanes, ...b.fronts]), ...kingLanes, frontLane].flatMap((lane) => lane.slice(1).flatMap(([x, y], i) => {
  const [fx, fy] = lane[i], n = Math.ceil(Math.hypot(x - fx, y - fy))
  return Array.from({ length: n + 1 }, (_, k) => [fx + (x - fx) * k / n, fy + (y - fy) * k / n])
}))
// The arena (Matt): eleven places in a ring around the fountain, one in every gap between the roads. Number 0 is next to the
// road to the fortress, counterclockwise. Taverns and other things take turns.
const gapAngle = (n) => AXIS + (n + 0.5) * SECTOR
const ringSpot = (n) => {
  const angle = gapAngle(n), cx = Math.round(CENTER[0] + Math.cos(angle) * 23), cy = Math.round(CENTER[1] + Math.sin(angle) * 23)
  let best
  for (let x = cx - 14; x <= cx + 14; x++) for (let y = cy - 14; y <= cy + 14; y++) {
    const away = Math.hypot(x - cx, y - cy)
    if (best && away >= best.away) continue
    let open = true
    for (let i = -3; i <= 2; i++) for (let j = -3; j <= 2; j++) open &&= !grid.has(key(x + i, y + j)) && !BASES.some((b) => inside(b, x + i, y + j))
    if (open && lanePoints.every(([lx, ly]) => Math.hypot(lx - x, ly - y) >= 4.5)) best = { x, y, away }
  }
  assert(best, `no room for a tavern at ${cx},${cy}`)
  return [best.x, best.y]
}
const taverns = [0, 2, 4, 10].map(ringSpot), club = ringSpot(8) // the Pink Pony Club (Matt), beside Rosa's Cantina
const palace = ringSpot(1), legendShops = [3, 9].map(ringSpot), shroomSpot = ringSpot(5), cantina = ringSpot(7), lounge = ringSpot(11) // the palace is due north, with room for the stealie behind it
// Where Furthur pops up (Chubes): by the Kush Palace, in the gap south of the fountain, and beside the roads all over the map. The
// bus and its shop leave the lanes free. The other stands block nothing, but stay off the lanes and out of the trees too.
const reached = explore([CENTER]), shopSpots = [...taverns, club, palace, ...legendShops, shroomSpot, cantina, lounge]
const away = ([x, y], spots) => Math.min(...spots.map(([a, b]) => Math.hypot(a - x, b - y)))
const clear = ([x, y], r) => { for (let i = -r - 1; i <= r; i++) for (let j = -r - 1; j <= r; j++) if (grid.has(key(x + i, y + j)) || BASES.some((b) => inside(b, x + i, y + j))) return false; return reached.has(key(x, y)) }
const near = ([x, y], from, to) => { const spots = []; for (let i = -to; i <= to; i++) for (let j = -to; j <= to; j++) if (Math.hypot(i, j) >= from && Math.hypot(i, j) <= to) spots.push([x + i, y + j]); return spots.sort((p, q) => away(p, [[x, y]]) - away(q, [[x, y]]) || p[0] - q[0] || p[1] - q[1]) }
const stops = []
function addStop(bus) {
  const stall = near(bus, 3, 6).find((s) => clear(s, 1) && away(s, lanePoints) >= 3.2 && away(s, shopSpots) >= 4)
  if (!stall) return
  const lot = []
  for (const s of near(bus, 2.8, 6)) if (lot.length < 5 && clear(s, 0) && away(s, lanePoints) >= 2.4 && away(s, [stall, ...lot]) >= 2 && away(s, shopSpots) >= 3) lot.push(s)
  stops.push({ bus, stall, lot })
}
const beside = []
for (let x = -SIZE / 2 + 8; x < SIZE / 2 - 8; x++) for (let y = -SIZE / 2 + 8; y < SIZE / 2 - 8; y++) if (reached.has(key(x, y)) && away([x, y], lanePoints) >= 4 && away([x, y], shopSpots) >= 6.5 && clear([x, y], 2)) beside.push([x, y])
addStop(beside.filter((s) => clear(s, 4)).sort((p, q) => away(p, [palace]) - away(q, [palace]))[0])
addStop(ringSpot(6))
for (const s of beside.sort((p, q) => away(q, lanePoints) - away(p, lanePoints))) if (away(s, [CENTER]) > 30 && away(s, stops.map((o) => o.bus)) >= 14) addStop(s)
assert(stops.length >= 10, 'too few stops for the bus: ' + stops.length)
const roadList = (roads) => list(roads.map((road) => list(road.map(([x, y]) => list([x * T + '.0', y * T + '.0'])))))

// A set of tiles as rectangles [left, bottom, right, top].
function rectangles(tiles) {
  const done = [], growing = new Map(), rows = new Map()
  for (const k of tiles) { const [x, y] = point(k); if (!rows.has(y)) rows.set(y, []); rows.get(y).push(x) }
  for (const y of [...rows.keys()].sort((p, q) => p - q)) {
    const xs = rows.get(y).sort((p, q) => p - q)
    for (let i = 0, from = xs[0]; i < xs.length; i++) {
      if (xs[i + 1] === xs[i] + 1) continue
      const span = key(from, xs[i] + 1), r = growing.get(span)
      if (r && r[3] === y) r[3] = y + 1
      else { const fresh = [from, y, xs[i] + 1, y + 1]; growing.set(span, fresh); done.push(fresh) }
      from = xs[i + 1]
    }
  }
  return done
}

const lua = [
  'BASES = {',
  ...BASES.map((b) => '  { name = ' + JSON.stringify(b.name) + ', double = ' + b.double + ', big = ' + b.big + ', ways = ' + b.gates.length +
    ', region = ' + JSON.stringify(b.region) +
    ', lanes = ' + roadList(b.lanes) +
    ', fronts = ' + roadList(b.fronts) +
    ', level = ' + b.level +
    ', rooms = ' + list(rectangles(b.room).map((r) => list(r.map((v) => v * T + '.0')))) +
    ', middle = ' + spot(b, [0, 0]) + ', half = ' + list([b.w * T + '.0', b.h * T + '.0']) +
    ', halls = ' + list(b.halls.map((h) => spot(b, h))) +
    ', yards = ' + roadList([b.yards]).slice(2, -2) + ', guards = ' + roadList([b.guards]).slice(2, -2) +
    ', mines = ' + list(b.mines.map((m) => list(m.map((s) => spot(b, s))))) + ' },'),
  '}',
  // a and b: the bases on both sides. across: the way runs along x, so its gate stands along y.
  'PASSAGES = ' + list(passages.map((p) => `{ a = ${BASES.indexOf(p.a) + 1}, b = ${BASES.indexOf(p.b) + 1}, across = ${p.across}, x = ${p.middle[0] * T}.0, y = ${p.middle[1] * T}.0, rooms = ${list(rectangles(new Set(p.tiles)).map((r) => list(r.map((v) => v * T + '.0'))))} }`)),
  'KING_LANES = ' + roadList(kingLanes),
  'FRONT_LANE = ' + roadList([frontLane]),
  'TAVERNS = ' + list(taverns.map(place)),
  'PALACE_SPOT = ' + place(palace), 'CANTINA_SPOT = ' + place(cantina), 'LOUNGE_SPOT = ' + place(lounge), 'CLUB_SPOT = ' + place(club), 'SHROOM_SPOT = ' + place(shroomSpot), 'STOPS = ' + list(stops.map((s) => `{ bus = ${place(s.bus)}, stall = ${place(s.stall)}, lot = ${list(s.lot.map(place))} }`)),
  'LEGEND_SPOTS = ' + list(legendShops.map(place)),
  'ARENA_ANGLES = ' + list(Array.from({ length: BASES.length + 1 }, (_, n) => gapAngle(n).toFixed(4))),
  'KING_SPOT = ' + spot(KING, [0, 0]),
  'CENTER = ' + list(CENTER.map((v) => v * T + '.0')),
  'TREES = ' + list(treeRows),
  'SNOW = ' + list(rectangles(BASES.filter((b) => b.region === 'winter').flatMap((b) => [...b.room, ...b.wall].map(point).filter(([x, y]) => x % 6 === 0 && y % 6 === 0).map(([x, y]) => key(x / 6, y / 6))))
    .map((r) => list(r.map((v) => v * 6 * T + '.0')))) + ' -- where it snows: left, bottom, right, top',
  'VIEW = { left = ' + ((EDGE.left - SIZE / 2) * T + 512) + '.0, right = ' + ((SIZE / 2 - EDGE.right) * T - 512) + '.0, bottom = ' + ((EDGE.bottom - SIZE / 2) * T + 256) + '.0, top = ' + ((SIZE / 2 - EDGE.top) * T - 256) + '.0 } -- camera bounds',
].join('\n') + '\n'

module.exports = { isRamp, height, blocks, CENTER_TILE: CENTER, GROUND, CLIFFS, groundAt, leafAt, cliffAt, regionAt, SIZE, EDGE, BASES, KING, middle, grid, raised, passages, report, lua }
if (require.main === module) {
  console.log(report.join('\n'))
  for (let y = SIZE / 2; y >= -SIZE / 2; y -= 2) {
    let row = ''
    for (let x = -SIZE / 2; x < SIZE / 2; x += 2) row += grid.get(key(x, y)) || '.'
    console.log(row)
  }
}
