// Usage: node scripts/build.js <map folder name>
const fs = require('fs')
const path = require('path')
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
const EDGE = { left: 6, right: 6, bottom: 4, top: 8 } // unplayable tiles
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

// Ledges are one cliff level up. p is a map point, counted from the bottom left.
const isRaised = (p) => Boolean(layout) && layout.raised(p.x - SIZE / 2, p.y - SIZE / 2)
const nearCliff = (p) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => isRaised({ x: p.x + i, y: p.y + j })))
const isLedge = (tx, ty) => Boolean(layout) && layout.grid.get((tx - SIZE / 2) + ',' + (ty - SIZE / 2)) === '#'

function terrain() {
  const n = SIZE + 1
  const points = Array.from({ length: n * n }, (_, i) => ({ x: i % n, y: SIZE - Math.floor(i / n) })) // top row first
  const fill = (v) => points.map(() => v)
  return TerrainTranslator.jsonToWar({
    tileset: 'L', customTileset: Boolean(layout),
    tilePalette: layout ? layout.GROUND : ['Ldrt', 'Ldro', 'Ldrg', 'Lrok', 'Lgrs', 'Lgrd'],
    cliffTilePalette: layout ? layout.CLIFFS : ['CLdi', 'CLgr'],
    map: { width: SIZE, height: SIZE, offset: { x: -SIZE * 64, y: -SIZE * 64 } },
    groundHeight: fill(0x2000), waterHeight: fill(0x2000),
    boundaryFlag: points.map((p) => !inside(p.x, p.y)),
    flags: fill(0),
    groundTexture: points.map(groundTile),
    groundVariation: fill(0), cliffVariation: fill(0), cliffTexture: points.map((p) => (nearCliff(p) ? layout.cliffAt(p.x - SIZE / 2, p.y - SIZE / 2) << 4 : 0xf0)),
    layerHeight: points.map((p) => (isRaised(p) ? 3 : 2)),
  }).buffer
}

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

function info() {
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
    prologue: none, loadingScreen: { background: -1, ...none },
    fog: { type: 0, startHeight: 3000, endHeight: 5000, density: 0.5, color: [0, 0, 0] },
    globalWeather: '', customSoundEnvironment: '', customLightEnv: 'L', water: [255, 255, 255],
    forceDefaultCameraZoom: 0, forceMaxCameraZoom: 0, forceMinCameraZoom: 0,
    players: [
      { playerNum: 0, type: 1, race: 1, name: 'Player 1', startingPos: start(0) },
      { playerNum: 1, type: 1, race: 1, name: 'Player 2', startingPos: start(1) },
      { playerNum: 2, type: 2, race: 3, name: 'The Wave', startingPos: start(2) },
    ],
    forces: [force('Defenders', ['red', 'blue']), force('The Wave', ['teal'])],
    upgrades: [], techtree: [], randomGroupTable: [], randomItemTable: [],
  }).buffer
}

function units() {
  return UnitsTranslator.jsonToWar(def.startLocations.map(([x, y], i) => ({
    type: 'sloc', variation: 0, position: [x, y, 0], rotation: 270, player: i, id: i,
  }))).buffer
}

const files = {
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
    // The library sorts most fields into a second "skin" file. The format is the same and one file is enough.
    const built = ObjectsTranslator.jsonToWar('destructables', objects.destructables)
    files['war3map.w3b'] = built.bufferSkin || built.buffer
  }
  Object.assign(files, objects.imports)
  if (objects.misc) files['war3mapMisc.txt'] = Buffer.from(objects.misc)
  if (objects.abilities) files['war3map.w3a'] = ObjectsTranslator.jsonToWar('abilities', objects.abilities).buffer
}

const mpq = new MpqArchive()
mpq.resizeHashtable(64)
for (const [name, data] of Object.entries(files)) {
  if (!mpq.set(name, new Uint8Array(data))) throw new Error(`Could not add ${name}`)
}
const bytes = mpq.save()
if (!bytes) throw new Error('Could not save the archive')
const out = path.join(root, 'dist', def.file)
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, bytes)
console.log(`${path.relative(root, out)} (${bytes.length} bytes)`)
