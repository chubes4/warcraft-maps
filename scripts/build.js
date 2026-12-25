// Usage: node scripts/build.js <map folder name>
const fs = require('fs')
const path = require('path')
const blp = require('./blp')
const { InfoTranslator, TerrainTranslator, UnitsTranslator, DoodadsTranslator, ObjectsTranslator } = require('wc3maptranslator')
const MpqArchive = require('mdx-m3-viewer-th/dist/cjs/parsers/mpq/archive').default

const root = path.join(__dirname, '..')
const mapName = process.argv[2] || 'first-wave'
const dir = path.join(root, 'maps', mapName)
const def = JSON.parse(fs.readFileSync(path.join(dir, 'map.json'), 'utf8'))
const version = require('./version')(mapName) // shown after the name in the game's map list
const objectsFile = path.join(dir, 'objects.js')
const objects = fs.existsSync(objectsFile) ? require(objectsFile) : null
const layoutFile = path.join(dir, 'layout.js') // trees, ledges and base positions
const layout = fs.existsSync(layoutFile) ? require(layoutFile) : null
// objects.lua holds tables the script shares with the object data, such as send income.
const script = Buffer.from(((objects && objects.lua) || '') + ((layout && layout.lua) || '') + fs.readFileSync(path.join(dir, 'war3map.lua'), 'utf8'))

const SIZE = def.size || 64 // tiles
const EDGE = (layout && layout.EDGE) || { left: 6, right: 6, bottom: 4, top: 8 } // unplayable tiles
const inside = (x, y) => x >= EDGE.left && x <= SIZE - EDGE.right && y >= EDGE.bottom && y <= SIZE - EDGE.top

// World-space distance from a point to a line segment.
function distance(px, py, [[ax, ay], [bx, by]]) {
  const dx = bx - ax, dy = by - ay
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}

function groundTile(p) {
  if (layout) return layout.groundAt(p.x - SIZE / 2, p.y - SIZE / 2)
  const x = (p.x - SIZE / 2) * 128, y = (p.y - SIZE / 2) * 128
  if ((def.dirtPaths || []).some((path) => distance(x, y, path) < 260)) return 0 // dirt
  return (p.x * 7 + p.y * 13) % 11 === 0 ? 2 : 4 // grassy dirt patches on grass
}

// Ledges are one cliff level up, the enemy fortress up to two. p is a map point, counted from the bottom left.
const heightOf = (p) => (layout ? layout.height(p.x - SIZE / 2, p.y - SIZE / 2) : 0)
const nearCliff = (p) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => heightOf({ x: p.x + i, y: p.y + j }) > 0))
// Cliffs and the sides of ramps cannot be walked on. Platform tops and ramps can.
const isLedge = (tx, ty) => {
  const tile = layout && layout.grid.get((tx - SIZE / 2) + ',' + (ty - SIZE / 2))
  return tile === '#' || tile === 'x'
}
const onRamp = (p) => Boolean(layout) && layout.isRamp(p.x - SIZE / 2, p.y - SIZE / 2)

const RAMP = 0x40 // the ramp flag in format 12. Format 11 keeps it at 0x10.
function terrain() {
  const n = SIZE + 1
  const points = Array.from({ length: n * n }, (_, i) => ({ x: i % n, y: SIZE - Math.floor(i / n) })) // top row first
  const fill = (v) => points.map(() => v)
  return olderTerrain(TerrainTranslator.jsonToWar({
    tileset: 'L', customTileset: Boolean(layout),
    tilePalette: layout ? layout.GROUND : ['Ldrt', 'Ldro', 'Ldrg', 'Lrok', 'Lgrs', 'Lgrd'],
    cliffTilePalette: layout ? layout.CLIFFS : ['CLdi', 'CLgr'],
    map: { width: SIZE, height: SIZE, offset: { x: -SIZE * 64, y: -SIZE * 64 } },
    groundHeight: fill(0x2000), waterHeight: fill(0x2000),
    boundaryFlag: points.map((p) => !inside(p.x, p.y)),
    flags: points.map((p) => (onRamp(p) ? RAMP : 0)),
    groundTexture: points.map(groundTile),
    groundVariation: fill(0), cliffVariation: fill(0), cliffTexture: points.map((p) => (nearCliff(p) || onRamp(p) ? layout.cliffAt(p.x - SIZE / 2, p.y - SIZE / 2) << 4 : 0xf0)),
    layerHeight: points.map((p) => 2 + heightOf(p)),
  }).buffer)
}

// The library writes terrain format 12, from patch 3.0. Format 11 is what 2.0.3 writes and both read.
// The only difference is that a point's ground tile takes one byte instead of two.
function olderTerrain(buffer) {
  const n = (SIZE + 1) ** 2
  const head = Buffer.from(buffer.subarray(0, buffer.length - n * 8))
  head.writeInt32LE(11, 4)
  const body = Buffer.alloc(n * 7)
  for (let i = 0; i < n; i++) {
    const from = head.length + i * 8
    const tile = buffer.readUInt16LE(from + 4) & 0x3f
    if (tile > 15) throw new Error('Terrain format 11 has room for 16 ground tiles')
    buffer.copy(body, i * 7, from, from + 4)
    body[i * 7 + 4] = tile | (buffer.readUInt16LE(from + 4) & RAMP ? 0x10 : 0)
    buffer.copy(body, i * 7 + 5, from + 6, from + 8)
  }
  return Buffer.concat([head, body])
}

// The picture of the map, a square BLP with a palette. 256 wide for the map list and the corner of the
// screen, larger for the loading screen and for picking a base.
const GROUND_COLORS = {
  Lgrs: [52, 84, 34], Lgrd: [80, 84, 44], Ldrt: [98, 78, 52], Agrs: [38, 78, 48], Avin: [48, 66, 40], Cgrs: [58, 74, 32],
  Cpos: [74, 60, 44], Fgrs: [104, 88, 36], Fdrt: [104, 74, 46], Wsnw: [198, 208, 220], Wsng: [140, 156, 140], Zsan: [176, 150, 98],
  Bdsr: [150, 112, 70], Bdrh: [122, 80, 52], Zgrs: [88, 100, 48], Idki: [70, 72, 86],
}
function minimap(W = 256) {
  const names = layout ? layout.GROUND : ['Lgrs']
  const LEAF = { edge: [226, 255, 214], vein: [20, 92, 24], green: [56, 176, 44] } // brighter than the ground itself
  const palette = [[0, 0, 0], [24, 44, 24], [92, 86, 80], ...names.map((name) => GROUND_COLORS[name]), ...Object.values(LEAF)]
  const pixels = Buffer.alloc(W * W)
  for (let py = 0; py < W; py++) {
    for (let px = 0; px < W; px++) {
      const x = Math.floor((px / W) * SIZE), y = SIZE - 1 - Math.floor((py / W) * SIZE)
      const thing = layout && layout.grid.get((x - SIZE / 2) + ',' + (y - SIZE / 2))
      const leaf = layout && layout.leafAt && layout.leafAt(x - SIZE / 2, y - SIZE / 2)
      const ground = leaf ? 3 + names.length + Object.keys(LEAF).indexOf(leaf) : 3 + (layout ? layout.groundAt(x - SIZE / 2, y - SIZE / 2) : 0)
      pixels[py * W + px] = !inside(x, y) ? 0 : thing === 'T' ? 1 : thing === '#' || thing === 'x' ? 2 : ground
    }
  }
  return blp(W, W, palette, pixels)
}

// The loading screen is a flat model, 0.8 wide and 0.6 high: black, with the picture of the map in the middle
// and a column of text on both sides, from scripts/loading-text.js. Like the game's own loading screens, it has
// the animation "Birth", which the game plays while loading, and its parts lie side by side without overlap.
const OVERVIEW = 'war3mapImported\\overview.blp', LOADING = 'war3mapImported\\loading.mdx'
const COLUMNS = ['left', 'right'].map((side) => ({ file: path.join(dir, `loading-${side}.blp`), name: `war3mapImported\\loading-${side}.blp` }))
function loadingScreen() {
  const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeInt32LE(x, i * 4)); return b }
  const f32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b }
  const text = (t, n) => { const b = Buffer.alloc(n); b.write(t, 'latin1'); return b }
  const tag = (t) => Buffer.from(t, 'latin1')
  const chunk = (t, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([tag(t), u32(body.length), body]) }
  const sized = (...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(body.length + 4), body]) }
  const extent = f32(1, 0, 0, 0, 0.8, 0.6, 0)
  const material = sized(u32(0, 0), tag('LAYS'), u32(1), sized(u32(0, 0x11, 0, -1, 0), f32(1))) // unshaded, two sided
  const textures = ['Textures\\Black32.blp', OVERVIEW, ...COLUMNS.map((c) => c.name)]
  const materials = textures.map((_, i) => { const m = Buffer.from(material); m.writeInt32LE(i, 20 + 12); return m })
  const plane = (x, y, w, h, z, id) => sized(
    tag('VRTX'), u32(4), f32(x, y, z, x + w, y, z, x + w, y + h, z, x, y + h, z), tag('NRMS'), u32(4), f32(...Array(4).fill([0, 0, 1]).flat()),
    tag('PTYP'), u32(1, 4), tag('PCNT'), u32(1, 6), tag('PVTX'), u32(6), Buffer.from(Uint16Array.from([0, 1, 2, 0, 2, 3]).buffer),
    tag('GNDX'), u32(4), Buffer.alloc(4), tag('MTGC'), u32(1, 1), tag('MATS'), u32(1, 0), u32(id, 0, 0), extent, u32(1), extent,
    tag('UVAS'), u32(1), tag('UVBS'), u32(4), f32(0, 1, 1, 1, 1, 0, 0, 0))
  const sequence = (name, from, to, once) => Buffer.concat([text(name, 80), u32(from, to), f32(0), u32(once), f32(0), u32(0), extent])
  // Left, bottom, right, top and texture. The bar of the game covers the middle of the bottom strip.
  const parts = [[0.01, 0.11, 0.21, 0.53, 2], [0.22, 0.14, 0.58, 0.5, 1], [0.59, 0.11, 0.79, 0.53, 3],
    [0, 0, 0.8, 0.11, 0], [0, 0.53, 0.8, 0.6, 0], [0, 0.11, 0.01, 0.53, 0], [0.21, 0.11, 0.22, 0.53, 0],
    [0.58, 0.11, 0.59, 0.53, 0], [0.79, 0.11, 0.8, 0.53, 0], [0.22, 0.11, 0.58, 0.14, 0], [0.22, 0.5, 0.58, 0.53, 0]]
  return Buffer.concat([tag('MDLX'), chunk('VERS', u32(800)), chunk('MODL', text('Loading', 340), extent, u32(150)),
    chunk('SEQS', sequence('Birth', 3333, 26800, 1), sequence('Stand', 27500, 29500, 0)),
    chunk('MTLS', ...materials),
    chunk('TEXS', ...textures.flatMap((t) => [u32(0), text(t, 260), u32(0)])),
    chunk('GEOS', ...parts.map(([x0, y0, x1, y1, id]) => plane(x0, y0, x1 - x0, y1 - y0, 0, id))),
    chunk('BONE', sized(text('Root', 80), u32(0, -1, 256)), u32(-1, -1)), chunk('PIVT', f32(0, 0, 0))])
}

// Start locations on the minimap picture.
function minimapIcons() {
  const colors = [[255, 3, 3], [0, 66, 255], [28, 230, 185], [84, 0, 129], [255, 252, 1], [254, 138, 14], [32, 192, 0], [229, 91, 176], [149, 150, 151]]
  const out = Buffer.alloc(8 + def.startLocations.length * 16)
  out.writeInt32LE(def.startLocations.length, 4)
  def.startLocations.forEach(([x, y], i) => {
    const at = 8 + i * 16
    out.writeInt32LE(2, at)
    out.writeInt32LE(Math.round((x / (SIZE * 128) + 0.5) * 256), at + 4)
    out.writeInt32LE(Math.round((0.5 - y / (SIZE * 128)) * 256), at + 8)
    out.set([colors[i][2], colors[i][1], colors[i][0], 255], at + 12)
  })
  return out
}
const ints = (...values) => { const b = Buffer.alloc(values.length * 4); values.forEach((v, i) => b.writeInt32LE(v, i * 4)); return b }


function pathing() {
  const n = SIZE * 4
  const out = Buffer.alloc(16 + n * n)
  out.write('MP3W', 0, 'latin1')
  out.writeInt32LE(0, 4)
  out.writeInt32LE(n, 8)
  out.writeInt32LE(n, 12)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const tx = x / 4, ty = y / 4
      const open = tx >= EDGE.left && tx < SIZE - EDGE.right && ty >= EDGE.bottom && ty < SIZE - EDGE.top
      out[16 + y * n + x] = !open ? 0x4e : isLedge(Math.floor(tx), Math.floor(ty)) ? 0x4a : 0x40
      // 0x40 no water, 0x02 no walk, 0x04 no fly, 0x08 no build
    }
  }
  return out
}

const PLAYER_COLORS = ['red', 'blue', 'teal', 'purple', 'yellow', 'orange', 'green', 'pink', 'gray']
function info() {
  const people = def.startLocations.length - 1
  const half = SIZE * 64
  const left = -half + EDGE.left * 128 + 512, right = half - EDGE.right * 128 - 512
  const bottom = -half + EDGE.bottom * 128 + 256, top = half - EDGE.top * 128 - 256
  const none = { path: '', text: '', title: '', subtitle: '' }
  const start = (i) => ({ x: def.startLocations[i][0], y: def.startLocations[i][1], fixed: true })
  const force = (name, players) => ({
    name, players,
    flags: { allied: true, alliedVictory: true, shareVision: true, shareUnitControl: false, shareAdvUnitControl: false },
  })
  return InfoTranslator.jsonToWar({
    saves: 1, editorVersion: 6116, gameVersion: { major: 2, minor: 0, patch: 3, build: 23175 },
    gameDataSet: 0, gameDataVersion: 1, scriptLanguage: 1, supportedModes: 3,
    map: {
      name: version ? `${def.name} v${version}` : def.name, author: def.author, description: def.description, recommendedPlayers: def.recommendedPlayers,
      playableArea: { width: SIZE - EDGE.left - EDGE.right, height: SIZE - EDGE.bottom - EDGE.top },
      mainTileType: 'L',
      flags: { maskedPartiallyVisible: true, fixedPlayerSetting: true, useCustomForces: true },
    },
    camera: {
      bounds: [left, bottom, right, top, left, top, right, bottom],
      complements: [EDGE.left, EDGE.right, EDGE.bottom, EDGE.top],
    },
    prologue: none, loadingScreen: { background: -1, ...none, path: layout ? LOADING : '' },
    fog: { type: 0, startHeight: 3000, endHeight: 5000, density: 0.5, color: [0, 0, 0] },
    globalWeather: '', customSoundEnvironment: '', customLightEnv: '\0', water: [255, 255, 255],
    forceDefaultCameraZoom: 0, forceMaxCameraZoom: 0, forceMinCameraZoom: 0,
    // The last start location is the enemy's. The others are people.
    players: def.startLocations.map((_, i) => (i < people
      ? { playerNum: i, type: 1, race: 1, name: 'Player ' + (i + 1), startingPos: start(i) }
      : { playerNum: i, type: 2, race: 3, name: 'The Wave', startingPos: start(i) })),
    forces: [force('Defenders', PLAYER_COLORS.slice(0, people)), force('The Wave', [PLAYER_COLORS[people]])],
    upgrades: [], techtree: [], randomGroupTable: [], randomItemTable: [],
  }).buffer
}

function units() {
  return UnitsTranslator.jsonToWar(def.startLocations.map(([x, y], i) => ({
    type: 'sloc', variation: 0, position: [x, y, 0], rotation: 270, player: i, id: i,
  }))).buffer
}

// The World Editor always writes every file here, even when empty, so this build does too.
const files = {
  'conversation.json': Buffer.from('{\n    "stringTablePath": "war3map.wts",\n    "conversation": {}\n}'),
  'war3map.wts': Buffer.from('\ufeffSTRING 1\r\n{\r\n' + def.name + '\r\n}\r\n\r\n'),
  'war3map.mmp': minimapIcons(),
  'war3map.w3c': ints(0, 0), // cameras
  'war3map.w3r': ints(5, 0), // regions
  'war3mapMap.blp': minimap(),
  'war3map.w3i': info(),
  'war3map.w3e': terrain(),
  'war3map.wpm': pathing(),
  'war3map.shd': Buffer.alloc(SIZE * SIZE * 16),
  'war3map.doo': DoodadsTranslator.jsonToWar({ regular: [], special: [] }).buffer,
  'war3mapUnits.doo': units(),
  'war3map.lua': script,
}

if (objects) {
  files['war3map.w3u'] = ObjectsTranslator.jsonToWar('units', objects.units).buffer
  files['war3map.w3q'] = ObjectsTranslator.jsonToWar('upgrades', objects.upgrades).buffer
  if (objects.destructables) {
    // The library would sort these fields into two files. The unit format is the same and keeps them in one.
    files['war3map.w3b'] = ObjectsTranslator.jsonToWar('units', objects.destructables).buffer
  }
  Object.assign(files, objects.imports)
  if (objects.misc) files['war3mapMisc.txt'] = Buffer.from(objects.misc)
  if (objects.items) files['war3map.w3t'] = ObjectsTranslator.jsonToWar('items', objects.items).buffer
  if (objects.buffs) files['war3map.w3h'] = ObjectsTranslator.jsonToWar('buffs', objects.buffs).buffer
  if (objects.abilities) files['war3map.w3a'] = ObjectsTranslator.jsonToWar('abilities', objects.abilities).buffer
}

if (layout) {
  files[OVERVIEW] = minimap(512)
  files[LOADING] = loadingScreen()
  for (const c of COLUMNS) files[c.name] = fs.readFileSync(c.file)
}

const mpq = new MpqArchive()
// A power of two, and at least twice the number of files so that lookups stay short.
mpq.resizeHashtable(Math.max(256, 2 ** Math.ceil(Math.log2(Object.keys(files).length * 2))))
for (const [name, data] of Object.entries(files)) {
  if (!mpq.set(name, new Uint8Array(data))) throw new Error(`Could not add ${name}`)
}
const bytes = mpq.save()
if (!bytes) throw new Error('Could not save the archive')
const out = path.join(root, 'dist', def.file)
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, bytes)
console.log(`${path.relative(root, out)} (${bytes.length} bytes)`)
