// Towers. Workers build the race's guard tower, which is the first single shot tower (Chubes: no tower that cannot attack).
// It upgrades into its own next tier or into one of four special kinds. All kinds have three tiers (Matt: fewer towers).
// A kind has the same job for every race. Races differ in models, missiles, multipliers and a trait that some kinds gain from tier 2.
const W = 'Abilities\\Weapons\\', S = 'Abilities\\Spells\\', B = 'buildings\\', O = B + 'other\\'
const icon = (name) => `ReplaceableTextures\\CommandButtons\\${name}.blp`
const GROUND = 'ground,structure,debris,item,ward', ALL = 'ground,structure,debris,air,item,ward'

// Tier 1 numbers. Prices are what the upgrade costs. Later tiers multiply them.
const KINDS = [
  { kind: 'Single shot', key: 'Q', icon: 'BTNGuardTower', gold: 150, lumber: 60, attack: 'pierce', weapon: 'missile', damage: 26, sides: 5, cooldown: 0.7, range: 900, targets: ALL, speed: 1800, trait: true, tip: 'Fast shots at one target. Hits ground and air.' },
  { kind: 'Siege', key: 'W', icon: 'BTNCannonTower', gold: 300, lumber: 150, attack: 'siege', weapon: 'artillery', damage: 90, sides: 20, cooldown: 2.5, range: 1150, minRange: 250, targets: 'ground,structure,debris,ward', splash: [75, 150, 250], hits: 'ground,structure,enemy,neutral', speed: 700, trait: true, tip: 'Very long range, big splash. Cannot hit nearby units or air.' },
  { kind: 'Splash', key: 'E', icon: 'BTNFlameTower', gold: 220, lumber: 110, attack: 'magic', weapon: 'msplash', damage: 32, sides: 8, cooldown: 1.3, range: 700, targets: ALL, splash: [100, 175, 250], hits: 'ground,air,structure,enemy,neutral', speed: 900, trait: true, tip: 'Splash damage against groups. Hits ground and air.' },
  { kind: 'Slowing', key: 'R', icon: 'BTNColdTower', gold: 160, lumber: 80, attack: 'magic', weapon: 'missile', damage: 14, sides: 4, cooldown: 0.9, range: 800, targets: ALL, speed: 1200, slow: true, tip: 'Low damage, but slows what it hits. Hits ground and air.' },
  { kind: 'Anti-air', key: 'F', icon: 'BTNFlakCannons', gold: 150, lumber: 60, attack: 'pierce', weapon: 'msplash', damage: 90, sides: 18, cooldown: 0.8, range: 1200, targets: 'air', splash: [100, 200, 300], hits: 'air,enemy,neutral', speed: 1500, tip: 'Splash damage against flyers. Cannot hit ground.' },
  { kind: 'Melee', key: 'S', icon: 'BTNSteelMelee', gold: 120, lumber: 50, attack: 'normal', weapon: 'instant', damage: 72, sides: 12, cooldown: 1, range: 200, targets: GROUND, speed: 0, health: 1.7, trait: true, tip: 'Very short range, high damage and a lot of health. Cannot hit air.' },
]
const STRONGER = 1.1 // health and attack damage of every tower (Chubes). Walls, stubs and gates have the same 10% in objects.js
const POWER = [1, 2.4, 5, 16].map((p) => p * STRONGER), PRICE = [1, 3, 7, 20], HEALTH = [900, 1700, 3000, 6000].map((h) => h * STRONGER), SIZE = [1, 1.1, 1.2, 1.4], NUMERAL = ['', ' II', ' III', '']
const BASE = { gold: 80, lumber: 20 } // part of every tower's price
const GUARD = { gold: 70, lumber: 30 } // the rest of the guard tower's, below every special kind, so an upgrade always costs something
const KEPT = [0, 1, 2, 3, 4] // the kinds in play (Matt: fewer towers). The others stay defined below but are not built.

// Ability recipes. Each gives a base ability, a text and its data for tier n (0 to 2).
// Data entries are [field, column, value]. Extra entries are ordinary fields.
const pick = (values) => (n) => values[n]
const pct = (v) => Math.round(v * 100) + '%'
const recipe = (base, name, art, tip, data, extra = () => []) => ({ base, name, art, tip, data, extra })
const area = (n) => 700 + 100 * n
const reach = (n) => [['unreal', 'aare', area(n)]]
const crit = (name, chance, times) => recipe('ACct', name, 'BTNCriticalStrike', (n) => `${chance[n]}% chance to deal ${times[n]} times damage.`,
  (n) => [['unreal', 'Ocr1', 1, chance[n]], ['unreal', 'Ocr2', 2, times[n]]])
const poison = (name, art, dps) => recipe('Apoi', name, art, (n) => `Attacks poison for ${dps[n]} damage per second for 10 seconds.`,
  (n) => [['unreal', 'Poi1', 1, dps[n]]])
const burn = (name, art, dps, size) => recipe('ANpi', name, art, (n) => `Burns ground enemies within ${size[n]} for ${dps[n]} damage per second.`,
  (n) => [['unreal', 'Eim1', 1, dps[n]]], (n) => [['unreal', 'aare', size[n]], ['string', 'atar', 'ground,enemy,neutral']])
const bolts = (name, art, damage, size) => recipe('Apxf', name, art, (n) => `Also throws bolts at every enemy within ${size[n]}, for ${damage[n]} damage each plus a short burn.`,
  (n) => [['unreal', 'pxf1', 1, damage[n]], ['unreal', 'pxf2', 2, damage[n] / 10]], (n) => [['unreal', 'aare', size[n]]])
const slow = (name, art, amount, dps = [0, 0, 0]) => recipe('Aspo', name, art,
  (n) => `Attacks slow movement by ${pct(amount[n])} and attack speed by ${pct(amount[n] / 2)}${dps[n] ? `, and deal ${dps[n]} damage per second` : ''}.`,
  (n) => [['unreal', 'Spo1', 1, dps[n]], ['unreal', 'Spo2', 2, amount[n]], ['unreal', 'Spo3', 3, amount[n] / 2]], () => [['string', 'atar', 'air,ground']])
const slowAura = (name, amount) => recipe('Aasl', name, 'BTNSlow', (n) => `Enemies within ${area(n)} move ${pct(amount[n])} slower.`,
  (n) => [['unreal', 'Slo1', 1, -amount[n]]], reach)
const armor = (name, values) => recipe('ACav', name, 'BTNDevotion', (n) => `Allies within ${area(n)} have ${values[n]} more armor.`, (n) => [['unreal', 'Had1', 1, values[n]]], reach)
const mana = (name, values) => recipe('ACba', name, 'BTNBrilliance', (n) => `Allies within ${area(n)} regain ${values[n]} more mana per second.`, (n) => [['unreal', 'Hab1', 1, values[n]]], reach)
const drums = (name, values) => recipe('Aakb', name, 'BTNDrum', (n) => `Allies within ${area(n)} deal ${pct(values[n])} more damage.`, (n) => [['unreal', 'Akb1', 1, values[n]]], reach)
const thorns = (name, values) => recipe('ACah', name, 'BTNThorns', (n) => `Enemies that hit nearby allies in melee take back ${pct(values[n])} of the damage.`,
  (n) => [['unreal', 'Eah1', 1, values[n]], ['int', 'Eah2', 2, 1]], reach)
const haste = (name, values) => recipe('SCae', name, 'BTNCommand', (n) => `Allies within ${area(n)} attack ${pct(values[n])} faster and move ${pct(values[n] / 2)} faster.`,
  (n) => [['unreal', 'Oae1', 1, values[n] / 2], ['unreal', 'Oae2', 2, values[n]]], reach)
const leech = (name, values) => recipe('ACvp', name, 'BTNVampiricAura', (n) => `Allied melee units within ${area(n)} heal for ${pct(values[n])} of their damage.`, (n) => [['unreal', 'Uav1', 1, values[n]]], reach)
const unholy = (name, values) => recipe('ACua', name, 'BTNUnholyAura', (n) => `Allies within ${area(n)} move ${pct(values[n])} faster and regain ${values[n] * 10} more health per second.`,
  (n) => [['unreal', 'Uau1', 1, values[n]], ['unreal', 'Uau2', 2, values[n] * 10]], reach)
const heal = (name, values) => recipe('Aoar', name, 'BTNHealingWard', (n) => `Living allies within ${area(n)} regain ${pct(values[n])} of their health per second.`, (n) => [['unreal', 'Oar1', 1, values[n]]], reach)
const chill = slowAura('Chilling Air', [0, 0.1, 0.15])
const barrage = (damage, extra, range, missile) => recipe('Aroc', 'Multishot', 'BTNImprovedBows', (n) => `Every attack also shoots up to ${extra[n]} enemies nearby for ${damage} damage each.`,
  (n) => [['unreal', 'Efk1', 1, damage], ['unreal', 'Efk2', 2, damage * extra[n]], ['int', 'Efk3', 3, extra[n]]],
  () => [['unreal', 'aare', range], ['string', 'atar', 'ground,air,structure,enemy,neutral'], ['string', 'amat', missile], ['int', 'amsp', 1500]])
const kindle = (name, art, step, blast) => recipe('ANic', name, art, (n) => `Every hit in a row on the same enemy deals ${step[n]} more damage. Enemies that die burning explode for ${blast[n]}.`,
  (n) => [['unreal', 'Nic1', 1, step[n]], ['unreal', 'Nic2', 2, blast[n]], ['unreal', 'Nic3', 3, 100], ['unreal', 'Nic4', 4, blast[n] / 2], ['unreal', 'Nic5', 5, 180], ['unreal', 'Nic6', 6, 0.2]],
  () => [['int', 'aher', 0], ['int', 'alev', 1], ['unreal', 'adur', 4], ['unreal', 'ahdu', 4]])
const slivers = recipe('Acor', 'Splinters', 'BTNCorpseExplode', (n) => `Splinters fly off the target for ${[0, 12, 30][n]} damage a second.`,
  (n) => [['unreal', 'Cor1', 1, [0, 12, 30][n]]],
  () => [['string', 'atar', 'ground,air,structure,enemy,neutral']])
const feedback = recipe('Afbk', 'Feedback', 'BTNManaBurn', (n) => `Burns ${[20, 45, 90, 250][n]} mana per hit, dealing that much damage. Extra damage to summoned units.`,
  (n) => [['unreal', 'fbk1', 1, [20, 45, 90, 250][n]], ['unreal', 'fbk3', 3, [8, 18, 36, 100][n]], ['unreal', 'fbk5', 5, [20, 50, 110, 300][n]]])

// Models: path, scale, launch height, animation names (a second name is used from tier 2).
const human = (anim) => [B + 'human\\HumanTower\\HumanTower', 1, 150, anim]
const defense = (n, scale = 1) => [O + 'TowerDefenseTower\\TowerDefenseTower', scale, 140, n, 'upgrade,' + n]
const watch = [B + 'orc\\WatchTower\\WatchTower', 1, 135], burrow = [B + 'orc\\TrollBurrow\\TrollBurrow', 0.7, 60]
const protector = [B + 'nightelf\\AncientProtector\\AncientProtector', 0.75, 200], corrupted = [B + 'demon\\CorruptedAncientProtector\\CorruptedAncientProtector', 0.75, 150]
const elven = [O + 'ElvenGuardTower\\ElvenGuardTower', 1, 255], elvenFire = [O + 'ElvenGuardFireTower\\ElvenGuardFireTower', 1, 255]
const elvenMagic = [O + 'ElvenGuardMagicTower\\ElvenGuardMagicTower', 1, 255], dalaran = [O + 'DalaranGuardTower\\DalaranGuardTower', 1, 255]
const ziggurat = (anim) => [B + 'undead\\Ziggurat\\Ziggurat', 0.7, 105, anim]
const tidal = [B + 'naga\\TidalGuardian\\TidalGuardian', 1, 85], coral = [B + 'naga\\CoralBed\\CoralBed', 0.7, 60], azshara = [B + 'naga\\ShrineOfAshjara\\ShrineOfAshjara', 0.35, 90]
// Any other building as a tower. Width and height are its size in the game, and it is scaled down to fit.
const fit = (path, width, height, tall = 240) => {
  const scale = Math.min(190 / width, tall / height)
  return [B + path, Math.round(scale * 100) / 100, Math.round(height * scale * 0.7)]
}
const murloc = fit('other\\MurlocHut0\\MurlocHut0', 174, 209), hut = fit('other\\DraneiHut0\\DraneiHut0', 310, 228), stand = fit('other\\FruitStand\\FruitStand', 327, 233)

const M = {
  keg: W + 'BrewmasterMissile\\BrewmasterMissile.mdl', rocket: W + 'RocketMissile\\RocketMissile.mdl',
  arrow: W + 'GuardTowerMissile\\GuardTowerMissile.mdl', cannon: W + 'CannonTowerMissile\\CannonTowerMissile.mdl', boulder: W + 'catapult\\catapultmissile.mdl',
  root: W + 'AncientProtectorMissile\\AncientProtectorMissile.mdl', fire: W + 'FireBallMissile\\FireBallMissile.mdl', dragon: W + 'RedDragonBreath\\RedDragonMissile.mdl',
  frost: W + 'ZigguratFrostMissile\\ZigguratFrostMissile.mdl', lich: W + 'LichMissile\\LichMissile.mdl', bolt: W + 'FarseerMissile\\FarseerMissile.mdl', spirit: W + 'ZigguratMissile\\ZigguratMissile.mdl',
  spear: W + 'huntermissile\\huntermissile.mdl', flak: W + 'GyroCopter\\GyroCopterMissile.mdl', green: W + 'GreenDragonMissile\\GreenDragonMissile.mdl', moon: W + 'AncestralGuardianMissile\\AncestralGuardianMissile.mdl',
  naga: W + 'NagaArrowMissile\\NagaArrowMissile.mdl', murgul: W + 'MurgulMagicMissile\\MurgulMagicMissile.mdl', necro: W + 'NecromancerMissile\\NecromancerMissile.mdl',
  quill: W + 'BristleBackMissile\\BristleBackMissile.mdl',
  death: S + 'Undead\\OrbOfDeath\\OrbOfDeathMissile.mdl', coil: S + 'Undead\\DeathCoil\\DeathCoilMissile.mdl', acid: S + 'NightElf\\CorrosiveBreath\\CorrosiveBreathMissile.mdl',
}
const skins = require('./defense-skins')
const NONE = [255, 255, 255], RED = [255, 120, 120], BLUE = [140, 180, 255], GREEN = [140, 255, 150], GOLD = [255, 225, 130], PURPLE = [200, 140, 255], ORANGE = [255, 170, 110]

// Special attack and support tower. `more` changes the kind's numbers.
const special = (key, art, more) => ({ key, icon: art, gold: 280, lumber: 160, attack: 'magic', weapon: 'missile', damage: 34, sides: 8, cooldown: 1, range: 850, targets: ALL, speed: 1200, ...more })
const GOLD_BONUS = [25, 50, 100], GOLD_RANGE = [800, 900, 1000]
const RESEARCH = ['R0TD', 'R0TA', 'R0TR'] // at every town hall
// The same for every race, apart from looks and multipliers.
const SHARED = [
  { kind: 'Multishot', key: 'Z', icon: 'BTNImprovedBows', gold: 240, lumber: 120, attack: 'pierce', weapon: 'missile', damage: 18, sides: 4, cooldown: 1, range: 750, targets: ALL, speed: 1500, multishot: [2, 4, 6],
    tip: 'Shoots several enemies at once. Hits ground and air.' },
  { kind: 'Gold', key: 'X', icon: 'BTNChestOfGold', gold: 200, lumber: 100, attack: 'pierce', weapon: 'missile', damage: 12, sides: 3, cooldown: 1, range: 700, targets: ALL, speed: 1200,
    tip: (n) => `Your kills within ${GOLD_RANGE[n]} of it pay ${GOLD_BONUS[n]}% more gold, at least 1. Only your best one nearby counts.` },
  { kind: 'Research', key: 'C', icon: 'BTNArcaniteArchitecture', gold: 200, lumber: 100, research: true },
]
const support = (art) => ({ kind: 'Support', key: 'F', icon: art, gold: 200, lumber: 100, attack: 'magic', weapon: 'missile', damage: 20, sides: 5, cooldown: 1.2, range: 800, targets: ALL, speed: 900,
  tip: 'Strengthens allies around it and reveals invisible enemies.' })
const chain = [3, 5, 7, 12]

// `final` is the special tower's fourth tier. looks: single shot to support, then multishot, gold, research, each [name, model, tint, missile].
const TOWERS = [
  { code: 'H', worker: 'hpea', race: 'Human', damage: 1, price: 1, health: 1, slow: slow('Frost Shot', 'BTNFrost', [0.25, 0.35, 0.45]),
    trait: crit('Marksmanship', [0, 15, 20], [0, 2, 2.5]),
    looks: [['Guard Tower', human('upgrade,first'), NONE, M.arrow], ['Cannon Tower', human('upgrade,second'), NONE, M.cannon], ['Flame Spire', elvenFire, NONE, M.dragon],
      ['Frost Tower', defense('fourth'), NONE, M.lich], ['Flak Tower', elven, NONE, M.flak], ['Militia Tower', fit('human\\humanbarracks\\humanbarracks', 376, 214), GOLD],
      ['Arcane Tower', human('upgrade,third'), NONE, M.death], ['Sanctum Tower', dalaran, NONE, M.bolt], ['Volley Tower', elvenMagic, BLUE, M.arrow],
      ['Tax Office', fit('other\\citybuildingsmall0_0\\citybuildingsmall0_0', 368, 332), ORANGE, M.arrow], ['Engineer\'s Tower', fit('human\\workshop\\workshop', 273, 186), GOLD]],
    final: 'Archmage\'s Spire',
    special: special('D', 'BTNHumanArcaneTower', { tip: 'Magic damage that burns mana.' }), specialAbilities: [feedback], support: support('BTNDalaranGuardTower'), auras: [armor('Sanctuary', [3, 6, 10]), mana('Clarity', [1, 2, 4])] },
  { code: 'O', worker: 'opeo', race: 'Orc', damage: 1.1, price: 1.1, health: 1.15, slow: slow('Crippling Spears', 'BTNEnsnare', [0.25, 0.35, 0.45]),
    trait: recipe('ACbh', 'Concussion', 'BTNBash', (n) => `${[0, 10, 15][n]}% chance to stun ground units for a second and deal ${[0, 25, 60][n]} extra damage.`,
      (n) => [['unreal', 'Hbh1', 1, [0, 10, 15][n]], ['unreal', 'Hbh3', 3, [0, 25, 60][n]]], () => [['unreal', 'adur', 1], ['unreal', 'ahdu', 0.5]]),
    looks: [['Watch Tower', watch, NONE, M.arrow], ['Boulder Tower', defense('second'), NONE, M.boulder], ['Firepot Tower', defense('third'), NONE, M.fire],
      ['Hamstring Tower', fit('other\\foresttrollhut0\\foresttrollhut0', 313, 159), BLUE, M.spear], ['Skyspear Tower', fit('orc\\beastiary\\beastiary', 380, 226), GREEN, M.spear], ['Spiked Bunker', burrow, NONE],
      ['Lightning Totem', defense('first'), NONE, M.bolt], ['War Drum Tower', fit('orc\\spiritlodge\\spiritlodge', 267, 299), GOLD, M.spear], ['Axe Thrower Tower', fit('orc\\orcbarracks\\orcbarracks', 321, 219), RED, M.spear],
      ['Plunder Post', fit('other\\taurentent\\taurentent', 221, 179), ORANGE, M.spear], ['War Council', fit('orc\\greathall\\greathall', 494, 262), GOLD]],
    final: 'Storm Citadel',
    special: special('D', 'BTNEnergyTower', { weapon: 'mbounce', bounces: chain, damage: 30, tip: 'Lightning that jumps between enemies.' }), specialAbilities: [], support: support('BTNDrum'), auras: [drums('War Drums', [0.1, 0.2, 0.35])] },
  { code: 'E', worker: 'ewsp', race: 'Night Elf', damage: 0.95, price: 1, health: 1, reach: 75, slow: slow('Entangling Sap', 'BTNEntanglingRoots', [0.25, 0.35, 0.45]),
    trait: poison('Nightshade', 'BTNEnvenomedSpear', [0, 12, 30]),
    looks: [['Ancient Protector', protector, NONE, M.root], ['Ancient Hurler', fit('nightelf\\ancientofwar\\ancientofwar', 348, 342), ORANGE, M.root], ['Moonfire Spire', elvenMagic, NONE, M.moon],
      ['Sapvine Ancient', fit('nightelf\\ancientoflore\\ancientoflore', 314, 320), BLUE, M.green], ['Skywatch Spire', elven, GREEN, M.moon], ['Ancient Brawler', corrupted, GOLD],
      ['Starfall Spire', fit('nightelf\\chimaeraroost\\chimaeraroost', 283, 343), PURPLE, M.moon], ['Thorn Ancient', fit('nightelf\\ancientofwonder\\ancientofwonder', 291, 309), GREEN, M.root], ['Glaive Spire', fit('nightelf\\huntershall\\huntershall', 294, 282), NONE, M.moon],
      ['Moonwell Spire', fit('nightelf\\moonwell\\moonwell', 376, 186), GOLD, M.moon], ['Ancient of Knowledge', fit('nightelf\\treeoflife\\treeoflife', 319, 404), PURPLE]],
    final: 'Heart of the Stars',
    special: special('D', 'BTNStarFall', { damage: 24, tip: 'Fires at its target and throws bolts at every other enemy in reach.' }), specialAbilities: [bolts('Falling Stars', 'BTNStarFall', [15, 36, 75, 230], [600, 700, 800, 900])],
    support: support('BTNThorns'), auras: [thorns('Thorns', [0.2, 0.4, 0.7]), heal('Renewal', [0.005, 0.01, 0.015])] },
  { code: 'U', worker: 'uaco', race: 'Undead', damage: 1, price: 1, health: 1, slow: slow('Grave Chill', 'BTNFrost', [0.3, 0.4, 0.5]),
    trait: slow('Numbing Cold', 'BTNFrost', [0, 0.1, 0.15], [0, 5, 14]),
    looks: [['Spirit Tower', ziggurat('upgrade,first'), NONE, M.spirit], ['Corpse Thrower', fit('undead\\graveyard\\graveyard', 282, 245), GREEN, M.boulder], ['Death Tower', defense('fifth'), NONE, M.acid],
      ['Nerubian Tower', ziggurat('upgrade,second'), NONE, M.frost], ['Gargoyle Perch', fit('undead\\boneyard\\boneyard', 386, 271), BLUE, M.spirit], ['Bone Crusher', fit('undead\\crypt\\crypt', 337, 321), GOLD],
      ['Plague Tower', fit('undead\\slaughterhouse\\slaughterhouse', 267, 343), GREEN, M.coil], ['Blood Obelisk', fit('undead\\altarofdarkness\\altarofdarkness', 277, 189), RED, M.necro], ['Bone Volley Tower', fit('other\\nerubianziggurat\\nerubianziggurat', 235, 110), PURPLE, M.spirit],
      ['Tomb Robber Spire', fit('undead\\sacrificialpit\\sacrificialpit', 320, 111), ORANGE, M.spirit], ['Forbidden Library', fit('undead\\templeofthedamned\\templeofthedamned', 315, 214), PURPLE]],
    final: 'Throne of Plague',
    special: special('D', 'BTNPlagueCloud', { damage: 26, tip: 'Sickens every ground enemy around it.' }), specialAbilities: [burn('Plague', 'BTNPlagueCloud', [12, 30, 65, 200], [450, 525, 600, 750])], support: support('BTNVampiricAura'), auras: [leech('Blood Thirst', [0.15, 0.25, 0.4])] },
  { code: 'B', worker: 'oB00', race: 'Blood Orc', damage: 0.85, price: 1.05, health: 1.05, chaos: true, slow: slow('Fel Shackles', 'BTNCripple', [0.25, 0.35, 0.45]),
    trait: burn('Fel Fire', 'BTNImmolationOn', [0, 10, 25], [0, 250, 300]),
    looks: [['Blood Tower', watch, [255, 90, 90], M.spear], ['Demolisher Tower', defense('second'), RED, M.boulder], ['Hellfire Tower', defense('third'), RED, M.fire],
      ['Shackle Tower', fit('orc\\altarofstorms\\altarofstorms', 274, 215), PURPLE, M.necro], ['Wyvern Slayer', fit('other\\dragonbuildingblack\\dragonbuildingblack', 353, 214), ORANGE, M.spear], ['Fel Bunker', burrow, RED],
      ['Chaos Tower', defense('fifth'), RED, M.fire], ['Fury Totem', corrupted, RED, M.fire], ['Blade Storm Tower', fit('orc\\warmill\\warmill', 292, 144), [200, 60, 60], M.spear],
      ['Blood Tithe Post', fit('other\\fountainoflifeblood\\fountainoflifeblood', 369, 153), GOLD, M.spear], ['Warlock\'s Den', fit('demon\\demongate\\demongate', 567, 521), PURPLE]],
    final: 'Doom Spire',
    special: special('D', 'BTNOrbOfDarkness', { gold: 350, lumber: 200, attack: 'chaos', weapon: 'msplash', damage: 53, sides: 10, cooldown: 1.6, range: 700, splash: [75, 150, 225], hits: 'ground,air,structure,enemy,neutral', speed: 900,
      tip: 'Heavy chaos splash damage, full strength against every armor type.' }), specialAbilities: [burn('Hellfire', 'BTNImmolationOn', [8, 20, 45, 150], [300, 350, 400, 500])], support: support('BTNCommand'), auras: [haste('Fury', [0.1, 0.2, 0.3])] },
  { code: 'N', worker: 'oN00', race: 'Naga', damage: 1.25, price: 1.3, health: 1.2, slow: slow('Riptide', 'BTNFrost', [0.25, 0.35, 0.45]),
    trait: poison('Sea Venom', 'BTNEnvenomedSpear', [0, 14, 35]),
    looks: [['Tidal Guardian', tidal, NONE, M.bolt], ['Coral Mortar', fit('naga\\spawninggrounds\\spawninggrounds', 318, 207), ORANGE, M.cannon], ['Tidebreaker', fit('other\\fountainofmana\\fountainofmana', 392, 198), BLUE, M.lich],
      ['Riptide Spire', defense('fourth'), BLUE, M.frost], ['Couatl Nest', fit('other\\elvenfishvillagebuilding1\\elvenfishvillagebuilding1', 295, 540), GREEN, M.naga], ['Razor Reef', coral, RED],
      ['Maelstrom', defense('first'), PURPLE, M.naga], ['Shrine of the Queen', azshara, NONE, M.bolt], ['Trident Battery', fit('naga\\altarofdepths\\altarofdepths', 292, 209), GOLD, M.naga],
      ['Pearl Bed', fit('other\\icecrowntreasurebox\\icecrowntreasurebox', 188, 202), GOLD, M.naga], ['Sunken Archive', fit('naga\\templeoftides\\templeoftides', 494, 335), PURPLE]],
    final: 'Eye of the Deep',
    special: special('D', 'BTNTidalGuardian', { damage: 32, tip: 'Magic damage, and drags at everything around it.' }), specialAbilities: [slowAura('Undertow', [0.15, 0.25, 0.35, 0.5])], support: support('BTNShrineOfAszhara'), auras: [heal('Healing Tides', [0.0075, 0.015, 0.025]), mana('Tidal Mana', [0.5, 1, 2])] },
  { code: 'M', worker: 'oM00', race: 'Murloc', damage: 0.75, price: 0.65, health: 0.75, slow: slow('Sticky Slime', 'BTNSlowPoison', [0.2, 0.3, 0.4]),
    trait: poison('Fish Rot', 'BTNSlowPoison', [0, 8, 20]),
    looks: [['Spear Hut', murloc, NONE, M.spear], ['Rock Lobber', fit('other\\murlochut1\\murlochut1', 206, 275), ORANGE, M.boulder], ['Bubble Hut', fit('other\\gnollhut\\gnollhut', 256, 134), BLUE, M.murgul],
      ['Slime Hut', fit('other\\gnollhut2\\gnollhut2', 246, 136), GREEN, M.acid], ['Gull Hunter Hut', fit('other\\elvenfishvillagebuilding0\\elvenfishvillagebuilding0', 271, 362), NONE, M.spear], ['Fin Slapper', fit('other\\foresttrollhut1\\foresttrollhut1', 206, 130), RED],
      ['Slime Sprayer', fit('other\\elvenfishvillagebuildingruined2\\elvenfishvillagebuildingruined2', 216, 180), GREEN, M.acid], ['Mrgl Totem', fit('other\\centaurtent1\\centaurtent1', 248, 298), PURPLE, M.murgul], ['Many Spear Hut', fit('other\\pigfarm\\pigfarm', 251, 177), GOLD, M.spear],
      ['Shiny Hut', fit('other\\icetrollhut0\\icetrollhut0', 259, 157), GOLD, M.murgul], ['Thinking Hut', fit('other\\elvenfishvillagebuildingruined1\\elvenfishvillagebuildingruined1', 294, 445), PURPLE]],
    final: 'The Great Mrgl',
    special: special('D', 'BTNMurlocMutant', { weapon: 'mbounce', bounces: [3, 4, 6, 10], damage: 26, tip: 'Slime that splatters from enemy to enemy and poisons the first one.' }), specialAbilities: [poison('Slime', 'BTNSlowPoison', [6, 16, 36, 110])],
    support: support('BTNUnholyAura'), auras: [unholy('Mrglglgl', [0.1, 0.2, 0.3])] },
  { code: 'D', worker: 'oD00', race: 'Draenei', damage: 0.95, price: 1.1, health: 1.4, slow: slow('Crystal Shackles', 'BTNFrost', [0.25, 0.35, 0.45]),
    trait: bolts('Crystal Shards', 'BTNStarFall', [0, 10, 24], [0, 350, 450]),
    looks: [['Crystal Tower', hut, NONE, M.bolt], ['Crystal Mortar', fit('other\\draneihut1\\draneihut1', 305, 336), ORANGE, M.cannon], ['Prism Hut', fit('other\\arcaneobservatory\\arcaneobservatory', 474, 743), BLUE, M.moon],
      ['Shackle Hut', fit('other\\powergenerator\\powergenerator', 225, 268), BLUE, M.lich], ['Sky Lance', fit('other\\bridgeobelisk\\bridgeobelisk', 160, 326), GREEN, M.bolt], ['Vindicator Post', fit('other\\chieftainhut\\chieftainhut', 289, 308), RED],
      ['Focusing Crystal', defense('first'), PURPLE, M.green], ['Naaru Shrine', fit('other\\fountainofpower\\fountainofpower', 369, 153), GOLD, M.moon], ['Shard Hut', fit('other\\waygate\\waygate', 531, 350), PURPLE, M.bolt],
      ['Gem Cutter Hut', fit('other\\merchant\\merchant', 348, 322), GOLD, M.moon], ['Hall of Study', fit('other\\magetower\\magetower', 299, 227), BLUE]],
    final: 'Light of Argus',
    special: special('D', 'BTNEnergyTower', { damage: 95, sides: 20, cooldown: 2.2, range: 1100, tip: 'Slow, heavy shots from far away.' }), specialAbilities: [crit('Focus', [20, 25, 30, 35], [2, 2.5, 3, 4])],
    support: support('BTNDevotion'), auras: [armor('Light of the Naaru', [2, 4, 7]), heal('Holy Radiance', [0.005, 0.01, 0.015])] },
  { code: 'P', worker: 'oP00', race: 'Pandaren', damage: 1.05, price: 1.05, health: 1.1, slow: slow('Strong Drink', 'BTNStrongDrink', [0.25, 0.35, 0.45]),
    trait: kindle('Burning Brew', 'BTNIncinerate', [0, 1, 3], [0, 20, 50]),
    looks: [['Keg Tower', fit('other\\magetower\\magetower', 299, 227), NONE, M.keg], ['Firework Mortar', defense('second'), GREEN, M.rocket], ['Dragon Breath Tower', defense('third'), GREEN, M.dragon],
      ['Strong Drink Stand', stand, BLUE, M.keg], ['Kite Cutter Tower', fit('other\\harpynest\\harpynest', 247, 327), BLUE, M.rocket], ['Sparring Post', fit('other\\mercenary\\mercenary', 302, 271), NONE],
      ['Firecracker Tower', fit('other\\dragonbuildinggreen\\dragonbuildinggreen', 341, 225), RED, M.rocket], ['Tea House', fit('other\\arcaneobservatory\\arcaneobservatory', 474, 743), GREEN, M.moon], ['Hundred Kegs Tower', fit('other\\tavern\\tavern', 296, 231), GOLD, M.keg],
      ['Market Stall', fit('other\\merchant\\merchant', 348, 322), GOLD, M.keg], ['Scroll Library', fit('other\\elvenvillagebuilding1\\elvenvillagebuilding1', 254, 320), PURPLE]],
    final: 'Celestial Fireworks',
    special: special('D', 'BTNFlare', { damage: 9, sides: 2, cooldown: 0.25, speed: 1800, tip: 'Never stops firing.' }), specialAbilities: [slow('Dazzle', 'BTNFlare', [0.1, 0.15, 0.2, 0.3], [0, 0, 0, 0])],
    support: support('BTNTavern'), auras: [haste('Festival Spirit', [0.08, 0.15, 0.25]), heal('Soothing Tea', [0.005, 0.01, 0.015])] },
  { code: 'S', worker: 'oS00', race: 'Satyr', damage: 0.95, price: 1, health: 0.9, slow: slow('Clinging Hex', 'BTNCripple', [0.25, 0.35, 0.45]),
    trait: crit('Cruel Eye', [0, 15, 25], [0, 2, 2.5]),
    looks: [['Claw Spitter', corrupted, NONE, M.green], ['Rot Hurler', defense('second'), NONE, M.root], ['Nightmare Pool', defense('third'), NONE, M.necro], ['Hex Totem', protector, NONE, M.spirit], ['Wing Shredder', watch, NONE, M.green], ['Blade Trap', burrow, NONE],
      ['Many Eyes', corrupted, NONE, M.green], ['Idol of Whispers', burrow, NONE, M.spirit], ['Storm of Claws', watch, NONE, M.green], ['Hoard Stump', burrow, NONE, M.green], ['Hollow Tree', burrow, NONE]],
    final: 'Eye of the Nightmare',
    special: special('D', 'BTNShadowStrike', { damage: 13, sides: 3, cooldown: 0.4, speed: 1600, tip: 'Strikes without pause.' }), specialAbilities: [], support: support('BTNCommand'), auras: [haste('Frantic Whispers', [0.1, 0.18, 0.28])] },
  { code: 'Y', worker: 'oY00', race: 'High Elf', damage: 0.9, price: 1.05, health: 0.85, reach: 150, slow: slow('Binding Light', 'BTNLightningShield', [0.25, 0.35, 0.45]),
    trait: kindle('Searing Sunlight', 'BTNLiquidFire', [0, 1, 2], [0, 20, 45]),
    looks: [['Longbow Spire', elven, NONE, M.arrow], ['Sunstone Thrower', elvenFire, NONE, M.cannon], ['Prism of Dawn', elvenFire, NONE, M.fire], ['Moonwell Spire', elvenMagic, NONE, M.moon], ['Hawk Roost', elven, NONE, M.naga], ['Blade Garden', burrow, NONE],
      ['Star Spire', elvenMagic, NONE, M.bolt], ['Beacon', dalaran, NONE, M.bolt], ['Archer Gallery', elven, NONE, M.arrow], ['Gilded Vault', elven, NONE, M.arrow], ['Archive', dalaran, NONE]],
    final: 'Eye of the Sun',
    special: special('D', 'BTNStarfall', { tip: 'Strikes from very far away.' }), specialAbilities: [], support: support('BTNDalaranGuardTower'), auras: [armor('Ward of Light', [2, 4, 7])] },
  { code: 'Q', worker: 'oQ00', race: 'Quilboar', damage: 1, price: 0.95, health: 0.95, slow: slow('Snagging Briars', 'BTNEnsnare', [0.25, 0.35, 0.45]),
    trait: slivers,
    looks: [['Quill Tower', watch, NONE, M.quill], ['Boulder Tusk', defense('second'), NONE, M.boulder], ['Ember Cauldron', defense('third'), NONE, M.fire], ['Briar Snare', protector, NONE, M.quill], ['Wing Skewer', watch, NONE, M.quill], ['Thorn Pit', burrow, NONE],
      ['Great Thorn', corrupted, NONE, M.quill], ['Totem of the Boar', burrow, NONE, M.quill], ['Thousand Quills', watch, NONE, M.quill], ['Loot Heap', burrow, NONE, M.quill], ['Mud Den', burrow, NONE]],
    final: 'Mother Bramble',
    special: special('D', 'BTNThorns', { tip: 'Magic damage.' }), specialAbilities: [], support: support('BTNThorns'), auras: [thorns('Briar Wall', [0.2, 0.4, 0.7])] },
  { code: 'Z', worker: 'oZ00', race: 'Bandit', damage: 0.95, price: 0.95, health: 0.95, slow: slow('Weighted Nets', 'BTNEnsnare', [0.25, 0.35, 0.45]),
    trait: crit('Cheap Shot', [0, 12, 16], [0, 2.5, 3]),
    looks: [['Lookout', watch, NONE, M.arrow], ['Stolen Mortar', human('upgrade,second'), NONE, M.cannon], ['Tar Kettle', defense('third'), NONE, M.fire], ['Net Thrower', burrow, NONE, M.spear], ['Fowler', watch, NONE, M.arrow], ['Trapdoor', burrow, NONE],
      ['Wishing Well', dalaran, NONE, M.bolt], ['Signal Post', watch, NONE, M.arrow], ['Volley Nest', watch, NONE, M.arrow], ['Hollow Oak', burrow, NONE, M.arrow], ['Forgery', burrow, NONE]],
    final: 'The Long Arm',
    special: special('D', 'BTNClusterRockets', { tip: 'Fireworks. Magic damage.' }), specialAbilities: [], support: support('BTNCommand'), auras: [drums('Merry Songs', [0.1, 0.2, 0.35])] },
]

const baseId = (r) => towerId(r, 0, 0)
const towerId = (r, line, tier) => `t${r.code}${(line + 1).toString(36)}${tier + 1}`

function build({ str, int, real, unreal, label, button }) {
  const units = {}, abilities = {}, upgrades = {}
  // Our own models (Matt), made for each race, kind and tier. The game models in `looks` are for the kinds not in play.
  const own = (r, name) => [str('umdl', skins.fileOf(r.code, name)), real('usca', 1), str('uani', ''), unreal('ulpz', skins.launch[`${r.code}-${name}`]), str('ushb', ''), int('uclr', 255), int('uclg', 255), int('uclb', 255)]
  const skin = ([path, scale, launch, anim = '', later], tint, tier) => [
    str('umdl', path), real('usca', Math.round(scale * SIZE[tier] * 100) / 100), str('uani', tier && later ? later : anim), unreal('ulpz', launch), str('ushb', ''),
    int('uclr', tint[0]), int('uclg', tint[1]), int('uclb', tint[2]),
  ]
  for (const r of TOWERS) {
    // One copy of an ability per race, slot and tier.
    const learn = (ab, slot, n, x) => {
      const id = `X${r.code}${slot}${n + 1}`
      abilities[`${id}:${ab.base}`] = [
        str('anam', ab.name), int('abpx', x), int('abpy', 2), str('aart', icon(ab.art)), str('areq', ''),
        str('atp1', ab.name, 1), str('aub1', ab.tip(n), 1),
        ...ab.data(n).map(([type, field, column, value]) => ({ id: field, type, level: 1, column, value })),
        ...ab.extra(n).map(([type, field, value]) => ({ id: field, type, level: ['amat', 'amsp', 'aher', 'alev'].includes(field) ? 0 : 1, column: 0, value })),
      ]
      return id
    }
    const kinds = [...KINDS, { kind: 'Special', ...r.special }, r.support, ...SHARED]
    kinds.forEach((k, line) => {
      if (!KEPT.includes(line)) return
      const [name, model, tint, missile] = r.looks[line]
      const top = k.research ? 0 : line === 6 ? 3 : 2
      for (let n = 0; n <= top; n++) {
        const learned = k.slow ? [learn(r.slow, 'S', n, 0), ...(n ? [learn(chill, 'C', n, 1)] : [])]
          : k.multishot ? [learn(barrage(Math.round(k.damage * r.damage * POWER[n]), k.multishot, k.range + (r.reach || 0) + 50 * n, missile), 'M', n, 0)] : k.trait && n ? [learn(r.trait, 'T', n, 0)]
          : line === 6 ? r.specialAbilities.map((a, i) => learn(a, 'ab'[i], n, i)) : line === 7 ? [...r.auras.map((a, i) => learn(a, 'yz'[i], n, i)), 'Adtg'] : []
        const price = (v) => Math.round(v * r.price * PRICE[n] / 5) * 5
        const damage = Math.round(k.damage * r.damage * POWER[n]), sides = Math.max(1, Math.round(k.sides * POWER[n]))
        const range = k.range + (line === 5 ? 0 : (r.reach || 0) + 50 * n)
        const dps = Math.round((damage + (sides + 1) / 2) / k.cooldown)
        if (k.research) {
          units[`${towerId(r, line, n)}:hwtw`] = [
            ...label('Upgrade to', name, k.key, '|cffffcc00Research.|r Improves the damage, health and speed of all your towers. Does not attack. You only need one, and keep what it learned if it falls.'),
            ...button(line % 4, 0), str('uico', icon(k.icon)), ...skin(model, tint, n), str('ureq', ''), str('uupt', ''), str('uabi', 'Abds'), str('ures', RESEARCH.join(',')),
            int('ugol', BASE.gold + price(k.gold)), int('ulum', BASE.lumber + price(k.lumber)), int('uhpm', Math.round(HEALTH[n] * r.health / 10) * 10),
          ]
          continue
        }
        const guard = line === 0 && n === 0, cost = guard ? GUARD : k
        const tip = typeof k.tip === 'function' ? k.tip(n) : k.tip
        units[`${towerId(r, line, n)}:hgtw`] = [
          ...label(guard ? 'Build' : 'Upgrade to', n === 3 ? r.final : name + NUMERAL[n], n ? 'U' : guard ? 'W' : k.key, `|cffffcc00${n === 3 ? 'Final tower' : k.kind}.|r ${tip}${guard ? ' Upgrades into siege, splash, slowing and anti-air towers, or a stronger one of its own.' : ''}|n${dps} damage per second${k.splash || k.bounces ? ' to each target' : ''}, ${range} range.`),
          ...(guard ? button(0, 0) : n ? button(0, 1) : button(line % 4, line > 7 ? 0 : 1 + Math.floor(line / 4))), str('uico', icon(skins.KIND_NAMES[line] ? `BTNEg${r.code}${skins.KIND_NAMES[line]}${n + 1}` : k.icon)), ...(skins.KIND_NAMES[line] ? own(r, skins.KIND_NAMES[line] + (n + 1)) : skin(model, tint, n)),
          str('ureq', ['', 'TWN2', 'TWN3', 'TWN3'][n]), str('upgr', [...RESEARCH, 'Rgfo'].join(',')), str('uupt', [...(n < top ? [towerId(r, line, n + 1)] : []), ...(guard ? KEPT.slice(1).map((i) => towerId(r, i, 0)) : [])].join(',')),
          int('ugol', BASE.gold + price(cost.gold)), int('ulum', BASE.lumber + price(cost.lumber)), int('uhpm', Math.round(HEALTH[n] * r.health * (k.health || 1) / 10) * 10),
          str('uabi', ['Abds', ...learned].join(',')), unreal('udup', 1), int('uaen', 1), unreal('uacq', range), int('uamn', k.minRange || 0),
          str('ua1t', r.chaos && [0, 5].includes(line) ? 'chaos' : k.attack), str('ua1w', k.weapon), str('ua1g', k.targets),
          int('ua1b', damage), int('ua1d', 1), int('ua1s', sides), unreal('ua1c', k.cooldown), int('ua1r', range),
          str('ua1m', missile || ''), int('ua1z', k.speed),
          ...(k.bounces ? [int('utc1', k.bounces[n]), unreal('udl1', 0.2), int('ua1f', 500), str('ua1p', 'ground,air,structure,enemy,neutral')] : []),
          ...(k.splash ? [int('ua1f', k.splash[0]), int('ua1h', k.splash[1]), int('ua1q', k.splash[2]), unreal('uhd1', 0.5), unreal('uqd1', 0.25), str('ua1p', k.hits)] : []),
        ]
      }
    })
  }
  // A damage level adds one damage die, which is about a tenth of any tower's damage at any tier.
  const research = (name, key, art, x, levels, about, effect, step, price = [200, 100, 100, 50]) => [ // on the second row of the town hall
    int('glvl', levels), ...['gglb', 'gglm', 'glmb', 'glmm'].map((field, i) => int(field, price[i])), int('gbpx', x), int('gbpy', 1),
    str('gef1', effect), ...(step ? [unreal('gba1', step), unreal('gmo1', step)] : []),
    ...Array.from({ length: levels }, (_, i) => i + 1).flatMap((n) => [
      str('gnam', `${name} ${n}`, n), str('gtp1', `Research ${name} ${n} [|cffffcc00${key}|r]`, n), str('ghk1', key, n), str('gub1', about, n),
      str('greq', ['', 'TWN2', 'TWN3'][n - 1] || '', n), str('gar1', icon(art), n),
    ]),
  ]
  upgrades['R0TD:Rhme'] = research('Tower Damage', 'D', 'BTNHumanMissileUpThree', 0, 100, 'Your towers hit about 10% harder per level. Does not raise the damage of their abilities.', 'ratd', 0) // the script adds the damage (forgeArmies in war3map.lua)
  // Copied from an armor upgrade, so the game shows its level on the building's armor icon. The step is the unit's own `udup`.
  // Health and armor in one (Chubes), for the price of one and a half (proposed).
  upgrades['R0TA:Rhar'] = [...research('Building Strength', 'B', 'BTNHumanArmorUpThree', 2, 100, 'All your buildings, towers, walls and gates have 10% more health and 1 more armor per level.', 'rarm', 0, [300, 150, 150, 75]),
    str('gef2', 'rhpo'), unreal('gba2', 0.1), unreal('gmo2', 0.1)]
  upgrades['R0TR:Rhlh'] = research('Tower Range', 'N', 'BTNDwarvenLongRifle', 1, 10, 'Your towers reach 50 further per level.', 'ratr', 50) // Chubes
  return { units, abilities, upgrades }
}

module.exports = { RESEARCH, TOWERS, KINDS, build, baseId, towerId }
