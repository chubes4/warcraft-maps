// The ground plan: 12 single bases, 6 double bases, the enemy base top right and the spawn point in the center.
// Everything is in tiles of 128 units. Bases sit in a 5 by 5 grid of cells, each 36 tiles wide.
// Trees ('T') and ledges ('#') ring each base and leave only its entrances open.
const assert = require('assert')

const SIZE = 192
const CELL = 36
const RING = 3 // thickness of the tree or ledge ring
const CENTER = [0, -2] // the playable area is 2 tiles off center

// at: grid cell, column then row, counted from the bottom left.
// w, h: half the inside width and height. cut: clipped corners. notch: a corner block taken out.
// sides: what rings the north, east, south and west. gates: [side, start, width].
// Halls, mines and groves are offsets from the middle. Halls and mines are 4 by 4 tiles.
// Only each hall's first mine is used: one mine per player (Matt).
const BASES = [
  { name: "Miller's Hollow", at: [2, 1], w: 11, h: 10, cut: 3, sides: '#TT#', gates: [['n', -2, 4]],
    halls: [[0, -1]], mines: [[[-8, 0], [8, 1]]], groves: [[-5, -10, 5, -8]] },
  { name: "Wolf's Den", at: [1, 2], w: 10, h: 12, cut: 2, sides: 'T#T#', gates: [['e', -2, 4], ['n', 4, 3]],
    halls: [[-1, 0]], mines: [[[-1, 8], [-1, -8]]], groves: [[-10, -6, -8, 6]] },
  { name: "Raven's Ledge", at: [1, 3], w: 12, h: 10, notch: [1, 1, 5, 4], sides: '###T', gates: [['s', -2, 4]],
    halls: [[0, 1]], mines: [[[-8, 3], [8, -2]]], groves: [[-5, 8, 5, 10]] },
  { name: 'Two Rivers Pass', at: [3, 1], w: 12, h: 11, cut: 4, sides: 'TT#T', gates: [['n', -6, 4], ['s', 3, 4]],
    halls: [[0, 0]], mines: [[[-8, -1], [8, 1]]], groves: [[1, 9, 8, 11], [-7, -11, 0, -9]] },
  { name: "Shepherd's Rest", at: [0, 1], w: 10, h: 10, sides: 'TT##', gates: [['e', 2, 4]],
    halls: [[-1, -1]], mines: [[[-1, 7], [7, -4]]], groves: [[-7, -10, 3, -8]] },
  { name: 'Broken Crown', at: [0, 3], w: 12, h: 12, cut: 6, sides: '#T##', gates: [['e', -2, 4], ['s', -2, 4]],
    halls: [[-1, 1]], mines: [[[-1, 9], [-9, 1]]], groves: [[3, 7, 8, 10], [-9, -8, -5, -5]] },
  { name: "Cutter's Yard", at: [1, 0], w: 12, h: 10, notch: [-1, 1, 6, 4], sides: 'TT#T', gates: [['n', 3, 4]],
    halls: [[1, -2]], mines: [[[-7, -2], [9, -4]]], groves: [[-4, -10, 6, -8]] },
  { name: 'Twin Oaks', at: [3, 0], w: 10, h: 11, cut: 2, sides: '#TT#', gates: [['n', -7, 3], ['e', 4, 4]],
    halls: [[0, -1]], mines: [[[8, -1], [-8, -1]]], groves: [[-5, -11, 5, -9]] },
  { name: 'Highwatch', at: [1, 4], w: 11, h: 11, cut: 5, sides: '####', gates: [['s', 1, 3]],
    halls: [[0, 2]], mines: [[[-8, 0], [8, 3]]], groves: [[-5, 8, 5, 11]] },
  { name: 'The Long Meadow', at: [2, 4], w: 12, h: 9, sides: 'TT##', gates: [['e', -2, 4], ['s', -2, 3]],
    halls: [[-3, 0]], mines: [[[-10, -4], [5, -1]]], groves: [[-8, 7, 4, 9]] },
  { name: 'The Quarry', at: [4, 1], w: 10, h: 12, notch: [-1, -1, 4, 6], sides: '##TT', gates: [['w', 3, 4]],
    halls: [[1, 1]], mines: [[[1, 9], [1, -7]]], groves: [[8, -6, 10, 6]] },
  { name: 'Cliffside', at: [4, 2], w: 11, h: 12, cut: 3, sides: 'T##T', gates: [['w', -8, 4], ['n', -5, 4]],
    halls: [[2, 0]], mines: [[[2, 8], [5, -8]]], groves: [[8, -4, 11, 5]] },

  { name: 'Kingsfork', at: [0, 0], w: 13, h: 12, cut: 3, sides: 'TT##', gates: [['n', -2, 4], ['e', 3, 4]],
    halls: [[-5, 0], [5, 0]], mines: [[[-11, 5], [-5, -9]], [[11, -5], [5, -9]]], groves: [[-9, 9, -3, 12], [4, 9, 10, 12]] },
  { name: 'Crossroads', at: [1, 1], w: 12, h: 12, sides: 'TTTT', gates: [['n', -2, 4], ['e', -2, 3], ['w', -2, 3]],
    halls: [[-5, -1], [5, -1]], mines: [[[-9, 6], [-10, -7]], [[9, 6], [10, -7]]], groves: [[-7, -12, -1, -9], [1, -12, 7, -9]] },
  { name: "Titan's Shelf", at: [0, 4], w: 12, h: 12, cut: 5, sides: '####', gates: [['e', -2, 4], ['s', -2, 4]],
    halls: [[0, -5], [0, 5]], mines: [[[-8, -5], [8, -6]], [[-8, 6], [8, 5]]], groves: [[-12, -2, -9, 2], [-4, 10, 4, 12], [3, -12, 7, -10], [-7, -12, -3, -10]] },
  { name: 'Harbor Gate', at: [4, 0], w: 13, h: 12, notch: [-1, 1, 6, 5], sides: 'TTT#', gates: [['n', 0, 4], ['w', -2, 4]],
    halls: [[-4, -2], [6, -1]], mines: [[[-11, -5], [-4, -10]], [[11, 5], [8, -9]]], groves: [[5, 9, 11, 12], [0, -12, 5, -10]] },
  { name: 'Broadwater', at: [0, 2], w: 12, h: 13, cut: 2, sides: '#T#T', gates: [['e', -2, 5], ['n', 0, 3], ['s', 0, 3]],
    halls: [[-2, -6], [-2, 6]], mines: [[[6, -7], [-9, -10]], [[6, 7], [-9, 10]]], groves: [[-12, -5, -9, 5]] },
  { name: 'Old Battlefield', at: [2, 0], w: 13, h: 11, cut: 4, sides: 'T##T', gates: [['n', 1, 4], ['w', 3, 3]],
    halls: [[-5, 1], [5, 0]], mines: [[[-11, -4], [-4, 9]], [[11, 5], [5, -8]]], groves: [[-7, -11, 1, -9], [6, 8, 10, 11]] },
]
const KING = { name: 'Enemy base', at: [4, 4], w: 9, h: 9, cut: 3, sides: '####', gates: [['s', -3, 6], ['w', -3, 6]], halls: [], mines: [], groves: [] }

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

for (const b of [...BASES, KING]) {
  const [cx, cy] = middle(b)
  const open = new Set(b.gates.flatMap((g) => gateTiles(b, g)).map(([x, y]) => key(x, y)))
  for (let dx = -b.w - RING; dx < b.w + RING; dx++) {
    for (let dy = -b.h - RING; dy < b.h + RING; dy++) {
      if (inside(b, dx, dy)) {
        if (b.groves.some(([x0, y0, x1, y1]) => dx >= x0 && dx < x1 && dy >= y0 && dy < y1)) grid.set(key(cx + dx, cy + dy), 'T')
        continue
      }
      let near = false
      for (let i = -RING; i <= RING; i++) for (let j = -RING; j <= RING; j++) near = near || inside(b, dx + i, dy + j)
      if (near && !open.has(key(dx, dy))) grid.set(key(cx + dx, cy + dy), b.sides['nesw'.indexOf(sideOf(b, dx, dy))])
    }
  }
}

// A map point rises when all four tiles around it are ledge. Ledge too thin to rise becomes trees.
const raised = (x, y) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].every(([i, j]) => grid.get(key(x + i, y + j)) === '#')
for (let changed = true; changed;) {
  const thin = [...grid].filter(([k, v]) => {
    const [x, y] = point(k)
    return v === '#' && ![[0, 0], [1, 0], [0, 1], [1, 1]].some(([i, j]) => raised(x + i, y + j))
  })
  for (const [k] of thin) grid.set(k, 'T')
  changed = thin.length > 0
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
      if (nx < -90 || nx >= 90 || ny < -92 || ny >= 88 || seen.has(k) || grid.has(k) || blocked.has(k)) continue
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
  check(!grid.has(key(...heart)) && !blocked.has(key(...heart)), 'no room below the hall')
  const sealed = new Set([...blocked, ...gates.flat()])
  check(!flood(CENTER, sealed).has(key(...heart)), 'the ring leaks')
  gates.forEach((_, i) => {
    const others = gates.filter((g, j) => j !== i).flat()
    check(flood(CENTER, new Set([...blocked, ...others])).has(key(...heart)), 'entrance ' + (i + 1) + ' is blocked')
  })
  const reach = flood(heart, sealed)
  const count = b.halls.length
  if (count) check(count === 1 ? [1, 2].includes(gates.length) : [2, 3].includes(gates.length), 'entrance count')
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
const lua = [
  'BASES = {',
  ...BASES.map((b) => '  { name = ' + JSON.stringify(b.name) + ', double = ' + (b.halls.length === 2) + ', ways = ' + b.gates.length +
    ', region = ' + JSON.stringify(REGION_MAP[4 - b.at[1]][b.at[0]]) +
    ', halls = ' + list(b.halls.map((h) => spot(b, h))) +
    ', mines = ' + list(b.mines.map((m) => list(m.map((s) => spot(b, s))))) + ' },'),
  '}',
  'KING_SPOT = ' + spot(KING, [0, 0]),
  'CENTER = ' + list(CENTER.map((v) => v * T + '.0')),
  'TREES = ' + list(treeRows),
  'SNOW = ' + list(REGION_MAP.flatMap((row, i) => row.flatMap((name, c) => (name === 'winter'
    ? [spot({ at: [c, 4 - i] }, [0, 0])] : [])))) + ' -- middles of the snowy cells',
  'CELL = ' + CELL * T + '.0',
].join('\n') + '\n'

module.exports = { CENTER_TILE: CENTER, GROUND, CLIFFS, groundAt, cliffAt, regionAt, SIZE, BASES, KING, middle, grid, raised, report, lua }
if (require.main === module) {
  console.log(report.join('\n'))
  for (let y = 88; y >= -92; y -= 2) {
    let row = ''
    for (let x = -90; x < 90; x += 2) row += grid.get(key(x, y)) || '.'
    console.log(row)
  }
}
