// The ground plan: 12 single bases, 6 double bases, the enemy base top right and the spawn point in the center.
// Everything is in tiles of 128 units. Bases sit in a 5 by 5 grid of cells, each 58 tiles wide.
// Trees ('T') and ledges ('#') ring each base and leave only its entrances open.
// Beside each entrance stands a platform ('^') to defend from, with a ramp ('R' and 'r') on the inside.
const assert = require('assert')

const SCALE = 1.2 // bases and the fortress are drawn at the old size below and grow by this (Chubes)
const SIZE = 320 // the game wants a multiple of 32, so the edge takes what is left over
const EDGE = { left: 13, right: 13, bottom: 11, top: 15 } // unplayable tiles
const CELL = 58
const RING = 7 // thickness of a ledge ring and of platforms
const TREE_RING = 4
const CENTER = [0, -2] // the playable area is 2 tiles off center

// at: grid cell, column then row, counted from the bottom left.
// w, h: half the inside width and height. cut: clipped corners. notch: a corner block taken out.
// sides: what rings the north, east, south and west. gates: [side, start, width].
// Halls, mines and groves are offsets from the middle. Halls and mines are 4 by 4 tiles.
// ally: where a second player's hall and mine go in a single base.
// Only each hall's first mine is used: one mine per player (Matt).
const BASES = [
  { name: "Miller's Hollow", at: [2, 1], w: 11, h: 10, cut: 3, sides: '#TT#', gates: [['n', -2, 4], ['s', 2, 4]],
    halls: [[0, -1]], mines: [[[-8, 0], [8, 1]]], ally: [[9, -6], [9, 1]], groves: [[-5, -10, 5, -8]] },
  { name: "Wolf's Den", at: [1, 2], w: 10, h: 12, cut: 2, sides: 'T#T#', gates: [['e', -2, 4], ['n', 4, 3]],
    halls: [[-1, 0]], mines: [[[-1, 8], [-1, -8]]], ally: [[-7, -10], [0, -10]], groves: [[-10, -6, -8, 6]] },
  { name: "Raven's Ledge", at: [1, 3], w: 12, h: 10, notch: [1, 1, 5, 4], sides: '###T', gates: [['s', -2, 4], ['w', -2, 4]],
    halls: [[0, 1]], mines: [[[-8, 3], [8, -2]]], ally: [[8, 4], [8, -3]], groves: [[-5, 8, 5, 10], [10, 0, 12, 6]] },
  { name: 'Two Rivers Pass', at: [3, 1], w: 12, h: 11, cut: 4, sides: 'TT#T', gates: [['n', -6, 4], ['s', 3, 4]],
    halls: [[0, 0]], mines: [[[-8, -1], [8, 1]]], ally: [[10, 5], [10, -2]], groves: [[4, 7, 9, 11], [-9, -11, -3, -8]] },
  { name: "Shepherd's Rest", at: [0, 1], w: 10, h: 10, sides: 'TT##', gates: [['e', 3, 4], ['s', 0, 4]],
    halls: [[-1, -1]], mines: [[[-1, 7], [7, -5]]], ally: [[-7, 8], [-8, 1]], groves: [[-7, -10, 3, -8]] },
  { name: 'Broken Crown', at: [0, 3], w: 12, h: 12, cut: 6, sides: '#T##', gates: [['e', 1, 4], ['s', 1, 4]],
    halls: [[-1, 1]], mines: [[[-1, 9], [-9, 1]]], ally: [[6, -2], [-2, -6]], groves: [[3, 7, 8, 10], [-9, -8, -5, -5]] },
  { name: "Cutter's Yard", at: [1, 0], w: 12, h: 10, notch: [-1, 1, 6, 4], sides: 'TT#T', gates: [['n', 3, 4], ['w', -4, 4]],
    halls: [[1, -2]], mines: [[[-7, -2], [9, -4]]], ally: [[10, 7], [10, 0]], groves: [[-4, -10, 6, -8]] },
  { name: 'Twin Oaks', at: [3, 0], w: 10, h: 11, cut: 2, sides: '#TT#', gates: [['n', -7, 3], ['e', 4, 4]],
    halls: [[0, -1]], mines: [[[8, -1], [-8, -1]]], ally: [[-7, -9], [-7, -2]], groves: [[-5, -11, 5, -8]] },
  { name: 'Highwatch', at: [1, 4], w: 11, h: 11, cut: 5, sides: '####', gates: [['s', 1, 3], ['e', -4, 4]],
    halls: [[0, 2]], mines: [[[-8, 0], [8, 3]]], ally: [[7, 5], [7, -2]], groves: [[-5, 8, 5, 11]] },
  { name: 'The Long Meadow', at: [2, 4], w: 12, h: 9, sides: 'TT##', gates: [['e', -2, 4], ['s', -2, 3]],
    halls: [[-3, 0]], mines: [[[-10, -4], [5, -1]]], ally: [[-10, 2], [-5, -7]], groves: [[-8, 7, 4, 9]] },
  { name: 'The Quarry', at: [4, 1], w: 10, h: 12, notch: [-1, -1, 4, 6], sides: '##TT', gates: [['w', 3, 4], ['n', -2, 4]],
    halls: [[1, 1]], mines: [[[1, 9], [1, -7]]], ally: [[-4, -10], [3, -10]], groves: [[8, -6, 10, 6]] },
  { name: 'Cliffside', at: [4, 2], w: 11, h: 12, cut: 3, sides: 'T##T', gates: [['w', -8, 4], ['n', -5, 4]],
    halls: [[2, 0]], mines: [[[2, 8], [5, -8]]], ally: [[-8, 9], [-5, 2]], groves: [[8, -4, 11, 5]] },

  { name: 'Kingsfork', at: [0, 0], w: 13, h: 12, cut: 3, sides: 'TT##', gates: [['n', -2, 4], ['e', 3, 4]],
    halls: [[-5, 0], [5, 0]], mines: [[[-11, 5], [-5, -9]], [[11, -5], [5, -9]]], groves: [[-9, 9, -3, 12], [4, 9, 10, 12], [1, -12, 9, -9]] },
  { name: 'Crossroads', at: [1, 1], w: 12, h: 12, sides: 'TTTT', gates: [['e', -2, 3], ['w', -2, 3]],
    halls: [[-5, -1], [5, -1]], mines: [[[-9, 6], [-10, -7]], [[9, 6], [10, -7]]], groves: [[-7, -12, -1, -9], [1, -12, 7, -9]] },
  { name: "Titan's Shelf", at: [0, 4], w: 12, h: 12, cut: 5, sides: '####', gates: [['e', -2, 4], ['s', -2, 4]],
    halls: [[0, -5], [0, 5]], mines: [[[-8, -5], [8, -6]], [[-8, 6], [8, 5]]], groves: [[-12, -2, -9, 2], [-4, 10, 4, 12], [3, -12, 7, -10], [-7, -12, -3, -10]] },
  { name: 'Harbor Gate', at: [4, 0], w: 13, h: 12, notch: [-1, 1, 6, 5], sides: 'TTT#', gates: [['n', 0, 4], ['w', -2, 4]],
    halls: [[-4, -2], [6, -1]], mines: [[[-11, -5], [-4, -10]], [[11, 5], [8, -9]]], groves: [[5, 9, 11, 12], [-2, -12, 5, -8]] },
  { name: 'Broadwater', at: [0, 2], w: 12, h: 13, cut: 2, sides: '#T#T', gates: [['n', 0, 3], ['s', 0, 3]],
    halls: [[-2, -6], [-2, 6]], mines: [[[6, -7], [-9, -10]], [[6, 7], [-9, 10]]], groves: [[-12, -5, -9, 5]] },
  { name: 'Old Battlefield', at: [2, 0], w: 13, h: 11, cut: 4, sides: 'T##T', gates: [['n', 1, 4], ['w', 4, 3]],
    halls: [[-5, 1], [5, 0]], mines: [[[-11, -4], [-4, 9]], [[11, 5], [5, -8]]], groves: [[-7, -11, 1, -8], [6, 8, 10, 11]] },
]
// The enemy fortress is not a ring but a hill: a terrace one level up, a rampart around it two levels up,
// and a keep in the middle that is also two levels up. w and h are the half size of the hill.
// The ramps of the keep are not in line with the ramps outside, so attackers cross the terrace under fire.
const KING = { name: 'Enemy fortress', at: [4, 4], w: 25, h: 25, gates: [['s', 4, 7], ['w', 4, 7]], halls: [], mines: [], groves: [] }
const RAMPART = 5 // points across
const KEEP = 10 // half size
const KEEP_RAMP = [-5, 2] // first and last point

const grow = (v) => Math.round(v * SCALE)
for (const b of BASES) {
  for (const name of ['w', 'h']) b[name] = grow(b[name])
  if (b.cut) b.cut = Math.floor(b.cut * SCALE)
  if (b.notch) b.notch = [b.notch[0], b.notch[1], grow(b.notch[2]), grow(b.notch[3])]
  b.gates = b.gates.map(([side, start, width]) => [side, grow(start), width + 1])
  // Groves grow away from the nearest hall only, so the walk to the trees stays as short as it was.
  b.groves = b.groves.map((g) => {
    const far = (h) => Math.hypot((g[0] + g[2]) / 2 - h[0], (g[1] + g[3]) / 2 - h[1])
    const hall = [...b.halls, ...(b.ally ? [b.ally[0]] : [])].sort((p, q) => far(p) - far(q))[0]
    return g.map((v, i) => {
      const h = hall[i % 2], facing = i < 2 ? v > h : v < h
      return facing ? grow(h) + v - h : grow(v)
    })
  })
  // Mines keep their distance to the hall, so a bigger map does not mean slower gold.
  const pair = (hall, mines) => { const to = hall.map(grow); return [to, mines.map((m) => m.map((v, i) => to[i] + v - hall[i]))] }
  const pairs = b.halls.map((hall, i) => pair(hall, b.mines[i]))
  b.halls = pairs.map((p) => p[0])
  b.mines = pairs.map((p) => p[1])
  if (b.ally) { const [hall, [mine]] = pair(b.ally[0], [b.ally[1]]); b.ally = [hall, mine] }
}
for (const b of BASES) {
  b.mines = b.mines.map((spots) => spots.slice(0, 1)) // the second spots are spares
  b.double = b.halls.length === 2
  if (b.ally) { // an ally may join a single base too
    b.halls.push(b.ally[0])
    b.mines.push([b.ally[1]])
  }
}

const middle = ({ at }) => [(at[0] - 2) * CELL + CENTER[0], (at[1] - 2) * CELL + CENTER[1]]
const grid = new Map() // 'x,y' to 'T' or '#'; anything else is open ground
const key = (x, y) => x + ',' + y
const point = (k) => k.split(',').map(Number)

function inside(b, dx, dy) { // tile offsets from the middle
  const x = dx + 0.5, y = dy + 0.5
  if (Math.abs(x) > b.w || Math.abs(y) > b.h) return false
  if (b.cut && Math.abs(x) + Math.abs(y) > b.w + b.h - b.cut) return false
  if (b.notch) {
    const [sx, sy, nw, nh] = b.notch
    if (x * sx > b.w - nw && y * sy > b.h - nh) return false
  }
  return true
}

function sideOf(b, dx, dy) {
  const x = (dx + 0.5) / b.w, y = (dy + 0.5) / b.h
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'e' : 'w'
  return y > 0 ? 'n' : 's'
}

// The ring tiles an entrance clears.
function gateTiles(b, [side, start, width]) {
  const tiles = []
  for (let i = start; i < start + width; i++) {
    for (let d = 0; d < RING; d++) {
      if (side === 'n') tiles.push([i, b.h + d])
      if (side === 's') tiles.push([i, -b.h - 1 - d])
      if (side === 'e') tiles.push([b.w + d, i])
      if (side === 'w') tiles.push([-b.w - 1 - d, i])
    }
  }
  return tiles
}

for (const b of BASES) {
  const [cx, cy] = middle(b)
  const open = new Set(b.gates.flatMap((g) => gateTiles(b, g)).map(([x, y]) => key(x, y)))
  for (let dx = -b.w - RING; dx < b.w + RING; dx++) {
    for (let dy = -b.h - RING; dy < b.h + RING; dy++) {
      if (inside(b, dx, dy)) {
        if (b.groves.some(([x0, y0, x1, y1]) => dx >= x0 && dx < x1 && dy >= y0 && dy < y1)) grid.set(key(cx + dx, cy + dy), 'T')
        continue
      }
      const kind = b.sides['nesw'.indexOf(sideOf(b, dx, dy))], thick = kind === 'T' ? TREE_RING : RING
      let near = false
      for (let i = -thick; i <= thick; i++) for (let j = -thick; j <= thick; j++) near = near || inside(b, dx + i, dy + j)
      if (near && !open.has(key(dx, dy))) grid.set(key(cx + dx, cy + dy), kind)
    }
  }
}

// Platforms: 8 tiles along the wall and as deep as the ring. The outer tiles are the cliff, the rest is flat top.
// along counts tiles beside the entrance, out counts tiles away from the base (-1 is the last row inside).
const PLATFORM = 8
const tileAt = (b, side, along, out) => ({ n: [along, b.h + out], s: [along, -b.h - 1 - out], e: [b.w + out, along], w: [-b.w - 1 - out, along] })[side]
const ramps = new Set() // map points that belong to a ramp
KING.platforms = []
for (const b of BASES) {
  b.platforms = []
  const [cx, cy] = middle(b)
  const gates = new Set(b.gates.flatMap((g) => gateTiles(b, g)).map(([x, y]) => key(x, y)))
  const used = new Set([...b.halls, ...b.mines.flat()].flatMap(([x, y]) => [-2, -1, 0, 1].flatMap((i) => [-2, -1, 0, 1].map((j) => key(x + i, y + j)))))
  const fits = (side, from, overGrove) => {
    for (let a = from; a < from + PLATFORM; a++) {
      for (let out = 0; out < RING; out++) {
        const [x, y] = tileAt(b, side, a, out)
        if (inside(b, x, y) || gates.has(key(x, y)) || used.has(key(x, y))) return false
      }
      if (a === from || a === from + PLATFORM - 1) continue
      for (const out of [-1, -2]) { // the ramp and the ground in front of it
        const [x, y] = tileAt(b, side, a, out)
        if (!inside(b, x, y) || used.has(key(x, y)) || (!overGrove && grid.has(key(cx + x, cy + y)))) return false
      }
    }
    return true
  }
  for (const [side, start, width] of b.gates) {
    const options = [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((k) => [start + width + k, start - PLATFORM - k])
    const from = options.find((at) => fits(side, at)) ?? options.find((at) => fits(side, at, true))
    if (from === undefined) continue // the checks below report it
    b.platforms.push([side, from])
    for (let i = 1; i < PLATFORM - 1; i++) { // cut a path through a grove in front of the ramp
      for (let out = -4; out < 0; out++) {
        const [x, y] = tileAt(b, side, from + i, out)
        if (inside(b, x, y)) grid.delete(key(cx + x, cy + y))
      }
    }
    for (let i = 0; i < PLATFORM; i++) {
      for (let out = -1; out < RING; out++) {
        const [x, y] = tileAt(b, side, from + i, out)
        const slope = i >= 2 && i <= 4, edge = i === 0 || i === PLATFORM - 1
        const rim = edge || out === 0 || out === RING - 1
        used.add(key(x, y))
        if (out === -1 && edge) continue
        grid.set(key(cx + x, cy + y), out === -1 ? (slope ? 'r' : 'x') : out === 0 && slope ? 'R' : rim ? '#' : '^')
      }
    }
    // A ramp is four points wide and three long: one high and two low.
    for (let i = 2; i <= 5; i++) {
      for (let out = -1; out <= 1; out++) {
        const at = { n: [from + i, b.h + out], s: [from + i, -b.h - out], e: [b.w + out, from + i], w: [-b.w - out, from + i] }[side]
        ramps.add(key(cx + at[0], cy + at[1]))
      }
    }
  }
}
const isRamp = (x, y) => ramps.has(key(x, y))
const WALKABLE = '^Rr'
const blocks = (k) => grid.has(k) && !WALKABLE.includes(grid.get(k))

// A map point rises when all four tiles around it are high. Ledge too thin to rise becomes trees.
const raised = (x, y) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].every(([i, j]) => '#^R'.includes(grid.get(key(x + i, y + j)) || '-'))
for (let changed = true; changed;) {
  const thin = [...grid].filter(([k, v]) => {
    const [x, y] = point(k)
    return v === '#' && ![[0, 0], [1, 0], [0, 1], [1, 1]].some(([i, j]) => raised(x + i, y + j))
  })
  for (const [k] of thin) grid.set(k, 'T')
  changed = thin.length > 0
}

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
const REGION_MAP = [ // the 5 by 5 cells, top row first
  ['winter', 'winter', 'autumn', 'autumn', 'wasteland'],
  ['winter', 'autumn', 'autumn', 'badlands', 'wasteland'],
  ['grassland', 'forest', 'grassland', 'badlands', 'badlands'],
  ['grassland', 'forest', 'ruins', 'badlands', 'desert'],
  ['felwood', 'felwood', 'ruins', 'desert', 'desert'],
]
const GROUND = [...new Set(Object.values(REGIONS).flatMap((r) => r.ground))]
const CLIFFS = [...new Set(Object.values(REGIONS).map((r) => r.cliff))]
assert(GROUND.length <= 16 && CLIFFS.length <= 2, 'too many ground or cliff tiles')

// Borders wander a little, but stay in the lanes between bases.
function regionAt(x, y) {
  const cell = (v) => Math.max(0, Math.min(4, Math.floor(v / CELL) + 2))
  const wx = x + Math.sin(y / 4) + Math.sin(y / 1.7), wy = y + Math.sin(x / 4) + Math.sin(x / 1.7)
  return REGIONS[REGION_MAP[4 - cell(wy - CENTER[1] + CELL / 2)][cell(wx - CENTER[0] + CELL / 2)]]
}

const worn = new Set() // bare ground around entrances
for (const b of [...BASES, KING]) {
  for (const [x, y] of b.gates.flatMap((g) => gateTiles(b, g))) {
    for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) worn.add(key(middle(b)[0] + x + i, middle(b)[1] + y + j))
  }
}
// Patches come from a few overlapping waves, so they look natural and never change between builds.
function groundAt(x, y) {
  const { ground } = regionAt(x, y)
  const patch = Math.sin(x / 2.3 + Math.sin(y / 3.1) * 2) + Math.sin(y / 2.7 + Math.sin(x / 3.7) * 2)
  if (worn.has(key(x, y)) || Math.hypot(x - CENTER[0], y - CENTER[1]) < 7) return GROUND.indexOf(ground[2])
  return GROUND.indexOf(ground[patch > 1.1 ? 1 : 0])
}
const cliffAt = (x, y) => CLIFFS.indexOf(regionAt(x, y).cliff)

// Checks. A broken base stops the build.
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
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
        check(inside(b, sx + i, sy + j) && !grid.has(k), 'something stands at ' + key(sx + i, sy + j))
        check(!blocked.has(k), 'overlap at ' + key(sx + i, sy + j))
        blocked.add(k)
      }
    }
  }
  const gates = b.gates.map((g) => gateTiles(b, g).map(([x, y]) => key(cx + x, cy + y)))
  const heart = b.halls[0] ? [cx + b.halls[0][0], cy + b.halls[0][1] - 3] : [cx, cy]
  check(!blocks(key(...heart)) && !blocked.has(key(...heart)), 'no room below the hall')
  const sealed = new Set([...blocked, ...gates.flat()])
  check(!flood(CENTER, sealed).has(key(...heart)), 'the ring leaks')
  gates.forEach((_, i) => {
    const others = gates.filter((g, j) => j !== i).flat()
    check(flood(CENTER, new Set([...blocked, ...others])).has(key(...heart)), 'entrance ' + (i + 1) + ' is blocked')
  })
  const reach = flood(heart, sealed)
  if (b !== KING) check(b.platforms.length === b.gates.length, b.platforms.length + ' platforms for ' + b.gates.length + ' entrances')
  for (const [side, from] of b.platforms) {
    const [x, y] = tileAt(b, side, from + 3, 2)
    check(grid.get(key(cx + x, cy + y)) === '^' && reach.has(key(cx + x, cy + y)), 'platform out of reach')
  }
  const count = b.halls.length
  if (count) check(gates.length === 2, 'every base has two entrances (Chubes)')
  b.halls.forEach((hall, n) => {
    for (const mine of b.mines[n]) {
      const d = Math.hypot(hall[0] - mine[0], hall[1] - mine[1])
      check(d >= 7 && d <= 10.5, 'mine ' + mine + ' is ' + d.toFixed(1) + ' tiles from its hall')
      check([[0, 2], [0, -3], [2, 0], [-3, 0]].some(([x, y]) => reach.has(key(cx + mine[0] + x, cy + mine[1] + y))), 'mine ' + mine + ' is out of reach')
    }
    const trees = [...grid].filter(([k, v]) => {
      if (v !== 'T') return false
      const [x, y] = point(k)
      return Math.hypot(x - cx - hall[0], y - cy - hall[1]) < 12 && STEPS.some(([i, j]) => reach.has(key(x + i, y + j)))
    }).length
    check(trees >= 10, 'hall ' + (n + 1) + ' has only ' + trees + ' trees close by')
    report.push([b.name, 'hall ' + (n + 1), 'room ' + reach.size, 'trees ' + trees, 'entrances ' + gates.length].join(', '))
  })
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
// Roads to every entrance: from the enemy base (roads) and from the center (lanes). They go around all bases,
// so nobody takes a shortcut through one. Each is a list of tiles with a straight, open line between them.
// The first is where it starts. The last two are just outside and just inside the entrance.
const roadblock = new Set()
for (const k of grid.keys()) {
  const [x, y] = point(k)
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) roadblock.add(key(x + i, y + j))
}
for (const b of [...BASES, KING]) {
  const [cx, cy] = middle(b)
  for (const [x, y] of b.gates.flatMap((g) => gateTiles(b, g))) roadblock.add(key(cx + x, cy + y))
  for (let x = -b.w; x < b.w; x++) for (let y = -b.h; y < b.h; y++) if (inside(b, x, y)) roadblock.add(key(cx + x, cy + y))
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
  const [x, y] = tileAt(KING, side, start + Math.floor(width / 2), 8)
  return [middle(KING)[0] + x, middle(KING)[1] + y]
})
for (const [name, starts] of [['roads', kingDoors], ['lanes', [CENTER]]]) {
  const cameFrom = explore(starts)
  for (const b of BASES) {
    const [cx, cy] = middle(b)
    b[name] = b.gates.map(([side, start, width]) => {
      const at = (out) => { const [x, y] = tileAt(b, side, start + Math.floor(width / 2), out); return [cx + x, cy + y] }
      const mouth = at(RING + 2)
      assert(cameFrom.has(key(...mouth)), b.name + ': no road to the ' + side + ' entrance')
      return [...trace(cameFrom, mouth), at(-3)]
    })
  }
}
// Versus: creeps go from the fortress to the center, then along the lanes that the armies use.
const fromCenter = explore([CENTER])
const kingLanes = kingDoors.map((door) => trace(fromCenter, door).reverse())
const roadList = (roads) => list(roads.map((road) => list(road.map(([x, y]) => list([x * T + '.0', y * T + '.0'])))))

const lua = [
  'BASES = {',
  ...BASES.map((b) => '  { name = ' + JSON.stringify(b.name) + ', double = ' + b.double + ', ways = ' + b.gates.length +
    ', region = ' + JSON.stringify(REGION_MAP[4 - b.at[1]][b.at[0]]) +
    ', roads = ' + roadList(b.roads) +
    ', lanes = ' + roadList(b.lanes) +
    ', middle = ' + spot(b, [0, 0]) + ', half = ' + list([b.w * T + '.0', b.h * T + '.0']) +
    ', halls = ' + list(b.halls.map((h) => spot(b, h))) +
    ', mines = ' + list(b.mines.map((m) => list(m.map((s) => spot(b, s))))) + ' },'),
  '}',
  'KING_LANES = ' + roadList(kingLanes),
  'KING_SPOT = ' + spot(KING, [0, 0]),
  'CENTER = ' + list(CENTER.map((v) => v * T + '.0')),
  'TREES = ' + list(treeRows),
  'SNOW = ' + list(REGION_MAP.flatMap((row, i) => row.flatMap((name, c) => (name === 'winter'
    ? [spot({ at: [c, 4 - i] }, [0, 0])] : [])))) + ' -- middles of the snowy cells',
  'MAP_SIZE = ' + SIZE * T + '.0',
  'VIEW = { left = ' + ((EDGE.left - SIZE / 2) * T + 512) + '.0, right = ' + ((SIZE / 2 - EDGE.right) * T - 512) + '.0, bottom = ' + ((EDGE.bottom - SIZE / 2) * T + 256) + '.0, top = ' + ((SIZE / 2 - EDGE.top) * T - 256) + '.0 } -- camera bounds',
  'CELL = ' + CELL * T + '.0',
].join('\n') + '\n'

module.exports = { isRamp, height, blocks, CENTER_TILE: CENTER, GROUND, CLIFFS, groundAt, cliffAt, regionAt, SIZE, EDGE, BASES, KING, middle, grid, raised, report, lua }
if (require.main === module) {
  console.log(report.join('\n'))
  for (let y = SIZE / 2; y >= -SIZE / 2; y -= 2) {
    let row = ''
    for (let x = -SIZE / 2; x < SIZE / 2; x += 2) row += grid.get(key(x, y)) || '.'
    console.log(row)
  }
}
