// How strong race upgrades are, measured in battles of the real map script in the fake engine (Chubes: make sure everything is balanced).
// An army with upgrades fights the same army without them, for the same gold. The plain one gets stronger until both win equally often. That
// extra, in health and damage, is what the upgrades are worth: +20% means it takes 20% more damage per second and health together to stand up to them.
// Simple battles: armor, range, speed, crowding and one plain spell for casters are in, the units' own spells, armor types, heroes and roads are not.
//   node scripts/balance.js            every upgrade alone and all four together, at every level
//   node scripts/balance.js H,O 3 all  these races, this level, only all four together ("each" for only single ones)
//   node scripts/balance.js races      every race against every other with all upgrades, army for army
const fs = require('fs'), os = require('os'), path = require('path')
const { fork } = require('child_process')
const { runLua } = require('./run-tests')
const { RACIAL, NAMES, racialId } = require('../maps/endless-gold/racial')
const { RACES } = require('../maps/endless-gold/races')
const { ELITES } = require('../maps/endless-gold/elites')

// The normal races, from the game's tables as far as known, rounded: gold, health, armor, average damage, cooldown, range, speed, mana.
const u = (tier, gold, hp, armor, dmg, cd, range = 100, speed = 270, mana = 0, fly = 0) => ({ tier, gold, hp, armor, dmg, cd, range, speed, mana, fly })
const STOCK = {
  H: [u(1, 135, 420, 2, 12.5, 1.35), u(1, 205, 535, 0, 21, 1.5, 400), u(2, 135, 290, 0, 8.5, 2, 600, 270, 200), u(2, 155, 325, 0, 11, 1.75, 600, 270, 200), u(3, 245, 885, 5, 34, 1.4, 100, 350), u(3, 215, 600, 3, 14, 1.9, 250, 300, 250)],
  O: [u(1, 200, 700, 1, 19.5, 1.6), u(1, 135, 350, 0, 25, 2.31, 450), u(2, 180, 610, 1, 25, 1.85, 100, 350), u(2, 130, 335, 0, 11, 1.75, 600, 270, 200), u(3, 280, 1300, 3, 33, 1.9)],
  E: [u(1, 130, 245, 0, 17, 1.5, 500), u(1, 195, 600, 2, 17.5, 1.8, 225, 350), u(2, 145, 300, 0, 11.5, 1.6, 600, 270, 200), u(2, 255, 430, 1, 20, 1.5, 100, 270, 200), u(3, 350, 960, 3, 36, 1.5)],
  U: [u(1, 120, 340, 0, 13, 1.3), u(1, 215, 550, 0, 28.5, 2, 550), u(2, 145, 305, 0, 8.5, 1.8, 600, 270, 200), u(2, 155, 285, 0, 11, 2.05, 600, 270, 200), u(3, 240, 1080, 2, 36, 1.9)],
}
const custom = (r) => r.units.map((x) => {
  const ranged = x.range || /Ranged|ranged|Caster|caster|siege|Flyer/.test(x.tip) && !/Melee|melee/.test(x.tip)
  return u(x.at === 'elite' ? 3 : /TWN3/.test(x.needs || '') ? 3 : /TWN2/.test(x.needs || '') || x.at === 'lodge' ? 2 : 1, x.gold + x.lumber, x.hp, x.armor, x.plus + (x.sides + 1) / 2, x.cooldown || 1.5,
    ranged ? x.range || 500 : 100, x.speed || 270, /[Cc]aster/.test(x.tip) ? 200 : 0)
})
const ROSTER = { ...STOCK, B: STOCK.O.map((x) => ({ ...x, speed: x.speed * 0.9 })), ...Object.fromEntries(RACES.map((r) => [r.code, custom(r)])) }
for (const e of ELITES) (ROSTER[/^o[A-Z]/.test(e.at) ? e.at[1] : e.at[0].toUpperCase()]).push(u(3, e.gold, e.hp, e.armor, e.plus + (e.sides + 1) / 2, e.cooldown || 1.35, e.range || 100, e.speed || 270, e.mana || 0))
// Siege units and casters are rarer than fighters. Every race spends the same gold, a little of it on each unit it has.
const army = (code, tier, gold) => {
  const list = ROSTER[code].filter((x) => x.tier <= tier), total = list.reduce((s, x) => s + (x.mana ? 0.5 : 1), 0), made = []
  let left = 0
  for (const x of [...list].sort((a, b) => b.gold - a.gold)) { left += gold / total * (x.mana ? 0.5 : 1); while (left >= x.gold / 2 && left > 0 && made.length < 90) { made.push(x); left -= x.gold } }
  return made
}
const luaArmy = (list) => `{ ${list.map((x) => `{ hp = ${x.hp}, armor = ${x.armor}, dmg = ${x.dmg}, cd = ${x.cd}, range = ${x.range}, speed = ${x.speed}, mana = ${x.mana} }`).join(', ')} }`
const GOLD = [5000, 7500, 11000]

// The engine and the script of the last build, as check.js runs them.
function engineChunks() {
  const MpqArchive = require('mdx-m3-viewer-th/dist/cjs/parsers/mpq/archive').default, mpq = new MpqArchive()
  mpq.load(new Uint8Array(fs.readFileSync(path.join(__dirname, '../dist/endless-gold.w3x'))), true)
  const script = Buffer.from(mpq.get('war3map.lua').bytes()).toString(), api = JSON.parse(fs.readFileSync(path.join(__dirname, 'wc3-api.json'), 'utf8'))
  return [fs.readFileSync(path.join(__dirname, 'fake-engine.lua'), 'utf8'), Object.entries(api.functions).map(([n, c]) => `api("${n}", ${c})`).join('\n'), api.globals.map((n) => `G["${n}"] = "${n}"`).join('\n'),
    'PLAYER_NEUTRAL_PASSIVE = 27\nPLAYER_NEUTRAL_AGGRESSIVE = 24', script, fs.readFileSync(path.join(__dirname, 'balance.lua'), 'utf8')]
}
const ups = (codes, level) => `{ ${codes.map((id) => `{ "${id}", ${level} }`).join(', ')} }`
// Overflowing Eggs works while units are trained, so here it is simply a larger army.
const eggs = (ids, level) => 1 + Math.max(0, ...RACIAL.M.map((x, n) => (x.power === 'eggs' && ids.includes(racialId('M', n)) ? x.values[level - 1] : 0)))
const worth = (job) => `return tostring(worth(${luaArmy(army(job.code, job.level, GOLD[job.level - 1]))}, ${ups(job.ids, job.level)}, ${job.seed}, ${luaArmy(army(job.code, job.level, GOLD[job.level - 1] * eggs(job.ids, job.level)))}))`
const duel = (job) => `return tostring(duel(${luaArmy(army(job.a, job.level, GOLD[job.level - 1] * eggs(job.idsA, job.level)))}, ${ups(job.idsA, job.level)}, ${luaArmy(army(job.b, job.level, GOLD[job.level - 1] * eggs(job.idsB, job.level)))}, ${ups(job.idsB, job.level)}, ${job.seed}))`

async function runJobs(jobs) {
  const chunks = engineChunks(), results = []
  await Promise.all(Array.from({ length: Math.min(8, os.availableParallelism()) }, () => new Promise((resolve, reject) => {
    const child = fork(__filename, ['worker']); let at
    const next = () => { at = jobs.length ? results.push(null) - 1 : -1; const job = jobs.shift(); if (job) { child.at = [at, job]; child.send({ lua: job.lua }) } else child.disconnect() }
    child.on('message', (m) => { if (m.error) { console.error(m.error); process.exit(1) } results[child.at[0]] = { ...child.at[1], value: Number(m.value) }; next() })
    child.on('error', reject); child.on('exit', resolve)
    child.send({ chunks }); next()
  })))
  return results
}

async function main() {
  const [what = '', levels = '1,2,3', which = ''] = process.argv.slice(2)
  const all = Object.keys(NAMES), ids = (c) => [0, 1, 2, 3].map((n) => racialId(c, n))
  if (what === 'races') {
    const jobs = []
    for (const level of [1, 2, 3]) for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) for (const bare of [true, false]) for (const seed of [1, 2])
      jobs.push({ level, a, b, bare, seed, lua: duel({ level, a, b, idsA: bare ? [] : ids(a), idsB: bare ? [] : ids(b), seed }) })
    const done = await runJobs(jobs)
    for (const level of [1, 2, 3]) {
      console.log(`level ${level}: average result against all others, without and with upgrades (100 = wins with everything alive, -100 = the opposite)`)
      for (const c of all) {
        const mean = (bare) => { const v = done.filter((d) => d.level === level && d.bare === bare && (d.a === c || d.b === c)).map((d) => (d.a === c ? d.value : -d.value)); return Math.round(100 * v.reduce((x, y) => x + y, 0) / v.length) }
        console.log(`  ${NAMES[c].padEnd(10)} ${String(mean(true)).padStart(5)} ${String(mean(false)).padStart(5)}`)
      }
    }
    return
  }
  const codes = what && what !== 'all' ? what.split(',') : all, seeds = [1, 2, 3, 4, 5, 6], jobs = []
  for (const code of codes) for (const level of levels.split(',').map(Number)) for (const seed of seeds) {
    if (which !== 'each') jobs.push({ code, level, name: 'ALL FOUR', ids: ids(code) })
    if (which !== 'all') RACIAL[code].forEach((up, n) => jobs.push({ code, level, name: up.name, ids: [racialId(code, n)] }))
    for (const j of jobs) if (!j.lua) j.seed = seed, j.lua = worth(j)
  }
  const done = await runJobs(jobs)
  const mean = (code, name, level) => { const v = done.filter((d) => d.code === code && d.name === name && d.level === level).map((d) => d.value); return v.length ? `${Math.round(100 * v.reduce((x, y) => x + y, 0) / v.length)}%`.padStart(6) : '' }
  for (const code of codes) for (const name of [...RACIAL[code].map((x) => x.name), 'ALL FOUR']) if (done.some((d) => d.code === code && d.name === name)) console.log(`${NAMES[code].padEnd(10)} ${name.padEnd(24)} ${[1, 2, 3].map((l) => mean(code, name, l)).join(' ')}`)
}

if (process.argv[2] === 'worker') {
  let chunks
  process.on('message', async (m) => {
    if (m.chunks) { chunks = m.chunks; return }
    try { process.send({ value: await runLua([...chunks, m.lua]) }) } catch (e) { process.send({ error: e.stack || String(e) }) }
  })
} else main()
