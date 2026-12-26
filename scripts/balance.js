// How strong race upgrades are, measured in battles of the real map script in the fake engine (Chubes: make sure everything is balanced).
// An army with upgrades fights the same army without them, for the same gold. The plain one gets stronger until both win equally often. That
// extra, in health and damage, is what the upgrades are worth: +20% means it takes 20% more damage per second and health together to stand up to them.
// Simple battles: armor, range, speed, crowding and one plain spell for casters are in, the units' own spells, armor types, heroes and roads are not.
//   node scripts/balance.js            every upgrade alone and all four together, at every level
//   node scripts/balance.js H,O 3 all  these races, this level, only all four together ("each" for only single ones)
//   node scripts/balance.js merge      how much health and damage one unit needs to be worth several
//   node scripts/balance.js tune       finds the STRENGTH of race-balance.js with which every race wins as often as it loses
//   node scripts/balance.js races      every race against every other with all upgrades, army for army
const fs = require('fs'), os = require('os'), path = require('path')
const { fork } = require('child_process')
const { runLua } = require('./run-tests')
const { RACIAL, NAMES, racialId } = require('../maps/endless-gold/racial')

// Every unit and elite the races train, with the prices and numbers of the finished object data. Units that do not attack are left out.
const { armyIds, units } = require('../maps/endless-gold/objects'), { CODES, STRENGTH, read } = require('../maps/endless-gold/race-balance')
const need = (get) => (/TWN3/.test(get('ureq') || '') ? 3 : /TWN2/.test(get('ureq') || '') ? 2 : 0)
const LATE = { hars: 2, hgra: 3, harm: 2, obea: 2, osld: 2, otto: 3, eaoe: 2, eaow: 2, edos: 3, utod: 2, uslh: 2, ubon: 3, oBsl: 2, oBbe: 2, oBto: 3 }
const TIER = Object.fromEntries(require('../maps/endless-gold/computers').ARMIES.flatMap((list) => list.flatMap((b) => {
  const get = (f) => (units.custom[Object.keys(units.custom).find((k) => k.startsWith(b + ':'))] || units.original[b]).filter((m) => m.id === f).pop()?.value
  return get('utra').split(',').filter(Boolean).map((id) => [id, LATE[b] || (/to$/.test(b) ? 3 : /sl$/.test(b) ? 2 : 1)])
})))
const ROSTER = Object.fromEntries(CODES.map((c, n) => [c, armyIds[n].map((id) => {
  const get = read(units, id)
  return { id, tier: Math.max(TIER[id], need(get)), gold: get('ugol'), hp: get('uhpm'), armor: get('udef'), dmg: get('ua1b') + get('ua1d') * (get('ua1s') + 1) / 2, cd: get('ua1c'),
    range: get('ua1r'), speed: get('umvs'), mana: get('ua1t') === 'magic' || get('udty') === 'none' ? 200 : 0, atk: get('ua1t'), def: get('udty') }
}).filter((x) => x.dmg > 0 && x.cd > 0)]))
// Siege units and casters are rarer than fighters. Every race spends the same gold, a little of it on each unit it has.
const army = (code, tier, gold) => {
  const list = ROSTER[code].filter((x) => x.tier <= tier), total = list.reduce((s, x) => s + (x.mana ? 0.5 : 1), 0), made = []
  let left = 0
  for (const x of [...list].sort((a, b) => b.gold - a.gold)) { left += gold / total * (x.mana ? 0.5 : 1); while (left >= x.gold / 2 && left > 0 && made.length < 90) { made.push(x); left -= x.gold } }
  return made
}
const luaArmy = (list, by = 1) => `{ ${list.map((x) => `{ hp = ${x.hp * by}, armor = ${x.armor}, dmg = ${x.dmg * by}, cd = ${x.cd}, range = ${x.range}, speed = ${x.speed}, mana = ${x.mana}, atk = "${x.atk}", def = "${x.def}" }`).join(', ')} }`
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
const duel = (job) => `return tostring(duel(${luaArmy(army(job.a, job.level, GOLD[job.level - 1] * eggs(job.idsA, job.level)), job.byA)}, ${ups(job.idsA, job.level)}, ${luaArmy(army(job.b, job.level, GOLD[job.level - 1] * eggs(job.idsB, job.level)), job.byB)}, ${ups(job.idsB, job.level)}, ${job.seed}))`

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
  if (what === 'merge') {
    const kinds = ['hfoo', 'hrif', 'ogru', 'ugho', 'otau'].map((id) => Object.values(ROSTER).flat().find((x) => x.id === id)), jobs = []
    for (const x of kinds) for (const n of [2, 3, 4, 6]) for (const merged of [1, 5, 15]) if (n * merged <= 60) jobs.push({ x, n, merged, lua: `return tostring(fairMerge(${luaArmy([x]).slice(2, -2)}, ${n}, ${merged}, ${merged === 1 ? 20 : 6}))` })
    const done = await runJobs(jobs)
    for (const n of [2, 3, 4, 6]) for (const merged of [1, 5, 15]) if (n * merged <= 60)
      console.log(`${merged} for ${n * merged}: ` + kinds.map((x) => `${x.id} ${done.find((d) => d.x === x && d.n === n && d.merged === merged).value.toFixed(2)}`).join('  ') + `   root(N(N+1)/2) ${Math.sqrt(n * (n + 1) / 2).toFixed(2)}  with the army ${Math.sqrt(n * (merged * n + 1) / (merged + 1)).toFixed(2)}`)
    // The rule itself: 1000 fights of one merged unit against those it stands for.
    const proof = []
    for (const x of kinds) for (const n of [2, 3, 4]) for (let part = 0; part < 4; part++) proof.push({ x, n, lua: `return tostring((merging(${luaArmy([x]).slice(2, -2)}, ${n}, 1, mergeWorth(${n}), ${part * 250 + 1}, 250)))` })
    const wins = await runJobs(proof)
    for (const n of [2, 3, 4]) console.log(`1000 fights of 1 for ${n}, won: ` + kinds.map((x) => `${x.id} ${wins.filter((d) => d.x === x && d.n === n).reduce((sum, d) => sum + d.value, 0)}`).join('  '))
    return
  }
  if (what === 'tune') {
    const more = Object.fromEntries(all.map((c) => [c, 1])) // on top of what the map has now
    for (let round = 1; round <= 5; round++) {
      const jobs = []
      for (const level of [1, 2, 3]) for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) for (const seed of [round, round + 20])
        jobs.push({ a, b, lua: duel({ level, a, b, idsA: ids(a), idsB: ids(b), seed, byA: Math.sqrt(more[a]), byB: Math.sqrt(more[b]) }) })
      const done = await runJobs(jobs), result = {}
      for (const c of all) { const v = done.filter((d) => d.a === c || d.b === c).map((d) => (d.a === c ? d.value : -d.value)); result[c] = v.reduce((x, y) => x + y, 0) / v.length }
      console.log(`${round}: ` + all.map((c) => `${c} ${Math.round(100 * result[c])}`).join('  '))
      for (const c of all) more[c] *= Math.exp(-(round < 4 ? 0.6 : 0.3) * result[c])
      const mid = Math.exp(all.reduce((x, c) => x + Math.log(more[c] * STRENGTH[c]), 0) / all.length)
      for (const c of all) more[c] /= mid
      console.log('   STRENGTH = { ' + all.map((c) => `${c}: ${(STRENGTH[c] * more[c]).toFixed(2)}`).join(', ') + ' }')
    }
    return
  }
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
