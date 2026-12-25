// The ground plan: 18 bases that fit together like a puzzle (Matt), the enemy fortress top right and the shop in
// the center. Everything is in tiles of 128 units.
// The whole map is cut into territories, one per base. Where one bulges, its neighbor has a dent, and the
// seams between them are the roads. An elevated wall with ramps on the inside runs all the way around each base,
// with rows of forest in front of it here and there.
const assert = require('assert')

const SIZE = 288 // the game wants a multiple of 32, so the edge takes what is left over
const EDGE = { left: 12, right: 12, bottom: 10, top: 14 } // unplayable tiles
const LEFT = EDGE.left - SIZE / 2, RIGHT = SIZE / 2 - EDGE.right, BOTTOM = EDGE.bottom - SIZE / 2, TOP = SIZE / 2 - EDGE.top
const RING = 6 // thickness of the wall. The outer tiles are cliff, the four between are the walkway.
const ROAD = 6 // half the width of a road
const BLOCK = 264 / 42 // size of a letter on the board. It was 7: everything but the roads is 10% closer together (Chubes)
const SHRUNK = BLOCK / 7
const MINE = [6, 6.5] // from hall to mine, middle to middle. The game's own melee maps use 6.0 to 6.5.
const CENTER = [0, -2] // the playable area is 2 tiles off center

// puzzle.json has the board, a drawing of the map with one letter per block, top row first. Change a shape by
// changing letters. K is the fortress and . is open ground. A piece needs to be at least 5 blocks wide
// everywhere, because the roads and walls take almost two blocks from each side.
// The borders are bent and smoothed below, so bases come out as flowing blobs (Matt).
// level: 1 easy, 2 medium, 3 hard. Harder bases have wider entrances (Matt).
// double: once made for two players, now just roomier (Chubes: one player per base). Every base keeps the ground for a second hall free.
// Tests and the start spots count on the order: 12 single bases, then 6 double ones.
const { bases: BASES, board: BOARD } = require('./puzzle.json')

// The enemy fortress is a hill: a terrace one level up, a rampart around it two levels up, and a keep in the
// middle that is also two levels up. w and h are the half size of the hill.
// The ramps of the keep are not in line with the ramps outside, so attackers cross the terrace under fire.
const KING = { name: 'Enemy fortress', region: 'wasteland', center: [103, 101], w: 23, h: 23, gates: [['s', 4, 7], ['w', 4, 7]], halls: [], mines: [], platforms: [] }
const RAMPART = 4 // points across
const KEEP = 9 // half size
const KEEP_RAMP = [-5, 2] // first and last point

const middle = (b) => b.center
const grid = new Map() // 'x,y' to 'T' or '#'; anything else is open ground
const key = (x, y) => x + ',' + y
const point = (k) => k.split(',').map(Number)
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const AROUND = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i, j]))

// Who owns the land, by block, counted from the bottom left.
const COLS = Math.round((RIGHT - LEFT) / BLOCK), ROWS = Math.round((TOP - BOTTOM) / BLOCK)
assert(BOARD.length === ROWS && BOARD.every((row) => row.length === COLS), 'the board is ' + COLS + ' by ' + ROWS)
const owners = new Map(), nearest = new Map() // nearest gives open places to a base too, for the look of the ground
const pieces = BOARD.flatMap((row, r) => [...row].map((letter, i) => ({ i, j: ROWS - 1 - r, owner: letter === 'K' ? KING : BASES.find((b) => b.piece === letter) || null })))
for (const { i, j, owner } of pieces) {
  owners.set(key(i, j), owner)
  const land = pieces.filter((p) => p.owner && p.owner !== KING)
  nearest.set(key(i, j), owner || land.sort((p, q) => Math.hypot(p.i - i, p.j - j) - Math.hypot(q.i - i, q.j - j))[0].owner)
}
const blockOf = (x, y) => key(Math.max(0, Math.min(COLS - 1, Math.floor((x - LEFT) / BLOCK))), Math.max(0, Math.min(ROWS - 1, Math.floor((y - BOTTOM) / BLOCK))))
// A few overlapping waves: natural looking, and the same in every build. About -1 to 1.
const wave = (x, y, size, seed) => (Math.sin(x / size + seed + Math.sin(y / size * 0.8 + seed * 2) * 1.4) + Math.sin(y / size * 1.1 - seed + Math.sin(x / size * 0.7 - seed) * 1.4)) / 2
const bend = (x, y, seed) => (wave(x / SHRUNK, y / SHRUNK, 11, seed) * 6 + wave(x / SHRUNK, y / SHRUNK, 5, seed + 1) * 2) * SHRUNK
const bent = (x, y) => [x + bend(x, y, 1), y + bend(x, y, 4)]

// Every tile goes to the piece that is strongest around it, which rounds off the blocks.
const PAST = ROAD - 1 // territories run a little past the edge of the map, because there is no road there
const WIDE = RIGHT - LEFT + 2 * PAST, HIGH = TOP - BOTTOM + 2 * PAST
const land = new Array(WIDE * HIGH).fill(null)
{
  const strength = new Float32Array(WIDE * HIGH), SOFT = 5
  const blur = (from, step, lines, next, length) => { // a running average along one direction, ends repeated
    const to = new Float32Array(from.length)
    for (let l = 0; l < lines; l++) {
      const at = (i) => from[l * next + Math.max(0, Math.min(length - 1, i)) * step]
      let sum = 0
      for (let i = -SOFT; i <= SOFT; i++) sum += at(i)
      for (let i = 0; i < length; i++) { to[l * next + i * step] = sum; sum += at(i + SOFT + 1) - at(i - SOFT) }
    }
    return to
  }
  const start = land.map((_, n) => owners.get(blockOf(...bent(LEFT - PAST + (n % WIDE), BOTTOM - PAST + Math.floor(n / WIDE)))))
  for (const who of [...BASES, KING, null]) {
    let v = Float32Array.from(start, (o) => (o === who ? 1 : 0))
    for (let i = 0; i < 3; i++) v = blur(blur(v, 1, HIGH, WIDE, WIDE), WIDE, WIDE, 1, HIGH)
    v.forEach((amount, n) => { if (amount > strength[n]) { strength[n] = amount; land[n] = who } })
  }
}
const ownerAt = (x, y) => {
  if (x < LEFT - PAST || x >= RIGHT + PAST || y < BOTTOM - PAST || y >= TOP + PAST) return null
  if (x > KING.center[0] - KING.w - 9 && y > KING.center[1] - KING.h - 9) return KING
  return land[(y - BOTTOM + PAST) * WIDE + x - LEFT + PAST]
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
  for (let x = LEFT - PAST; x < RIGHT + PAST; x++) for (let y = BOTTOM - PAST; y < TOP + PAST; y++) if (ownerAt(x, y) === b) own.add(key(x, y))
  for (const k of own) { const [x, y] = point(k); for (const [i, j] of STEPS) if (!own.has(key(x + i, y + j))) foreign.add(key(x + i, y + j)) }
  const near = spread(foreign, disc(ROAD + RING - 1))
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
const SITE = [0, 8, 10, 12] // room looked for to place one: the widths before that, so that every entrance stays where it was
const RAMP = 8 // length of straight wall for a ramp
const doorMiddle = (g) => tileAt(g.side, g.edge, g.start + Math.floor(g.width / 2), 0)
const foot = (s) => tileAt(s.side, s.edge, s.start + 4, 0)
// Where everything passes in co-op (Matt: a logical place between the king and the bases). From here the lanes spread out like
// a starburst. Going through the center instead would send the bases near the fortress far out of their way.
const RALLY = [45, 33]
// One main entrance per base (Chubes), on the side of the middle of the map. In front of it the road opens into a square, where
// the armies of the base appear. The land for it comes from whoever is across the road.
const SQUARE = { along: 24, deep: 16 }, SQUARES_APART = 28
const doorsFor = (b) => straights(b, SITE[b.level] + 4, 2, true).map((d) => ({ ...d, start: d.start + 2 + Math.floor((SITE[b.level] - DOOR[b.level]) / 2), width: DOOR[b.level] }))
  .filter((d) => KING.gates.every(([side, start, w]) => far(doorMiddle(d), fortTile(side, start + w / 2, 0)) > 55 * SHRUNK)) // not on the enemy's doorstep
const squareOf = (d) => Array.from({ length: SQUARE.along * SQUARE.deep }, (_, i) =>
  tileAt(d.side, d.edge, d.start + Math.floor((d.width - SQUARE.along) / 2) + (i % SQUARE.along), RING + Math.floor(i / SQUARE.along)))
// The straight piece of room behind a door. The square of another base must not cut into it.
const behind = (d) => Array.from({ length: (d.width + 4) * 7 }, (_, i) => key(...tileAt(d.side, d.edge, d.start - 2 + (i % (d.width + 4)), -1 - Math.floor(i / (d.width + 4)))))
const squareMiddle = (d) => tileAt(d.side, d.edge, d.start + Math.floor(d.width / 2), RING + SQUARE.deep / 2)
const onMap = ([x, y]) => x >= LEFT && x < RIGHT && y >= BOTTOM && y < TOP && !inFort(x, y)
{
  // Entrances that go together: far enough apart, and no square cuts into the way behind another door. The base with the
  // fewest places left chooses first, and when one has none left the last choice is taken back.
  // How much of the bases around it a square takes, in percent of their room. Small bases count for more that way.
  const lost = (d) => BASES.reduce((sum, o) => sum + squareOf(d).filter((t) => o.room.has(key(...t)) || o.wall.has(key(...t))).length * 100 / o.room.size, 0)
  // How far the walk is from a spot to every tile, along the roads.
  const rooms = new Set(BASES.flatMap((b) => [...b.room]))
  const walk = (from) => {
    const away = new Map([[key(...from), 0]]), rows = [[from]]
    for (let d = 0; d < rows.length; d++) for (const [x, y] of rows[d] || []) {
      if (away.get(key(x, y)) !== d) continue
      for (const [i, j] of AROUND) {
        const k = key(x + i, y + j), to = d + (i && j ? 7 : 5) // fifths of a tile
        if (!onMap([x + i, y + j]) || walls.has(k) || rooms.has(k) || (away.get(k) ?? Infinity) <= to) continue
        away.set(k, to)
        ;(rows[to] ||= []).push([x + i, y + j])
      }
    }
    return ([x, y]) => (away.get(key(x, y)) ?? 5000) / 5
  }
  const walks = [walk(CENTER), walk(RALLY)]
  const options = BASES.map((b) => {
    const doors = doorsFor(b).filter((d) => squareOf(d).filter(onMap).length > SQUARE.along * SQUARE.deep * 0.8)
    const list = doors.map((d) => ({ b, d, middle: squareMiddle(d), score: walks[0](tileAt(d.side, d.edge, d.start + Math.floor(d.width / 2), RING + 1)) + walks[1](tileAt(d.side, d.edge, d.start + Math.floor(d.width / 2), RING + 1)) + lost(d) * 3 + d.fill.length / 4 })).sort((p, q) => p.score - q.score)
    const picked = [] // places right next to a better one add nothing
    for (const o of list) if (picked.every((p) => far(p.middle, o.middle) >= 2 || p.d.side !== o.d.side)) picked.push(o)
    assert(picked.length, b.name + ' has no place for an entrance')
    for (const o of picked) { o.behind = behind(o.d); o.cut = spread(squareOf(o.d).map((t) => key(...t)), RIM) }
    return picked
  })
  const together = (p, q) => far(p.middle, q.middle) > SQUARES_APART && !p.behind.some((k) => q.cut.has(k)) && !q.behind.some((k) => p.cut.has(k))
  let tries = 0
  const choose = (left) => {
    if (!left.length) return []
    assert(++tries < 20000, 'the entrances do not fit together')
    const [first, ...rest] = [...left].sort((p, q) => p.length - q.length)
    for (const o of first) {
      const next = rest.map((list) => list.filter((q) => together(o, q)))
      if (next.some((list) => !list.length)) continue
      const others = choose(next)
      if (others) return [o, ...others]
    }
    return null
  }
  const chosen = choose(options)
  assert(chosen, 'the entrances do not fit together')
  // Then every base moves to a better place while that leaves room for the others, also when one of them has to move for it.
  const all = new Map(options.map((list) => [list[0].b, list]))
  for (let better = true; better;) {
    better = false
    chosen.forEach((now, n) => {
      for (const o of all.get(now.b)) {
        if (o.score >= chosen[n].score) break
        const clash = chosen.map((_, m) => m).filter((m) => m !== n && !together(o, chosen[m]))
        if (clash.length > 1) continue
        let moved = null
        if (clash.length) {
          const [m] = clash, most = chosen[n].score - o.score + chosen[m].score
          moved = all.get(chosen[m].b).find((q) => q.score < most - 0.01 && together(o, q) && chosen.every((c, k) => k === m || k === n || together(q, c)))
          if (!moved) continue
          chosen[m] = moved
        }
        chosen[n] = o
        better = true
        break
      }
    })
  }
  for (const { b, d } of chosen) b.main = d
  for (const b of BASES) for (const t of squareOf(b.main)) if (onMap(t)) squares.add(key(...t))
  BASES.forEach(makeRoom)
  walls = new Set(BASES.flatMap((b) => [...b.wall]))
}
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
    return b.gates.every((g) => clear(s, g.side, g.edge, g.start, g.start + width - 1)) && b.platforms.every((p) => clear(s, p.side, p.edge, p.start, p.start + RAMP - 1) && far(foot(p), foot(s)) > 11)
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
  for (;;) {
    const gap = (s) => Math.min(99, ...b.platforms.map((p) => far(foot(p), foot(s)))) - s.fill.length / 4
    const next = spots().map((s) => [gap(s), s]).sort((p, q) => q[0] - p[0])[0]
    if (!next || next[0] < 20) break
    add(next[1])
  }
}

for (const b of BASES) b.wall = wallOf(b)
walls = new Set(BASES.flatMap((b) => [...b.wall]))
const doorway = new Set(BASES.flatMap((b) => b.gates.flatMap((g) => gateTiles(b, g))).map(([x, y]) => key(x, y)))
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
  const used = new Set() // tiles inside that must stay open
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

// Rows of forest between the roads and the walls, and woods where there is space left over.
{
  const reach = (tiles) => { // how far each open tile is from a set of tiles
    const away = new Map([...tiles].map((k) => [k, 0]))
    let edge = [...tiles]
    for (let d = 1; d <= 14; d++) {
      const next = []
      for (const k of edge) { const [x, y] = point(k); for (const [i, j] of d % 2 ? STEPS : AROUND) { const n = key(x + i, y + j); if (!away.has(n)) { away.set(n, d); next.push(n) } } }
      edge = next
    }
    return away
  }
  const all = reach(walls), doors = reach(doorway), rooms = new Set(BASES.flatMap((b) => [...b.room]))
  const byBase = new Map(BASES.map((b) => [b, reach(b.wall)]))
  const planted = []
  for (let x = LEFT; x < RIGHT; x++) {
    for (let y = BOTTOM; y < TOP; y++) {
      const k = key(x, y), away = all.get(k) ?? 99
      if (away === 0 || squares.has(k) || rooms.has(k) || (doors.get(k) ?? 99) < 13 || inFort(x - 9, y - 9) || inFort(x + 9, y + 9) || inFort(x, y) || inFort(x + 9, y) || inFort(x, y + 9)) continue
      if (Math.hypot(x - CENTER[0], y - CENTER[1]) < 17) continue
      const others = [...byBase.values()].map((m) => m.get(k) ?? 99).sort((p, q) => p - q)
      const row = away <= 1 + (wave(x, y, 7, 3) > 0.45 ? 1 : 0) && wave(x, y, 9, 7) > -0.05 && others[1] >= 9
      const woods = away >= 9 && wave(x, y, 6, 9) > 0.35 && !(ownerAt(x, y) === null && x > 10 && y > 10)
      if (row || woods) planted.push(k)
    }
  }
  planted.forEach((k) => grid.set(k, 'T'))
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
  grassland: { ground: ['Lgrs', 'Lgrd', 'Ldrt'], cliff: 'CLdi', tree: 'LTlt', looks: 10 },
  forest: { ground: ['Agrs', 'Avin', 'Ldrt'], cliff: 'CLdi', tree: 'ATtr', looks: 5 },
  felwood: { ground: ['Cgrs', 'Cpos', 'Cpos'], cliff: 'CLdi', tree: 'CTtr', looks: 5 },
  autumn: { ground: ['Fgrs', 'Fdrt', 'Fdrt'], cliff: 'CLdi', tree: 'FTtw', looks: 10 },
  winter: { ground: ['Wsnw', 'Wsng', 'Wsng'], cliff: 'CWsn', tree: 'WTst', looks: 10 },
  desert: { ground: ['Zsan', 'Bdsr', 'Bdsr'], cliff: 'CLdi', tree: 'BTtw', looks: 10 },
  badlands: { ground: ['Bdrh', 'Bdsr', 'Ldrt'], cliff: 'CLdi', tree: 'BTtw', looks: 10 },
  ruins: { ground: ['Zgrs', 'Zsan', 'Zsan'], cliff: 'CLdi', tree: 'ZTtw', looks: 10 },
  wasteland: { ground: ['Idki', 'Bdrh', 'Idki'], cliff: 'CLdi', tree: 'ITtw', looks: 10 },
}
const GROUND = [...new Set(Object.values(REGIONS).flatMap((r) => r.ground))]
const CLIFFS = [...new Set(Object.values(REGIONS).map((r) => r.cliff))]
assert(GROUND.length <= 16 && CLIFFS.length <= 2, 'too many ground or cliff tiles')

// Borders wander a little, but stay in the lanes between bases.
function regionAt(x, y) {
  // Bent far more than the borders, and frayed at the edges, so regions run into each other (Matt).
  const fray = (Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) * 7 - 3.5
  const wx = x + wave(x, y, 9, 2) * 9 + fray, wy = y + wave(x, y, 9, 6) * 9 - fray
  return REGIONS[owners.get(blockOf(x, y)) === KING ? 'wasteland' : nearest.get(blockOf(wx, wy)).region]
}

// The tiles of every entrance. The gates of the fortress are [side, start, width] from its middle.
const doorsOf = (b) => (b === KING ? KING.gates.map(([side, start, width]) => Array.from({ length: width * 7 }, (_, i) => fortTile(side, start + (i % width), Math.floor(i / width)))) : b.gates.map((g) => gateTiles(b, g)))
const doorTiles = (b) => doorsOf(b).flat()
const worn = new Set() // bare ground around entrances
for (const b of [...BASES, KING]) {
  for (const [x, y] of doorTiles(b)) {
    for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) worn.add(key(x + i, y + j))
  }
}
// Patches come from a few overlapping waves, so they look natural and never change between builds.
// A giant pot leaf around the shop (Chubes, Matt): frosted edge, green inside, dark veins, teeth along the sides. Only paint on the ground: nothing stands or moves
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
// Which part of the leaf a tile is: edge, vein, green or null. Bare ground stays around the shop.
function leafAt(x, y) {
  if (onLeafEdge(x, y)) return 'edge'
  if (!inLeaf(x, y) || Math.hypot(x - CENTER[0], y - CENTER[1]) < 3.5) return null
  return onVein(x, y) ? 'vein' : 'green'
}
const LEAF_GROUND = { edge: 'Wsnw', vein: 'Cgrs', green: 'Lgrs' } // snow stands out on every ground there

function groundAt(x, y) {
  const leaf = leafAt(x, y)
  if (leaf) return GROUND.indexOf(LEAF_GROUND[leaf])
  const { ground } = regionAt(x, y)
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
  const blocked = new Set()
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
for (let x = LEFT; x < RIGHT; x++) {
  for (let y = BOTTOM; y < TOP; y++) {
    const [a, c, d, e] = [height(x, y), height(x + 1, y), height(x, y + 1), height(x + 1, y + 1)]
    if (a === e && c === d && a !== c) problems.push('cliffs touch at a corner at ' + key(x, y))
  }
}
assert(!problems.length, problems.join('\n'))

// What the script needs. Positions are in game units, trees are rows of [x, y, length, type, looks].
const T = 128
const spot = (b, [x, y]) => '{ ' + (middle(b)[0] + x) * T + '.0, ' + (middle(b)[1] + y) * T + '.0 }'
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
// Lanes: the roads to every entrance, from the center in versus (lanes) and from the rally point in co-op (fronts). They go around all bases,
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
  return fortTile(side, start + Math.floor(width / 2), 8)
})
for (const [name, starts] of [['lanes', [CENTER]], ['fronts', [RALLY]]]) {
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
// Creeps go from the fortress to the center or the rally point, then along the lanes that the armies use.
const fromCenter = explore([CENTER])
const kingLanes = kingDoors.map((door) => trace(fromCenter, door).reverse())
const frontLane = trace(explore([RALLY]), kingDoors[0]).reverse()
// Taverns (Matt) beside the lanes: two between the middle and the fortress, four on the way to the bases. Each stands at the
// closest open spot that leaves the lane free, with room to walk around it.
const lanePoints = [...BASES.flatMap((b) => [...b.lanes, ...b.fronts]), ...kingLanes, frontLane].flatMap((lane) => lane.slice(1).flatMap(([x, y], i) => {
  const [fx, fy] = lane[i], n = Math.ceil(Math.hypot(x - fx, y - fy))
  return Array.from({ length: n + 1 }, (_, k) => [fx + (x - fx) * k / n, fy + (y - fy) * k / n])
}))
const taverns = [[45, 33], [83, 71], [-47, 21], [-67, -35], [23, -63], [40, 14]].map(([cx, cy]) => {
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
})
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
    ', mines = ' + list(b.mines.map((m) => list(m.map((s) => spot(b, s))))) + ' },'),
  '}',
  'KING_LANES = ' + roadList(kingLanes),
  'FRONT_LANE = ' + roadList([frontLane]),
  'TAVERNS = ' + list(taverns.map((t) => list(t.map((v) => v * T + '.0')))),
  'KING_SPOT = ' + spot(KING, [0, 0]),
  'CENTER = ' + list(CENTER.map((v) => v * T + '.0')),
  'TREES = ' + list(treeRows),
  'SNOW = ' + list(rectangles(pieces.filter((p) => p.owner && p.owner.region === 'winter').map((p) => key(p.i, p.j)))
    .map(([x0, y0, x1, y1]) => list([LEFT + x0 * BLOCK, BOTTOM + y0 * BLOCK, LEFT + x1 * BLOCK, BOTTOM + y1 * BLOCK].map((v) => Math.round(v) * T + '.0')))) + ' -- where it snows: left, bottom, right, top',
  'VIEW = { left = ' + ((EDGE.left - SIZE / 2) * T + 512) + '.0, right = ' + ((SIZE / 2 - EDGE.right) * T - 512) + '.0, bottom = ' + ((EDGE.bottom - SIZE / 2) * T + 256) + '.0, top = ' + ((SIZE / 2 - EDGE.top) * T - 256) + '.0 } -- camera bounds',
].join('\n') + '\n'

module.exports = { isRamp, height, blocks, CENTER_TILE: CENTER, GROUND, CLIFFS, groundAt, leafAt, cliffAt, regionAt, SIZE, EDGE, BASES, KING, middle, grid, raised, report, lua }
if (require.main === module) {
  console.log(report.join('\n'))
  for (let y = SIZE / 2; y >= -SIZE / 2; y -= 2) {
    let row = ''
    for (let x = -SIZE / 2; x < SIZE / 2; x += 2) row += grid.get(key(x, y)) || '.'
    console.log(row)
  }
}
