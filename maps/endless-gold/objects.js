// Object data: equal workers for every race, and shared gathering upgrades.
const int = (id, value, level = 0) => ({ id, type: 'int', level, column: 0, value })
const str = (id, value, level = 0) => ({ id, type: 'string', level, column: 0, value })
const unreal = (id, value, level = 0) => ({ id, type: 'unreal', level, column: 0, value })
const real = (id, value) => ({ id, type: 'real', level: 0, column: 0, value })

const LUMBER = 'Rhlh' // the Human lumber upgrade, opened to every race
const GOLD = 'R00G'

// Same cost, build time, speed and health. Ahar is the Peasant's harvest: 10 gold or 10 lumber a trip.
const worker = (abilities, upgrades) => [
  int('ugol', 90), int('ulum', 0), int('ubld', 15), int('ufoo', 1), int('umvs', 220), int('uhpm', 240),
  str('uabi', abilities), str('upgr', [...upgrades, LUMBER, GOLD].join(',')),
]
const hall = (abilities, researches, workers) => [
  str('utra', `${workers},h00B`), // h00B is the Builder
  ...(abilities ? [str('uabi', abilities)] : []),
  str('ures', [...researches, GOLD].join(',')),
]
const same = (ids, mods) => Object.fromEntries(ids.map((id) => [id, mods]))

// Towers. The Builder's tower upgrades into one of these five, the same for every race.
// Prices are what the upgrade costs. The game charges the difference between two buildings,
// so the base tower's price is added on.
const MISSILES = 'Abilities\\Weapons\\'
const TOWERS = [
  { name: 'Support Tower', key: 'U', gold: 200, lumber: 100, attack: 'magic', weapon: 'missile', damage: 20, sides: 5, cooldown: 1.2, range: 800,
    targets: 'ground,structure,debris,air,item,ward', auras: 'ACav,ACba,SCae', tint: [150, 190, 255], icon: 'BTNBrilliance',
    missile: 'ZigguratMissile\\ZigguratMissile.mdl', speed: 900, tip: 'Magic damage. Auras give nearby allies armor, mana regeneration and speed.' },
  { name: 'Arrow Tower', key: 'W', gold: 150, lumber: 60, attack: 'pierce', weapon: 'missile', damage: 26, sides: 5, cooldown: 0.7, range: 900,
    targets: 'ground,structure,debris,air,item,ward', tint: [255, 255, 255], icon: 'BTNGuardTower',
    missile: 'GuardTowerMissile\\GuardTowerMissile.mdl', speed: 1800, tip: 'Fast piercing arrows at one target. Hits ground and air.' },
  { name: 'Chaos Tower', key: 'C', gold: 350, lumber: 200, attack: 'chaos', weapon: 'msplash', damage: 45, sides: 10, cooldown: 1.8, range: 700,
    targets: 'ground,structure,debris,air,item,ward', splash: [75, 150, 225], splashTargets: 'ground,air,structure,enemy,neutral', tint: [190, 110, 255], icon: 'BTNOrbOfDarkness',
    missile: 'FireBallMissile\\FireBallMissile.mdl', speed: 900, tip: 'Chaos splash damage, full strength against every armor type. Hits ground and air.' },
  { name: 'Anti-Air Tower', key: 'T', gold: 150, lumber: 60, attack: 'pierce', weapon: 'msplash', damage: 50, sides: 10, cooldown: 0.9, range: 1000,
    targets: 'air', splash: [50, 100, 175], splashTargets: 'air,enemy,neutral', tint: [130, 255, 160], icon: 'BTNFlakCannons',
    missile: 'GyroCopter\\GyroCopterMissile.mdl', speed: 1500, tip: 'Splash damage against air units. Cannot hit ground.' },
  { name: 'Siege Tower', key: 'G', gold: 300, lumber: 150, attack: 'siege', weapon: 'artillery', damage: 90, sides: 20, cooldown: 2.5, range: 1150, minRange: 250,
    targets: 'ground,structure,debris,ward', splash: [75, 150, 250], splashTargets: 'ground,structure,enemy,neutral', tint: [255, 150, 110], icon: 'BTNCannonTower',
    missile: 'CannonTowerMissile\\CannonTowerMissile.mdl', speed: 700, tip: 'Long range splash damage against ground. Cannot hit nearby units or air.' },
]
const BASE_TOWER = { gold: 80, lumber: 20 } // hwtw
const towerId = (i) => `hT0${i + 1}`
const button = (x, y) => [int('ubpx', x), int('ubpy', y)]
const label = (verb, name, key, tip) => [
  str('unam', name), str('utip', `${verb} ${name} [|cffffcc00${key}|r]`), str('uhot', key), str('utub', tip),
]

function tower(t, i) {
  return [
    ...label('Upgrade to', t.name, t.key, t.tip), ...button(i % 4, 1 + Math.floor(i / 4)),
    str('uico', `ReplaceableTextures\\CommandButtons\\${t.icon}.blp`), str('ureq', ''), str('uupt', ''),
    int('ugol', BASE_TOWER.gold + t.gold), int('ulum', BASE_TOWER.lumber + t.lumber), int('ubld', 25), int('uhpm', 900),
    str('uabi', ['Abds,Adts', t.auras].filter(Boolean).join(',')), int('uaen', 1),
    unreal('uacq', t.range), int('uamn', t.minRange || 0),
    str('ua1t', t.attack), str('ua1w', t.weapon), str('ua1g', t.targets),
    int('ua1b', t.damage), int('ua1d', 1), int('ua1s', t.sides),
    unreal('ua1c', t.cooldown), int('ua1r', t.range),
    str('ua1m', MISSILES + t.missile), int('ua1z', t.speed),
    ...(t.splash ? [int('ua1f', t.splash[0]), int('ua1h', t.splash[1]), int('ua1q', t.splash[2]),
      unreal('uhd1', 0.5), unreal('uqd1', 0.25), str('ua1p', t.splashTargets)] : []),
    int('uclr', t.tint[0]), int('uclg', t.tint[1]), int('uclb', t.tint[2]),
  ]
}

// Walls and gates, in three levels tied to the town hall tier. Prices are totals, like towers.
// A gate is a hittable, walkable building. The script stands a real gate on top of it.
const WALL_TINT = [[255, 255, 255], [190, 210, 255], [255, 215, 130]]
const wallKind = (code, name, key, x, model, pathing, health, gold, lumber, abilities, tip) =>
  [0, 1, 2].map((n) => [`h${code}${n + 1}:hwtw`, [
    ...label(n ? 'Upgrade to' : 'Build', `${name}${n ? ' ' + (n + 1) : ''}`, n ? 'U' : key, `${tip} ${health[n]} health, fortified armor.`),
    ...button(n ? 0 : x, 0), str('uico', `ReplaceableTextures\\CommandButtons\\${['BTNStoneArchitecture', 'BTNSteelArmor', 'BTNArcaniteArmor'][n]}.blp`),
    int('ugol', gold * [1, 3, 7][n]), int('ulum', lumber * [1, 3, 7][n]), int('ubld', n ? 10 : 6), int('uhpm', health[n]),
    str('udty', 'fort'), str('uabi', ['Abds', abilities].filter(Boolean).join(',')),
    str('ureq', ['', 'TWN2', 'TWN3'][n]), str('uupt', n < 2 ? `h${code}${n + 2}` : ''),
    str('umdl', model), str('upat', pathing), str('ushb', ''), str('uubs', ''), int('usid', 500), int('usin', 500),
    int('uclr', WALL_TINT[n][0]), int('uclg', WALL_TINT[n][1]), int('uclb', WALL_TINT[n][2]),
  ]])
const STONE = 'Doodads\\LordaeronSummer\\Terrain\\'
const HORIZONTAL = STONE + 'StoneWall0\\StoneWall00.mdl', VERTICAL = STONE + 'StoneWall90\\StoneWall900.mdl'
const PATHS = 'PathTextures\\'
const WALL_HP = [800, 1800, 3500], GATE_HP = [1000, 2200, 4200]
const GATE_TIP = 'Stays open for you and your ally, and closes when enemies come near. Can be locked shut.'
const WALLS = [
  ...wallKind('WH', 'Horizontal Wall', 'E', 1, HORIZONTAL, PATHS + 'StoneWall1Path.tga', WALL_HP, 10, 30, '', 'Blocks ground units.'),
  ...wallKind('WV', 'Vertical Wall', 'V', 2, VERTICAL, PATHS + 'StoneWall3Path.tga', WALL_HP, 10, 30, '', 'Blocks ground units.'),
]
const GATES = [
  ...wallKind('GH', 'Horizontal Gate', 'G', 3, HORIZONTAL, PATHS + '4x4Unbuildable.tga', GATE_HP, 30, 80, 'A0LK', GATE_TIP),
  ...wallKind('GV', 'Vertical Gate', 'T', 0, VERTICAL, PATHS + '4x4Unbuildable.tga', GATE_HP, 30, 80, 'A0LK', GATE_TIP),
]
GATES[3][1].push(int('ubpy', 1)) // the first row of the build menu is full
const idOf = ([key]) => key.split(':')[0]

const BUILDER = 'h00B'
const builder = [
  ...label('Train', 'Builder', 'B', 'Builds towers, walls and gates, and repairs. Cannot gather or fight.'), ...button(2, 0),
  int('ugol', 100), int('ulum', 0), int('ubld', 15), int('ufoo', 1), int('uhpm', 300), int('umvs', 270), int('uaen', 0),
  str('uabi', 'Ahrp'), str('upgr', ''), real('usca', 1.15),
  str('ubui', ['hwtw', idOf(WALLS[0]), idOf(WALLS[3]), idOf(GATES[0]), idOf(GATES[3]), 'oC01'].join(',')),
]

// Blood Orcs share the Orc buildings. The script hides one race's units from the other.
// Chaos damage is full strength against all armor, so they deal 15% less and move 10% slower.
// plus, dice and sides are the Orc unit's own damage roll.
const BLOOD_ORCS = [
  { id: 'oB01', base: 'ogru', name: 'Fel Grunt', key: 'G', plus: 17, dice: 1, sides: 4, speed: 270, model: 'ChaosGrunt', tip: 'Basic melee fighter.' },
  { id: 'oB02', base: 'ohun', name: 'Blood Headhunter', key: 'H', plus: 22, dice: 1, sides: 5, speed: 270, tip: 'Ranged. Hits ground and air.',
    extra: [str('uabi', 'Aion'), str('upgr', 'Roar,Rora,Rotr,Ropm,Rguv')] }, // no Berserker form
  { id: 'oB03', base: 'ocat', name: 'Blood Demolisher', key: 'D', plus: 71, dice: 1, sides: 18, speed: 220, second: true, tip: 'Long range siege weapon.' },
  { id: 'oB04', base: 'orai', name: 'Fel Raider', key: 'R', plus: 22, dice: 1, sides: 5, speed: 350, model: 'ChaosWolfRider', tip: 'Fast rider that can ensnare.' },
  { id: 'oB05', base: 'okod', name: 'Fel Kodo Beast', key: 'K', plus: 15, dice: 1, sides: 5, speed: 220, model: 'ChaosKotoBeast', tip: 'War drums raise the damage of nearby allies.' },
  { id: 'oB06', base: 'owyv', name: 'Blood Wind Rider', key: 'W', plus: 34, dice: 2, sides: 5, speed: 320, tip: 'Flyer. Hits ground and air.' },
  { id: 'oB07', base: 'otbr', name: 'Blood Batrider', key: 'B', plus: 12, dice: 1, sides: 3, speed: 320, tip: 'Flyer that burns buildings.' },
  { id: 'oB08', base: 'oshm', name: 'Fel Warlock', key: 'S', plus: 7, dice: 1, sides: 2, speed: 270, model: 'ChaosWarlock', tip: 'Caster. Purge, Lightning Shield and Bloodlust.' },
  { id: 'oB09', base: 'odoc', name: 'Blood Witch Doctor', key: 'O', plus: 9, dice: 1, sides: 5, speed: 270, tip: 'Caster. Sentry, stasis and healing wards.' },
  { id: 'oB0A', base: 'ospw', name: 'Blood Walker', key: 'E', plus: 16, dice: 1, sides: 6, speed: 270, tip: 'Caster. Spirit Link, Disenchant and Ancestral Spirit.',
    extra: [str('uabi', 'Aspl,Adcn,Aast,Aion')] }, // its other form would be a normal Spirit Walker
  { id: 'oB0B', base: 'otau', name: 'Blood Tauren', key: 'T', plus: 29, dice: 1, sides: 7, speed: 270, tip: 'Heavy melee fighter.' },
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
const bloodOrc = (u) => [
  ...label('Train', u.name, u.key, `${u.tip} Chaos damage.`), ...(u.model ? look(u.model) : RED),
  int('umvs', Math.round(u.speed * 0.9)), str('ua1t', 'chaos'), int('ua1b', bloodDamage(u)),
  ...(u.second ? [str('ua2t', 'chaos'), int('ua2b', bloodDamage(u))] : []), ...(u.extra || []),
]
const BLOOD_PEON = 'oB00'

const BLOOD_HEROES = [
  { id: 'O0FW', base: 'Otch', name: 'Fel Warlord', proper: 'Gorrak Bloodfist', key: 'F', x: 0, model: 'ChaosHellscream', icon: 'ChaosGrom', scale: 1.2,
    speed: 270, sides: 3, abilities: 'ANca,ANht,AOws,AHav', tip: 'Melee tank. Cleave, Howl of Terror, War Stomp and Avatar.' },
  { id: 'O0BW', base: 'Ofar', name: 'Blood Warlock', proper: 'Mazguul the Drinker', key: 'W', x: 1, model: 'ChaosWarlock', scale: 1.3,
    speed: 320, sides: 1, abilities: 'ANdr,ANso,ANrf,AUin', tip: 'Caster. Life Drain, Soul Burn, Rain of Fire and Inferno.' },
  { id: 'O0WR', base: 'Obla', name: 'Wolf Rider', proper: 'Ruk Redfang', key: 'R', x: 2, model: 'ChaosWolfRider', scale: 1.4,
    speed: 320, sides: 7, abilities: 'A0NE,A0RS,AOcr,A0WP', tip: 'Fast hunter. Net, Rending Throw, Critical Strike and Blood Pack.' },
]
const bloodHero = (h) => [
  ...label('Summon', h.name, h.key, `${h.tip} Chaos damage.`), ...button(h.x, 0), ...look(h.model, h.icon), real('usca', h.scale),
  str('upro', h.proper), int('upru', 1), str('uhab', h.abilities), int('umvs', Math.round(h.speed * 0.9)),
  str('ua1t', 'chaos'), int('ua1s', h.sides),
]
const ORC_ONLY = ['opeo', 'ogru', 'ohun', 'otbk', 'ocat', 'orai', 'okod', 'owyv', 'otbr', 'oshm', 'odoc', 'ospm', 'otau', 'Obla', 'Ofar', 'Otch', 'Oshd', 'Robk']
const blood = (...bases) => BLOOD_ORCS.filter((u) => bases.includes(u.base)).map((u) => u.id).join(',')

// Later co-op waves. A slow, armored abomination that breaks walls and towers.
const PLATED = 'n00F'

// Summoning House units. Stronger units give less income per lumber, so cheap sends build an economy
// and expensive ones win games.
const SENDS = [
  { base: 'nkob', name: 'Kobold', key: 'Q', lumber: 20, income: 5 },
  { base: 'ngna', name: 'Gnoll Poacher', key: 'W', lumber: 40, income: 9 },
  { base: 'nogr', name: 'Ogre Warrior', key: 'E', lumber: 70, income: 15 },
  { base: 'nfrl', name: 'Furbolg', key: 'A', lumber: 130, income: 24 },
  { base: 'nomg', name: 'Ogre Magi', key: 'S', lumber: 190, income: 33 },
  { base: 'nrdk', name: 'Red Dragon Whelp', key: 'D', lumber: 220, income: 36, air: true },
  { base: 'nwwd', name: 'White Dire Wolf', key: 'Z', lumber: 300, income: 45 },
  { base: 'ninf', name: 'Infernal', key: 'X', lumber: 450, income: 63 },
  { base: 'nadr', name: 'Blue Dragon', key: 'C', lumber: 700, income: 90, air: true },
]
const sendId = (i) => `nS0${i + 1}`
const send = (s, i) => [
  ...label('Summon', s.name, s.key, `Appears at the center and attacks the enemy on its own.${s.air ? ' Flies.' : ''} |cffffcc00+${s.income} gold every minute.|r`),
  ...button(i % 3, Math.floor(i / 3)), str('ureq', ''),
  int('ugol', 0), int('ulum', s.lumber), int('ufoo', 0), int('ubld', 3),
]

const CAMPS = ['oC01', 'oC02', 'oC03']
const camp = (tier, name, gold, lumber, requires, tip) => [
  ...label(tier === 0 ? 'Build' : 'Upgrade to', name, tier === 0 ? 'S' : 'R', tip),
  ...(tier === 0 ? button(1, 1) : button(3, 0)),
  int('ugol', gold), int('ulum', lumber), int('ubld', 30), str('ureq', requires), str('ures', ''), str('urac', 'human'),
  str('utra', SENDS.slice(0, (tier + 1) * 3).map((_, i) => sendId(i)).join(',')), str('uupt', CAMPS[tier + 1] || ''),
]

const units = {
  original: {
    hpea: [...worker('Ahar,Amil,Ahrp', []), str('ubui', 'htow,hhou,hbar,hbla,halt,harm,hars,hlum,hgra')],
    opeo: [...worker('Ahar,Arep,Asal', ['Ropg']), str('ubui', 'ogre,otrb,obar,ofor,oalt,obea,osld,otto')],
    uaco: [...worker('Ahar,Arst,Alam,Auns', []), str('ubui', 'unpl,uzig,usep,ugrv,uaod,utod,uslh,ubon,usap')],
    ewsp: [...worker('Ahar,Adtn,Aren,Ault', ['Reuv']), str('ubui', 'etol,emow,edos,eaom,eate,eaow,eaoe,edob')],
    ugho: [str('uabi', 'Acan')], // only workers gather
    ...same(['htow', 'hkee', 'hcas'], hall(null, [], 'hpea')),
    ...same(['ogre', 'ostr', 'ofrt'], hall(null, ['Ropg'], `opeo,${BLOOD_PEON}`)),
    // Argl accepts carried gold and lumber. These halls normally take lumber only.
    ...same(['unpl', 'unp1', 'unp2'], hall('Abgl,Argl', [], 'uaco')),
    ...same(['etol', 'etoa', 'etoe'], hall('Aeat,Aro1,Abdl,Atol,Argl', ['Renb'], 'ewsp')),
    ofor: [str('ures', `Rome,Roar,Rora,Rosp,${LUMBER}`)],
    obar: [str('utra', `ogru,ohun,otbk,ocat,${blood('ogru', 'ohun', 'ocat')}`)],
    obea: [str('utra', `orai,okod,owyv,otbr,${blood('orai', 'okod', 'owyv', 'otbr')}`)],
    osld: [str('utra', `oshm,odoc,ospm,${blood('oshm', 'odoc', 'ospw')}`)],
    otto: [str('utra', `otau,${blood('otau')}`)],
    oalt: [str('utra', `Obla,Ofar,Otch,Oshd,${BLOOD_HEROES.map((h) => h.id).join(',')}`)],
    hwtw: [str('ureq', ''), str('uupt', TOWERS.map((_, i) => towerId(i)).join(',')), ...button(0, 0)],
    uzig: [str('uupt', '')], // towers come from the Builder
    ugrv: [str('ures', `Rume,Ruar,Rura,Rucr,${LUMBER}`)],
    edob: [str('ures', `Resm,Rema,Resw,Rerh,Reuv,${LUMBER}`), str('uabi', 'Abds,Arlm')],
  },
  custom: {
    ...Object.fromEntries(TOWERS.map((t, i) => [`${towerId(i)}:hgtw`, tower(t, i)])),
    ...Object.fromEntries([...WALLS, ...GATES]),
    [`${BUILDER}:hpea`]: builder,
    [`${BLOOD_PEON}:opeo`]: [
      ...worker('Ahar,Arep,Asal', ['Ropg']), ...label('Train', 'Fel Peon', 'P', 'Gathers and builds.'), ...look('ChaosPeon'),
      str('ubui', 'ogre,otrb,obar,ofor,oalt,obea,osld,otto'),
    ],
    ...Object.fromEntries(BLOOD_ORCS.map((u) => [`${u.id}:${u.base}`, bloodOrc(u)])),
    ...Object.fromEntries(BLOOD_HEROES.map((h) => [`${h.id}:${h.base}`, bloodHero(h)])),
    [`${PLATED}:uabo`]: [
      str('unam', 'Plated Abomination'), str('udty', 'fort'), str('ua1t', 'siege'), int('umvs', 200),
      int('uclr', 150), int('uclg', 160), int('uclb', 180),
    ],
    ...Object.fromEntries(SENDS.map((s, i) => [`${sendId(i)}:${s.base}`, send(s, i)])),
    'oC01:obar': camp(0, 'Summoning House', 100, 50, '', 'Summons units that attack the enemy on their own. Every summon costs lumber and raises your income.'),
    'oC02:obar': camp(1, 'Summoning House II', 300, 150, 'TWN2', 'Unlocks tier 2 summons. Needs a tier 2 town hall.'),
    'oC03:obar': camp(2, 'Summoning House III', 700, 400, 'TWN3', 'Unlocks tier 3 summons. Needs a tier 3 town hall.'),
    'n00K:nbal': [
      str('unam', 'Enemy King'), int('uhpm', 6000), unreal('udef', 8), int('ua1b', 70),
      real('usca', 1.6), str('uabi', 'ACce'),
    ],
  },
}

// Workers carry 10 of each at first and 5 more per level, up to 50.
const GATHER_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8]
const gathering = (name, key, icon, x, y, gold, lumber) => [
  int('glvl', 8), int('gglb', gold[0]), int('gglm', gold[1]), int('glmb', lumber[0]), int('glmm', lumber[1]),
  int('gtib', 40), int('gtim', 10), int('gbpx', x), int('gbpy', y),
  ...GATHER_LEVELS.flatMap((n) => [
    str('gnam', `${name} Gathering ${n}`, n), str('gtp1', `Research ${name} Gathering ${n} [|cffffcc00${key}|r]`, n),
    str('gub1', `Workers carry ${10 + n * 5} ${name.toLowerCase()} per trip.`, n), str('ghk1', key, n),
    str('greq', n > 5 ? 'TWN3' : n > 2 ? 'TWN2' : '', n), str('gar1', `ReplaceableTextures\\CommandButtons\\${icon}.blp`, n),
  ]),
]
const upgrades = {
  original: { [LUMBER]: gathering('Lumber', 'L', 'BTNHumanLumberUpgrade1', 2, 2, [100, 75], [50, 50]) },
  custom: {
    [`${GOLD}:Rhlh`]: [
      ...gathering('Gold', 'G', 'BTNPillage', 1, 0, [150, 100], [100, 50]),
      str('gef1', 'rmin'), unreal('gba1', 5), unreal('gmo1', 5),
    ],
  },
}

// Ability data. The last number is the data column, which the file format wants for ability-specific fields.
const data = (type, id, value, level, column) => ({ id, type, level, column, value })
const each = (values, make) => values.flatMap((v, i) => make(v, i + 1))
const heroText = (name, key, icon, x, about, levels) => [
  str('anam', name), str('ahky', key), str('arhk', key), int('abpx', x), int('abpy', 2), int('arpx', x), int('arpy', 0),
  str('aart', `ReplaceableTextures\\CommandButtons\\${icon}.blp`), str('arar', `ReplaceableTextures\\CommandButtons\\${icon}.blp`),
  str('aret', `Learn ${name} [|cffffcc00${key}|r]`), str('arut', about),
  ...each(levels, (text, n) => [str('atp1', `${name} [|cffffcc00${key}|r]`, n), str('aub1', text, n)]),
]
const abilities = {
  original: {},
  custom: {
    'A0LK:ANcl': [
      str('anam', 'Lock or Unlock'), str('ahky', 'L'), int('aher', 0), int('alev', 1), int('arlv', 0), int('abpx', 0), int('abpy', 2),
      str('aart', 'ReplaceableTextures\\CommandButtons\\BTNDefend.blp'),
      str('atp1', 'Lock or Unlock [|cffffcc00L|r]', 1), str('aub1', 'A locked gate stays shut, even for you.', 1),
      data('unreal', 'Ncl1', 0, 1, 1), data('int', 'Ncl2', 0, 1, 2), data('int', 'Ncl3', 1, 1, 3),
      data('unreal', 'Ncl4', 0, 1, 4), data('int', 'Ncl5', 0, 1, 5), data('string', 'Ncl6', 'channel', 1, 6),
    ],
    'A0NE:Aens': [
      ...heroText('Net', 'E', 'BTNEnsnare', 0, 'Pins an enemy to the ground, flyers included.', [6, 9, 12].map((d, i) => `Pins a unit for ${d} seconds, or a hero for ${i + 2}.`)),
      int('aher', 1), int('alev', 3), int('arlv', 1), str('areq', ''),
      ...each([6, 9, 12], (d, n) => [
        unreal('adur', d, n), unreal('ahdu', n + 1, n), unreal('acdn', 14, n), int('amcs', 75, n), unreal('aran', 500, n),
        str('atar', 'ground,air,enemy,neutral', n), str('abuf', 'Bena,Beng', n),
        data('unreal', 'Ens1', 0.6, n, 1), data('unreal', 'Ens2', 200, n, 2), data('unreal', 'Ens3', 128, n, 3),
      ]),
    ],
    'A0RS:AEsh': heroText('Rending Throw', 'D', 'BTNShadowStrike', 1, 'A thrown blade that wounds, slows and leaves the target bleeding.',
      [75, 150, 225].map((d) => `Deals ${d} damage, then slows the target and makes it bleed for 15 seconds.`)),
    'A0WP:AOsf': [
      ...heroText('Blood Pack', 'T', 'BTNSpiritWolf', 3, 'Calls five dire spirit wolves.', ['Calls five dire spirit wolves for 60 seconds.']),
      int('alev', 1), int('arlv', 6), unreal('acdn', 150, 1), int('amcs', 150, 1),
      data('string', 'Osf1', 'osw3', 1, 0), data('int', 'Osf2', 5, 1, 2),
    ],
  },
}

const names = (ids) => `{ ${ids.map((id) => `"${id}"`).join(', ')} }`
const lua = [
  `SENDS = { ${SENDS.map((s, i) => `{ id = "${sendId(i)}", income = ${s.income}, lumber = ${s.lumber} }`).join(', ')} }`,
  `WALL_IDS = ${names(WALLS.map(idOf))}`,
  `GATE_IDS = ${names(GATES.map(idOf))}`,
  `ORC_ONLY = ${names(ORC_ONLY)}`,
  `BLOOD_ONLY = ${names([BLOOD_PEON, ...BLOOD_ORCS.map((u) => u.id), ...BLOOD_HEROES.map((h) => h.id)])}`,
  `BLOOD_HEROES = ${names(BLOOD_HEROES.map((h) => h.id))}`,
].join('\n') + '\n'

module.exports = { units, upgrades, abilities, lua }
