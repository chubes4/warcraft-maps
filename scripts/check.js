// Usage: node scripts/check.js <map folder name>
// Reads the built .w3x back, then plays the map's tests.lua in a fake engine on real Lua (WebAssembly).
const fs = require('fs')
const path = require('path')
const assert = require('assert')
const { LuaFactory } = require('wasmoon')
const { InfoTranslator, TerrainTranslator, UnitsTranslator, DoodadsTranslator, ObjectsTranslator } = require('wc3maptranslator')
const MpqArchive = require('mdx-m3-viewer-th/dist/cjs/parsers/mpq/archive').default

const root = path.join(__dirname, '..')
const dir = path.join(root, 'maps', process.argv[2] || 'first-wave')
const def = JSON.parse(fs.readFileSync(path.join(dir, 'map.json'), 'utf8'))
const mpq = new MpqArchive()
mpq.load(new Uint8Array(fs.readFileSync(path.join(root, 'dist', def.file))), true)
const file = (name) => {
  const f = mpq.get(name)
  assert(f, `${name} missing from archive`)
  return Buffer.from(f.bytes())
}

const info = InfoTranslator.warToJson(file('war3map.w3i')).json
assert.equal(info.scriptLanguage, 1)
assert.equal(info.players.length, 3)
assert.deepEqual(info.forces.map((f) => f.players), [['red', 'blue'], ['teal']])
const terrain = TerrainTranslator.warToJson(file('war3map.w3e')).json
const { width, height } = terrain.map
assert.equal(terrain.groundHeight.length, (width + 1) * (height + 1))
assert.equal(file('war3map.wpm').length, 16 + width * height * 16)
assert.equal(file('war3map.shd').length, width * height * 16)
assert.equal(UnitsTranslator.warToJson(file('war3mapUnits.doo')).json.length, 3)
DoodadsTranslator.warToJson(file('war3map.doo'))
const script = file('war3map.lua').toString()
assert(script.endsWith(fs.readFileSync(path.join(dir, 'war3map.lua'), 'utf8')))
const objectsFile = path.join(dir, 'objects.js')
if (fs.existsSync(objectsFile)) {
  const objects = require(objectsFile)
  for (const [type, name] of [['units', 'war3map.w3u'], ['upgrades', 'war3map.w3q'], ['abilities', 'war3map.w3a'], ['destructables', 'war3map.w3b']]) {
    if (!objects[type]) continue
    const read = ObjectsTranslator.warToJson(type, file(name)).json
    for (const table of ['original', 'custom']) {
      assert.deepEqual(Object.keys(read[table]), Object.keys(objects[type][table]))
      for (const [id, mods] of Object.entries(objects[type][table])) {
        assert.deepEqual(read[table][id].map((m) => [m.id, m.level]), mods.map((m) => [m.id, m.level]))
      }
    }
  }
}
console.log('ok: archive reads back')

const api = JSON.parse(fs.readFileSync(path.join(__dirname, 'wc3-api.json'), 'utf8'))
const stubs = Object.entries(api.functions).map(([n, c]) => `api("${n}", ${c})`).join('\n')
const globals = api.globals.map((n) => `G["${n}"] = "${n}"`).join('\n')

const engine = fs.readFileSync(path.join(__dirname, 'fake-engine.lua'), 'utf8')
const tests = fs.readFileSync(path.join(dir, 'tests.lua'), 'utf8')

const factory = new LuaFactory()
async function runLua(chunks) {
  const lua = await factory.createEngine()
  try {
    let result
    for (const chunk of chunks) result = lua.doStringSync(chunk)
    return result || ''
  } finally {
    lua.global.close()
  }
}

const setup = [engine, stubs, globals, 'PLAYER_NEUTRAL_PASSIVE = 27',
  // Catch typos, but let a script declare a global as nil at the top level.
  `NIL_GLOBALS = { dying = true, trained = true, spell = true, killer = true, ${[...script.matchAll(/^(\w+) = nil$/gm)].map((m) => `${m[1]} = true`).join(', ')} }`,
  'setmetatable(_G, { __index = function(_, k) if not NIL_GLOBALS[k] then error("unknown global " .. tostring(k), 2) end end })',
  script]
const load = `TESTS = (function() ${tests}\nend)()`
async function main() {
  const names = await runLua([...setup, load,
    'local n = {}; for k in pairs(TESTS) do n[#n + 1] = k end; table.sort(n); return table.concat(n, "\\n")'])
  for (const name of names.split('\n')) {
    const start = Date.now()
    await runLua([...setup, load, `TESTS[ [[${name}]] ]()`])
    console.log(`ok: ${name} (${Date.now() - start} ms)`)
  }
}
main().catch((e) => { console.error(e); process.exit(1) })
