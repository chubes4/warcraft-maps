// Usage: node scripts/check.js <map folder name>
// Reads the built .w3x back, then plays its script against a tiny fake engine in Lua 5.3.
const fs = require('fs')
const path = require('path')
const assert = require('assert')
const { lua, lauxlib, lualib, to_luastring } = require('fengari')
const { InfoTranslator, TerrainTranslator, UnitsTranslator, DoodadsTranslator } = require('wc3maptranslator')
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
assert.equal(script, fs.readFileSync(path.join(dir, 'war3map.lua'), 'utf8'))
console.log('ok: archive reads back')

const api = JSON.parse(fs.readFileSync(path.join(__dirname, 'wc3-api.json'), 'utf8'))
const stubs = Object.entries(api.functions).map(([n, c]) => `api("${n}", ${c})`).join('\n')
const globals = api.globals.map((n) => `G["${n}"] = "${n}"`).join('\n')

const engine = `
G = _G
calls, timers, results, units, printed = {}, {}, {}, {}, {}
print = function(s) printed[#printed + 1] = s end
impl = {}
function api(name, count)
  G[name] = function(...)
    local n = select("#", ...)
    if n ~= count then error(name .. " takes " .. count .. " arguments, got " .. n, 2) end
    for i = 1, n do if (select(i, ...)) == nil then error(name .. " argument " .. i .. " is nil", 2) end end
    calls[name] = (calls[name] or 0) + 1
    if impl[name] then return impl[name](...) end
    return 0
  end
end
function FourCC(s) assert(#s == 4); return s end
players = {}
for i = 0, 27 do players[i] = { id = i } end
impl.Player = function(i) return players[i] end
impl.GetPlayerSlotState = function(p)
  return (p.id < HUMANS or p.id == 2) and PLAYER_SLOT_STATE_PLAYING or PLAYER_SLOT_STATE_EMPTY end
impl.GetPlayerController = function(p) return p.id == 2 and MAP_CONTROL_COMPUTER or MAP_CONTROL_USER end
impl.CreateUnit = function(p, t, x, y)
  local u = { owner = p, type = t, x = x, y = y, life = 100 }; units[#units + 1] = u; return u end
impl.GetUnitState = function(u) return u.life end
impl.GetUnitX = function(u) return u.x end
impl.GetUnitY = function(u) return u.y end
impl.GetOwningPlayer = function(u) return u.owner end
impl.GetTriggerUnit = function() return dying end
impl.CreateTimer = function() return {} end
impl.CreateTrigger = function() return {} end
impl.CreateTimerDialog = function() return {} end
impl.TimerStart = function(t, d, r, f) timers[#timers + 1] = { delay = d, periodic = r, fn = f } end
impl.TriggerAddAction = function(t, f) onDeathAction = f end
impl.CustomVictoryBJ = function(p) results[p.id] = "win" end
impl.CustomDefeatBJ = function(p) results[p.id] = "loss" end
function fire(delay)
  for i, t in ipairs(timers) do
    if t.delay == delay then if not t.periodic then table.remove(timers, i) end; t.fn(); return end
  end
  error("no timer with delay " .. delay)
end
function kill(u) u.life = 0; dying = u; onDeathAction() end
function owned(id) local r = {}; for _, u in ipairs(units) do if u.owner.id == id then r[#r + 1] = u end end; return r end
`

const play = (humans, win) => `
config(); main(); fire(0.0)
assert(#owned(0) == 1 and #owned(1) == ${humans} - 1, "hero count")
fire(WAVE_DELAY)
assert(#owned(2) == ${humans} * WAVE_UNITS_PER_PLAYER, "wave size")
assert(calls.IssuePointOrder == #owned(2), "wave ordered to attack")
fire(5.0)
local victims = ${win ? 'owned(2)' : '{ owned(0)[1], owned(1)[1] }'}
for i, u in ipairs(victims) do
  assert(next(results) == nil, "game ended early")
  kill(u)
end
for id = 0, ${humans - 1} do assert(results[id] == "${win ? 'win' : 'loss'}", "result for player " .. id) end
assert(#printed == 0, printed[1])
`

for (const humans of [1, 2]) {
  for (const win of [true, false]) {
    const L = lauxlib.luaL_newstate()
    lualib.luaL_openlibs(L)
    const code = [`HUMANS = ${humans}`, engine, stubs, globals,
      'setmetatable(_G, { __index = function(_, k) if k ~= "dying" then error("unknown global " .. k, 2) end end })',
      script, play(humans, win)]
    for (const chunk of code) {
      if (lauxlib.luaL_dostring(L, to_luastring(chunk))) throw new Error(lua.lua_tojsstring(L, -1))
    }
    console.log(`ok: ${humans} player ${win ? 'win' : 'loss'}`)
  }
}
