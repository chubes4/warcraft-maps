// Object data: equal workers for every race, and shared gathering upgrades.
const int = (id, value, level = 0) => ({ id, type: 'int', level, column: 0, value })
const str = (id, value, level = 0) => ({ id, type: 'string', level, column: 0, value })
const unreal = (id, value, level = 0) => ({ id, type: 'unreal', level, column: 0, value })
const real = (id, value) => ({ id, type: 'real', level: 0, column: 0, value })

const fs = require('fs')
const path = require('path')

const LUMBER = 'Rhlh' // the Human lumber upgrade, opened to every race
const GOLD = 'R00G'
const ARMY_SPEED = 'R0US' // Unit Agility

// Same cost, build time, speed and health. Aeth lets workers walk through units. Ahar is the Peasant's harvest: 10 gold or 10 lumber a trip.
const races = require('./races'), towers = require('./towers'), titans = require('./titans'), elites = require('./elites'), rockers = require('./legends'), racial = require('./racial'), unitResearch = require('./unit-research')
const heroKits = require('./kits').build({ str, int, real, unreal }), { kits } = heroKits // unique spells for every hero
const worker = (abilities, upgrades) => [
  int('ugol', 50), int('ulum', 0), int('ubld', 15), int('ufoo', 1), int('umvs', 242), int('uhpm', 240),
  str('uabi', abilities + ',Aeth'), str('upgr', [...upgrades, LUMBER, GOLD].join(',')),
]
const hall = (abilities, researches, workers) => [
  str('utra', workers),
  ...(abilities ? [str('uabi', abilities)] : []),
  str('ures', [...researches, GOLD, LUMBER, ...towers.RESEARCH].join(',')),
]
const same = (ids, mods) => Object.fromEntries(ids.map((id) => [id, mods]))

const button = (x, y) => [int('ubpx', x), int('ubpy', y)]
const label = (verb, name, key, tip) => [
  str('unam', name), str('utip', `${verb} ${name} [|cffffcc00${key}|r]`), str('uhot', key), str('utub', tip),
]

// Walls, stubs and gates, in three levels tied to the town hall tier. Prices are totals, like towers.
// Sizes are in build squares of 64: walls and gates are 4x1 or 1x4, stubs are 1x1.
// A gate is a hittable, walkable building. The script stands a real gate on top of it.
// Every race has its own models (Matt), from defense-skins.js. look(n) gives the model of a level.
const skins = require('./defense-skins')
// Build menu icons (Matt), drawn from the models by scripts/icons.js, by race letter, shape and level. The game looks
// for the dark version of a button that cannot be used under its own name, so each icon gets one with darker colors.
const iconOf = (name) => `ReplaceableTextures\\CommandButtons\\BTNEg${name}.blp`
const wallKind = ({ code, name, key, at, look, pathing, health, gold, lumber, abilities, tip, extra = [] }) =>
  [0, 1, 2].map((n) => [`h${code}${n + 1}:hwtw`, [
    ...label(n ? 'Upgrade to' : 'Build', `${name}${n ? ' ' + (n + 1) : ''}`, n ? 'U' : key, `${tip} ${health[n]} health, fortified armor.`),
    ...(n ? button(0, 0) : button(...at)), str('uico', iconOf(code + (n + 1))),
    int('ugol', gold * [1, 3, 7][n]), int('ulum', lumber * [1, 3, 7][n]), int('ubld', n ? 10 : 5), int('uhpm', health[n]),
    str('udty', 'fort'), str('uabi', ['Abds', abilities].filter(Boolean).join(',')),
    str('ureq', ['', 'TWN2', 'TWN3'][n]), str('uupt', n < 2 ? `h${code}${n + 2}` : ''),
    str('umdl', look(n + 1)), real('usca', 1), real('ussc', 1.5), str('upat', pathing), str('ushb', ''), str('uubs', ''), int('usid', 500), int('usin', 500), ...extra,
  ]])
// Footprints are tiny images: 4 pixels per 128 units. Red blocks walking, blue blocks building.
function footprint(width, height, red) {
  const head = Buffer.alloc(18)
  head[2] = 2
  head.writeUInt16LE(width, 12)
  head.writeUInt16LE(height, 14)
  head[16] = 24
  return Buffer.concat([head, ...Array(width * height).fill(Buffer.from([255, 0, red ? 255 : 0]))])
}
const PATHS = 'war3mapImported\\'
const SHAPES = { '4x1': [8, 2], '1x4': [2, 8], '1x1': [2, 2] }
const imports = Object.fromEntries(Object.entries(SHAPES).flatMap(([name, [w, h]]) => [
  [`${PATHS}solid${name}.tga`, footprint(w, h, true)], [`${PATHS}open${name}.tga`, footprint(w, h, false)],
]))

const wall = { health: [880, 1980, 3850], gold: 10, lumber: 30, tip: 'Blocks ground units. Upgrades twice: at a tier 2 and a tier 3 town hall.' }
const gate = { health: [1100, 2420, 4620], gold: 20, lumber: 60, abilities: 'A0LK', extra: [unreal('ucol', 16)], // like the game's own buildings that units walk over
  tip: 'Stays open for you and your ally, and closes when enemies come near. Can be locked shut.' }
// Ids: h, the race letter, the shape (H and V walls, S stubs, G and T gates along x and y) and the level.
Object.assign(imports, skins.files, require('./decorations').files, require('./murloc-buildings').files, require('./quilboar-buildings').files, require('./satyr-buildings').files, require('./highelf-buildings').files, require('./bandit-buildings').files, require('./dive-bar').files, require('./furthur').files, require('./shakedown').files, require('./rosas-cantina').files, require('./spring-lounge').files, require('./pink-pony').files, require('./trampoline').files, require('./tie-dye').files, require('./cheeseburger').files, require('./freight-train').files, require('./box-of-rain').files, rockers.files)
const ICONS = path.join(__dirname, 'icons')
for (const file of fs.readdirSync(ICONS)) {
  const icon = fs.readFileSync(path.join(ICONS, file)), dark = Buffer.from(icon)
  for (let i = 156; i < 156 + 1024; i += 4) { // the palette: blue, green, red, alpha
    const gray = (icon[i] + icon[i + 1] + icon[i + 2]) / 3
    for (let c = 0; c < 3; c++) dark[i + c] = Math.round((icon[i + c] + gray) * 0.25)
  }
  imports['ReplaceableTextures\\CommandButtons\\' + file] = icon
  imports['ReplaceableTextures\\CommandButtonsDisabled\\DIS' + file] = dark
}
const model = (race, name) => (n) => skins.fileOf(race, name + n)
const WALLS = skins.RACES.flatMap((r) => [
  ...wallKind({ ...wall, code: r + 'H', name: 'Horizontal Wall (4x1)', key: 'E', at: [1, 0], look: model(r, 'wall'), pathing: PATHS + 'solid4x1.tga' }),
  ...wallKind({ ...wall, code: r + 'V', name: 'Vertical Wall (1x4)', key: 'V', at: [2, 0], look: model(r, 'side'), pathing: PATHS + 'solid1x4.tga' }),
  ...wallKind({ ...wall, code: r + 'S', name: 'Wall Stub (1x1)', key: 'F', at: [3, 0], look: model(r, 'stub'), pathing: PATHS + 'solid1x1.tga',
    health: [440, 990, 1925], gold: 5, lumber: 10, tip: 'Fills small gaps. Upgrades twice: at a tier 2 and a tier 3 town hall.' }),
])
const GATES = skins.RACES.flatMap((r) => [
  ...wallKind({ ...gate, code: r + 'G', name: 'Horizontal Gate (4x1)', key: 'G', at: [0, 1], look: model(r, 'gatewide'), pathing: PATHS + 'open4x1.tga' }),
  ...wallKind({ ...gate, code: r + 'T', name: 'Vertical Gate (1x4)', key: 'T', at: [1, 1], look: model(r, 'gatedeep'), pathing: PATHS + 'open1x4.tga' }),
])
// The doors, copied from the game's gates and named like their building with a B. The game turns model and footprint
// by the angle of the copied gate, where 270 is as drawn. So the door along y (LTg3, angle 0) also uses the wide footprint.
const doorOf = (r, n, shape) => [
  str('bfil', skins.fileOf(r, 'gate' + n)), str('bptx', `${PATHS}solid${shape}.tga`), str('bptd', `${PATHS}open${shape}.tga`), unreal('bmis', 1), unreal('bmas', 1),
  int('bgse', 0), // clicks go to the building behind it, so workers can repair it
]
const destructables = { original: {}, custom: Object.fromEntries(skins.RACES.flatMap((r) => [1, 2, 3].flatMap((n) => [
  [`B${r}G${n}:LTg1`, doorOf(r, n, '4x1')], [`B${r}T${n}:LTg3`, doorOf(r, n, '4x1')],
]))) }

// Farms. Every race's farm starts at 10 food and gains 10 per upgrade, up to 50. Each step costs what a new farm costs, in
// gold only (Matt). Totals (90, 180, 270) showed as double prices in v0.45, so every step has the plain price of a farm.
// The script tests how the game charges, and takes the gold itself if the game asks only for the difference (nothing).
const FARMS = [
  { base: 'hhou', code: 'hF', name: 'Farm', gold: 80, lumber: 20, health: 500 },
  { base: 'otrb', code: 'oF', name: 'Burrow', gold: 170, lumber: 50, health: 600 },
  { base: 'emow', code: 'eF', name: 'Moon Well', gold: 175, lumber: 40, health: 600 },
  { base: 'uzig', code: 'uF', name: 'Ziggurat', gold: 150, lumber: 50, health: 550 },
]
const BLOOD_FARM = { base: 'oBtb', from: 'otrb', code: 'oG', name: 'Blood Burrow', gold: 170, lumber: 50, health: 600 }
const farmId = (f, n) => (n === 1 ? f.base : `${f.code}0${n}`)
const farm = (f, n) => [
  ...(f.look || []), int('ufma', n * 10), str('uupt', n < 5 ? farmId(f, n + 1) : ''),
  ...(n === 1 ? [] : [
    ...label('Upgrade to', `${f.name} ${n}`, 'U', `Provides ${n * 10} food.`), ...button(3, 1), str('ureq', ''),
    int('ugol', f.gold), int('ulum', f.lumber), int('ubld', 20), int('uhpm', f.health + (n - 1) * 150),
  ]),
]
const idOf = ([key]) => key.split(':')[0]

// The looks of the game's own workers. Custom races keep theirs in races.js.
const WORKER_LOOKS = {
  H: { name: 'Peasant', model: 'units\\human\\Peasant\\Peasant', icon: 'Peasant', sound: 'Peasant', scale: 1 },
  O: { name: 'Peon', model: 'units\\orc\\Peon\\Peon', icon: 'Peon', sound: 'Peon', scale: 1 },
  E: { name: 'Wisp', model: 'units\\nightelf\\Wisp\\Wisp', icon: 'Wisp', sound: 'Wisp', scale: 1, move: 'hover' },
  U: { name: 'Acolyte', model: 'units\\undead\\Acolyte\\Acolyte', icon: 'Acolyte', sound: 'Acolyte', scale: 1 },
  B: { name: 'Fel Peon', model: 'units\\demon\\ChaosPeon\\ChaosPeon', icon: 'ChaosPeon', sound: 'Peon', scale: 1 },
  ...Object.fromEntries(races.RACES.map((r) => [r.code, { ...r.worker, sound: r.sound }])),
}
const workerLook = (code) => {
  const w = WORKER_LOOKS[code]
  return [
    ...label('Train', w.name, 'P', 'Gathers and builds.'), str('umdl', w.model), str('uico', `ReplaceableTextures\\CommandButtons\\BTN${w.icon}.blp`),
    str('usnd', w.sound), real('usca', w.scale), ...(w.move ? [str('umvt', w.move)] : []),
  ]
}
// Blood Orcs have their own buildings, units, heroes and army research. Their buildings work like Orc ones
// but wear demonic and wild models from the game.
// Chaos damage is full strength against all armor, so they deal 15% less and move 10% slower.
// plus, dice and sides are the Orc unit's own damage roll.
const BLOOD_ORCS = [
  { id: 'oB01', base: 'ogru', needs: '', name: 'Fel Grunt', key: 'G', plus: 17, dice: 1, sides: 4, speed: 270, model: 'ChaosGrunt', tip: 'Basic melee fighter.' },
  { id: 'oB02', base: 'ohun', needs: 'oBfo', name: 'Blood Headhunter', key: 'H', plus: 22, dice: 1, sides: 5, speed: 270, tip: 'Ranged. Hits ground and air.',
    extra: [str('uabi', 'Aion')] }, // no Berserker form
  { id: 'oB03', base: 'ocat', needs: 'oBfo,TWN2', name: 'Blood Demolisher', key: 'D', plus: 71, dice: 1, sides: 18, speed: 220, second: true, tip: 'Long range siege weapon.' },
  { id: 'oB04', base: 'orai', needs: '', name: 'Fel Raider', key: 'R', plus: 22, dice: 1, sides: 5, speed: 350, model: 'ChaosWolfRider', tip: 'Fast rider that can ensnare.' },
  { id: 'oB05', base: 'okod', needs: 'oBfo', name: 'Fel Kodo Beast', key: 'K', plus: 15, dice: 1, sides: 5, speed: 220, model: 'ChaosKotoBeast', tip: 'War drums raise the damage of nearby allies.' },
  { id: 'oB06', base: 'owyv', needs: 'TWN3', name: 'Blood Wind Rider', key: 'W', plus: 34, dice: 2, sides: 5, speed: 320, tip: 'Flyer. Hits ground and air.' },
  { id: 'oB07', base: 'otbr', needs: 'TWN3', name: 'Blood Batrider', key: 'B', plus: 12, dice: 1, sides: 3, speed: 320, tip: 'Flyer that burns buildings.' },
  { id: 'oB08', base: 'oshm', needs: '', name: 'Fel Warlock', key: 'S', plus: 7, dice: 1, sides: 2, speed: 270, model: 'ChaosWarlock', tip: 'Caster. Purge, Lightning Shield and Bloodlust.' },
  { id: 'oB09', base: 'odoc', needs: '', name: 'Blood Witch Doctor', key: 'O', plus: 9, dice: 1, sides: 5, speed: 270, tip: 'Caster. Sentry, stasis and healing wards.' },
  { id: 'oB0A', base: 'ospw', needs: '', name: 'Blood Walker', key: 'E', plus: 16, dice: 1, sides: 6, speed: 270, tip: 'Caster. Spirit Link, Disenchant and Ancestral Spirit.',
    extra: [str('uabi', 'Aspl,Adcn,Aast,Aion')] }, // its other form would be a normal Spirit Walker
  { id: 'oB0B', base: 'otau', needs: '', name: 'Blood Tauren', key: 'T', plus: 29, dice: 1, sides: 7, speed: 270, tip: 'Heavy melee fighter.' },
]
const demon = (model) => `units\\demon\\${model}\\${model}`
const look = (model, icon = model) => [
  str('umdl', demon(model)), str('uico', `ReplaceableTextures\\CommandButtons\\BTN${icon}.blp`),
]
const RED = [int('uclr', 255), int('uclg', 120), int('uclb', 120)]
const bloodDamage = (u) => {
  const roll = u.dice * (u.sides + 1) / 2
  return Math.round((u.plus + roll) * 0.85 - roll)
}
// Their own weapon and armor research, plus what unlocks each unit's own abilities.
const BLOOD_UNLOCKS = { ocat: 'Robf', orai: 'Roen', okod: 'Rwdm', owyv: 'Rovs', oshm: 'Rost', odoc: 'Rowd', ospw: 'Rowt', otau: 'Rows' }
const bloodOrc = (u) => [
  str('upgr', ['R0BW', 'R0BA', BLOOD_UNLOCKS[u.base]].filter(Boolean).join(',')),
  ...label('Train', u.name, u.key, `${u.tip} Chaos damage.`), str('ureq', u.needs), ...(u.model ? look(u.model) : RED),
  int('umvs', Math.round(u.speed * 0.9)), str('ua1t', 'chaos'), int('ua1b', bloodDamage(u)),
  ...(u.second ? [str('ua2t', 'chaos'), int('ua2b', bloodDamage(u))] : []), ...(u.extra || []),
]
const BLOOD_PEON = 'oB00'

// The second hero needs a tier 2 hall and the third a tier 3 hall, of any race.
const HERO_TIERS = [int('urqc', 3), str('urq1', 'TWN2'), str('urq2', 'TWN3')]
const BLOOD_HEROES = [
  { id: 'O0FW', base: 'Otch', name: 'Fel Warlord', proper: 'Gorrak Bloodfist', key: 'F', x: 0, model: 'ChaosHellscream', icon: 'ChaosGrom', scale: 1.2,
    speed: 270, sides: 3, tip: 'Melee tank.' },
  { id: 'O0BW', base: 'Ofar', name: 'Blood Warlock', proper: 'Mazguul the Drinker', key: 'W', x: 1, model: 'ChaosWarlock', path: 'units\\orc\\OrcWarlockGuldan\\OrcWarlockGuldan', icon: 'Guldan', scale: 1.3,
    speed: 320, sides: 1, tip: 'Caster.' },
  { id: 'O0WR', base: 'Obla', name: 'Wolf Rider', proper: 'Ruk Redfang', key: 'R', x: 2, model: 'ChaosWolfRider', path: 'units\\orc\\Thrall\\Thrall', icon: 'Thrall', scale: 1.15,
    speed: 320, sides: 7, tip: 'Fast hunter.' },
]
const bloodHero = (h) => [
  ...label('Summon', h.name, h.key, `${h.tip} ${kits[h.id].tip} Chaos damage.`), ...button(h.x, 0), ...look(h.model, h.icon), real('usca', h.scale),
  ...(h.path ? [str('umdl', h.path)] : []), ...HERO_TIERS,
  str('upro', h.proper), int('upru', 1), str('uhab', kits[h.id].ids), int('umvs', Math.round(h.speed * 0.9)),
  str('ua1t', 'chaos'), int('ua1s', h.sides),
]
const BLOOD_HALLS = ['oBh1', 'oBh2', 'oBh3']
const bloodLook = (model, art, scale, tint = [255, 150, 150]) => [
  str('umdl', 'buildings\\' + model), str('uico', `ReplaceableTextures\\CommandButtons\\BTN${art}.blp`), real('usca', scale), str('uani', ''), str('ushb', ''),
  int('uclr', tint[0]), int('uclg', tint[1]), int('uclb', tint[2]), str('upgr', ''),
]
BLOOD_FARM.look = bloodLook('other\\PigFarm\\PigFarm', 'PigFarm', 0.85)
const bloodHall = (n, name, tip) => [
  ...hall(null, [], BLOOD_PEON), ...label(n ? 'Upgrade to' : 'Build', name, n ? 'U' : 'G', tip), ...bloodLook('demon\\DemonGate\\DemonGate', 'DemonGate', 0.8 + n * 0.06, [255, 255, 255]),
  str('uupt', BLOOD_HALLS[n + 1] || ''), str('udep', BLOOD_HALLS.slice(n + 1).join(',')),
  str('ureq', n === 2 ? 'oBal' : ''),
]
const bloodBuilding = (name, key, tip, trains, researches, needs, look) => [
  ...label('Build', name, key, tip), ...bloodLook(...look), str('ureq', needs), str('utra', trains), str('ures', researches),
]
const bloodUnits = (...bases) => BLOOD_ORCS.filter((u) => bases.includes(u.base)).map((u) => u.id).join(',')
const bloodBase = () => ({
  'oBh1:ogre': bloodHall(0, 'Blood Hall', 'Main building. Trains workers, and takes gold and lumber.'),
  'oBh2:ostr': bloodHall(1, 'Blood Stronghold', 'Unlocks tier 2.'),
  'oBh3:ofrt': bloodHall(2, 'Blood Fortress', 'Unlocks tier 3.'),
  'oBba:obar': bloodBuilding('War Pit', 'B', 'Trains Fel Grunts, Headhunters and Demolishers.', bloodUnits('ogru', 'ohun', 'ocat'), 'Robf', '', ['undead\\SacrificialPit\\SacrificialPit', 'SacrificialPit', 1]),
  'oBfo:ofor': bloodBuilding('Fel Forge', 'F', 'Upgrades weapons and armor.', '', 'R0BW,R0BA', '', ['other\\AmmoDump\\AmmoDump', 'AmmoDump', 0.75]),
  'oBal:oalt': bloodBuilding('Blood Altar', 'A', 'Summons and revives heroes.', BLOOD_HEROES.map((h) => h.id).join(','), '', '', ['other\\SacrificialAltar\\SacrificialAltar', 'Sacrifice', 1.1]),
  'oBbe:obea': bloodBuilding('Fel Kennel', 'E', 'Trains riders, kodos and flyers.', bloodUnits('orai', 'okod', 'owyv', 'otbr'), 'Roen,Rovs,Rwdm,Rolf', 'TWN2', ['other\\DragonBuildingBlack\\DragonBuildingBlack', 'BlackDragonRoost', 0.9]),
  'oBsl:osld': bloodBuilding('Ritual Lodge', 'S', 'Trains casters.', bloodUnits('oshm', 'odoc', 'ospw'), 'Rowd,Rost,Rowt', 'TWN2', ['other\\CentaurTent1\\CentaurTent1', 'SacrificialSkull', 1.1]),
  'oBto:otto': bloodBuilding('Blood Totem', 'T', 'Trains Blood Tauren.', bloodUnits('otau'), 'Rows', 'TWN3,oBfo', ['other\\ChieftainHut\\ChieftainHut', 'DranaiChiefHut', 1]),
  'oBsh:ovln': [...bloodBuilding('Fel Market', 'V', 'Sells items to heroes.', '', '', '', ['other\\CentaurTent2\\CentaurTent2', 'Merchant', 1]), str('uabi', 'Abds,Aall,Apit')],
  'oBtb:otrb': [...farm(BLOOD_FARM, 1), ...label('Build', 'Blood Burrow', 'O', 'Provides 10 food. Can be upgraded to 50.'), str('ureq', '')],
})
// "Needs a tier 2 hall" accepts a Stronghold, and a building's udep lists what counts as that building.
// So Blood Orc halls count as Orc halls, which opens towers, walls and upgrades to them.
// The same goes for the races in races.js.
const OTHER_HALLS = [BLOOD_HALLS, ...races.RACES.map(races.hallIds)]
const ORC_HALLS = Object.fromEntries(['ogre', 'ostr', 'ofrt'].map((id, n, all) =>
  [id, [...all.slice(n + 1), ...OTHER_HALLS.flatMap((halls) => halls.slice(n))].join(',')]))
// The game counts heroes and hall tiers from fixed lists of its own units, so ours are added to them.
// Without this it never counts a custom hero, and all three could be trained at tier 1.
const CUSTOM_HEROES = [...BLOOD_HEROES, ...races.RACES.flatMap((r) => r.heroes)].map((h) => h.id)
const ROCKERS = rockers.LEGENDS.map((h) => h.id)
const RANDOM_HERO = 'O0RH'
const BOOTS = 'I0G5'
const RANDOM_LEGEND = 10 // percent (Matt)
const HEROES = 'Hamg,Hblm,Hmkg,Hpal,Obla,Ofar,Oshd,Otch,Edem,Ekee,Emoo,Ewar,Ucrl,Udea,Udre,Ulic,Npbm,Nbrn,Nngs,Nplh,Nbst,Nalc,Ntin,Nfir'.split(',')
const TAVERN_HEROES = HEROES.slice(-8) // the normal game's tavern, sold in the Spring Lounge (Matt)
const TAVERN_GOLD = 550 // like a hero from an altar
const TIER_HALLS = [1, 2].map((n) => [['hkee', 'hcas'], ['ostr', 'ofrt'], ['etoa', 'etoe'], ['unp1', 'unp2'], ...OTHER_HALLS.map((h) => h.slice(1))]
  .flatMap((halls) => halls.slice(n - 1)))
const misc = [
  // Heroes reach level 100. Level 2 takes 200 experience. Every level after it takes 290 more, plus 12 for each level reached (Matt: 1.5 times the kills of v0.133 for level 10, 3 times for level 100).
  '[Misc]', 'MaxHeroLevel=100', 'NeedHeroXP=200', 'NeedHeroXPFormulaA=1', 'NeedHeroXPFormulaB=12', 'NeedHeroXPFormulaC=290',
  // Reviving takes longer with every level (Chubes): 1.5 seconds a level, 90 at most. The game multiplies these factors
  // with the time it takes to train the hero, which is 2 seconds for all of them (HERO_TIME)
  'ReviveTimeFactor=0.75', 'ReviveMaxTimeFactor=45', 'HeroMaxReviveTime=90',
  // No food cap (the script raises it further) and no upkeep.
  'FoodCeiling=999', 'UpkeepUsage=100000', 'UpkeepGoldTax=0', 'UpkeepLumberTax=0',
  '[HERO]', `DependencyOr=${[...HEROES, ...CUSTOM_HEROES, ...ROCKERS, RANDOM_HERO].join(',')}`,
  '[TWN2]', `DependencyOr=${TIER_HALLS[0].join(',')}`, '[TWN3]', `DependencyOr=${TIER_HALLS[1].join(',')}`,
].join('\r\n') + '\r\n'

// Later co-op waves. A slow, armored abomination that breaks walls and towers.
const PLATED = 'n00F'

const more = races.build({ str, int, real, unreal, label, button, hall, worker, farm, HERO_TIERS, workerLook, kits })
const defenses = towers.build({ str, int, real, unreal, label, button })
const KING_AURA = 'A0KV' // the players' Vampiric Aura with 10 points less (Chubes)
const KING_SPELLS = ['AUcs', KING_AURA, 'AHbh', 'AUin'] // Carrion Swarm, Vampiric Aura, Bash, Inferno
const units = {
  original: {
    hpea: [...worker('Ahar,Amil,Ahrp', []), str('ubui', 'htow,hhou,hbar,hbla,halt,harm,hars,hlum,hgra,hvlt')],
    opeo: [...worker('Ahar,Arep', []), str('ubui', 'ogre,otrb,obar,ofor,oalt,obea,osld,otto,ovln')],
    uaco: [...worker('Ahar,Arst,Alam,Auns', []), str('ubui', 'unpl,uzig,usep,ugrv,uaod,utod,uslh,ubon,usap,utom')],
    ewsp: [...worker('Ahar,Adtn,Aren,Ault', []), str('ubui', 'etol,emow,edos,eaom,eate,eaow,eaoe,edob,eden')],
    ugho: [str('uabi', 'Acan')], // only workers gather
    ...same(['htow', 'hkee', 'hcas'], hall(null, [], 'hpea')),
    ...Object.fromEntries(Object.entries(ORC_HALLS).map(([id, udep]) => [id, [...hall(null, [], 'opeo'), str('udep', udep)]])),
    // Argl accepts carried gold and lumber. These halls normally take lumber only.
    ...same(['unpl', 'unp1', 'unp2'], hall('Abgl,Argl', [], 'uaco')),
    ...same(['etol', 'etoa', 'etoe'], hall('Aeat,Aro1,Abdl,Atol,Argl', [], 'ewsp')),
    ofor: [str('ures', 'Rome,Roar')],
    ...Object.fromEntries(FARMS.map((f) => [f.base, farm(f, 1)])),
    ugrv: [str('ures', 'Rume,Ruar')],
    hlum: [str('ures', '')], // gathering is researched at the town hall. The mill takes lumber and unlocks the Gryphon Aviary
    hars: [str('ures', 'Rhpt,Rhst,Rhss')],
    edob: [str('ures', 'Resm,Rema'), str('uabi', 'Abds,Arlm')],
  },
  custom: {
    ...defenses.units,
    ...Object.fromEntries([...WALLS, ...GATES]),
    ...Object.fromEntries([...FARMS, BLOOD_FARM, ...more.farms].flatMap((f) => [2, 3, 4, 5].map((n) => [`${farmId(f, n)}:${f.from || f.base}`, farm(f, n)]))),
    [`${BLOOD_PEON}:opeo`]: [
      ...worker('Ahar,Arep', []), ...workerLook('B'),
      str('ubui', 'oBh1,oBtb,oBba,oBfo,oBal,oBbe,oBsl,oBto,oBsh'),
    ],
    ...bloodBase(),
    ...more.units,
    ...Object.fromEntries(BLOOD_ORCS.map((u) => [`${u.id}:${u.base}`, bloodOrc(u)])),
    ...Object.fromEntries(BLOOD_HEROES.map((h) => [`${h.id}:${h.base}`, bloodHero(h)])),
    [`${PLATED}:uabo`]: [
      str('unam', 'Plated Abomination'), str('udty', 'fort'), str('ua1t', 'siege'), int('umvs', 200),
      int('uclr', 150), int('uclg', 160), int('uclb', 180),
    ],
    'n0CT:uzg1': [
      str('unam', 'Citadel Tower'), int('uhpm', 1500), unreal('udef', 10), int('ua1b', 60), int('ua1r', 850), unreal('uacq', 850), real('usca', 1.35),
      int('uclr', 255), int('uclg', 150), int('uclb', 150),
    ],
    // Only flyers. Range and blast as the players' own.
    'n0CA:hgtw': [
      str('unam', 'Citadel Spire'), str('umdl', 'war3mapImported\\eg-u-air3.mdx'), str('uico', 'ReplaceableTextures\\CommandButtons\\BTNEgUair3.blp'), str('ushb', ''), str('uabi', ''), str('uupt', ''), str('upgr', ''),
      int('uhpm', 1500), unreal('udef', 10), real('usca', 1.35), int('uclr', 255), int('uclg', 150), int('uclb', 150),
      int('uaen', 1), str('ua1t', 'pierce'), str('ua1w', 'msplash'), str('ua1g', 'air'), str('ua1p', 'air,enemy,neutral'), int('ua1b', 120), int('ua1d', 1), int('ua1s', 20),
      unreal('ua1c', 1), int('ua1r', 1200), unreal('uacq', 1200), str('ua1m', 'Abilities\\Weapons\\ZigguratMissile\\ZigguratMissile.mdl'), int('ua1z', 1500),
      int('ua1f', 100), int('ua1h', 200), int('ua1q', 300), unreal('uhd1', 0.5), unreal('uqd1', 0.25),
    ],
    'n0CK:unp2': [
      str('unam', 'Black Citadel'), int('uhpm', 8000), unreal('udef', 15), int('ua1b', 150), int('ua1r', 1000), unreal('uacq', 1000), real('usca', 1.2),
      int('uclr', 255), int('uclg', 140), int('uclb', 140),
    ],
    // A real hero. 20 strength is worth 500 health and 20 damage, so he starts at 12000 and about 110.
    'U00K:Ubal': [
      str('unam', 'Enemy King'), str('upro', 'Enemy King'), int('upru', 1), int('uhpm', 11500), unreal('udef', 10), int('ua1b', 90),
      int('ustr', 20), unreal('ustp', 3), int('uint', 40), str('uhab', KING_SPELLS.join(',')), str('uabi', 'ACce'),
      str('ua1g', 'ground,structure,debris,air,item,ward'), int('ua1r', 250), // flyers too (Chubes), and a longer reach than 100 to get at them
    ],
  },
}

// Workers carry 10 of each at first and 5 more per level, up to 50.
const GATHER_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8]
const gathering = (name, key, icon, x, y, gold, lumber, about = (n) => `Workers carry ${10 + n * 5} ${name.toLowerCase().split(' ')[0]} per trip.`) => [
  int('glvl', 8), int('gglb', gold[0]), int('gglm', gold[1]), int('glmb', lumber[0]), int('glmm', lumber[1]),
  int('gbpx', x), int('gbpy', y),
  ...GATHER_LEVELS.flatMap((n) => [
    str('gnam', `${name} ${n}`, n), str('gtp1', `Research ${name} ${n} [|cffffcc00${key}|r]`, n),
    str('gub1', about(n), n), str('ghk1', key, n),
    str('greq', n > 5 ? 'TWN3' : n > 2 ? 'TWN2' : '', n), str('gar1', `ReplaceableTextures\\CommandButtons\\${icon}.blp`, n),
  ]),
]
// Orc researches ask for an Orc hall. Any hall of that tier will do, so Blood Orcs can use them.
const TIERS = {
  Robs: ['TWN2'],
  Rotr: ['TWN2'],
  Robf: ['TWN3'],
  Rovs: ['TWN3'],
  Rwdm: ['TWN3'],
  Rolf: ['TWN3'],
  Rowd: ['', 'TWN3'],
  Rost: ['', 'TWN3'],
  Rowt: ['', 'TWN3'],
  Rnen: ['TWN2'],
  Rnsw: ['', 'TWN3'],
  Rnsi: [''],
  Rupc: ['TWN3'],
}

const art = (name) => `ReplaceableTextures\\CommandButtons\\BTN${name}.blp`
const repeated = (name, key, icon, count, about) => [
  int('glvl', count),
  ...Array.from({ length: count }, (_, i) => i + 1).flatMap((n) => [
    str('gnam', `${name} ${n}`, n), str('gtp1', `Research ${name} ${n} [|cffffcc00${key}|r]`, n), str('ghk1', key, n),
    str('gub1', about(n), n), str('greq', ['', 'TWN2', 'TWN3'][n - 1] || '', n), str('gar1', art(icon), n),
  ]),
]

const upgrades = {
  original: { [LUMBER]: gathering('Lumber Gathering', 'L', 'BTNHumanLumberUpgrade1', 2, 0, [100, 75], [50, 50]),
    ...Object.fromEntries(Object.entries(TIERS).map(([id, needs]) => [id, needs.map((need, i) => str('greq', need, i + 1))])) },
  custom: {
    ...defenses.upgrades,
    ...racial.build({ str, int, unreal, art }),
    [`${GOLD}:Rhlh`]: [
      ...gathering('Gold Gathering', 'G', 'BTNPillage', 1, 0, [150, 100], [100, 50]),
      str('gef1', 'rmin'), unreal('gba1', 5), unreal('gmo1', 5),
    ],
  },
}

// Three upgrades for all units of a race, the same for every race (Matt): attack, defense (armor and health) and agility
// (attack speed and move speed). Attack and defense are the race's own melee weapon and armor research from the game, so
// the game shows them in a unit's attack and armor box. What the game sells beside those (ranged weapons, leather) is gone.
const ARMY_RESEARCH = {
  H: ['Rhme', 'Rhar'], O: ['Rome', 'Roar'], E: ['Resm', 'Rema'], U: ['Rume', 'Ruar'],
  ...Object.fromEntries(['B', ...races.RACES.map((r) => r.code)].map((code) => [code, [`R0${code}W`, `R0${code}A`]])),
}
const RETIRED = ['Rhra', 'Rhla', 'Rora', 'Resw', 'Rerh', 'Rura', 'Rucr',
  // Of no use in this map (Chubes): Masonry (Building Strength does it), Magic Sentry, Ultravision, Nature's Blessing (trees that never
  // walk), Pillage (the gold went to the army's own slot) and Spiked Barricades (a few points of damage).
  'Rhac', 'Rhse', 'Reuv', 'Renb', 'Ropg', 'Rosp']
const ATTACK_EXTRA = 1 // damage per level on top of the game's own step, for a faster late game (Chubes)
const DEFENSE_HEALTH = 0.08, ATTACK_SPEED = 0.05, MOVE_SPEED = 5
const ATTACK_ICON = { H: 'ArcaniteMelee', E: 'AdvancedStrengthOfTheMoon', U: 'AdvancedUnholyStrength' }
const DEFENSE_ICON = { H: 'HumanArmorUpThree', E: 'AdvancedMoonArmor', U: 'AdvancedUnholyArmor', O: 'ArcaniteArmor', B: 'LeatherUpgradeThree' }
const priced = (gold, goldMore, lumber, lumberMore) => [int('gglb', gold), int('gglm', goldMore), int('glmb', lumber), int('glmm', lumberMore)]
// Everything heroes summon, and every raised skeleton, has this one pair, whatever race its owner plays. Nobody sells it: the
// script keeps it at the level of the owner's own research (shareSummons). With the pairs of all 13 races on one unit, the
// game has 13 levels for one attack icon and one armor icon, and 12 of them are 0.
const SUMMON_RESEARCH = ['R0VW', 'R0VA']
for (const [code, [attack, defense]] of [...Object.entries(ARMY_RESEARCH), ['V', SUMMON_RESEARCH]]) {
  const own = attack.startsWith('R0'), put = (id, base, mods) => { if (own) upgrades.custom[`${id}:${base}`] = mods; else upgrades.original[id] = mods }
  put(attack, 'Rome', [...repeated('Unit Attack', 'A', ATTACK_ICON[code] || 'OrcMeleeUpThree', 100, () => 'All your units, but not heroes, deal more damage. Every level adds as much as the first.'),
    unreal('gba1', 0), unreal('gmo1', 0), // no effect of its own: the script adds the damage (forgeArmies in script/)
    ...priced(150, 75, 100, 125), int('gbpx', 0), int('gbpy', 1)])
  put(defense, 'Roar', [...repeated('Unit Defense', 'D', DEFENSE_ICON[code] || 'HumanArmorUpThree', 100, () => `All your units, but not heroes, have more armor and ${DEFENSE_HEALTH * 100}% more health per level.`),
    ...priced(200, 100, 100, 100), int('gbpx', 1), int('gbpy', 1), str('gef2', 'rhpo'), unreal('gba2', DEFENSE_HEALTH), unreal('gmo2', DEFENSE_HEALTH)])
}
upgrades.custom[`${ARMY_SPEED}:Rhlh`] = [
  ...repeated('Unit Agility', 'G', 'BootsOfSpeed', 20, () => `All your units, but not heroes, attack ${ATTACK_SPEED * 100}% faster and move ${MOVE_SPEED} faster per level.`),
  ...priced(150, 75, 100, 75), int('gbpx', 2), int('gbpy', 1), str('gef1', 'rats'), unreal('gba1', ATTACK_SPEED), unreal('gmo1', ATTACK_SPEED), str('gef2', 'rmvx'), unreal('gba2', MOVE_SPEED), unreal('gmo2', MOVE_SPEED),
]

// Ability data. The last number is the data column, which the file format wants for ability-specific fields.
const data = (type, id, value, level, column) => ({ id, type, level, column, value })
const each = (values, make) => values.flatMap((v, i) => make(v, i + 1))
const levels = (count, make) => Array.from({ length: count }, (_, i) => make(i + 1))
// Hero spells past level 3, from scripts/hero-spells.py.
const spells = require('./hero-spells.json')
// Holy Light also hurts the undead around an undead target (Chubes). The game hurts the target itself, for half of what the
// spell heals. onHolyLight in the script gives the same to the others.
const HOLY_LIGHT = { range: 300, heal: (n) => 200 * n }
spells.AHhb = [...spells.AHhb.filter((m) => m.id !== 'aub1'), ...levels(30, (n) =>
  str('aub1', `Heals a friendly living unit for ${HOLY_LIGHT.heal(n)}, or deals ${HOLY_LIGHT.heal(n) / 2} damage to an enemy undead unit and to all enemy undead within ${HOLY_LIGHT.range} of it.`, n))]
// The tavern heroes' spells that hero-spells.json leaves out. In the normal game Engineering Upgrade swaps the Tinker's other spells
// for better ones with three levels; here those have 30 levels of their own, so it only gives damage and speed. Chemical Rage is a
// copy of Berserk, because the game's own needs another Alchemist for every attack speed. Robo-Goblin gets 10 levels.
const ENGINEERING = { speed: (n) => Math.min(0.5, 0.08 + 0.02 * n), damage: (n) => 3 * n }, ROBO = { strength: (n) => 10 * n, armor: (n) => 1 + 2 * n }
const percent = (v) => Math.round(v * 100)
const engineeringTip = (n) => `Attacks deal ${ENGINEERING.damage(n)} more damage, and he moves ${percent(ENGINEERING.speed(n))}% faster.`
spells.ANeg = [int('alev', 30), int('alsk', 2), str('arut', `${engineeringTip(1)} Grows with every level.`), ...levels(30, (n) => [
  data('unreal', 'Neg1', ENGINEERING.speed(n), n, 1), data('unreal', 'Neg2', ENGINEERING.damage(n), n, 2), ...[3, 4, 5, 6].map((c) => data('string', 'Neg' + c, '', n, c)),
  str('atp1', `Engineering Upgrade - [|cffffcc00Level ${n}|r]`, n), str('aub1', engineeringTip(n), n)]).flat()]
const roboTip = (n) => `Turns the Tinker into a Robo-Goblin with ${ROBO.strength(n)} more strength and ${ROBO.armor(n)} more armor. It deals more damage to buildings, and most magic does nothing to it.`
spells.ANrg = [int('alev', 10), int('alsk', 10), str('arut', `${roboTip(1)} Grows with every level.`), ...levels(10, (n) => [
  data('string', 'Eme1', 'Ntin', n, 1), data('int', 'Eme2', 1, n, 2), data('unreal', 'Eme3', 0, n, 3), data('unreal', 'Eme4', 0, n, 4), data('int', 'Nrg5', ROBO.strength(n), n, 5), data('int', 'Nrg6', ROBO.armor(n), n, 6),
  str('Emeu', 'Nrob', n), unreal('adur', 1.5, n), unreal('acdn', 1, n), int('amcs', 25, n),
  str('atp1', `Robo-Goblin [|cffffcc00B|r] - [|cffffcc00Level ${n}|r]`, n), str('aub1', roboTip(n), n), str('aut1', 'Back to Tinker [|cffffcc00T|r]', n), str('auu1', 'Turns back into the Tinker.', n)]).flat()]
const RAGE = { move: (n) => Math.min(0.5, 0.28 + 0.01 * n), attack: (n) => Math.min(2, 0.25 + 0.06 * n) }
const rageTip = (n) => `Moves ${percent(RAGE.move(n))}% and attacks ${percent(RAGE.attack(n))}% faster for 15 seconds.`
const chemicalRage = [
  str('anam', 'Chemical Rage'), int('aher', 1), int('achd', 0), int('aite', 0), int('alev', 30), int('arlv', 1), int('alsk', 2), str('areq', ''), int('abpx', 1), int('abpy', 2), int('arpx', 1), int('arpy', 0),
  str('ahky', 'R'), str('arhk', 'R'), str('aart', 'ReplaceableTextures\\CommandButtons\\BTNChemicalRage.blp'), str('arar', 'ReplaceableTextures\\CommandButtons\\BTNChemicalRage.blp'),
  str('aret', 'Learn Chemical Rage [|cffffcc00R|r] - [|cffffcc00Level %d|r]'), str('arut', `${rageTip(1)} Grows with every level.`),
  ...levels(30, (n) => [unreal('acas', 0, n), unreal('adur', 15, n), unreal('ahdu', 15, n), unreal('acdn', 30, n), int('amcs', 25, n), unreal('aare', 0, n), unreal('aran', 0, n), str('abuf', 'Bbsk', n),
    data('unreal', 'bsk1', RAGE.move(n), n, 1), data('unreal', 'bsk2', RAGE.attack(n), n, 2), data('unreal', 'bsk3', 0, n, 3), str('atp1', `Chemical Rage [|cffffcc00R|r] - [|cffffcc00Level ${n}|r]`, n), str('aub1', rageTip(n), n)]).flat(),
]
const abilities = {
  original: { ...spells },
  custom: {
    ...defenses.abilities,
    'A0LK:ANcl': [
      str('anam', 'Lock or Unlock'), str('ahky', 'L'), int('aher', 0), int('alev', 1), int('arlv', 0), int('abpx', 0), int('abpy', 2),
      str('aart', 'ReplaceableTextures\\CommandButtons\\BTNDefend.blp'),
      str('atp1', 'Lock or Unlock [|cffffcc00L|r]', 1), str('aub1', 'A locked gate stays shut, even for you.', 1),
      data('unreal', 'Ncl1', 0, 1, 1), data('int', 'Ncl2', 0, 1, 2), data('int', 'Ncl3', 1, 1, 3),
      data('unreal', 'Ncl4', 0, 1, 4), data('int', 'Ncl5', 0, 1, 5), data('string', 'Ncl6', 'channel', 1, 6),
    ],
  },
}

// Titans are sold at their race's altar. They stay out of the lists of normal heroes, so they take none of the three places.
const giants = titans.build({ str, int, real, unreal, label, button, kits })
Object.assign(units.custom, giants.units)
Object.assign(units.custom, rockers.build({ str, int, real, unreal, label, button, HERO_TIERS, kits }))
units.custom['n0DB:ngz1'] = [ // Jerry's bears
  str('unam', 'Dancing Bear'), str('umdl', 'war3mapImported\\eg-bear.mdx'), real('usca', 0.95), int('uhpm', 900), int('ua1b', 34), unreal('udef', 3), int('umvs', 320),
]
units.custom['n0DW:nwld'] = [ // Bobby's Dire Wolf. The script sets its health and damage by the level of the spell.
  str('unam', 'Dire Wolf'), real('usca', 1.8), int('uhpm', 1100), int('ua1b', 52), unreal('ua1c', 1.1), unreal('udef', 4), int('umvs', 350), str('uabi', 'ACct'),
]
Object.assign(abilities.custom, heroKits.abilities)
abilities.custom[`${KING_AURA}:AUav`] = spells.AUav.map((m) => {
  if (m.id === 'Uav1') return { ...m, value: Math.round((m.value - 0.1) * 10000) / 10000 }
  return m.id === 'aub1' ? { ...m, value: 'Melee attacks of friends nearby heal them for part of the damage.' } : { ...m }
})
// Random Hero (Matt), sold at every altar. The script swaps it for a real hero, with boots. It has to be a hero itself, so that
// the free first hero, the three places and the town hall tiers work for it. No altar hero uses G or this place.
units.custom[`${RANDOM_HERO}:Hpal`] = [
  ...label('Summon', 'Random Hero', 'G', `One of your race's own heroes, picked by chance. It starts with Boots of Speed. There is a ${RANDOM_LEGEND}% chance that a hero from the Kush Palace or Rosa's Cantina shows up instead. You can do this only once.`),
  ...button(1, 1), str('uico', 'ReplaceableTextures\\CommandButtons\\BTNSelectHeroOn.blp'), ...HERO_TIERS, str('uhab', ''), str('usnd', ''),
]
const STOCK_ALTARS = { halt: 'Hamg,Hmkg,Hpal,Hblm', oalt: 'Obla,Ofar,Otch,Oshd', eate: 'Edem,Ekee,Emoo,Ewar', uaod: 'Udea,Ulic,Udre,Ucrl' }
for (const t of titans.TITANS) {
  if (STOCK_ALTARS[t.altar]) (units.original[t.altar] ||= []).push(str('utra', `${STOCK_ALTARS[t.altar]},${RANDOM_HERO},${titans.sales(t)}`))
  else units.custom[`${t.altar}:oalt`].find((m) => m.id === 'utra').value += `,${RANDOM_HERO},${titans.sales(t)}`
}

// One elite unit per training building (Matt), in elites.js.
Object.assign(units.custom, elites.build({ str, int, real, unreal, label, button }))
for (const e of elites.ELITES) {
  const id = elites.eliteId(e), stock = elites.STOCK_TRAINS[e.at]
  if (stock) { (units.original[e.at] ||= []).push(str('utra', `${stock},${id}`)); continue }
  const mods = units.custom[Object.keys(units.custom).find((key) => key.startsWith(e.at + ':'))]
  mods.find((m) => m.id === 'utra').value += `,${id}`
  mods.find((m) => m.id === 'utub').value += ` Elite at tier 3: ${e.name}.`
}
// Demolishers have the Grunt's button place in the game's data. Theirs is set, so that they cannot push another button away.
;(units.original.ocat ||= []).push(...button(2, 0))
units.custom[Object.keys(units.custom).find((key) => key.startsWith('oB03:'))].push(...button(2, 0))
unitResearch.build({ str, int, unreal, data, art, units, abilities, upgrades })

// Models without a click area are swapped for copies that have one, made by scripts/click-areas.js.
const modelFile = (model) => model.split('\\').pop().replace(/\.md[lx]$/i, '').toLowerCase() + '.mdx'
const MODELS = path.join(__dirname, 'models')
const clickable = fs.existsSync(MODELS) ? fs.readdirSync(MODELS) : []
for (const m of [units.original, units.custom].flatMap((t) => Object.values(t)).flat()) {
  if (m.id !== 'umdl' || !clickable.includes(modelFile(m.value))) continue
  const file = modelFile(m.value)
  m.value = PATHS + file
  imports[m.value] = fs.readFileSync(path.join(MODELS, file))
}

const names = (ids) => `{ ${ids.map((id) => `"${id}"`).join(', ')} }`
const RACE_HEROES = [...['halt', 'oalt', 'eate', 'uaod'].map((altar) => STOCK_ALTARS[altar].split(',')), BLOOD_HEROES.map((h) => h.id), ...races.RACES.map((r) => r.heroes.map((h) => h.id))] // in the order of RACES in the script
const lua = [
  towers.lua,
  `WALL_IDS = ${names(WALLS.map(idOf))}`,
  `KING_SPELLS = ${names(KING_SPELLS)}`,
  `ATTACK_EXTRA = ${ATTACK_EXTRA}`,
  `DEFENSE_HEALTH = ${DEFENSE_HEALTH}`,
  `SUMMON_RESEARCH = ${names(SUMMON_RESEARCH)}`,
  `GATE_IDS = ${names(GATES.map(idOf))}`,
  `CUSTOM_HEROES = ${names([...CUSTOM_HEROES, ...ROCKERS])}`,
  `ROCKERS = ${names(ROCKERS)}`,
  `ROCKER_DAMAGE = { each = ${rockers.LEGEND_DAMAGE.each}, most = ${rockers.LEGEND_DAMAGE.most} }`,
  require('./wares').lua(), `LOT = { ${['SHIRTS', 'GRIDDLE', 'GLASS'].map((k) => JSON.stringify(require('./shakedown')[k])).join(', ')} }`,
  `TAVERN_HEROES = ${names(TAVERN_HEROES)}`, `TAVERN_GOLD = ${TAVERN_GOLD}`,
  `ROCKER_GOLD = ${rockers.LEGEND_GOLD}`,
  `ALL_HEROES = ${names([...HEROES, ...CUSTOM_HEROES, ...ROCKERS, RANDOM_HERO])}`,
  `RANDOM_HERO = "${RANDOM_HERO}"`,
  `RANDOM_LEGEND = ${RANDOM_LEGEND}`,
  `BOOTS = "${BOOTS}"`,
  `CHEESE_STICK = "${kits.O0JC.ids.split(',')[3]}"`, require('./kits').cheeseLua(), require('./kits').geddyLua(kits.O0GL.ids.split(',')),
  require('./kits').spellsLua('BOND', 'O007', kits.O007.ids.split(',')), require('./kits').spellsLua('FELLA', 'O0BF', kits.O0BF.ids.split(',')),
  require('./ultimates').lua(kits, require('./kits').KITS),
  require('./race-spells').lua((key) => { const [hero, list] = Object.entries(require('./kits').KITS).find(([, l]) => l.includes('script:' + key)); return kits[hero].ids.split(',')[list.indexOf('script:' + key)] }),
  `HOLY_LIGHT = { range = ${HOLY_LIGHT.range}.0, damage = ${HOLY_LIGHT.heal(1) / 2}.0 } -- damage for each level`,
  `LEGEND_LATE = { after = ${rockers.LEGEND_LATE.after}, STR = ${rockers.LEGEND_LATE.STR}, AGI = ${rockers.LEGEND_LATE.AGI}, INT = ${rockers.LEGEND_LATE.INT} }`,
  `RAPID_FIRE = { ${rockers.LEGENDS.filter((h) => h.shot).map((h) => `${h.id} = ${h.shot}`).join(', ')} } -- the part of its damage that each attack keeps`,
  `LEGEND_MAIN = { ${rockers.LEGENDS.map((h) => `${h.id} = "${rockers.mainOf(h)}"`).join(', ')} }`,
  `PALACE_HEROES = ${names(rockers.LEGENDS.filter((h) => !h.cantina && !h.bus).map((h) => h.id))}`,
  // By race, in the order of RACES in script/.
  `RACE_HEROES = { ${RACE_HEROES.map(names).join(', ')} }`,
  `TITANS = ${names(titans.TITANS.map(titans.titanId))}`,
  titans.lua(kits, require('./kits').KITS),
  `TIER_HALLS = { ${TIER_HALLS.map(names).join(', ')} }`,
].join('\n') + '\n'

// Item shops (Matt): every race's shop upgrades at a tier 2 and a tier 3 town hall.
// Every level sells a stronger weapon and armor, level 2 adds potions and the race's orb, level 3 the crown and the three attribute items.
// A shop has 12 buttons. Each entry: shop, race letter, name, then the race's own items at levels 1, 2 and 3 with their button.
const POTIONS = { phea: [0, 1], pman: [1, 1], stwp: [2, 1] }
const EXTRAS = { sreg: [0, 0], hslv: [0, 0], shea: [0, 0], shas: [1, 0], ssan: [1, 0], ajen: [1, 0], spre: [1, 0], rnec: [1, 0], rhth: [1, 0], kpin: [1, 0], lgdh: [1, 0], sbch: [1, 0], lhst: [1, 0],
  rwiz: [0, 2], rlif: [3, 1], dust: [1, 2], mcri: [1, 2], skul: [1, 2], moon: [1, 2], gcel: [1, 2] }
// Strong hero items at level 2. All cost the same, so that no race gets a better deal.
const STRONG = ['hval', 'evtl', 'hcun', 'pmna', 'spsh']
// Every race gets the same mix (Matt: balanced): something that heals, something for the army, mana, a tool and a hero item. Level 3 keeps the first two.
const SHOPS = [
  ['hvlt', 'H', 'Arcane Vault', ['sreg', 'shas', 'rwiz', 'mcri', BOOTS], ['sreg', 'shas', 'rwiz', 'mcri', 'hval'], ['sreg', 'ssan']],
  ['ovln', 'O', 'Voodoo Lounge', ['hslv', 'shas', 'rwiz', 'dust', BOOTS], ['hslv', 'shas', 'rwiz', 'dust', 'evtl'], ['hslv', 'ajen']],
  ['eden', 'E', 'Ancient of Wonders', ['sreg', 'shas', 'rwiz', 'moon', BOOTS], ['sreg', 'spre', 'rwiz', 'dust', 'hcun'], ['sreg', 'spre']],
  ['utom', 'U', 'Tomb of Relics', ['hslv', 'rnec', 'rwiz', 'skul', BOOTS], ['hslv', 'rnec', 'rwiz', 'skul', 'evtl'], ['shea', 'rnec']],
  ['oBsh', 'B', 'Fel Market', ['hslv', 'shas', 'rwiz', 'dust', BOOTS], ['hslv', 'shas', 'rwiz', 'dust', 'hval'], ['hslv', 'lgdh']],
  ['oNsh', 'N', 'Sunken Bazaar', ['sreg', 'shas', 'rwiz', 'dust', BOOTS], ['sreg', 'shas', 'rwiz', 'dust', 'pmna'], ['sreg', 'rhth']],
  ['oMsh', 'M', 'Shiny Things', ['hslv', 'shas', 'rwiz', 'mcri', BOOTS], ['hslv', 'shas', 'rwiz', 'mcri', 'spsh'], ['hslv', 'sbch']],
  ['oDsh', 'D', 'Crystal Vault', ['hslv', 'shas', 'rwiz', 'dust', BOOTS], ['hslv', 'shas', 'rwiz', 'dust', 'spsh'], ['hslv', 'kpin']],
  ['oPsh', 'P', 'Wandering Market', ['sreg', 'shas', 'rwiz', 'gcel', BOOTS], ['sreg', 'shas', 'rwiz', 'dust', 'hcun'], ['sreg', 'lhst']],
  ['oYsh', 'Y', 'Silk Pavilion', ['hslv', 'shas', 'rwiz', 'dust', BOOTS], ['hslv', 'shas', 'rwiz', 'dust', 'hcun'], ['hslv', 'kpin']],
  ['oZsh', 'Z', 'The Fence', ['hslv', 'shas', 'rwiz', 'dust', BOOTS], ['hslv', 'shas', 'rwiz', 'dust', 'evtl'], ['hslv', 'sbch']],
  ['oSsh', 'S', "Fence's Hollow", ['hslv', 'shas', 'rwiz', 'skul', BOOTS], ['hslv', 'shas', 'rwiz', 'dust', 'pmna'], ['hslv', 'spre']],
  ['oQsh', 'Q', 'Loot Cart', ['hslv', 'shas', 'rwiz', 'dust', BOOTS], ['hslv', 'shas', 'rwiz', 'dust', 'evtl'], ['hslv', 'ajen']],
]
const items = { original: {}, custom: {} }
// Gear is [name, hotkey, icon, gold, button, tip, abilities]. An ability is [game ability, its values as type, field, column, value].
const gear = (id, [name, key, icon, gold, [x, y], tip, gives]) => {
  const ids = gives.map(([base, values], n) => {
    const spell = `A${3 + n}${id.slice(2)}`
    abilities.custom[`${spell}:${base}`] = values.map(([type, field, column, value]) => (type === 'string' ? str(field, value) : column ? data(type, field, value, 1, column) : unreal(field, value, 1)))
    return spell
  })
  items.custom[`${id}:ckng`] = [
    str('unam', name), str('utip', `Buy ${name} [|cffffcc00${key}|r]`), str('utub', tip), str('ides', tip), str('uhot', key),
    str('iico', `ReplaceableTextures\\CommandButtons\\${icon}.blp`), str('iabi', ids.join(',')), int('igol', gold), int('ilum', 0),
    int('ubpx', x), int('ubpy', y), int('isto', 1), int('istr', 60), int('isst', 0),
  ]
  return id
}
const damage = (n) => ['AItn', [['int', 'Iatt', 1, n]]]
const WEAPONS = [[25, 150], [50, 400], [100, 900]].map(([n, gold], i) =>
  gear(`I0W${i + 1}`, [`Claws of Attack +${n}`, 'W', 'BTNClawsOfAttack', gold, [2, 0], `+${n} attack damage.`, [damage(n)]]))
const ARMORS = [[8, 150], [16, 400], [30, 900]].map(([n, gold], i) =>
  gear(`I0A${i + 1}`, [`Ring of Protection +${n}`, 'F', 'BTNRingGreen', gold, [3, 0], `+${n} armor.`, [['AId5', [['unreal', 'Idef', 1, n]]]]]))
const attributes = (agi, int_, str_) => ['AIx5', [['int', 'Iagi', 1, agi], ['int', 'Iint', 2, int_], ['int', 'Istr', 3, str_]]]
const FINEST = [
  ['Crown of Kings +25', 'Z', 'BTNHelmutPurple', 1500, [0, 2], '+25 strength, agility and intelligence.', [attributes(25, 25, 25)]],
  ['Belt of Giant Strength +40', 'B', 'BTNBelt', 800, [1, 2], '+40 strength.', [attributes(0, 0, 40)]],
  ['Boots of Agility +40', 'G', 'BTNBoots', 800, [2, 2], '+40 agility.', [attributes(40, 0, 0)]],
  ['Mantle of Intelligence +40', 'I', 'BTNMantleOfIntelligence', 800, [3, 2], '+40 intelligence.', [attributes(0, 40, 0)]],
].map((g, i) => gear(`I0S${i + 1}`, g))
// Common items for the first level, on the buttons that potions and the orb take over later.
const COMMON = [
  ['Gauntlets of Strength +12', 'B', 'BTNGauntletsOfOgrePower', 100, [0, 1], '+12 strength.', [attributes(0, 0, 12)]],
  ['Slippers of Agility +12', 'G', 'BTNSlippersOfAgility', 100, [1, 1], '+12 agility.', [attributes(12, 0, 0)]],
  ['Mantle of Intelligence +12', 'I', 'BTNMantleOfIntelligence', 100, [2, 1], '+12 intelligence.', [attributes(0, 12, 0)]],
].map((g, i) => gear(`I0G${i + 1}`, g)).concat('rlif') // and a Ring of Regeneration (Matt)
// More than the game allows, so every hero moves at its limit (Matt). That limit is MaxUnitSpeed, 400 by default.
gear(BOOTS, ['Boots of Speed', 'V', 'BTNBootsOfSpeed', 1000, [3, 2], 'The hero moves at the highest speed in the game.', [['AIms', [['int', 'Imvb', 1, 522]]]]])
// One orb per race with an effect of its own: 40 damage at shop level 2, and 80 with a stronger effect at level 3.
const orbs = (best) => {
const hit = best ? 80 : 40
// Damage that also turns on the attack a melee hero has against air, as the game's own orbs do (Iob5). The missile is what he throws.
const reach = (missile) => ['AIlb', [['int', 'Idic', 1, hit], ['int', 'Iob5', 5, 2], ['string', 'amat', 0, `Abilities\\Weapons\\${missile}.mdl`], ['string', 'atat', 0, ''], ['string', 'asat', 0, '']]]
const fire = (type, field, more = []) => [[type, field, 1, hit], ...more]
return {
  H: ['Orb of Fire', 'BTNOrbOfFire', 'Attacks also burn enemies next to the target.', [['AIfb', fire('unreal', 'Idam')]]],
  O: ['Orb of Lightning', 'BTNOrbOfLightning', 'Attacks have a chance to purge the target, which slows it and removes magic.', [['AIll', fire('unreal', 'Idam')]]],
  E: ['Orb of Venom', 'BTNOrbOfVenom', 'Attacks poison the target for 8 seconds.', [['AIpb', fire('int', 'Idic')], ['Apo2', []]]],
  U: ['Orb of Corruption', 'BTNOrbOfCorruption', 'Attacks lower the armor of the target by ' + (best ? 30 : 15) + '.', [['AIcb', fire('int', 'Idic', [['int', 'Iarp', 2, best ? 30 : 15]])]]],
  B: ['Orb of Blood', 'BTNOrbOfDarkness', 'Attacks heal the hero for ' + (best ? 60 : 40) + '% of their damage.', [reach('NecromancerMissile\\NecromancerMissile'), ['AIva', [['unreal', 'Ivam', 1, best ? 0.6 : 0.4]]]]],
  N: ['Orb of Frost', 'BTNOrbOfFrost', 'Attacks chill the target, which slows its movement and attacks.', [['AIob', fire('unreal', 'Idam')]]],
  M: ['Orb of the Tides', 'BTNOrbofSlowness', 'Attacks have a chance to slow the target.', [['AIsb', fire('unreal', 'Idam')]]],
  D: ['Orb of Crystal', 'BTNOrbOfDeathOff', 'Attacks have a 15% chance to stun the target for 1 second and deal ' + (best ? 200 : 100) + ' more damage.',
    [reach('SpiritOfVengeanceMissile\\SpiritOfVengeanceMissile'), ['AIbx', [['unreal', 'Hbh1', 1, 15], ['unreal', 'Hbh3', 3, best ? 200 : 100], ['unreal', 'adur', 0, 1], ['unreal', 'ahdu', 0, 1]]]]],
  P: ['Orb of the Tiger', 'BTNOrbOfDeathOn', 'Attacks have a 20% chance to deal ' + (best ? 'four times the' : 'triple') + ' damage.', [reach('DruidoftheTalonMissile\\DruidoftheTalonMissile'), ['AIcs', [['unreal', 'Ocr1', 1, 20], ['unreal', 'Ocr2', 2, best ? 4 : 3]]]]],
  Y: ['Orb of the Sunwell', 'BTNManaStone', 'Attacks burn ' + (best ? 80 : 40) + ' mana of the target and deal that much more damage.', [reach('BloodElfSpellThiefMISSILE\\BloodElfSpellThiefMISSILE'), ['Afbk', [['unreal', 'fbk1', 1, best ? 80 : 40], ['unreal', 'fbk2', 2, 1], ['unreal', 'fbk3', 3, best ? 80 : 40], ['unreal', 'fbk4', 4, 1]]]]],
  Z: ['Orb of the Highwayman', 'BTNOrbOfDarkness', 'Attacks have a 15% chance to knock the target out for 1 second and deal ' + (best ? 200 : 100) + ' more damage.',
    [reach('Arrow\\ArrowMissile'), ['AIbx', [['unreal', 'Hbh1', 1, 15], ['unreal', 'Hbh3', 3, best ? 200 : 100], ['unreal', 'adur', 0, 1], ['unreal', 'ahdu', 0, 1]]]]],
  S: ['Orb of Nightmares', 'BTNOrbOfCorruption', 'Attacks have a 25% chance to deal ' + (best ? 'triple' : 'double') + ' damage.', [reach('AvengerMissile\\AvengerMissile'), ['AIcs', [['unreal', 'Ocr1', 1, 25], ['unreal', 'Ocr2', 2, best ? 3 : 2]]]]],
  Q: ['Orb of the Hunt', 'BTNOrbOfSlowness', 'Attacks come ' + (best ? 40 : 25) + '% faster.', [reach('HunterMissile\\HunterMissile'), ['AIsx', [['unreal', 'Isx1', 1, best ? 0.4 : 0.25]]]]],
}
}
const orbId = (code, level) => `I0${level === 3 ? 'Q' : 'O'}${code}`
for (const level of [2, 3]) for (const [code, [name, icon, effect, gives]] of Object.entries(orbs(level === 3))) {
  gear(orbId(code, level), [level === 3 ? `${name} 2` : name, 'O', icon, level === 3 ? 1200 : 600, [3, 1], `+${level === 3 ? 80 : 40} attack damage. ${effect} Melee heroes can attack flying units.`, gives])
}
const shopId = (code, level) => `hV${code}${level}`
const place = (id, x, y, more = []) => { items.original[id] = [int('ubpx', x), int('ubpy', y), str('ureq', ''), ...more] }
for (const [id, [x, y]] of Object.entries({ ...POTIONS, ...EXTRAS })) place(id, x, y)
for (const id of STRONG) place(id, 3, 2, [int('igol', 500)])
// The game's own items are made for heroes of level 10, and ours go past 50 (Matt: useless), so these are much stronger.
// Items that are worn get copies of their abilities, because heroes learn some of the originals.
const WORN = {
  hval: ['+20 strength and agility.', attributes(20, 0, 20)], hcun: ['+20 agility and intelligence.', attributes(20, 20, 0)],
  evtl: ['The hero dodges 30% of all attacks.', ['AIev', [['unreal', 'Eev1', 1, 0.3]]]],
  pmna: ['+1500 mana.', ['AIbm', [['int', 'Iman', 1, 1500]]]],
  spsh: ['Blocks a harmful spell every 12 seconds.', ['ANss', [['unreal', 'acdn', 0, 12]]]],
  rwiz: ['The hero gets mana back 200% faster.', ['AIrm', [['unreal', 'Imrp', 1, 2]]]],
  rlif: ['The hero heals 20 health every second.', ['Arel', [['int', 'Ihpr', 1, 20]]]],
  ajen: ['Nearby friends move 25% faster and attack 30% faster.', ['AIae', [['unreal', 'Oae1', 1, 0.25], ['unreal', 'Oae2', 2, 0.3]]]],
  rhth: ['+2000 health.', ['AIl2', [['int', 'Ilif', 1, 2000]]]],
  kpin: ['Nearby friends get back 5 more mana every second.', ['AIba', [['unreal', 'Hab1', 1, 5]]]],
  lgdh: ['Nearby friends move 25% faster and heal 10 health every second.', ['AIau', [['unreal', 'Uau1', 1, 0.25], ['unreal', 'Uau2', 2, 10]]]],
  sbch: ['Melee attacks of nearby friends heal them for 40% of the damage.', ['AIav', [['unreal', 'Uav1', 1, 0.4]]]],
  lhst: ['Nearby friends have 12 more armor.', ['AIad', [['unreal', 'Had1', 1, 12]]]],
}
Object.entries(WORN).forEach(([id, [tip, [base, values]]], i) => {
  const spell = `AW${String(i).padStart(2, '0')}`
  abilities.custom[`${spell}:${base}`] = values.map(([type, field, column, value]) => (column ? data(type, field, value, 1, column) : unreal(field, value, 1)))
  items.original[id].push(str('iabi', spell), str('utub', tip), str('ides', tip))
})
// Taverns along the lanes (Matt) sell what an army needs on the way. Their stock is there from the start and comes back quickly.
// Healing and mana items, which the taverns sell too.
const USED = {
  AIrl: ['hslv', 'Heals a friend for 2500 health over 45 seconds. An attack on the target ends it.', 'unreal', 'irl1', 2500],
  AIsl: ['sreg', 'Heals friends around the hero for 1500 health over 45 seconds. An attack on a target ends it for that one.', 'unreal', 'irl1', 1500],
  AIha: ['shea', 'Heals friends around the hero for 1000 health at once.', 'int', 'Ihpg', 1000],
  AIh1: ['phea', 'Heals the hero for 1500 health.', 'int', 'Ihpg', 1500],
  AIh2: ['pghe', 'Heals the hero for 3000 health.', 'int', 'Ihpg', 3000],
  AIm1: ['pman', 'Gives the hero 1000 mana.', 'int', 'Impg', 1000],
}
const TAVERN = ['shea', 'shas', 'spro', 'phea', 'pman', 'stwp', 'pghe', 'pnvl']
place('spro', 2, 0)
place('pghe', 0, 2, [str('uhot', 'G'), str('utip', 'Buy Potion of Greater Healing [|cffffcc00G|r]')])
place('pnvl', 1, 2)
for (const id of TAVERN) items.original[id].push(int('isst', 0), int('isto', 3), int('istr', 30))
for (const [spell, [id, tip, type, field, value]] of Object.entries(USED)) {
  if (abilities.original[spell]) throw new Error(spell + ' is changed twice')
  abilities.original[spell] = [data(type, field, value, 1, 1)]
  items.original[id].push(str('utub', tip), str('ides', tip))
}
units.custom['n0TV:ngme'] = [
  str('unam', 'Roadside Tavern'), str('umdl', require('./dive-bar').FILE), real('usca', 1), str('umki', ''), str('useu', ''), str('usei', TAVERN.join(',')),
]
// Their own hotkeys are taken by other items here.
for (const [id, name, key] of [['rwiz', 'Sobi Mask', 'Q'], ['rlif', 'Ring of Regeneration', 'L']]) items.original[id].push(str('uhot', key), str('utip', `Buy ${name} [|cffffcc00${key}|r]`))
// These grow with the shop as well (Matt), at the same price: copies of the item and its ability for each higher level.
// Copies start from the game's own item, so they get our changes to it again.
const amount = (type, field) => (value) => [data(type, field, value, 1, 1)]
const GROWING = {
  hslv: ['hs', 'Healing Salve', 'H', 'AIrl', { 2: 5000, 3: 10000 }, amount('unreal', 'irl1'), (n) => `Heals a friend for ${n} health over 45 seconds. An attack on the target ends it.`],
  sreg: ['sr', 'Scroll of Regeneration', 'R', 'AIsl', { 2: 3000, 3: 6000 }, amount('unreal', 'irl1'), (n) => `Heals friends around the hero for ${n} health over 45 seconds. An attack on a target ends it for that one.`],
  shea: ['sh', 'Scroll of Healing', 'H', 'AIha', { 3: 4000 }, amount('int', 'Ihpg'), (n) => `Heals friends around the hero for ${n} health at once.`],
  shas: ['ss', 'Scroll of Speed', 'S', 'AIsa', { 2: 20 }, (n) => [unreal('adur', n, 1), unreal('ahdu', n, 1)], (n) => `The hero and nearby friends move at top speed for ${n} seconds.`],
  phea: ['ph', 'Potion of Healing', 'P', 'AIh1', { 3: 3000 }, amount('int', 'Ihpg'), (n) => `Heals the hero for ${n} health.`],
  pman: ['pm', 'Potion of Mana', 'M', 'AIm1', { 3: 2000 }, amount('int', 'Impg'), (n) => `Gives the hero ${n} mana.`],
  rnec: ['rn', 'Rod of Necromancy', 'R', 'AIrd', { 2: 4, 3: 6 }, amount('int', 'Rai1'), (n) => `Raises ${n} skeleton warriors from a corpse.`],
  rwiz: ['rw', 'Sobi Mask', 'Q', 'AIrm', { 2: 4 }, amount('unreal', 'Imrp'), (n) => `The hero gets mana back ${n * 100}% faster.`],
}
const grown = (id, level) => (GROWING[id]?.[4][level] ? `I${level}${GROWING[id][0]}` : id)
for (const [id, [code, name, key, spell, values, change, tip]] of Object.entries(GROWING)) for (const [level, value] of Object.entries(values)) {
  const copy = `A${level}${code}`
  if (Object.keys(abilities.custom).some((k) => k.startsWith(copy + ':'))) throw new Error(copy + ' is taken')
  abilities.custom[`${copy}:${spell}`] = change(value)
  const changed = ['iabi', 'unam', 'utip', 'uhot', 'utub', 'ides', 'isst', 'isto', 'istr']
  items.custom[`${grown(id, level)}:${id}`] = [...items.original[id].filter((m) => !changed.includes(m.id)),
    ...label('Buy', `${name} ${level}`, key, tip(value)), str('ides', tip(value)), str('iabi', copy), int('isst', 0), int('isto', 3), int('istr', 30)]
}
const itemMods = (id) => items.original[id] || items.custom[Object.keys(items.custom).find((k) => k.startsWith(id + ':'))]
for (const [id, code, name, ...extrasByLevel] of SHOPS) {
  const own = Object.keys(units.custom).find((key) => key.split(':')[0] === id)
  const base = own ? own.split(':')[1] : id
  const shop = own ? units.custom[own] : (units.original[id] ||= [])
  const scale = shop.filter((m) => m.id === 'usca').pop()?.value ?? 1
  const looks = [...shop]
  const stock = extrasByLevel.map((extras, i) => [...extras, WEAPONS[i], ARMORS[i], ...(i ? [...Object.keys(POTIONS), orbId(code, i + 1)] : COMMON), ...(i === 2 ? FINEST : [])].map((item) => grown(item, i + 1)))
  // Levels 1 and 2 keep one button for the upgrade.
  stock.forEach((sold, i) => {
    const spots = sold.map((item) => {
      const mods = itemMods(item)
      return ['ubpx', 'ubpy'].map((field) => mods.find((m) => m.id === field).value).join()
    })
    if (i < 2) spots.push('2,2')
    if (spots.length !== 12 || new Set(spots).size !== 12) throw new Error(`${name} ${i + 1} does not fill its 12 buttons: ${spots.join(' ')}`)
  })
  const level = (n) => [str('umki', stock[n - 1].join(',')), str('uupt', n < 3 ? shopId(code, n + 1) : '')]
  shop.push(...level(1), str('udep', [2, 3].map((n) => shopId(code, n)).join(',')))
  for (const n of [2, 3]) units.custom[`${shopId(code, n)}:${base}`] = [
    ...looks, ...label('Upgrade to', `${name} ${n}`, 'U', n === 2 ? 'Stronger items, potions and an orb.' : 'The strongest items, a better orb, a crown and three attribute items.'),
    ...button(2, 2), str('ureq', `TWN${n}`), real('usca', Math.round(scale * (1 + 0.08 * (n - 1)) * 100) / 100), ...level(n), str('udep', n === 2 ? shopId(code, 3) : ''),
    int('ugol', n === 2 ? 230 : 480), int('ulum', n === 2 ? 80 : 230),
  ]
}
// Every building a player can build or upgrade to is done in 2 seconds.
const BUILDINGS = [
  'htow', 'hkee', 'hcas', 'hhou', 'hbar', 'hbla', 'halt', 'harm', 'hars', 'hlum', 'hgra', 'hvlt', 'hwtw', 'hgtw', 'hctw', 'hatw',
  'ogre', 'ostr', 'ofrt', 'otrb', 'obar', 'ofor', 'oalt', 'obea', 'osld', 'otto', 'owtw', 'ovln',
  'etol', 'etoa', 'etoe', 'emow', 'edos', 'eaom', 'eate', 'eaow', 'eaoe', 'edob', 'etrp', 'eden', 'egol',
  'unpl', 'unp1', 'unp2', 'uzig', 'uzg1', 'uzg2', 'usep', 'ugrv', 'uaod', 'utod', 'uslh', 'ubon', 'usap', 'ugol', 'utom',
]
// Every hero has an aura (Matt). Heroes without one get a copy that nobody learns: it is there from the start and
// the script raises it a rank at hero levels 10, 20, 30, 40 and 50 (Matt). Auras a hero learns level as usual.
// The copy sits at a free spot, because the original's button could cover another spell.
const AURA_RANKS = 6
const AURAS = {
  AHad: ['A1AD', 'Devotion Aura', 'Hmkg,O0PL,O0BK,O0AL,O0LX,O0JC,O0KK,O0DX,O0PB,O0NC,O0TH,O0TP,Npbm,Ntin,O0YW,O0ZC'], AHab: ['A1AB', 'Brilliance Aura', 'Hblm,Ofar,Ulic,O0JG,O0TR,O0KG,O0DJ,O0BW,O0MS,O0NO,O0PM,O0TD,Nfir,O0QS,O0SS,O0SW,O0YM,O0ZW'],
  AOae: ['A1AE', 'Endurance Aura', 'Obla,O0NP,O0MH,O0BF,O0JB,O0CY,O0SR,O0WR,O0DE,O0MC,O0TO,O0TM,Nbst,O0QC,O0SK,O0TZ'], AUau: ['A1AU', 'Unholy Aura', 'Oshd,O0TC,O0MN,O0TU,Nbrn,O0TQ'], AUav: ['A1AV', 'Vampiric Aura', 'Edem,O0PP,O0FW,O0TB,O0TN,Nplh,O0SH,O0TS'],
  AEar: ['A1AR', 'Trueshot Aura', 'Ewar,O0BB,O0BM,O0NS,O0TE,Nngs,O0YF,O0TY,O0ZP'], AEah: ['A1AH', 'Thorns Aura', 'Ucrl,O0VW,O0PE,O0DF,Nalc,O0QB'],
}
const BODY_ABILITIES = { Hblm: 'AInv,Asph', Edem: 'AInv,Ault', Ewar: 'Ashm,AInv,Ault' } // the game's own, where it is more than the inventory
for (const [aura, [copy, name, heroes]] of Object.entries(AURAS)) {
  // Every rank is worth two levels of the learned aura, so all ranks add the same and the last one equals level 11.
  const learned = (id, n) => spells[aura].find((m) => m.id === id && m.level === 2 * n - 1)?.value
  abilities.custom[`${copy}:${aura}`] = [
    ...spells[aura].filter((m) => m.level <= AURA_RANKS && !['alev', 'alsk', 'atp1', 'aub1', 'arut'].includes(m.id)).map((m) => ({ ...m, value: (m.level && learned(m.id, m.level)) ?? m.value })),
    int('aher', 0), int('alev', AURA_RANKS), int('abpx', 1), int('abpy', 1),
    ...levels(AURA_RANKS, (n) => [str('atp1', `${name} - [|cffffcc00Rank ${n}|r]`, n),
      str('aub1', `${learned('aub1', n)} ${n < AURA_RANKS ? `Grows by itself at hero level ${n * 10}` : 'Fully grown'}.`, n)]).flat(),
  ]
  for (const id of heroes.split(',')) {
    const own = Object.keys(units.custom).find((key) => key.startsWith(id + ':'))
    const mods = own ? units.custom[own] : (units.original[id] ||= [])
    if (mods.some((m) => m.id === 'uabi')) throw new Error(id + ' has a list of abilities already')
    mods.push(str('uabi', `${BODY_ABILITIES[id] || 'AInv'},${copy}`))
    if (own) {
      const titan = titans.TITANS.find((t) => id === titans.titanId(t)) // its text is on the stand-ins the altar sells
      const shown = titan ? titans.sales(titan).map((sale) => units.custom[`${sale}:hfoo`]) : [mods]
      for (const list of shown) list.find((m) => m.id === 'utub').value += ` Has ${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name} that grows by itself up to level 50.`
    }
    // The Demon Hunter's demon form is a unit of its own.
    if (id === 'Ntin') units.original.Nrob = [str('uabi', `AInv,ANde,${copy}`), ...units.original.Ntin.filter((m) => /^u(str|agi|int|stp|agp|inp|hpm)$/.test(m.id))]
    if (id === 'Edem') units.original.Edmm = [str('uabi', `${BODY_ABILITIES.Edem},${copy}`)]
  }
}
// Geddy Lee's aura (Matt): half the health of an Unholy Aura and half the mana of a Brilliance Aura, no speed. The game has
// no such aura, so it is two: one shows and tells about both, the other is hidden. Own buffs, so it adds up with other auras.
const RADIO = 'The Spirit of Radio'
{
  const half = (aura, id, n) => Math.round(spells[aura].find((m) => m.id === id && m.level === 2 * n - 1).value * 5000) / 10000
  const part = (aura, buff, id, column, extra) => [
    ...spells[aura].filter((m) => m.level <= AURA_RANKS && !['alev', 'alsk', 'atp1', 'aub1', 'arut', 'abuf', 'Uau1', id].includes(m.id)),
    int('aher', 0), int('alev', AURA_RANKS), str('anam', RADIO), ...extra,
    ...levels(AURA_RANKS, (n) => [str('abuf', buff, n), data('unreal', id, half(aura, id, n), n, column), ...(aura === 'AUau' ? [data('unreal', 'Uau1', 0, n, 1)] : []),
      str('atp1', `${RADIO} - [|cffffcc00Rank ${n}|r]`, n),
      str('aub1', `Friends nearby regain ${half('AUau', 'Uau2', n).toFixed(2)} more health and ${half('AHab', 'Hab1', n).toFixed(2)} more mana a second. Adds up with other auras. ${n < AURA_RANKS ? `Grows by itself at hero level ${n * 10}` : 'Fully grown'}.`, n)]).flat(),
  ]
  abilities.custom['A1AS:AHab'] = part('AHab', 'B0SM', 'Hab1', 1, [int('abpx', 1), int('abpy', 1)])
  abilities.custom['A1AT:AUau'] = part('AUau', 'B0SH', 'Uau2', 2, [int('abpx', 0), int('abpy', -11)])
  const geddy = units.custom[Object.keys(units.custom).find((key) => key.startsWith('O0GL:'))]
  geddy.push(str('uabi', 'AInv,A1AS,A1AT'))
  geddy.find((m) => m.id === 'utub').value += ` Has an aura, ${RADIO}, that restores health and mana and grows by itself up to level 50.`
}
// James Bond's aura (Matt): half attack speed, half attack range. The speed is half of an Endurance Aura, without the
// movement. No aura of the game lengthens attacks, but research does, so the script gives his player BOND_RANGE
// research at the same ranks. It reaches all of the player's ranged units, not only those nearby.
const SIGHTS = 'For Your Eyes Only', BOND_RANGE = 'R007', RANGE_STEP = 25
{
  const speed = (n) => Math.round(spells.AOae.find((m) => m.id === 'Oae2' && m.level === 2 * n - 1).value * 5000) / 10000
  abilities.custom['A1AX:AOae'] = [
    ...spells.AOae.filter((m) => m.level <= AURA_RANKS && !['alev', 'alsk', 'atp1', 'aub1', 'arut', 'abuf', 'Oae1', 'Oae2'].includes(m.id)),
    int('aher', 0), int('alev', AURA_RANKS), str('anam', SIGHTS), int('abpx', 1), int('abpy', 1), str('aart', 'ReplaceableTextures\\PassiveButtons\\PASBTNTrueShot.blp'),
    ...levels(AURA_RANKS, (n) => [str('abuf', 'B0SB', n), data('unreal', 'Oae1', 0, n, 1), data('unreal', 'Oae2', speed(n), n, 2), str('atp1', `${SIGHTS} - [|cffffcc00Rank ${n}|r]`, n),
      str('aub1', `Friends nearby attack ${(speed(n) * 100).toFixed(1)}% faster. All your ranged units and he himself reach ${RANGE_STEP * n} further, wherever they are. ${n < AURA_RANKS ? `Grows by itself at hero level ${n * 10}` : 'Fully grown'}.`, n)]).flat(),
  ]
  upgrades.custom[`${BOND_RANGE}:Rhlh`] = [int('glvl', AURA_RANKS), str('gef1', 'ratr'), unreal('gba1', RANGE_STEP), unreal('gmo1', RANGE_STEP), str('gef2', ''),
    ...levels(AURA_RANKS, (n) => [str('gnam', SIGHTS, n), str('greq', '', n)]).flat()]
  const bond = units.custom[Object.keys(units.custom).find((key) => key.startsWith('O007:'))]
  bond.push(str('uabi', 'AInv,A1AX'), str('upgr', BOND_RANGE))
  bond.find((m) => m.id === 'utub').value += ` Has an aura, ${SIGHTS}, for attack speed and attack range, that grows by itself up to level 50.`
}

// Every town hall has a Devotion Aura: 3 armor for the units around it, and 2 more per tier (Matt).
// It has its own buff, so it adds up with the auras of heroes. A button row of -11 hides an icon, because
// the hall has no free buttons.
const HALL_AURA_RANGE = 1000, HALL_ARMOR = [3, 5, 7]
const HALLS = [ // with the normal game's abilities, for halls that do not have a list of their own here
  [['htow', 'hkee', 'hcas'], ['Abdl,Argl', 'Abdl,Amic,Argl', 'Abdl,Amic,Argl']],
  ...[Object.keys(ORC_HALLS), BLOOD_HALLS].map((ids) => [ids, Array(3).fill('Abdl,Aspi,Argl')]),
  [['unpl', 'unp1', 'unp2']], [['etol', 'etoa', 'etoe']], ...races.RACES.map((r) => [races.hallIds(r)]),
]
const buffs = { original: {}, custom: {
  'B0HD:BHad': [str('ftip', 'Town Hall Devotion Aura'), str('fube', 'Near a town hall: 3, 5 or 7 more armor, by the tier of the hall.')],
  'B0SB:BOae': [str('ftip', SIGHTS), str('fube', 'Attacks faster.')],
  'B0SM:BHab': [str('ftip', RADIO), str('fube', 'Mana comes back faster.')], 'B0SH:BUau': [str('ftip', RADIO), str('fube', 'Health comes back faster.')],
} }
const hidden = [int('abpx', 0), int('abpy', -11)]
HALL_ARMOR.forEach((armor, n) => {
  abilities.custom[`A0H${n + 1}:ACav`] = [...hidden, str('anam', `Town Hall Devotion Aura ${n + 1}`), unreal('aare', HALL_AURA_RANGE, 1), str('abuf', 'B0HD', 1), data('unreal', 'Had1', armor, 1, 1)]
})
// The switch at every town hall that hands a player's heroes to the army or takes them back (Chubes). Two spells on one
// button: the script shows each player the one that changes something, see 29-free-heroes.lua.
for (const [id, name, icon, order, tip] of [
  ['A0HO', 'Let Heroes Fight on Their Own', 'BTNGnollCommandAura', 'channel', 'Your heroes march and die with your army. They cast and learn spells by themselves and ignore your orders. Those in your base leave with the next round, or fight whoever attacks it.'],
  ['A0HC', 'Take Control of Heroes', 'BTNScepterOfMastery', 'charm', 'Your heroes fight on their own now. This makes them obey you again at once.'],
]) abilities.custom[`${id}:ANcl`] = [
  str('anam', name), str('ahky', 'H'), int('aher', 0), int('alev', 1), int('arlv', 0), int('abpx', 1), int('abpy', 2),
  str('aart', `ReplaceableTextures\\CommandButtons\\${icon}.blp`), str('atp1', `${name} [|cffffcc00H|r]`, 1), str('aub1', tip, 1),
  data('unreal', 'Ncl1', 0, 1, 1), data('int', 'Ncl2', 0, 1, 2), data('int', 'Ncl3', 1, 1, 3),
  data('unreal', 'Ncl4', 0, 1, 4), data('int', 'Ncl5', 0, 1, 5), data('string', 'Ncl6', order, 1, 6),
]
for (const [ids, normal] of HALLS) {
  ids.forEach((id, n) => {
    const own = Object.keys(units.custom).find((k) => k.startsWith(id + ':'))
    const mods = own ? units.custom[own] : units.original[id]
    const has = mods.find((m) => m.id === 'uabi')
    if (!has && !normal) throw new Error(id + ' has no list of abilities')
    // A new list for each hall, because the tiers share their fields.
    const list = [...mods.filter((m) => m !== has), str('uabi', `${has ? has.value : normal[n]},A0H${n + 1},A0HO,A0HC`)]
    if (own) units.custom[own] = list
    else units.original[id] = list
  })
}

// Every hero is 10% stronger than in the normal game (Chubes): attributes, what they gain per level, and
// starting health. Attributes drive health, mana, damage, armor and attack speed.
const HERO_POWER = 1.1
const { STATS } = require('./kits') // the custom heroes' own attributes
const HERO_STATS = require('./hero-stats.json') // from scripts/hero-stats.py
for (const id of [...HEROES, ...CUSTOM_HEROES]) {
  const own = Object.keys(units.custom).find((key) => key.startsWith(id + ':'))
  const mods = own ? units.custom[own] : (units.original[id] ||= []), stats = { ...HERO_STATS[own ? own.split(':')[1] : id] }
  if (own) ['ustr', 'uagi', 'uint', 'ustp', 'uagp', 'uinp'].forEach((name, i) => { stats[name] = STATS[id][i] })
  for (const [name, value] of Object.entries(stats)) {
    if (!value) continue
    if (mods.some((m) => m.id === name)) throw new Error(id + ' already sets ' + name)
    mods.push(name.endsWith('p') ? unreal(name, Math.round(value * HERO_POWER * 100) / 100) : int(name, Math.round(value * HERO_POWER)))
  }
}

// Heroes grow 5% slower (Chubes): every hero, titan and rock legend gains 5% less of each attribute per level.
const HERO_GROWTH = 0.95
for (const table of [units.original, units.custom]) for (const [key, mods] of Object.entries(table)) {
  if (key.startsWith('U00K:')) continue // the enemy king
  for (const m of mods) if (['ustp', 'uagp', 'uinp'].includes(m.id)) m.value = Math.round(m.value * HERO_GROWTH * 100) / 100
}

// Hero spells leave trees alone (Matt): Flame Strike and Earthquake, at every level, and every copy of them.
// Force of Nature has to use up trees. The script stands those up again.
const TREE_KILLERS = { AHfs: 30, AOeq: 10 }
const TREELESS = { AHfs: 'ground,enemy,neutral,friend,structure,self,debris', AOeq: 'ground,structure,debris' }
for (const table of [abilities.original, abilities.custom]) for (const key of Object.keys(table)) {
  const base = key.split(':').pop()
  if (TREE_KILLERS[base]) table[key] = [...table[key].filter((m) => m.id !== 'atar'), ...levels(TREE_KILLERS[base], (n) => str('atar', TREELESS[base], n))]
}

const quick = (mods) => [...mods.filter((m) => m.id !== 'ubld'), int('ubld', 2)]
for (const id of BUILDINGS) units.original[id] = quick(units.original[id] || [])
for (const id of Object.keys(units.custom)) if (BUILDINGS.includes(id.split(':')[1])) units.custom[id] = quick(units.custom[id])

// Research takes 2 seconds at every level too (Chubes), the game's own upgrades included.
const RESEARCHES = (
  'Recb Redc Redt Reeb Reec Rehs Reht Reib Rema Remg Remk Renb Repb Repm Rerh Rers Resc Resi ' +
  'Resm Resw Reuv Rews Rgfo Rguv Rhac Rhan Rhar Rhcd Rhde Rhfc Rhfl Rhfs Rhgb Rhhb Rhla Rhlh ' +
  'Rhme Rhpm Rhpt Rhra Rhri Rhrt Rhse Rhss Rhst Rnam Rnat Rnen Rnsb Rnsi Rnsw Roar Robf Robk ' +
  'Robs Roen Rolf Rome Ropg Ropm Rora Rorb Rosp Rost Rotr Rovs Rowd Rows Rowt Ruac Ruar Ruba ' +
  'Rubu Rucr Ruex Rufb Rugf Rume Rune Rupc Rupm Rura Rusf Rusl Rusm Rusp Ruwb Rwdm '
).trim().split(' ')
const fast = (mods) => [...mods.filter((m) => !['gtib', 'gtim'].includes(m.id)), int('gtib', 2), int('gtim', 0)]
for (const id of new Set([...RESEARCHES, ...Object.keys(upgrades.original)])) upgrades.original[id] = fast(upgrades.original[id] || [])
for (const key of Object.keys(upgrades.custom)) upgrades.custom[key] = fast(upgrades.custom[key])

// Matt's price rule: placing a building or training a unit costs gold only. Half of the lumber price moves
// into the gold price. Upgrading a building still costs its usual gold and lumber, and so does research.
// Units train in 2 seconds.
const STOCK = require('./stock-costs.json') // the game's own [gold, lumber], from scripts/stock-costs.py
const TIER_CHAINS = [['htow', 'hkee', 'hcas'], ['ogre', 'ostr', 'ofrt'], ['etol', 'etoa', 'etoe'], ['unpl', 'unp1', 'unp2']]
const isBuilding = (id) => BUILDINGS.includes(id)
for (const id of Object.keys(STOCK)) units.original[id] ||= []
const objects = [units.original, units.custom].flatMap((table) => Object.keys(table).map((key) => {
  const [id, base = id] = key.split(':')
  return { table, key, id, base, building: isBuilding(base) }
}))
const field = (o, name) => o.table[o.key].filter((m) => m.id === name).pop()?.value
const listed = (name) => objects.flatMap((o) => (field(o, name) || '').split(',').filter(Boolean).map((to) => [to, o.id]))
const upgradedFrom = Object.fromEntries([...listed('uupt'), ...TIER_CHAINS.flatMap(([a, b, c]) => [[b, a], [c, b]])])
const trainable = new Set([...listed('utra').map(([to]) => to), ...Object.keys(STOCK).filter((id) => !isBuilding(id))])
const rootOf = (id) => (upgradedFrom[id] ? rootOf(upgradedFrom[id]) : id)
const oldPrice = Object.fromEntries(objects.map((o) => [o.id, ['ugol', 'ulum'].map((name, i) => field(o, name) ?? STOCK[o.base]?.[i])]))
for (const o of objects) {
  if (!(o.building || trainable.has(o.id))) continue
  const [gold, lumber] = oldPrice[o.id], paid = oldPrice[rootOf(o.id)][1] // lumber the first building used to cost
  if (![gold, lumber, paid].every(Number.isFinite)) throw new Error('no price for ' + o.id)
  o.table[o.key] = [...o.table[o.key].filter((m) => !['ugol', 'ulum', ...(o.building ? [] : ['ubld'])].includes(m.id)),
    int('ugol', gold + Math.ceil(paid / 10) * 5), int('ulum', o.building ? Math.max(0, lumber - paid) : 0), ...(o.building ? [] : [int('ubld', 2)])]
}

// Defenses: a second build menu (Chubes, Matt), with no second worker to train. A unit has one build list, so each
// worker has a twin that differs only in that list. The button (T) is a copy of Channel that does nothing. The script
// then replaces the worker with a new unit of the twin's type, and opens the build menu.
// From there on these are normal buildings: the game shows the preview, takes the price and has the worker build.
const menuButton = (name, tip, icon, order) => [
  str('anam', name), str('ahky', 'T'), int('aher', 0), int('alev', 1), int('arlv', 0), int('abpx', 2), int('abpy', 2), str('aart', icon),
  str('acat', ''), str('aeat', ''), str('atat', ''), str('aani', ''), str('atp1', `${name} [|cffffcc00T|r]`, 1), str('aub1', tip, 1),
  unreal('acdn', 0, 1), int('amcs', 0, 1), data('unreal', 'Ncl1', 0, 1, 1), data('int', 'Ncl2', 0, 1, 2), data('int', 'Ncl3', 1, 1, 3),
  data('unreal', 'Ncl4', 0, 1, 4), data('int', 'Ncl5', 0, 1, 5), data('string', 'Ncl6', order, 1, 6),
]
abilities.custom['A0CR:Absk'] = chemicalRage
abilities.custom['A0DW:ANcl'] = menuButton('Build Defenses', 'Opens the menu of towers, walls and gates.', iconOf('HH1'), 'flamestrike')
abilities.custom['A0DB:ANcl'] = menuButton('Town Buildings', "Goes back to your race's own buildings.", 'ReplaceableTextures\\CommandButtons\\BTNBasicStruct.blp', 'blizzard')
const menus = towers.TOWERS.map((r) => {
  const o = objects.find((other) => other.id === r.worker), mods = o.table[o.key], twin = `w${r.code}00`
  const list = [towers.baseId(r), ...'HVSGT'.split('').map((shape) => `h${r.code}${shape}1`)]
  const able = mods.find((m) => m.id === 'uabi')
  units.custom[`${twin}:${o.key.split(':')[1] || r.worker}`] = [
    ...mods.filter((m) => !['uabi', 'ubui'].includes(m.id)),
    str('uabi', [...able.value.split(',').filter((id) => id !== 'Amil'), 'A0DB'].join(',')), str('ubui', list.join(',')), // Call to Arms only knows the Peasant
  ]
  able.value += ',A0DW'
  return `${r.worker} = "${twin}", ${twin} = "${r.worker}"`
})

// Blink for every hero a player controls and every worker (Chubes): from the start, free, nothing to learn. Titans march
// by themselves. The Warden keeps her own learned Blink, because two spells with the order "blink" on one unit clash.
// The button is above the third spell. The Priestess of the Moon has Shadowmeld there, so hers is one place to the left.
const BLINK = { range: 1000, cooldown: 10 }
for (const [id, x] of [['A0BK', 2], ['A0BL', 1]]) abilities.custom[`${id}:ANbl`] = [
  str('anam', 'Blink'), str('ahky', 'K'), int('aher', 0), int('alev', 1), int('arlv', 0), int('achd', 0), int('abpx', x), int('abpy', 1),
  str('aart', art('Blink')), str('atp1', 'Blink [|cffffcc00K|r]', 1),
  str('aub1', `Teleports up to ${BLINK.range} away, also over walls. Costs no mana. ${BLINK.cooldown} seconds cooldown.`, 1),
  unreal('acdn', BLINK.cooldown, 1), int('amcs', 0, 1), data('unreal', 'Ebl1', BLINK.range, 1, 1), data('unreal', 'Ebl2', 100, 1, 2),
]
const NORMAL_HEROES = Object.values(STOCK_ALTARS).flatMap((list) => list.split(','))
const blinkers = [
  ...NORMAL_HEROES.filter((id) => id !== 'Ewar'), 'Edmm', ...TAVERN_HEROES, 'Nrob',
  ...[...BLOOD_HEROES, ...races.RACES.flatMap((r) => r.heroes), ...rockers.LEGENDS].map((h) => h.id),
  ...towers.TOWERS.flatMap((r) => [r.worker, `w${r.code}00`]),
]
for (const id of blinkers) {
  const own = Object.keys(units.custom).find((key) => key.startsWith(id + ':'))
  const mods = own ? units.custom[own] : (units.original[id] ||= [])
  let list = mods.find((m) => m.id === 'uabi')
  if (!list) mods.push(list = str('uabi', { Ekee: 'AInv,Ault', Emoo: 'Ashm,AInv,Ault' }[id] || 'AInv'))
  list.value += id === 'Emoo' ? ',A0BL' : ',A0BK'
}

// Army research: sold by every forge, used by every unit a building trains, casters too, and by the forms those change
// into. Heroes and workers do not get it.
const STOCK_UPGRADES = require('./stock-upgrades.json') // from scripts/stock-costs.py
const FORMS = ['edcm', 'edtm', 'ehpr', 'hrtt', 'ubsp', 'ucrm', 'ugrm', 'ospw']
const FORGES = ['hbla', 'ofor', 'edob', 'ugrv', ...towers.TOWERS.filter((r) => r.worker.startsWith('o') && r.worker !== 'opeo').map((r) => `o${r.code}fo`)]
const WORKERS = towers.TOWERS.map((r) => r.worker)
for (const id of FORMS) units.original[id] ||= []
const addTo = (mods, name, stock, extra) => {
  const own = mods.find((m) => m.id === name), list = [...(own ? own.value : stock).split(',').filter(Boolean), ...extra].join(',')
  if (own) own.value = list
  else mods.push(str(name, list))
}
const armyTypes = []
for (const table of [units.original, units.custom]) for (const key of Object.keys(table)) {
  const [id, base = id] = key.split(':'), mods = table[key]
  if (FORGES.includes(id)) {
    if (!mods.some((m) => m.id === 'ures')) mods.push(str('ures', STOCK_UPGRADES[id].researches))
    const sold = mods.find((m) => m.id === 'ures')
    sold.value = sold.value.split(',').filter((up) => !RETIRED.includes(up)).join(',')
    addTo(mods, 'ures', '', [ARMY_SPEED, ...racial.idsOf(id)])
  }
  if (isBuilding(base) || !(trainable.has(id) || FORMS.includes(id)) || WORKERS.includes(id) || /^[A-Z]/.test(base)) continue
  if (!(base in STOCK_UPGRADES) && !mods.some((m) => m.id === 'upgr')) throw new Error('no upgrades known for ' + key)
  const known = (mods.find((m) => m.id === 'upgr')?.value ?? STOCK_UPGRADES[base].upgrades).split(',').filter(Boolean)
  const code = (id.match(/^n([A-Z])\wT$/) || [])[1] || Object.keys(ARMY_RESEARCH).find((race) => ARMY_RESEARCH[race].some((up) => known.includes(up))) || base[0].toUpperCase()
  if (!ARMY_RESEARCH[code]) throw new Error('no race known for ' + key)
  const others = known.filter((up) => !RETIRED.includes(up) && !Object.values(ARMY_RESEARCH).flat().includes(up))
  table[key] = [...mods.filter((m) => m.id !== 'upgr'), str('upgr', [...others, ...ARMY_RESEARCH[code], ARMY_SPEED].join(','))]
  armyTypes.push(id)
}
// What heroes and their ultimates summon fights with its owner's upgrades too (Chubes), through SUMMON_RESEARCH.
const SUMMONS = (
  'hwat hwt2 hwt3 hphx osw1 osw2 osw3 osp1 osp2 osp3 efon espv ucs1 ucs2 ucs3 uloc ninf nahy ncfs ntws nsns npn1 npn2 npn3 npn4 npn5 npn6 ' +
  'nba2 nbal nfel nqb1 nqb2 nqb3 nwe1 nwe2 nwe3 ndr1 ndr2 ndr3 nlv1 nlv2 nlv3 nvdg ntrd ncgb ncg1 ncg2 nsgg ngz1 ngz2 ngz3 nmdr ' +
  'n0DB n0DW n0SR n0SU'
).split(' ')
// Raiders, Kodo Beasts and Riflemen are trained too and know only their own race's research. The called ones are copies,
// so the trained ones do not count two kinds of research.
for (const [id, base] of [['n0SR', 'orai'], ['n0SU', 'hrif']]) units.custom[`${id}:${base}`] = [int('ufoo', 0)]
for (const id of SUMMONS) {
  const own = Object.keys(units.custom).find((key) => key.startsWith(id + ':'))
  addTo(own ? units.custom[own] : (units.original[id] ||= []), 'upgr', id === 'efon' ? '' : 'Rguv', [...SUMMON_RESEARCH, ARMY_SPEED])
}
// Skeletons come from Necromancers and Endless Legion, but also from the Rod of Necromancy, which any race can hold.
for (const id of ['uske', 'uskm']) addTo((units.original[id] ||= []), 'upgr', 'Rusl,Rguv', [...SUMMON_RESEARCH, ARMY_SPEED])
for (const [up, r] of Object.entries(unitResearch.REWORKED)) for (const id of r.for) if (!units.original[id].find((m) => m.id === 'upgr').value.split(',').includes(up)) addTo(units.original[id], 'upgr', '', [up])
// Building health and armor research works for everything a player can build (Chubes). Ancients would gain 5 armor a level.
for (const table of [units.original, units.custom]) for (const key of Object.keys(table)) {
  const [id, base = id] = key.split(':'), mods = table[key]
  if (!isBuilding(base)) continue
  const has = mods.find((m) => m.id === 'upgr')?.value.split(',') || []
  addTo(mods, 'upgr', STOCK_UPGRADES[base].upgrades, ['R0TA'].filter((up) => !has.includes(up)))
  if (!mods.some((m) => m.id === 'udup')) mods.push(unreal('udup', 1))
}
;(abilities.original.Amic ||= []).push(int('abpx', 3)) // Call to Arms out of the corner of the town hall's upgrades
// Upgrades with nothing but numbers leave the shops and come with the town hall (Chubes), see freeTier in unit-research.js.
const freeResearch = {}
for (const { at } of elites.ELITES) {
  const key = Object.keys(units.custom).find((k) => k.startsWith(at + ':')), mods = key ? units.custom[key] : (units.original[at] ||= [])
  const sold = (mods.filter((m) => m.id === 'ures').pop()?.value ?? STOCK_UPGRADES[at].researches).split(',').filter(Boolean)
  const race = racial.NAMES[/^o[A-Z]/.test(at) ? at[1] : at[0].toUpperCase()]
  for (const id of sold) if (unitResearch.freeTier[id]) (freeResearch[race] ||= {})[id] = unitResearch.freeTier[id]
  for (let i; (i = mods.findIndex((m) => m.id === 'ures')) >= 0;) mods.splice(i, 1)
  mods.push(str('ures', sold.filter((id) => !unitResearch.freeTier[id]).join(',')))
}
// Every unit's upgrades go under its button (Chubes), see button-layout.js.
{
  const tables = [units.custom, units.original], entry = (t, id) => { for (const key of Object.keys(t)) if (key.split(':')[0] === id) return [key.split(':')[1] || id, t[key]] }
  const find = (id) => tables.map((t) => entry(t, id)).find(Boolean) || [id, []], get = (mods, f) => mods.filter((m) => m.id === f).pop()?.value
  const buildings = elites.ELITES.map((e) => {
    const at = e.at, mods = find(at)[1], elite = elites.eliteId(e), place = find(elite)[1]
    return { at, sold: (get(mods, 'ures') ?? STOCK_UPGRADES[at].researches).split(',').filter(Boolean),
      units: get(mods, 'utra').split(',').filter((id) => id !== elite).map((id) => { const [base, own] = find(id); return { id, base, x: get(own, 'ubpx'), upgrades: get(own, 'upgr').split(',') } }),
      elite: { id: elite, x: get(place, 'ubpx'), y: get(place, 'ubpy') } }
  })
  const put = (mods, x, y, [fx, fy]) => { for (const f of [fx, fy]) for (let i; (i = mods.findIndex((m) => m.id === f)) >= 0;) mods.splice(i, 1); mods.push(int(fx, x), int(fy, y)) }
  for (const [id, [x, y]] of Object.entries(require('./button-layout').solve(buildings))) {
    const key = Object.keys(upgrades.custom).find((k) => k.startsWith(id + ':')), elite = Object.keys(units.custom).find((k) => k.startsWith(id + ':'))
    if (elite) put(units.custom[elite], x, y, ['ubpx', 'ubpy'])
    else put(key ? upgrades.custom[key] : (upgrades.original[id] ||= []), x, y, ['gbpx', 'gbpy'])
  }
}
const attackTowers = Object.keys(units.custom).filter((key) => units.custom[key].some((m) => m.id === 'upgr' && m.value.includes('R0TR'))).map((key) => key.split(':')[0])

// Everyone who shoots learns the longer range of James Bond's aura. stock-ranged.json has the game's units that do.
{
  const ranged = new Set(require('./stock-ranged.json')) // from scripts/stock-costs.py
  for (const table of [units.original, units.custom]) for (const key of Object.keys(table)) {
    const [id, base = id] = key.split(':'), mods = table[key]
    if ((armyTypes.includes(id) || SUMMONS.includes(id)) && (mods.find((m) => m.id === 'ua1r')?.value >= 200 || (ranged.has(base) && !mods.some((m) => m.id === 'ua1r')))) addTo(mods, 'upgr', '', [BOND_RANGE])
  }
}

// What each army unit costs, for the income it adds and the gold it is worth to its killer.
const ARMY_INCOME = 5 // percent of its price (Chubes)
const STOCK_TIPS = require('./stock-tips.json') // from scripts/stock-costs.py
for (const o of objects) { // the income is in the tooltip too (Matt)
  if (o.building || !trainable.has(o.id) || WORKERS.includes(o.id) || /^[A-Z]/.test(o.base)) continue
  const tip = field(o, 'utub') ?? STOCK_TIPS[o.base]
  if (!tip) throw new Error('no tooltip for ' + o.id)
  o.table[o.key] = [...o.table[o.key].filter((m) => m.id !== 'utub'), str('utub', `${tip}|n|n|cff66ff66+${Math.ceil(field(o, 'ugol') * ARMY_INCOME / 100)} income every minute (90% gold, 30% lumber).|r`)]
}
const farmPrices = [...FARMS, BLOOD_FARM, ...more.farms].flatMap((f) => [1, 2, 3, 4, 5].map((n) => farmId(f, n)))
  .map((id) => `${id} = ${field(objects.find((o) => o.id === id), 'ugol')}`)
// Workers and buildings pay their killer too (Chubes). Heroes pay by level.
const COSTS = require('./stock-costs.json')
const bounties = objects.filter((o) => o.building || WORKERS.includes(o.id)).map((o) => [o.id, field(o, 'ugol') ?? COSTS[o.base]?.[0] ?? 0]).filter(([, gold]) => gold > 0)
  .flatMap(([id, gold]) => [[id, gold], ...towers.TOWERS.filter((r) => r.worker === id).map((r) => [`w${r.code}00`, gold])]) // a worker's other menu is another unit
  .map(([id, gold]) => `${id} = ${gold}`)
const prices = objects.filter((o) => !o.building && trainable.has(o.id)).map((o) => `${o.id} = ${field(o, 'ugol')}`)

// The Legendary Shop beside the Kush Palace in the middle of the map (Chubes): very expensive, very powerful items. Heroes carry six items.
const LEGENDS = [
  { name: 'Worldbreaker', key: 'Q', icon: 'BTNClawsOfAttack', gold: 6000, tip: '+150 attack damage.', spells: ['AItn'], values: [[['int', 'Iatt', 150]]] },
  { name: 'Heart of the Mountain', key: 'W', icon: 'BTNPeriapt1', gold: 5000, tip: '+3000 health.', spells: ['AIlf'], values: [[['int', 'Ilif', 3000]]] },
  { name: 'Crown of Ages', key: 'E', icon: 'BTNHelmutPurple', gold: 8000, tip: '+50 strength, agility and intelligence.', spells: ['AIx5'], values: [[['int', 'Iagi', 50], ['int', 'Iint', 50], ['int', 'Istr', 50]]] },
  { name: 'Mask of the Dread Lord', key: 'A', icon: 'BTNMaskOfDeath', gold: 12000, tip: 'Heals the hero for 75% of the damage of every attack.', spells: ['AIva'], values: [[['unreal', 'Ivam', 0.75]]] },
  { name: 'Gauntlets of Fury', key: 'S', icon: 'BTNGlove', gold: 12000, tip: '+150% attack speed.', spells: ['AIsx'], values: [[['unreal', 'Isx1', 1.5]]] },
  { name: 'Bulwark of Argus', key: 'D', icon: 'BTNRunedBracers', gold: 5000, tip: '+40 armor.', spells: ['AId5'], values: [[['unreal', 'Idef', 40]]] },
  { name: 'Mantle of Ragnaros', key: 'Z', icon: 'BTNCloakOfFlames', gold: 7000, tip: 'Burns all ground enemies around the hero for 250 damage every second.', spells: ['AIcf'], values: [[['int', 'Icfd', 250], ['area', 'aare', 400]]] },
  { name: 'The Endless Crown', key: 'X', icon: 'BTNHelmutPurple', gold: 25000, tip: '+100 to all attributes, +300 attack damage and +5000 health.', spells: ['AIx5', 'AItn', 'AIlf'],
    values: [[['int', 'Iagi', 100], ['int', 'Iint', 100], ['int', 'Istr', 100]], [['int', 'Iatt', 300]], [['int', 'Ilif', 5000]]] },
]
LEGENDS.forEach((l, i) => {
  const gives = l.spells.map((base, n) => {
    const id = `A${'LMN'[n]}G${i + 1}`
    abilities.custom[`${id}:${base}`] = l.values[n].map(([type, field, value], c) => (type === 'area' ? unreal(field, value, 1) : data(type, field, value, 1, c + 1)))
    return id
  })
  items.custom[`I0L${i + 1}:ckng`] = [
    str('unam', l.name), str('utip', `Buy ${l.name} [|cffffcc00${l.key}|r]`), str('utub', l.tip), str('ides', l.tip), str('uhot', l.key),
    str('iico', `ReplaceableTextures\\CommandButtons\\${l.icon}.blp`), str('iabi', gives.join(',')), int('igol', l.gold), int('ilum', 0),
    int('ubpx', i % 3), int('ubpy', Math.floor(i / 3)), int('isto', 8), int('istr', 30), int('isst', 0),
  ]
})
// The Kush Palace sells the whole Grateful Dead (legends.js), which fills the 11 places of a shop. Guests and items are next door.
units.custom['n0LS:ngme'] = [
  str('unam', 'Kush Palace'), str('umdl', 'war3mapImported\\eg-kush.mdx'), real('usca', 1), real('ussc', 5), str('umki', ''), str('useu', rockers.LEGENDS.filter((h) => !h.cantina && !h.bus).map((h) => h.id).join(',')), str('usei', ''),
]
// Rosa's Cantina (Chubes) has room for more heroes.
units.custom['n0RC:ngme'] = [
  str('unam', "Rosa's Cantina"), str('umdl', require('./rosas-cantina').FILE), real('usca', 1), str('umki', ''), str('useu', rockers.LEGENDS.filter((h) => h.cantina).map((h) => h.id).join(',')), str('usei', ''),
]
// The Spring Lounge (Matt): the eight heroes of the normal game's tavern, for the price of an altar hero.
units.custom['n0SL:ngme'] = [
  str('unam', 'Spring Lounge'), str('umdl', require('./spring-lounge').FILE), real('usca', 1), str('umki', ''), str('useu', TAVERN_HEROES.join(',')), str('usei', ''),
]
for (const id of TAVERN_HEROES) units.original[id].push(int('ugol', TAVERN_GOLD), int('ulum', 0), int('usma', 4), int('usrg', 10), int('usst', 0), str('ureq', ''), ...HERO_TIERS)
units.original.Nalc.push(str('uhab', 'ANhs,ANab,A0CR,ANtm'))
// Furthur (Matt, Chubes): the bus that sells strong and strange things. script/28-furthur.lua does what they do.
const wares = require('./wares').build({ str, int, unreal, data })
Object.assign(items.custom, wares.items)
Object.assign(abilities.custom, wares.abilities)
units.custom['n0FB:ngme'] = [
  str('unam', 'Furthur'), str('ides', 'The ultimate wook trap. It never stays long.'), str('umdl', require('./furthur').FILE), str('uico', 'ReplaceableTextures\\CommandButtons\\BTNGoblinZeppelin.blp'), real('usca', 1), str('umki', ''), str('useu', rockers.LEGENDS.filter((h) => h.bus).map((h) => h.id).join(',')), str('usei', wares.bus.join(',')),
]
// The Pink Pony Club (Matt) sells what keeps a party going.
units.custom['n0PC:ngme'] = [
  str('unam', 'Pink Pony Club'), str('ides', 'Where everybody dances.'), str('umdl', require('./pink-pony').FILE), str('uico', 'ReplaceableTextures\\CommandButtons\\BTNSorceressMaster.blp'), real('usca', 1), str('umki', ''), str('useu', ''), str('usei', wares.club.join(',')),
]
// Shakedown Street (Chubes) comes with the bus. So do the wooks, when somebody buys nitrous.
units.custom['n0SD:ngme'] = [
  str('unam', 'Shakedown Street'), str('umdl', require('./shakedown').FILE), str('uico', 'ReplaceableTextures\\CommandButtons\\BTNEgLot.blp'), str('ides', 'Good supplies. Watch out for the wooks.'), real('usca', 1), str('umki', ''), str('useu', ''), str('usei', wares.street.join(',')),
]
units.custom['n0WK:nzom'] = [
  str('unam', 'Wook'), str('umdl', 'war3mapImported\\eg-wook.mdx'), str('uico', 'ReplaceableTextures\\CommandButtons\\BTNZombie.blp'), str('ides', 'Got any spare nitrous? Turns units against each other.'), str('uabi', ''),
  real('usca', 1.1), int('uhpm', 450), int('umvs', 230),
]
// The fountain in the middle (Matt). Unlike the game's own it can be destroyed. script/25-arena.lua does the healing.
units.custom['n0FR:ngme'] = [
  str('unam', 'Fountain of Regeneration'), str('umdl', 'buildings\\other\\FountainOfLife\\FountainOfHealth'), str('uico', 'ReplaceableTextures\\CommandButtons\\BTNFountainOfLife.blp'), real('usca', 1.1), str('uabi', ''),
  int('uhpm', 2500), str('umki', ''), str('useu', ''), str('usei', ''), str('ides', 'Destroy it to take it. It heals units of its owner and of allies nearby.'),
]
units.custom['n0LI:ngme'] = [
  str('unam', 'Legendary Shop'), real('usca', 1.6), str('umki', ''), str('useu', ''), str('usei', LEGENDS.map((_, i) => `I0L${i + 1}`).join(',')),
]

// Icons drawn from the unit's own model by scripts/icons.js, for units that shared one with another of their race or showed
// something else (Chubes). Later levels of a building look the same as the first, so they get its icon.
const LATER = { oMtb: ['oM02', 'oM03', 'oM04', 'oM05'], oPtb: ['oP02', 'oP03', 'oP04', 'oP05'], oMh1: ['oMh2', 'oMh3'], oQh1: ['oQh2', 'oQh3'], oSh1: ['oSh2', 'oSh3'], oYh1: ['oYh2', 'oYh3'], oZh1: ['oZh2', 'oZh3'], oBsh: ['hVB2', 'hVB3'], oNsh: ['hVN2', 'hVN3'], oMsh: ['hVM2', 'hVM3'], O0TM: Object.keys(units.custom).map((key) => key.slice(0, 4)).filter((id) => /^nM.T$/.test(id)), O0TS: Object.keys(units.custom).map((key) => key.slice(0, 4)).filter((id) => /^nS.T$/.test(id)), O0TH: Object.keys(units.custom).map((key) => key.slice(0, 4)).filter((id) => /^nH.T$/.test(id)) }
for (const file of fs.readdirSync(ICONS)) {
  const id = (file.match(/^BTNEg-(\w{4})\.blp$/) || [])[1]
  if (!id) continue
  for (const unit of [id, ...(LATER[id] || [])]) {
    const key = Object.keys(units.custom).find((k) => k.startsWith(unit + ':'))
    if (!key) throw new Error('an icon for ' + unit + ', which is not in the map')
    units.custom[key] = [...units.custom[key].filter((m) => m.id !== 'uico'), str('uico', iconOf('-' + id))]
  }
}

// Every unit is 10% smaller than its normal or chosen size (Chubes): heroes, workers, armies, creeps, summons, titans and
// the kings. Buildings and shops are not. Only the model changes, not the space a unit takes up or its reach.
const UNIT_SIZE = 0.9
const SIZES = require('./stock-sizes.json') // the game's own, from scripts/stock-sizes.py
const smaller = (mods, stock) => {
  const size = mods.filter((m) => m.id === 'usca').pop()?.value ?? stock
  return [...mods.filter((m) => m.id !== 'usca'), real('usca', Math.round(size * UNIT_SIZE * 1000) / 1000)]
}
for (const key of Object.keys(units.custom)) {
  const stock = SIZES[key.split(':')[1]]
  if (stock) units.custom[key] = smaller(units.custom[key], stock)
}
for (const [id, stock] of Object.entries(SIZES)) units.original[id] = smaller(units.original[id] || [], stock)

require('./icons').apply({ units, abilities, upgrades, items, str })

// The game shows "Tooltip missing!" for a hero spell without a text at some level, so the build stops at one.
for (const [key, mods] of [...Object.keys(spells).map((id) => [id, abilities.original[id]]), ...Object.entries(heroKits.abilities)]) {
  const has = (field, level) => mods.some((m) => m.id === field && (m.level || 0) === level && m.value)
  if (!has('arut', 0)) throw new Error(`${key} has no text on its learn button`)
  for (let n = 1; n <= mods.find((m) => m.id === 'alev').value; n++) {
    for (const field of ['aub1', ...(mods.some((m) => m.id === 'aut1') ? ['aut1', 'auu1'] : [])]) if (!has(field, n)) throw new Error(`${key} has no ${field} at level ${n}`)
  }
}

// What each race's buildings train, in the order of RACES in the script.
const armyIds = require('./computers').ARMIES.map((buildings) => buildings.flatMap((b) => {
  const key = Object.keys(units.custom).find((k) => k.startsWith(b + ':'))
  return (key ? units.custom[key] : units.original[b]).filter((m) => m.id === 'utra').pop().value.split(',').filter(Boolean)
}))
require('./race-balance').apply(units, armyIds, { int })

const computers = require('./computers')({ units, abilities, upgrades }, [...HEROES, ...CUSTOM_HEROES, ...ROCKERS], heroKits.casts, SHOPS.map(([id]) => id))

// What computer players buy for each hero (Chubes), in this order. A better thing for the same place takes the place of the old one.
// Each: place, shop level (0: the Legendary Shop), and one item for everyone, one per race, or one for each main attribute.
const goldOf = (id) => itemMods(id).find((m) => m.id === 'igol').value
const byRace = (level) => SHOPS.map(([, code]) => orbId(code, level))
const byMain = (list, first) => ({ STR: list[first], AGI: list[first + 1], INT: list[first + 2] })
const GEAR = [
  ['attribute', 1, byMain(COMMON, 0)], ['weapon', 1, WEAPONS[0]], ['armor', 1, ARMORS[0]], ['orb', 2, byRace(2)], ['weapon', 2, WEAPONS[1]], ['armor', 2, ARMORS[1]],
  ['weapon', 3, WEAPONS[2]], ['armor', 3, ARMORS[2]], ['attribute', 3, byMain(FINEST, 1)], ['orb', 3, byRace(3)], ['crown', 3, FINEST[0]],
  ['legend', 0, 'I0L2'], ['weapon', 0, 'I0L1'], ['armor', 0, 'I0L6'], ['crown', 0, 'I0L3'], ['attribute', 0, 'I0L5'], ['legend', 0, 'I0L4'],
]
const gearLua = `COMPUTER_GEAR = {\n${GEAR.map(([place, shop, item]) => {
  const all = typeof item === 'string' ? [item] : Object.values(item), gold = new Set(all.map(goldOf))
  if (gold.size !== 1) throw new Error('computers need one price for ' + all)
  const list = typeof item === 'string' ? `item = "${item}"` : Array.isArray(item) ? `races = { ${item.map((id) => `"${id}"`).join(', ')} }` : `mains = { ${Object.entries(item).map(([k, id]) => `${k} = "${id}"`).join(', ')} }`
  return `  { place = "${place}", shop = ${shop}, gold = ${[...gold][0]}, ${list} },`
}).join('\n')}\n}\n`

// One rule for every hero, of a race, the taverns or the middle (Chubes). Time to revive grows out of the time to train, so that has to be the same.
const HERO_TIME = 2, heroGold = {}
for (const id of [...HEROES, ...CUSTOM_HEROES, ...ROCKERS]) {
  const key = Object.keys(units.custom).find((k) => k.startsWith(id + ':')), mods = key ? units.custom[key] : units.original[id]
  mods.splice(0, mods.length, ...mods.filter((m) => m.id !== 'ubld'), int('ubld', HERO_TIME))
  heroGold[id] = mods.find((m) => m.id === 'ugol').value
}

module.exports = { SUMMONS, SUMMON_RESEARCH, armyIds, armyTypes, ARMY_RESEARCH, RETIRED, forges: FORGES, heroKits, modelFile, BUILDINGS, SHOPS, shopId, items, units, upgrades, misc, abilities, buffs, destructables, imports, lua: lua + gearLua + require('./hero-loading')(units, [...TAVERN_HEROES, ...ROCKERS], RACE_HEROES.map((heroes, i) => [...heroes, titans.titanId(titans.TITANS[i])])) + racial.lua + unitResearch.lua + `FREE_RESEARCH = { ${Object.entries(freeResearch).map(([race, list]) => `["${race}"] = { ${Object.entries(list).map(([id, tier]) => `{ "${id}", ${tier} }`).join(', ')} }`).join(', ')} }\nGROWING_AURAS = ${names([...Object.values(AURAS).map(([copy]) => copy), 'A1AS', 'A1AT', 'A1AX'])}\nBOND_AURA, BOND_RANGE = "A1AX", "${BOND_RANGE}"\nAURA_RANKS = ${AURA_RANKS}\nHERO_GOLD = { ${Object.entries(heroGold).map(([id, gold]) => `${id} = ${gold}`).join(', ')} }\nARMY_INCOME = ${ARMY_INCOME}\nUNIT_GOLD = { ${prices.join(', ')} }\nBOUNTY_PRICES = { ${bounties.join(', ')} }\nFARM_GOLD = { ${farmPrices.join(', ')} }\nATTACK_TOWERS = ${names(attackTowers)}\nMENU_SWAPS = { ${menus.join(', ')} }\n` + computers }
