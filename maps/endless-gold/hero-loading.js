// What script/26-loading.lua loads while the loading screen is up: the spells and models of every hero and titan.
const STOCK_HEROES = require('./stock-icons.json').unit
// The game's own heroes at the four normal altars and in the Spring Lounge. Their models are not in our object data.
const STOCK_MODELS = {
  Hamg: 'human\\HeroArchMage\\HeroArchMage', Hblm: 'human\\HeroBloodElf\\HeroBloodElf', Hmkg: 'human\\HeroMountainKing\\HeroMountainKing', Hpal: 'human\\HeroPaladin\\HeroPaladin',
  Obla: 'orc\\HeroBladeMaster\\HeroBladeMaster', Ofar: 'orc\\HeroFarSeer\\HeroFarSeer', Oshd: 'orc\\HeroShadowHunter\\HeroShadowHunter', Otch: 'orc\\HeroTaurenChieftain\\HeroTaurenChieftain',
  Edem: 'nightelf\\HeroDemonHunter\\HeroDemonHunter', Ekee: 'nightelf\\HeroKeeperoftheGrove\\HeroKeeperoftheGrove', Emoo: 'nightelf\\HeroMoonPriestess\\HeroMoonPriestess', Ewar: 'nightelf\\HeroWarden\\HeroWarden',
  Ucrl: 'undead\\HeroCryptLord\\HeroCryptLord', Udea: 'undead\\HeroDeathKnight\\HeroDeathKnight', Udre: 'undead\\HeroDreadLord\\HeroDreadLord', Ulic: 'undead\\HeroLich\\HeroLich',
  Nngs: 'naga\\HeroNagaSeawitch\\HeroNagaSeawitch', Npbm: 'Creeps\\PandarenBrewmaster\\PandarenBrewmaster', Nbrn: 'Creeps\\BansheeRanger\\BansheeRanger', Nplh: 'demon\\HeroPitLord\\HeroPitLord', Nbst: 'Creeps\\Beastmaster\\Beastmaster', Nalc: 'Creeps\\HeroGoblinAlchemist\\HeroGoblinAlchemist', Ntin: 'Creeps\\HeroTinker\\HeroTinker', Nfir: 'Creeps\\HeroFlameLord\\HeroFlameLord',
}

module.exports = (units, heroes) => {
  const spells = new Set(), models = new Set()
  for (const id of [...Object.keys(STOCK_MODELS), ...heroes]) {
    const key = Object.keys(units.custom).find((k) => k.startsWith(id + ':'))
    const mods = (key ? units.custom[key] : units.original[id]) || []
    const value = (field) => mods.filter((m) => m.id === field).pop()?.value ?? STOCK_HEROES[id]?.[2]?.[field] ?? ''
    // Of the other abilities only our own (A...with a digit) have many levels. The game's, such as the inventory, are small.
    for (const spell of [...value('uhab').split(','), ...value('uabi').split(',').filter((a) => /^A\d/.test(a))]) if (spell) spells.add(spell)
    const model = value('umdl') || (STOCK_MODELS[id] && 'units\\' + STOCK_MODELS[id])
    if (!model) throw new Error(`${id} has no model to load`)
    const file = model.replace(/\.md[lx]$/i, '')
    models.add(file + '.mdl')
    // The talking head of a selected hero is a model of its own. Our models and the golem have none.
    if (!/war3mapImported|GolemStatue/i.test(file)) models.add(file + '_Portrait.mdl')
  }
  const list = (set) => `{ ${[...set].map((s) => JSON.stringify(s)).join(', ')} }`
  return `LOAD_SPELLS = ${list(spells)}\nLOAD_MODELS = ${list(models)}\n`
}
