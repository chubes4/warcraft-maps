// Usage: node scripts/check.js <map folder name>
// ONLY=<words> runs just the tests with those words in their name, separated by |. DEBUG=1 prints more. A test can print with note(text).
// Reads the built .w3x back, then plays the map's tests.lua in a fake engine on real Lua (WebAssembly).
const fs = require('fs')
const path = require('path')
const assert = require('assert')
const { runLua, runTests } = require('./run-tests')
const { InfoTranslator, UnitsTranslator, DoodadsTranslator, ObjectsTranslator } = require('wc3maptranslator')
const MpqArchive = require('mdx-m3-viewer-th/dist/cjs/parsers/mpq/archive').default

const root = path.join(__dirname, '..')
const dir = path.join(root, 'maps', process.argv[2] || 'first-wave')
const def = JSON.parse(fs.readFileSync(path.join(dir, 'map.json'), 'utf8'))
const PLAYER_COLORS = ['red', 'blue', 'teal', 'purple', 'yellow', 'orange', 'green', 'pink', 'gray', 'lightblue', 'darkgreen']
const mpq = new MpqArchive()
mpq.load(new Uint8Array(fs.readFileSync(path.join(root, 'dist', def.file))), true)
const file = (name) => {
  const f = mpq.get(name)
  assert(f, `${name} missing from archive`)
  return Buffer.from(f.bytes())
}

const info = InfoTranslator.warToJson(file('war3map.w3i')).json
assert.equal(info.scriptLanguage, 1)
const hasEnemy = def.enemyInLobby !== false, slots = def.startLocations.length - (hasEnemy ? 0 : 1)
assert.equal(info.players.length, slots)
assert.deepEqual(info.forces.map((f) => f.players), hasEnemy ? [PLAYER_COLORS.slice(0, slots - 1), [PLAYER_COLORS[slots - 1]]] : [PLAYER_COLORS.slice(0, slots)])
// Terrain format 11: a header, then 7 bytes per map point.
const terrain = file('war3map.w3e')
const tiles = terrain.readInt32LE(13), cliffs = terrain.readInt32LE(17 + tiles * 4)
const sizeAt = 21 + (tiles + cliffs) * 4
const width = terrain.readInt32LE(sizeAt) - 1, height = terrain.readInt32LE(sizeAt + 4) - 1
assert.equal(terrain.readInt32LE(4), 11)
assert.equal(terrain.length, sizeAt + 16 + (width + 1) * (height + 1) * 7)
for (let i = sizeAt + 16; i < terrain.length; i += 7) {
  assert((terrain[i + 4] & 15) < tiles && [0, 16].includes(terrain[i + 4] & 0xf0), 'ground tile')
  assert([2, 3, 4].includes(terrain[i + 6] & 15), 'cliff level')
}
// Files the World Editor always writes. A build without them came with a crash in the map list (cause not proven).
for (const name of ['conversation.json', 'war3map.wts', 'war3map.mmp', 'war3map.w3c', 'war3map.w3r']) file(name)
const minimap = file('war3mapMap.blp')
assert.equal(minimap.toString('latin1', 0, 4), 'BLP1')
assert.equal(minimap.length, minimap.readUInt32LE(28) + minimap.readUInt32LE(92))
assert.equal(file('war3map.wpm').length, 16 + width * height * 16)
assert.equal(file('war3map.shd').length, width * height * 16)
assert.equal(UnitsTranslator.warToJson(file('war3mapUnits.doo')).json.length, slots)
DoodadsTranslator.warToJson(file('war3map.doo'))
// The game plays "Birth" while loading. Without it our loading screen did not show (v0.31).
if (info.loadingScreen.path) {
  const screen = file(info.loadingScreen.path), names = screen.indexOf('SEQS') + 8
  assert.equal(screen.toString('latin1', names, names + 6), 'Birth\0')
  const picture = screen.toString('latin1', screen.indexOf('TEXS') + 12).split('\0')[0]
  assert.equal(file(picture).toString('latin1', 0, 4), 'BLP1')
  assert.equal(file(picture).readUInt32LE(24), 1, 'the loading picture has no smaller copies')
}
assert(hasEnemy || info.players.every((p) => p.type === 1 && p.name !== 'The Wave'), 'the enemy has no slot in the lobby (Chubes)')
const script = file('war3map.lua').toString()
const scriptParts = require('./map-script')(dir)
assert(script.endsWith(scriptParts.map((part) => part.text).join('')))
// pairs goes through units in another order on every computer. Anything in the game that depends on the order desyncs players.
for (const part of scriptParts) part.text.split('\n').forEach((line, i) => {
  assert(!/(^|[^i\w])pairs\(/.test(line) || line.includes('order does not matter'), `${part.name}:${i + 1} uses pairs, which can desync the game. Go through a list with ipairs, or say why the order does not matter`)
})
// The same goes for Lua's own sin, cos, atan, exp, log and ^, which come from each computer's system.
for (const part of scriptParts) part.text.split('\n').forEach((line, i) => {
  const code = line.replace(/"[^"]*"/g, '').replace(/--.*/, '')
  assert(!/math\.(sin|cos|tan|asin|acos|atan|exp|log|pow|random)\b|\^/.test(code), `${part.name}:${i + 1} uses maths that can differ per computer. Use Sin, Cos, Atan2 or compound`)
})
// A second function of the same name silently replaces the first.
const functionNames = scriptParts.flatMap((part) => [...part.text.matchAll(/^function ([\w.]+)\(/gm)].map((m) => m[1]))
assert.deepEqual(functionNames.filter((name, i) => functionNames.indexOf(name) !== i), [], 'two functions share a name')
const objectsFile = path.join(dir, 'objects.js')
if (fs.existsSync(objectsFile)) {
  const objects = require(objectsFile)
  // No two heroes share a spell. Checks the finished units, so a list set anywhere else counts too.
  if (objects.heroKits) {
    const { KITS, STOCK_KITS, STATS } = require(path.join(dir, 'kits.js')), owner = {}
    for (const hero of [...Object.keys(KITS), ...Object.keys(STOCK_KITS)]) {
      const own = Object.keys(objects.units.custom).find((k) => k.startsWith(hero + ':'))
      const list = (own ? objects.units.custom[own] : objects.units.original[hero]).find((m) => m.id === 'uhab')?.value || STOCK_KITS[hero]
      for (const spell of list.split(',')) {
        const key = Object.keys(objects.abilities.custom).find((k) => k.startsWith(spell + ':'))
        const summons = key && objects.abilities.custom[key].find((m) => m.id === 'Osf1')
        // Spells done by the script are all the same empty spell, so their name tells them apart.
        const effect = summons ? `army of ${summons.value}` : /:(ANcl|AIi3)$/.test(key) ? objects.abilities.custom[key].find((m) => m.id === 'anam').value : key ? key.split(':')[1] : spell
        if (hero === 'O0BF' && effect === 'ANdb') continue // Matt wants the Brewmaster's Drunken Brawler on him
        if (hero === 'O0JB' && effect === 'AOwk') continue // Jimmy Buffett's own kind of Wind Walk (Chubes)
        assert(!owner[effect], `${hero} and ${owner[effect]} share ${effect}`)
        owner[effect] = hero
      }
    }
    assert.equal(Object.keys(owner).length, 318)
    // Custom heroes differ, but nobody gets more attributes than another.
    const sum = (list) => Math.round(list.reduce((a, b) => a + b, 0) * 100) / 100
    for (const [hero, s] of Object.entries(STATS)) assert.deepEqual([sum(s.slice(0, 3)), sum(s.slice(3))], [53, 6], hero)
    assert.equal(new Set(Object.values(STATS).map(String)).size, 27)
    // Every hero in the middle of the map is 12.5-15% stronger than a race hero of the same kind, and weaker than any titan even with the extra growth after level 50 (Matt).
    for (const h of require('../maps/endless-gold/legends').LEGENDS) assert.equal(require('./hero-power').hero(h.id).upra, require('../maps/endless-gold/legends').mainOf(h), h.name)
    const { LEGENDS } = require('../maps/endless-gold/legends'), strength = require('./hero-power')
    assert.equal(strength.titans.length, objects.lua.match(/^RACE_HEROES = .*/m)[0].split('}, {').length)
    for (const level of strength.LEVELS) {
      const titan = Math.min(...strength.titans.map((t) => strength.against(t, level)))
      for (const h of LEGENDS) { const x = strength.against(h.id, level); assert(x >= 1.125 && x <= 1.15 && strength.late(h.id, level) < titan, `${h.name}, level ${level}: ${x}. Run node scripts/fit-legends.js`) }
    }
    // Each one is a hero of its main attribute, and no two with the same one are alike (Matt).
    const people = LEGENDS.map((h) => ({ name: h.name, ...strength.hero(h.id) }))
    for (const h of people) {
      const main = { STR: 0, AGI: 1, INT: 2 }[h.upra], start = [h.ustr, h.uagi, h.uint], each = [h.ustp, h.uagp, h.uinp]
      for (const i of [0, 1, 2]) if (i !== main) assert(start[main] >= start[i] + 5 && each[main] >= each[i] * 1.19, `${h.name}: the main attribute leads`)
      for (const o of people) if (o.name < h.name && o.upra === h.upra) {
        const apart = [['ustr', 3], ['uagi', 3], ['uint', 3], ['uhpm', 40], ['udef', 1], ['ua1c', 0.15]].reduce((sum, [k, unit]) => sum + Math.abs(h[k] - o[k]) / unit, 0)
        assert(apart >= 3, `${h.name} and ${o.name} are too alike: ${apart}`)
      }
    }
    // Rosa's Cantina sells everyone who was not in the Grateful Dead (Chubes).
    assert.deepEqual(objects.units.custom['n0RC:ngme'].find((m) => m.id === 'useu').value.split(',').sort(), ['O007', 'O0AL', 'O0BF', 'O0GL', 'O0JB', 'O0JC', 'O0LX', 'O0NP', 'O0SR', 'O0SS', 'O0TR'])
    assert.equal(objects.units.custom['n0LI:ngme'].find((m) => m.id === 'useu').value, '', 'the Legendary Shop sells only items (Chubes)')
    assert.equal(objects.units.custom['n0FB:ngme'].find((m) => m.id === 'useu').value, 'O0KK,O0CY', 'the Pranksters are at the bus (Chubes)')
    // Geddy Lee's aura has half the regeneration of the two it comes from (Matt), and no speed.
    const at = (key, id, n) => objects.abilities.custom[key].find((m) => m.id === id && m.level === n).value
    for (let n = 1; n <= 6; n++) {
      assert(Math.abs(at('A1AS:AHab', 'Hab1', n) - at('A1AB:AHab', 'Hab1', n) / 2) < 0.006 && Math.abs(at('A1AT:AUau', 'Uau2', n) - at('A1AU:AUau', 'Uau2', n) / 2) < 0.006)
      assert.equal(at('A1AT:AUau', 'Uau1', n), 0)
    }
    // James Bond's aura: half the attack speed of an Endurance Aura, no movement, and longer attacks for those who shoot (Matt).
    for (let n = 1; n <= 6; n++) assert(Math.abs(at('A1AX:AOae', 'Oae2', n) - at('A1AE:AOae', 'Oae2', n) / 2) < 0.0002 && at('A1AX:AOae', 'Oae1', n) === 0)
    const learns = (id) => { const t = objects.units, k = Object.keys(t.custom).find((x) => x.startsWith(id + ':')); return (k ? t.custom[k] : t.original[id]).find((m) => m.id === 'upgr').value.includes('R007') }
    for (const id of ['O007', 'hrif', 'earc', 'ohun']) assert(learns(id), id)
    for (const id of ['hfoo', 'ogru', 'ugho']) assert(!learns(id), id)
    // Auras and passives: every level adds the same, all the way to the last one (Matt, Chubes).
    const EVEN = { AEev: ['Eev1'], AHbh: ['Hbh1'], AOcr: ['Ocr2'], ANdb: ['Ocr2', 'Ocr4'], AUts: ['Uts1', 'Uts3'], ANca: ['nca1'], AHad: ['Had1'], AHab: ['Hab1'], AOae: ['Oae1', 'Oae2'], AUau: ['Uau1', 'Uau2'], AUav: ['Uav1'], AEar: ['Ear1'], AEah: ['Eah1'],
      Aakb: ['Akb1'], AIsx: ['Isx1'], AIva: ['Ivam'], Aasl: ['Slo1'], Adef: ['Def1', 'Def3'], Aspo: ['Spo2'], Awar: ['War1'], Assk: ['Ssk2'], AId1: ['Idef'], ACnr: ['Oar1'], Aabr: ['Oar1'] }
    for (const [base, ids] of Object.entries(EVEN)) for (const id of ids) {
      const lists = [objects.abilities.original[base], ...Object.entries(objects.abilities.custom).filter(([k]) => k.endsWith(':' + base) && !(k === 'A1AT:AUau' && id === 'Uau1') && !(k === 'A1AX:AOae' && id === 'Oae1')).map(([, v]) => v)].filter((v) => v && v.some((m) => m.id === id) && v.some((m) => m.id === 'alev' && m.value > 5)) // the others are not learned
      assert(lists.length, `nobody has ${base} ${id}`)
      for (const list of lists) {
        const count = list.find((m) => m.id === 'alev').value, v = list.filter((m) => m.id === id).sort((a, b) => a.level - b.level).map((m) => m.value)
        const step = (v[count - 1] - v[0]) / (count - 1)
        assert(v.length === count && step !== 0 && v.every((x, n) => Math.abs(x - v[0] - step * n) < 0.0002), `${base} ${id} is uneven: ${v}`)
      }
    }
    // Every race's forge sells one attack, one defense and one agility upgrade, and all its units use exactly those (Matt).
    const listOf = (id, name) => { const t = objects.units, k = Object.keys(t.custom).find((x) => x.startsWith(id + ':')); return (k ? t.custom[k] : t.original[id]).find((m) => m.id === name).value.split(',') }
    assert.equal(objects.forges.length, 13)
    const army = Object.values(objects.ARMY_RESEARCH).flat(), only = (list) => list.filter((up) => army.includes(up) || objects.RETIRED.includes(up) || up === 'R0US' || up === 'R0UH').sort().join()
    const sets = Object.values(objects.ARMY_RESEARCH).map((pair) => [...pair, 'R0US'].sort().join())
    assert.deepEqual(objects.forges.map((id) => only(listOf(id, 'ures'))).sort(), [...sets].sort())
    for (const id of objects.armyTypes) assert(sets.includes(only(listOf(id, 'upgr'))), `${id} has ${only(listOf(id, 'upgr'))}`)
    // Every hero a player controls and every worker has exactly one Blink. The Warden learns hers.
    // Every hero of a custom race and every titan has a self-growing aura (Matt).
    for (const id of [...require('../maps/endless-gold/races').RACES.flatMap((r) => r.heroes.map((h) => h.id)), ...require('../maps/endless-gold/titans').TITANS.map(require('../maps/endless-gold/titans').titanId)]) assert(listOf(id, 'uabi').some((x) => /^A1A[A-Z]$/.test(x)), `${id} has no aura`)
    const blinks = (id) => listOf(id, 'uabi').filter((x) => ['A0BK', 'A0BL'].includes(x)).length
    const { TOWERS } = require('../maps/endless-gold/towers')
    const heroIds = [...LEGENDS, ...require('../maps/endless-gold/races').RACES.flatMap((r) => r.heroes)].map((h) => h.id)
    for (const id of [...'Hamg,Hmkg,Hpal,Hblm,Obla,Ofar,Otch,Oshd,Edem,Edmm,Ekee,Emoo,Udea,Ulic,Udre,Ucrl,O0FW,O0BW,O0WR,Nngs,Npbm,Nbrn,Nplh,Nbst,Nalc,Ntin,Nrob,Nfir'.split(','), ...heroIds, ...TOWERS.flatMap((r) => [r.worker, `w${r.code}00`])]) assert.equal(blinks(id), 1, `${id} and Blink`)
    assert.equal(blinks('Ewar'), 0)
    // The Spring Lounge sells the normal tavern's heroes (Matt). All their spells have as many levels as everybody's.
    for (const id of objects.units.custom['n0SL:ngme'].find((m) => m.id === 'useu').value.split(',')) {
      const kit = (objects.units.original[id].find((m) => m.id === 'uhab')?.value ?? require('../maps/endless-gold/stock-icons.json').unit[id][2].uhab).split(',')
      const levels = kit.map((spell) => Object.entries({ ...objects.abilities.original, ...objects.abilities.custom }).find(([k]) => k.split(':')[0] === spell)?.[1].find((m) => m.id === 'alev').value)
      assert.deepEqual(levels, [30, 30, 30, 10], id)
      assert.equal(listOf(id, 'uabi').length, 3, `${id} has an inventory, an aura and Blink`)
    }
    // Units are 10% smaller (Chubes), whether the size is the game's or ours. Buildings and shops are not.
    const sizeOf = (key) => (objects.units.custom[key] || objects.units.original[key]).filter((m) => m.id === 'usca').map((m) => m.value)
    for (const [key, size] of [['hfoo', 0.9], ['Hpal', 0.9], ['nsgg', 1.35], ['nska', 0.9], ['U00K:Ubal', 1.44], ['O0TH:Otch', 1.62], ['oM00:opeo', 0.72], ['wM00:opeo', 0.72], ['n0LS:ngme', 1], ['tH11:hgtw', 1]]) assert.deepEqual(sizeOf(key), [size], key)
    assert(!objects.BUILDINGS.some((id) => require('../maps/endless-gold/stock-sizes.json')[id]), 'a building shrinks')
    // Every hero takes the same time to train, because the game counts the time to revive from it (Chubes).
    for (const [, id] of objects.lua.match(/^HERO_GOLD = .*/m)[0].matchAll(/(\w{4}) = \d/g)) {
      const mods = objects.units.original[id] || Object.entries(objects.units.custom).find(([key]) => key.startsWith(id + ':'))[1]
      assert.deepEqual(mods.filter((m) => m.id === 'ubld').map((m) => m.value), [2], `${id} revives at another speed`)
    }
    // Workers build a tower that attacks (Chubes). It upgrades into its next tier and four other kinds, which all cost more.
    for (const { code, worker } of TOWERS) {
      const valueOf = (id, field) => Object.entries(objects.units.custom).find(([key]) => key.startsWith(id + ':'))[1].find((m) => m.id === field)?.value
      const guard = `t${code}11`, next = listOf(guard, 'uupt')
      assert.equal(listOf(`w${code}00`, 'ubui')[0], guard, worker)
      assert(valueOf(guard, 'ua1b') > 0 && valueOf(guard, 'ureq') === '', guard)
      assert.deepEqual(next, [`t${code}12`, ...[2, 3, 4, 5].map((kind) => `t${code}${kind}1`)])
      for (const id of next) for (const field of ['ugol', 'ulum']) assert(valueOf(id, field) > valueOf(guard, field), `${id} is not dearer than ${guard}`)
      const spots = next.map((id) => `${valueOf(id, 'ubpx')},${valueOf(id, 'ubpy')}`), keys = next.map((id) => valueOf(id, 'uhot'))
      assert(new Set(spots).size === 5 && new Set(keys).size === 5 && !keys.includes('A'), `${guard} buttons ${spots} keys ${keys}`)
      assert(!Object.keys(objects.units.custom).some((key) => key.startsWith(`t${code}00`)), code)
    }
    // Every tower and drawn unit shows its own icon, and no two icons are the same picture (Chubes).
    const { RACES: letters, KIND_NAMES } = require('../maps/endless-gold/defense-skins')
    const shown = Object.values(objects.units.custom).flat().filter((m) => m.id === 'uico').map((m) => m.value)
    const pictures = Object.entries(objects.imports).filter(([file]) => /CommandButtons\\BTNEg/.test(file))
    for (const [file] of pictures) if (/BTNEg(-|[A-Z][A-Z]\d|[A-Z][a-z]+\d\.)/.test(file)) assert(shown.includes(file), `${file} is not used`)
    for (const r of letters) for (const k of KIND_NAMES) for (const n of [1, 2, 3]) assert(shown.some((v) => v.endsWith(`BTNEg${r}${k}${n}.blp`)), `no icon for tower ${r} ${k} ${n}`)
    assert.equal(new Set(pictures.map(([, data]) => data.toString('latin1'))).size, pictures.length, 'two icons are the same picture')
    const icons = require('./shared-icons')
    for (const [race, start] of Object.entries({ ...icons.START, 'the center': icons.CENTER })) {
      assert(icons.everything(start).length > 20, race)
      assert.deepEqual(icons.shared(start).map(([icon, names]) => `${icon}: ${Object.keys(names)}`), [], `${race} uses an icon twice`)
    }
    const allUnits = { ...objects.units.original, ...Object.fromEntries(Object.entries(objects.units.custom).map(([key, mods]) => [key.split(':')[0], mods])) }
    for (const [at, mods] of Object.entries(allUnits)) { // the race of whoever trains it, not of the unit it was copied from
      const code = /^o[A-Z]/.test(at) ? at[1] : at[0].toUpperCase()
      if (!/^[houe]/.test(at) || !objects.ARMY_RESEARCH[code]) continue
      for (const id of (mods.filter((m) => m.id === 'utra').pop()?.value || '').split(',')) if (objects.armyTypes.includes(id))
        assert(objects.ARMY_RESEARCH[code].every((up) => listOf(id, 'upgr').includes(up)), `${id} from ${at} has another race's research`)
    }
    // Four upgrades of its own per race, sold only in its forge, each on a button nothing else there uses.
    const racial = require('../maps/endless-gold/racial')
    const upgradeOf = (id) => { const t = objects.upgrades, k = Object.keys(t.custom).find((x) => x.startsWith(id + ':')); return k ? t.custom[k] : t.original[id] }
    assert.equal(Object.values(racial.RACIAL).flat().length, 52)
    assert.equal(new Set(Object.values(racial.RACIAL).flat().map((u) => u.power)).size, 52)
    for (const [code, forge] of Object.entries(racial.FORGE_OF)) {
      const sold = listOf(forge, 'ures')
      assert.deepEqual(sold.filter((id) => id.startsWith('R1')), [0, 1, 2, 3].map((n) => racial.racialId(code, n)), forge)
      assert.equal(sold.length, 7, `${forge} sells ${sold}`) // the same everywhere: four of the race and three for all
      const at = (id, f) => upgradeOf(id).find((m) => m.id === f).value
      assert.deepEqual(sold.map((id) => [id.startsWith('R1'), at(id, 'gbpy')]).filter(([own, y]) => y !== (own ? 0 : 1)), [], `${forge} mixes its rows`)
    }
    // No two buttons on one spot (Chubes: organized). Forms of one unit share theirs, as in the normal game.
    for (const at of ['htow', 'ogre', 'etol', 'unpl', 'oBh1', 'oNh1', ...objects.forges, ...require('../maps/endless-gold/elites').ELITES.map((e) => e.at)])
      assert.deepEqual(require('./show-buttons').card(at).clashes.filter((c) => !['Siege Engine / Siege Engine', 'Troll Berserker / Troll Headhunter'].includes(c)), [], at)
    for (const [id, mods] of Object.entries(allUnits)) for (const up of (mods.filter((m) => m.id === 'ures').pop()?.value || '').split(',')) assert(!objects.RETIRED.includes(up), `${id} still sells ${up}`)
    for (const u of Object.values(racial.RACIAL).flat()) assert.equal(u.values.length, 3, `${u.name} has three levels`)
    for (const u of Object.values(racial.RACIAL).flat()) assert(script.includes(`power = "${u.power}"`) && new RegExp(`(\\.|")${u.power}\\b`).test(script.slice(script.indexOf('-- Helpers'))), `${u.power} does nothing`)
    // Research for single units is for sale only where it gives a unit something new (Chubes), all of it on its own button and
    // key, for units trained there, with a picture that exists. A spell that is not tied to its research would work without it.
    const depth = require('../maps/endless-gold/unit-research')
    const stockLists = require('../maps/endless-gold/stock-upgrades.json'), pictureNames = new Set(Object.values(require('../maps/endless-gold/stock-icons.json')).flatMap((t) => Object.values(t).map((v) => String(v[1]).toLowerCase())))
    const soldAt = (at) => { const t = objects.units, k = Object.keys(t.custom).find((x) => x.startsWith(at + ':')), own = (k ? t.custom[k] : t.original[at] || []).filter((m) => m.id === 'ures').pop(); return (own ? own.value : stockLists[at].researches).split(',').filter(Boolean) }
    const counts = {}
    for (const e of require('../maps/endless-gold/elites').ELITES) { const code = /^o[A-Z]/.test(e.at) ? e.at[1] : e.at[0].toUpperCase(); counts[code] = (counts[code] || 0) + soldAt(e.at).length }
    console.log('unit research: ' + Object.entries(counts).map(([c, n]) => `${c} ${n}`).join(', '))
    for (const e of require('../maps/endless-gold/elites').ELITES) for (const id of soldAt(e.at)) assert(!depth.freeTier[id], `${e.at} sells ${id}, which is only numbers`)
    for (const id of Object.keys(depth.freeTier)) assert(script.includes(`{ "${id}", `), `nobody gets ${id}`)
    // Unrelated races share no spell (Chubes). Orc and Blood Orc may.
    const teachers = {}
    for (const r of depth.all()) for (const s of r.teaches) (teachers[s.spell] ||= new Set()).add(r.code)
    for (const [spell, codes] of Object.entries(teachers)) assert.equal(codes.size, 1, `${[...codes]} all research ${spell}`)
    for (const r of depth.all()) {
      const mods = upgradeOf(r.id), sold = soldAt(r.at), place = (id) => { const m = upgradeOf(id) || [], at = (f) => m.find((x) => x.id === f)?.value; return at('gbpx') === undefined ? depth.STOCK[id].place : `${at('gbpx')},${at('gbpy')}` }
      assert.equal(new Set(sold.map(place)).size, sold.length, `${r.at} has two upgrades on one button`)
      for (const id of r.for) {
        assert(listOf(r.at, 'utra').includes(id) && listOf(id, 'upgr').includes(r.id), `${r.name} and ${id}`)
        for (const s of r.teaches) assert(listOf(id, 'uabi').includes(s.id), `${id} does not learn ${s.name}`)
      }
      for (const s of r.teaches) { const own = objects.abilities.custom[`${s.id}:${s.spell}`], at = (f) => own.find((m) => m.id === f).value; assert.deepEqual([at('areq'), at('arqa'), at('achd')], [r.id, String(s.level), 1], s.name) }
      for (const icon of [r.icon, ...r.teaches.map((s) => s.icon)]) assert(pictureNames.has(`btn${icon}`.toLowerCase()), `no picture ${icon}`)
      for (const m of mods.filter((x) => x.id === 'gub1')) assert(m.value.length > 20, r.name)
    }
    // The nets of Huntsmen and the disease of Plaguebearers worked without their research.
    for (const [id, spell] of [['nM03', 'Aens'], ['nM06', 'Aap1']]) assert(listOf(id, 'uabi').includes(spell), id)
    // Towers use every tower research, and summoned units the weapon and armor research of every race.
    for (const up of ['R0TD', 'R0TA', 'R0TR']) for (const id of ['htow', 'oNh3']) assert(listOf(id, 'ures').includes(up), `${id} does not sell ${up}`)
    // A copy keeps the class of its original, and the game shows an upgrade of class melee or ranged in a unit's attack box
    // and one of class armor in its armor box. So only real weapon and armor research may be a copy of one (Chubes saw health there).
    const CLASSED = ['Rhme', 'Rome', 'Rume', 'Resm', 'Rhra', 'Rora', 'Rura', 'Resw', 'Rhar', 'Rhac', 'Rhla', 'Roar', 'Ruar', 'Rucr', 'Rema', 'Rerh']
    assert.deepEqual(Object.keys(objects.upgrades.custom).filter((key) => CLASSED.includes(key.split(':')[1]) && !/^R0([A-SU-Z][WA]|T[DA]):/.test(key)), [], 'shown in the attack or armor box')
    // Building health and armor work for everything a player can build, one armor a level.
    for (const [key, mods] of [...Object.entries(objects.units.original), ...Object.entries(objects.units.custom)]) {
      const [id, base = id] = key.split(':')
      if (!objects.BUILDINGS.includes(base)) continue
      for (const up of ['R0TA']) assert.equal(listOf(id, 'upgr').filter((x) => x === up).length, 1, `${id} and ${up}`)
      assert.equal(mods.find((m) => m.id === 'udup').value, 1, id)
    }
    assert(['R0TD', 'R0TA', 'R0TR'].every((up) => listOf('tH11', 'upgr').includes(up)))
    // Summons have one attack and one defense upgrade, so the game shows the right level on their icons.
    const shared = [...objects.SUMMON_RESEARCH, 'R0US']
    for (const id of [...objects.SUMMONS, 'uske', 'uskm']) {
      const ups = listOf(id, 'upgr')
      assert(shared.every((up) => ups.filter((x) => x === up).length === 1) && !ups.some((up) => army.includes(up)), `${id} has ${ups}`)
    }
    for (const id of objects.forges) assert(!listOf(id, 'ures').some((up) => objects.SUMMON_RESEARCH.includes(up)), `${id} sells the upgrades of summons`)
    // Whatever a hero's ultimate calls uses the owner's research. Titans always belong to their own race, so theirs may be trained units.
    const titans = require('../maps/endless-gold/titans')
    for (const [hero, kit] of Object.entries(KITS)) for (const spell of kit) if (spell.startsWith('army:') && !titans.TITANS.some((t) => titans.titanId(t) === hero))
      for (const up of shared) assert.equal(listOf(spell.slice(5), 'upgr').filter((x) => x === up).length, 1, `${spell} of ${hero} and ${up}`)
    for (const t of titans.TITANS) for (const id of titans.sales(t)) assert.equal(objects.units.custom[`${id}:hfoo`].find((m) => m.id === 'ufoo').value, 0, `${id} uses food`)
    // Every farm step has the price of a new farm, and units say what income they add.
    const valueOf = (id, name) => { const t = objects.units, k = Object.keys(t.custom).find((x) => x.startsWith(id + ':')); return (k ? t.custom[k] : t.original[id]).filter((m) => m.id === name).pop().value }
    for (const base of ['hhou', 'otrb', 'emow', 'uzig', 'oBtb', 'oNtb', 'oMtb', 'oDtb', 'oPtb', 'oQtb', 'oStb', 'oYtb', 'oZtb']) {
      for (let id = base; id; id = valueOf(id, 'uupt')) assert.deepEqual([valueOf(id, 'ugol'), valueOf(id, 'ulum')], [valueOf(base, 'ugol'), 0], id)
    }
    for (const id of ['hfoo', 'ogru', 'nH0T']) assert(valueOf(id, 'utub').includes(`+${Math.ceil(valueOf(id, 'ugol') / 20)} income`), id)
    // The game shows by itself what a disabled button needs.
    for (const groups of Object.values(objects)) for (const group of ['original', 'custom']) for (const [key, mods] of Object.entries(groups?.[group] || {}))
      for (const m of mods) if (typeof m.value === 'string') assert(!/\b(needs?|requires?) (an?|the)\b/i.test(m.value), `${key} says what it needs: ${m.value}`)
    // Every building that trains an army has one elite unit: tier 3, 500 to 1000 gold, its own look, a free button, and its race's weapon and armor research.
    const { ELITES, eliteId } = require('../maps/endless-gold/elites'), looks = new Set()
    const armyBuildings = Object.entries({ ...objects.units.original, ...objects.units.custom }).map(([k, mods]) => [k.split(':')[0], mods.filter((m) => m.id === 'utra').pop()?.value.split(',') || []])
      .filter(([, trains]) => trains.some((id) => objects.armyTypes.includes(id) && !/^n.\wT$/.test(id)))
    assert.deepEqual(armyBuildings.map(([id]) => id).sort(), ELITES.map((e) => e.at).sort())
    for (const [at, trains] of armyBuildings) {
      const mine = ELITES.filter((e) => e.at === at).map(eliteId)
      assert(mine.length === 1 && trains.filter((id) => id === mine[0]).length === 1, `${at} has no elite`)
    }
    for (const e of ELITES) {
      const id = eliteId(e), gold = valueOf(id, 'ugol')
      assert(gold >= 500 && gold <= 1000 && valueOf(id, 'ulum') === 0 && valueOf(id, 'ureq') === 'TWN3', id)
      assert(objects.armyTypes.includes(id) && e.up.split(',').every((up) => listOf(id, 'upgr').includes(up)), `${id} misses research`)
      assert(!looks.has(e.base), `${e.base} is used twice`); looks.add(e.base)
      for (const other of listOf(e.at, 'utra').filter((o) => o !== id)) {
        const place = (u) => { const mods = objects.units.custom[Object.keys(objects.units.custom).find((k) => k.startsWith(u + ':'))] || []; return ['ubpx', 'ubpy', 'uhot'].map((f) => mods.find((m) => m.id === f)?.value) }
        const [x, y, key] = place(id), [ox, oy, okey] = place(other)
        assert(!(x === ox && y === oy) && key !== okey, `${id} shares a button or key with ${other}`)
      }
    }
    const made = [...Object.keys(objects.units.custom).filter((k) => k.startsWith('O0')).map((k) => k.split(':')[0])]
    // The Random Hero has no spells. The script swaps it for a real hero, so it has to be sold at every altar.
    for (const altar of ['halt', 'oalt', 'eate', 'uaod', 'oBal', 'oNal', 'oMal', 'oDal', 'oPal', 'oQal', 'oSal', 'oYal', 'oZal']) assert(listOf(altar, 'utra').includes('O0RH'), `${altar} has no Random Hero`)
    for (const id of made) assert(KITS[id] || id === 'O0RH' || !objects.units.custom[Object.keys(objects.units.custom).find((k) => k.startsWith(id + ':'))].some((m) => m.id === 'uhab') , `${id} is not in kits.js`)
  }
  for (const [type, name] of [['units', 'war3map.w3u'], ['upgrades', 'war3map.w3q'], ['abilities', 'war3map.w3a'], ['items', 'war3map.w3t'], ['destructables', 'war3map.w3b']]) {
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

const setup = [engine, stubs, globals, 'PLAYER_NEUTRAL_PASSIVE = 27', 'PLAYER_NEUTRAL_AGGRESSIVE = 24',
  // Catch typos, but let a script declare a global as nil at the top level.
  `NIL_GLOBALS = { dying = true, trained = true, spell = true, killer = true, ${[...script.matchAll(/^(\w+) = nil$/gm)].map((m) => `${m[1]} = true`).join(', ')} }`,
  'setmetatable(_G, { __index = function(_, k) if not NIL_GLOBALS[k] then error("unknown global " .. tostring(k), 2) end end })',
  script]
const load = `DEBUG = ${process.env.DEBUG ? 'true' : 'false'}; TESTS = (function() ${tests}\nend)()`
async function main() {
  // Every file is whole by itself, so a syntax error names its file and line.
  await runLua(scriptParts.map(({ name, text }) => `assert(load([==========[\n${text}]==========], "@${name}"))`))
  await runTests([...setup, load], process.env.ONLY)
}
main().catch((e) => { console.error(e); process.exit(1) })
