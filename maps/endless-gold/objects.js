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
const hall = (abilities, researches) => [
  ...(abilities ? [str('uabi', abilities)] : []),
  str('ures', [...researches, GOLD].join(',')),
]
const same = (ids, mods) => Object.fromEntries(ids.map((id) => [id, mods]))

// Towers. Each race's own tower upgrades into one of these five.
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
// The Ancient Protector throws rocks with its second weapon while rooted, so its stats go there.
const TOWER_RACES = [
  { letter: 'h', base: 'hwtw', model: 'hgtw', gold: 80, lumber: 20, abilities: 'Abds,Adts', weapon: 1 },
  { letter: 'o', base: 'owtw', model: 'owtw', gold: 180, lumber: 80, abilities: 'Abds,Aspi', weapon: 1 },
  { letter: 'e', base: 'etrp', model: 'etrp', gold: 160, lumber: 80, abilities: 'Abds,Aeat,Aro2', weapon: 2 },
  { letter: 'u', base: 'uzig', model: 'uzg1', gold: 150, lumber: 50, abilities: 'Abgs', weapon: 1 },
]
const towerId = (race, i) => `${race.letter}T0${i + 1}`
const button = (x, y) => [int('ubpx', x), int('ubpy', y)]
const label = (verb, name, key, tip) => [
  str('unam', name), str('utip', `${verb} ${name} [|cffffcc00${key}|r]`), str('uhot', key), str('utub', tip),
]

function tower(race, t, i) {
  const w = race.weapon
  const f = (id) => id.replace('#', w)
  return [
    ...label('Upgrade to', t.name, t.key, t.tip), ...button(i % 4, 1 + Math.floor(i / 4)),
    str('uico', `ReplaceableTextures\\CommandButtons\\${t.icon}.blp`), str('ureq', ''), str('uupt', ''),
    int('ugol', race.gold + t.gold), int('ulum', race.lumber + t.lumber), int('ubld', 25), int('uhpm', 900),
    str('uabi', [race.abilities, t.auras].filter(Boolean).join(',')),
    ...(w === 1 ? [int('uaen', 1)] : []),
    unreal('uacq', t.range), int('uamn', t.minRange || 0),
    str(f('ua#t'), t.attack), str(f('ua#w'), t.weapon), str(f('ua#g'), t.targets),
    int(f('ua#b'), t.damage), int(f('ua#d'), 1), int(f('ua#s'), t.sides),
    unreal(f('ua#c'), t.cooldown), int(f('ua#r'), t.range),
    str(f('ua#m'), MISSILES + t.missile), int(f('ua#z'), t.speed),
    ...(t.splash ? [int(f('ua#f'), t.splash[0]), int(f('ua#h'), t.splash[1]), int(f('ua#q'), t.splash[2]),
      unreal(f('uhd#'), 0.5), unreal(f('uqd#'), 0.25), str(f('ua#p'), t.splashTargets)] : []),
    int('uclr', t.tint[0]), int('uclg', t.tint[1]), int('uclb', t.tint[2]),
  ]
}

// 1v1 sends. Stronger units give less income per lumber, so cheap sends build an economy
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
  ...label('Send', s.name, s.key, `Attacks the enemy base on its own.${s.air ? ' Flies.' : ''} |cffffcc00+${s.income} gold every minute.|r`),
  ...button(i % 3, Math.floor(i / 3)), str('ureq', ''),
  int('ugol', 0), int('ulum', s.lumber), int('ufoo', 0), int('ubld', 3),
]

const CAMPS = ['oC01', 'oC02', 'oC03']
const camp = (tier, name, gold, lumber, requires, tip) => [
  ...label(tier === 0 ? 'Build' : 'Upgrade to', name, tier === 0 ? 'C' : 'R', tip),
  ...(tier === 0 ? button(2, 2) : button(3, 0)),
  int('ugol', gold), int('ulum', lumber), int('ubld', 30), str('ureq', requires), str('ures', ''),
  str('utra', SENDS.slice(0, (tier + 1) * 3).map((_, i) => sendId(i)).join(',')), str('uupt', CAMPS[tier + 1] || ''),
]

const units = {
  original: {
    hpea: [...worker('Ahar,Amil,Ahrp', []), str('ubui', 'htow,hhou,hbar,hbla,hwtw,halt,harm,hars,hlum,hgra,oC01')],
    opeo: [...worker('Ahar,Arep,Asal', ['Ropg']), str('ubui', 'ogre,otrb,obar,ofor,oalt,obea,osld,otto,owtw,oC01')],
    uaco: [...worker('Ahar,Arst,Alam,Auns', []), str('ubui', 'unpl,uzig,usep,ugrv,uaod,utod,uslh,ubon,usap,oC01')],
    ewsp: [...worker('Ahar,Adtn,Aren,Ault', ['Reuv']), str('ubui', 'etol,emow,edos,eaom,eate,eaow,eaoe,edob,etrp,oC01')],
    ugho: [str('uabi', 'Acan')], // only workers gather
    ...same(['htow', 'hkee', 'hcas'], hall(null, [])),
    ...same(['ogre', 'ostr', 'ofrt'], hall(null, ['Ropg'])),
    // Argl accepts carried gold and lumber. These halls normally take lumber only.
    ...same(['unpl', 'unp1', 'unp2'], hall('Abgl,Argl', [])),
    ...same(['etol', 'etoa', 'etoe'], hall('Aeat,Aro1,Abdl,Atol,Argl', ['Renb'])),
    ofor: [str('ures', `Rome,Roar,Rora,Rosp,${LUMBER}`)],
    ...Object.fromEntries(TOWER_RACES.map((r) => [r.base,
      [str('ureq', ''), str('uupt', TOWERS.map((_, i) => towerId(r, i)).join(','))]])),
    ugrv: [str('ures', `Rume,Ruar,Rura,Rucr,${LUMBER}`)],
    edob: [str('ures', `Resm,Rema,Resw,Rerh,Reuv,${LUMBER}`), str('uabi', 'Abds,Arlm')],
  },
  custom: {
    ...Object.fromEntries(TOWER_RACES.flatMap((r) => TOWERS.map((t, i) => [`${towerId(r, i)}:${r.model}`, tower(r, t, i)]))),
    ...Object.fromEntries(SENDS.map((s, i) => [`${sendId(i)}:${s.base}`, send(s, i)])),
    'oC01:obar': camp(0, 'War Camp', 100, 50, '', 'Sends units at the enemy base. Every send costs lumber and raises your income.'),
    'oC02:obar': camp(1, 'War Camp II', 300, 150, 'TWN2', 'Unlocks tier 2 sends. Needs a tier 2 town hall.'),
    'oC03:obar': camp(2, 'War Camp III', 700, 400, 'TWN3', 'Unlocks tier 3 sends. Needs a tier 3 town hall.'),
    'n00K:nbal': [
      str('unam', 'Enemy King'), int('uhpm', 6000), unreal('udef', 8), int('ua1b', 70),
      real('usca', 1.6), str('uabi', 'ACce'),
    ],
  },
}

const lumberTip = 'Workers carry 5 more lumber per trip.'
const goldTip = 'Workers carry 3 more gold per trip.'
const upgrades = {
  original: {
    [LUMBER]: [
      str('greq', '', 1), str('greq', '', 2), // normally needs a Keep, then a Castle
      str('gub1', lumberTip, 1), str('gub1', lumberTip, 2),
      int('gbpx', 2), int('gbpy', 2),
    ],
  },
  custom: {
    [`${GOLD}:Rhlh`]: [
      int('glvl', 3), int('gglb', 200), int('gglm', 150), int('glmb', 100), int('glmm', 100),
      int('gtib', 45), int('gtim', 15),
      str('gef1', 'rmin'), unreal('gba1', 3), unreal('gmo1', 3),
      int('gbpx', 1), int('gbpy', 0),
      ...[1, 2, 3].flatMap((n) => [
        str('gnam', `Gold Gathering ${n}`, n), str('gtp1', `Research |cffffcc00G|rold Gathering ${n}`, n),
        str('gub1', goldTip, n), str('ghk1', 'G', n), str('greq', '', n),
        str('gar1', 'ReplaceableTextures\\CommandButtons\\BTNPillage.blp', n),
      ]),
    ],
  },
}

const lua = `SENDS = { ${SENDS.map((s, i) => `{ id = "${sendId(i)}", income = ${s.income}, lumber = ${s.lumber} }`).join(', ')} }\n`

module.exports = { units, upgrades, lua }
