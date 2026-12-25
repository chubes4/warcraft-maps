// What the computer players of Free for all (Chubes) know about each race: what to build, train and research, and the prices.
// It is read from the finished object data, so a change to a race reaches them too. The script (script/) does the thinking.
const STOCK_HEROES = require('./stock-icons.json').unit
const TITANS = require('./titans')
const STOCK_TRAINERS = require('./stock-upgrades.json')
const STOCK_RESEARCH = require('./stock-research.json')
const HALL_TIER = { TWN2: 2, TWN3: 3, hkee: 2, hcas: 3, ostr: 2, ofrt: 3, etoa: 2, etoe: 3, unp1: 2, unp2: 3 }
// Left alone, because they only help someone who gives orders: burrowing, stone form, corpses, sentries, flares and clouds.
const USELESS = ['Rubu', 'Rusf', 'Ruex', 'Rhse', 'Rhfl', 'Rhcd']

// In the order of RACES in the script. army: buildings that train units, in the order they are built.
const RACES = [
  { worker: 'hpea', halls: ['htow', 'hkee', 'hcas'], altar: 'halt', farm: 'hhou', forge: 'hbla', army: ['hbar', 'hars', 'harm', 'hgra'] },
  { worker: 'opeo', halls: ['ogre', 'ostr', 'ofrt'], altar: 'oalt', farm: 'otrb', forge: 'ofor', army: ['obar', 'osld', 'obea', 'otto'] },
  { worker: 'ewsp', halls: ['etol', 'etoa', 'etoe'], altar: 'eate', farm: 'emow', forge: 'edob', army: ['eaom', 'eaoe', 'eaow', 'edos'] },
  { worker: 'uaco', halls: ['unpl', 'unp1', 'unp2'], altar: 'uaod', farm: 'uzig', forge: 'ugrv', army: ['usep', 'utod', 'uslh', 'ubon'] },
  ...['B', 'N', 'M', 'D', 'P', 'Q', 'S', 'Y'].map((c) => ({ worker: `o${c}00`, halls: [1, 2, 3].map((n) => `o${c}h${n}`), altar: `o${c}al`, farm: `o${c}tb`, forge: `o${c}fo`, army: [`o${c}ba`, ...(c === 'B' ? ['oBbe'] : []), `o${c}sl`, `o${c}to`] })),
]
const HALL_RESEARCH = { R00G: 'gather', Rhlh: 'gather', R0TD: 'base', R0TR: 'base', R0TH: 'base', R0TA: 'base' } // repair is left out: workers of computers do not repair

// How the script casts the spells of the normal heroes: order, target and seconds before the same one again.
const CASTS = {
  AHhb: ['holybolt', 'hurt', 0], AHds: ['divineshield', 'self', 30], AHtb: ['thunderbolt', 'foe', 0], AHtc: ['thunderclap', 'self', 0, 250], AHav: ['avatar', 'self', 60],
  AHwe: ['waterelemental', 'self', 20], AHfs: ['flamestrike', 'spot', 8], AHpx: ['summonphoenix', 'self', 60],
  AOcl: ['chainlightning', 'foe', 0], AOsf: ['spiritwolf', 'self', 30], AOsh: ['shockwave', 'spot', 0], AOws: ['stomp', 'self', 0, 250], AOmi: ['mirrorimage', 'self', 20],
  AOww: ['whirlwind', 'self', 30, 250], AOhw: ['healingwave', 'hurt', 0],
  AEmb: ['manaburn', 'foe', 0], AEim: ['immolation', 'self', 60], AEme: ['metamorphosis', 'self', 120], AEer: ['entanglingroots', 'foe', 12], AEsf: ['starfall', 'self', 60],
  AEfk: ['fanofknives', 'self', 0, 300], AEsh: ['shadowstrike', 'foe', 12],
  AUcs: ['carrionswarm', 'spot', 0], AUsl: ['sleep', 'foe', 30], AUfn: ['frostnova', 'foe', 0], AUfu: ['frostarmor', 'friend', 40], AUim: ['impale', 'spot', 0],
  AUin: ['dreadlordinferno', 'spot', 60], AUls: ['Locustswarm', 'self', 60], AUdc: ['deathcoil', 'foe', 0],
  ...TITANS.CASTS,
}

module.exports = ({ units, abilities, upgrades }, heroes, scripted = {}) => {
  const byId = (table) => Object.assign({ ...table.original }, Object.fromEntries(Object.entries(table.custom).map(([k, v]) => [k.split(':')[0], v])))
  const unit = byId(units), upgrade = byId(upgrades), base = Object.fromEntries(Object.keys(abilities.custom).map((k) => k.split(':')))
  const field = (mods, id) => (mods || []).filter((m) => m.id === id).pop()?.value
  const parts = (id, name) => String(field(unit[id], name) || '').split(',').filter(Boolean)
  const need = (v, what) => { if (v === undefined) throw new Error('computer players miss ' + what); return v }
  const q = (list) => '{ ' + list.map((v) => `"${v}"`).join(', ') + ' }'
  const prices = {}
  const price = (id) => { prices[id] = [need(field(unit[id], 'ugol'), 'the price of ' + id), field(unit[id], 'ulum') || 0]; return id }
  const chain = (id) => { const next = parts(id, 'uupt')[0]; return [price(id), ...(next ? chain(next) : [])] } // the first way to upgrade
  const techs = {}, techTiers = {}, tiers = {}
  const plans = RACES.map((r) => {
    const heroIds = parts(r.altar, 'utra').filter((id) => heroes.includes(id))
    const research = [...parts(r.forge, 'ures').map((id) => [r.forge, id, 'army']), ...Object.entries(HALL_RESEARCH).map(([id, kind]) => [need(parts(r.halls[0], 'ures').includes(id) ? r.halls[0] : undefined, id), id, kind]),
      ...r.army.flatMap((b) => (field(unit[b], 'ures') === undefined ? (STOCK_TRAINERS[b]?.researches || '').split(',').filter(Boolean) : parts(b, 'ures')).filter((id) => !USELESS.includes(id)).map((id) => [b, id, 'units']))]
    for (const [, id] of research) {
      const get = (name) => field(upgrade[id], name)
      const stock = STOCK_RESEARCH[id]
      techs[id] = ['gglb', 'gglm', 'glmb', 'glmm', 'glvl'].map((name, i) => get(name) ?? need((stock?.price || [150, 150, 100, 100, 1])[i], name + ' of ' + id))
      // The town hall each level asks for, only where it is not the first one.
      const asks = (level) => { const own = (upgrade[id] || []).find((m) => m.id === 'greq' && m.level === level); return own ? Math.max(1, ...own.value.split(',').map((x) => HALL_TIER[x] || 1)) : stock?.tiers[level - 1] || 1 }
      const halls = Array.from({ length: Math.min(techs[id][4], 8) }, (_, i) => asks(i + 1))
      if (halls.some((n) => n > 1)) techTiers[id] = halls
    }
    const other = need(parts(r.worker, 'ubui').length ? 'w' + (r.worker[0] === 'o' && /^o[A-Z]/.test(r.worker) ? r.worker[1] : { h: 'H', o: 'O', e: 'E', u: 'U' }[r.worker[0]]) + '00' : undefined, 'a builder for ' + r.worker)
    const tower = need(parts(other, 'ubui').find((id) => id.startsWith('t')), 'a tower for ' + r.worker)
    const army = r.army.map((b) => { const trains = parts(b, 'utra'); need(trains[0], 'units of ' + b); trains.forEach((id) => { const req = parts(id, 'ureq'); if (req.includes('TWN3')) tiers[id] = 3; else if (req.includes('TWN2')) tiers[id] = 2 }); return `{ id = "${price(b)}", units = ${q(trains.map(price))} }` })
    ;[r.worker, r.altar, r.forge, ...r.halls, ...heroIds].forEach(price)
    return `  { halls = ${q(r.halls)}, altar = "${r.altar}", forge = "${r.forge}", farms = ${q(chain(r.farm))}, towers = ${q(chain(tower))}, heroes = ${q(heroIds)},\n    army = { ${army.join(', ')} },\n    research = { ${research.map(([at, id, kind]) => `{ at = "${at}", id = "${id}", kind = "${kind}" }`).join(', ')} } },`
  })
  const casts = {}, kits = []
  for (const id of heroes) {
    const spells = parts(id, 'uhab').length ? parts(id, 'uhab') : (STOCK_HEROES[id]?.[2]?.uhab || '').split(',').filter(Boolean)
    if (!spells.length) continue
    kits.push(`${id} = ${q(spells)}`)
    for (const s of spells) { const c = scripted[s] || CASTS[base[s] || s]; if (c) casts[s] = c }
  }
  return ['COMPUTER_PLANS = {', ...plans, '}',
    `COMPUTER_PRICES = { ${Object.entries(prices).map(([id, p]) => `${id} = { ${p.join(', ')} }`).join(', ')} }`,
    `COMPUTER_TIERS = { ${Object.entries(tiers).map(([id, n]) => `${id} = ${n}`).join(', ')} } -- the town hall a unit asks for\n` +
    `COMPUTER_TECHS = { ${Object.entries(techs).map(([id, p]) => `${id} = { ${p.join(', ')} }`).join(', ')} } -- gold, more gold each level, lumber, more lumber, levels\n` +
    `COMPUTER_TECH_TIERS = { ${Object.entries(techTiers).map(([id, list]) => `${id} = { ${list.join(', ')} }`).join(', ')} } -- the town hall each level asks for`,
    `HERO_KITS = { ${kits.join(', ')} }`,
    `HERO_CASTS = { ${Object.entries(casts).map(([id, [order, at, wait, near]]) => `{ id = "${id}", order = "${order}", at = "${at}", wait = ${wait}${near ? ', near = ' + near + '.0' : ''} }`).join(', ')} }`, ''].join('\n')
}
