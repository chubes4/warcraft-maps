// Four upgrades that only one race has, sold in its forge (Chubes, Matt). Each should fit its race and play differently (Chubes). Three levels each, one per town hall tier.
// The game has no upgrade fields for most of this, so the objects are only buttons with a price. The script does the
// work (see "Race upgrades" in script/), with the values from here. Shares are fractions: 0.1 is 10%.
const PRICE = { gold: [500, 750], lumber: [200, 200] } // first level, and more for each next one
const pct = (v) => `${Math.round(v * 1000) / 10}%`

const RACIAL = {
  // The wall that holds: armor, spells, beefy melee (Chubes).
  H: [
    { power: 'wall', name: 'Shield Wall', icon: 'Defend', values: [0.03, 0.045, 0.055], tip: (v) => `Soldiers cover whoever stands beside them: your units take ${pct(v)} less damage for each friend close by, up to 5 friends.` },
    { power: 'plate', name: 'Forged Plate', icon: 'SteelArmor', values: [0.007, 0.011, 0.014], tip: (v) => `Dwarven steel for everyone who fights hand to hand: each blow on your melee units loses ${pct(v)} of their full health, but at most half of the blow.` },
    { power: 'schooling', name: 'Arcane Schooling', icon: 'PriestMaster', values: [0.01, 0.02, 0.03], tip: (v) => `Dalaran sends its teachers: your casters recover ${pct(v)} more of their mana every second, so they cast more often. Casters come with a tier 2 town hall.` },
    { power: 'enchanted', name: 'Enchanted Steel', icon: 'ManaFlare', values: [0.3, 0.5, 0.65], tip: (v) => `Your melee units deal ${pct(v / 2)} more damage, and ${pct(v)} more while a wizard stands behind them, within 900.` },
  ],
  // The clan does not break: tough, brutal, shamanistic, tribal (Chubes).
  O: [
    { power: 'brutal', name: 'Brutal Strikes', icon: 'CriticalStrike', values: [0.1, 0.16, 0.22], tip: (v) => `Attacks of your units have a ${pct(v)} chance to deal double damage.` },
    { power: 'stubborn', name: 'Too Stubborn to Die', icon: 'Berserk', values: [0.25, 0.35, 0.42], tip: (v) => `The worse an Orc is hurt, the harder he is to finish: your units take less damage the less health they have, up to ${pct(v)}.` },
    { power: 'spirits', name: 'Wrath of the Spirits', icon: 'Monsoon', values: [0.3, 0.45, 0.55], tip: (v) => `The elements answer: one in five attacks calls lightning that jumps to 3 more enemies for ${pct(v)} of the damage.` },
    { power: 'avenge', name: 'Blood of the Clan', icon: 'OrcBattleStandard', values: [0.15, 0.3, 0.45], tip: (v) => `When one of your units falls, your units around it deal ${pct(v)} more damage for 6 seconds.` },
  ],
  // The forest takes care of its own: healing, shapeshifting, stealth (Chubes).
  E: [
    { power: 'medics', name: 'Rejuvenation', icon: 'Rejuvenation', values: [0.005, 0.014, 0.024], tip: (v) => `Your units recover ${pct(v)} of their health every second, everywhere, also in a fight.` },
    { power: 'wild', name: 'Wild Shape', icon: 'BearBlink', values: [0.15, 0.25, 0.35], tip: (v) => `Close to death, the beast inside takes over: once in its life a badly hurt unit turns into an animal, recovers ${pct(v)} of its health and hits a quarter harder.` },
    { power: 'ambush', name: 'From the Shadows', icon: 'LesserInvisibility', values: [0.3, 0.5, 0.7], tip: (v) => `They strike before anyone knows there is a fight: attacks of your units deal ${pct(v)} more damage to enemies with more than two thirds of their health.` },
    { power: 'regrowth', name: 'Return to Nature', icon: 'HealthStone', values: [0.05, 0.11, 0.17], tip: (v) => `When one of your units falls, your units around it recover ${pct(v)} of the health it had.` },
  ],
  // Every death is a recruit.
  U: [
    { power: 'leech', name: 'Vampiric Hunger', icon: 'VampiricAura', values: [0.2, 0.35, 0.5], tip: (v) => `Your units heal ${pct(v)} of the damage their attacks deal. Not from buildings.` },
    { power: 'legion', name: 'Endless Legion', icon: 'SkeletonWarrior', values: [0.15, 0.3, 0.42], tip: (v) => `Your fallen ground units have a ${pct(v)} chance to rise as a skeleton with half of their health and damage. It fights on for 40 seconds.` },
    { power: 'burst', name: 'Corpse Explosion', icon: 'CorpseExplode', values: [0.05, 0.08, 0.1], tip: (v) => `Your fallen units burst. Enemies around them take ${pct(v)} of the health the unit had, but never more than a quarter of their own.` },
    { power: 'plague', name: 'Plague of Undeath', icon: 'GhoulFrenzy', values: [0.15, 0.3, 0.45], tip: (v) => `Your attacks carry the plague. An enemy who dies within 6 seconds has a ${pct(v)} chance to rise as a skeleton that fights for you. Not heroes, titans, flyers or machines.` },
  ],
  // The pact: power paid for in blood.
  B: [
    { power: 'frenzy', name: 'Fel Frenzy', icon: 'UnholyFrenzy', values: [0.25, 0.4, 0.55], tip: (v) => `Attacks of your units deal ${pct(v)} more damage, but your units take ${pct(v / 3)} more.` },
    { power: 'bloodbath', name: 'Bloodbath', icon: 'DarkRitual', values: [0.12, 0.17, 0.22], tip: (v) => `Every kill closes wounds: the killer and your units around it recover ${pct(v)} of their health.` },
    { power: 'boil', name: 'Boiling Blood', icon: 'FountainOfLifeBlood', values: [1, 1.6, 2.2], tip: (v) => `One in four melee attacks on your units spills boiling blood, which deals ${pct(v)} of the damage back to the attacker.` },
    { power: 'due', name: "Mannoroth's Due", icon: 'MarkOfFire', values: [1, 1.4, 1.8], tip: (v) => `Below half of their health your units go berserk and attack ${pct(v)} faster, but nothing can heal them until they make a kill.` },
  ],
  // What the sea keeps: it wears enemies down.
  N: [
    { power: 'crush', name: 'Crushing Depths', icon: 'CrushingWave', values: [0.07, 0.12, 0.15], tip: (v) => `Whoever fights you feels the weight of the water: enemies your units hit take ${pct(v)} more damage and deal ${pct(v)} less for 4 seconds.` },
    { power: 'tide', name: 'High Tide', icon: 'TidalGuardian', values: [0.25, 0.5, 0.75], tip: (v) => `The tide comes in every minute and stays for 20 seconds. Until it goes out, attacks of your units deal ${pct(v)} more damage.` },
    { power: 'drown', name: 'Drag Under', icon: 'Tentacle', values: [0.017, 0.024, 0.031], tip: (v) => `Attacks of your units have a ${pct(v)} chance to drown the enemy for a quarter of its full health. Not heroes, titans or buildings.` },
    { power: 'siren', name: "Siren's Song", icon: 'Charm', values: [0.03, 0.05, 0.07], tip: (v) => `Attacks of your units have a ${pct(v)} chance to make the enemy hear the song. For 4 seconds its blows land on its own friends. Not heroes, titans or buildings.` },
  ],
  // There is always another murloc.
  M: [
    { power: 'eggs', name: 'Overflowing Eggs', icon: 'ThunderLizardEgg', values: [0.06, 0.1, 0.13], tip: (v) => `Every training has a ${pct(v)} chance to hatch the same again for free. Free ones use no food and add no income.` },
    { power: 'swarm', name: 'Strength in Numbers', icon: 'MurlocMutant', values: [0.003, 0.005, 0.007], tip: (v) => `Attacks of your units deal ${pct(v)} more damage for every unit in your army, up to 30%.` },
    { power: 'playdead', name: 'Play Dead', icon: 'SkeletalLongevity', values: [0.2, 0.32, 0.42], tip: (v) => `A deadly blow has a ${pct(v)} chance to only fool the enemy. Your unit gets up again with a quarter of its health.` },
    { power: 'bigfish', name: 'Biggest Fish', icon: 'MonsterLure', values: [0.12, 0.22, 0.3], tip: (v) => `Attacks of your units deal ${pct(v)} more damage to anyone with more health than they have themselves.` },
  ],
  // The exiles: the Light and their crystals keep them standing.
  D: [
    { power: 'barrier', name: 'Crystal Barrier', icon: 'NeutralManaShield', values: [12, 9, 7], tip: (v) => `A crystal barrier stops one attack on each of your units, and is back after ${v} seconds.` },
    { power: 'light', name: 'Light of the Naaru', icon: 'HolyBolt', values: [0.05, 0.08, 0.11], tip: (v) => `Attacks of your units have a ${pct(v)} chance to heal your units around them for the damage dealt.` },
    { power: 'burden', name: 'Shared Burden', icon: 'Talisman', values: [0.15, 0.25, 0.32], tip: (v) => `A blow rings through the crystals: friends close by, up to 4, take ${pct(v)} of it off your unit, and half of that fades on the way. Their part never kills them.` },
    { power: 'stored', name: 'Stored Light', icon: 'StarWand', values: [0.12, 0.19, 0.26], tip: (v) => `Your units store ${pct(v)} of the damage they take, up to a quarter of their health, and add it to their next attack.` },
  ],
  // No hurry: balance and brew.
  P: [
    { power: 'flow', name: 'Flowing Strikes', icon: 'DrunkenDodge', values: [0.4, 0.8, 1.2], tip: (v) => `Every fourth attack of each of your units deals ${pct(v)} more damage.` },
    { power: 'stagger', name: 'Drunken Stagger', icon: 'PotionOfOmniscience', values: [0.2, 0.35, 0.5], tip: (v) => `Your units shrug off ${pct(v)} of every blow and feel it bit by bit over the next seconds. That part never kills them.` },
    { power: 'stances', name: 'Storm, Earth and Fire', icon: 'Tornado', values: [0.15, 0.27, 0.36], tip: (v) => `Your army changes its stance every 6 seconds. Storm: attacks ${pct(v)} faster. Earth: takes ${pct(v / 1.5)} less damage. Fire: deals ${pct(v)} more damage.` },
    { power: 'kegs', name: 'One for the Road', icon: 'PotionGreen', values: [0.02, 0.035, 0.045], tip: (v) => `The kegs go around: units that have not fought for 4 seconds recover ${pct(v)} of their health every second, and a quarter of that in the middle of a fight.` },
  ],
  // The children of Agamaggan: speed (Martinglage). Run in and hit first.
  Q: [
    { power: 'gallop', name: 'Stampede', icon: 'CallToArms', values: [0.08, 0.15, 0.22], tip: (v) => `Your units move ${pct(v)} faster, and take ${pct(v)} less damage from ranged attackers, who cannot aim at a stampede.` },
    { power: 'charge', name: 'Headlong Charge', icon: 'BattleStations', values: [0.75, 1.6, 2.4], tip: (v) => `The first attack of a unit that has not attacked for 4 seconds deals ${pct(v)} more damage.` },
    { power: 'bleed', name: 'Barbed Quills', icon: 'QuillSpray', values: [0.15, 0.3, 0.45], tip: (v) => `Attacks of your units leave wounds that bleed for ${pct(v)} of the damage over 4 seconds. Not on buildings.` },
    { power: 'thorns', name: 'Blood of Agamaggan', icon: 'Thorns', values: [0.06, 0.1, 0.14], tip: (v) => `Thorns grow where one of your units falls. For 4 seconds they slow enemies there by half and deal ${pct(v)} of the health the unit had, but never more than a fifth of their own.` },
  ],
  // A thousand cruel little cuts: attack speed (Martinglage).
  S: [
    { power: 'quick', name: 'Restless Claws', icon: 'StrengthOfTheWild', values: [0.14, 0.25, 0.34], tip: (v) => `Your units attack ${pct(v)} faster.` },
    { power: 'cuts', name: 'Thousand Cuts', icon: 'ArcaniteMelee', values: [0.01, 0.02, 0.03], tip: (v) => `Every hit of your units makes the enemy take ${pct(v)} more damage from their next ones, up to 15 hits deep. The cuts close after 4 seconds without a hit.` },
    { power: 'nightmare', name: 'Waking Nightmare', icon: 'Sleep', values: [0.18, 0.3, 0.42], tip: (v) => `An enemy your units have hit 5 times starts seeing things: ${pct(v)} of its attacks strike at shadows and miss. It wakes up after 4 seconds without a hit.` },
    { power: 'rush', name: 'Killing Spree', icon: 'BloodLustOn', values: [0.35, 0.5, 0.6], tip: (v) => `Blood makes them faster: when a unit kills an enemy, it and your units around it attack ${pct(v)} faster for 5 seconds.` },
  ],
  // The sun never sets on Quel'Thalas: range (Martinglage).
  Y: [
    { power: 'distance', name: 'Clear Sightlines', icon: 'FarSight', values: [0.03, 0.055, 0.075], tip: (v) => `Attacks of your units deal ${pct(v)} more damage for every 100 of distance beyond the first 300, up to ${pct(v * 8)}.` },
    { power: 'repel', name: 'Force Bolts', icon: 'WandOfCyclone', values: [0.12, 0.3, 0.5], tip: (v) => `Nobody asked them to come closer: shots of your units at enemies within 650 deal ${pct(v)} more damage, and three in ten throw a melee attacker 200 back and slow it by half for 2 seconds. Heroes, titans and buildings stay where they are.` },
    { power: 'pierce', name: 'Threading Shots', icon: 'ImprovedBows', values: [0.18, 0.3, 0.42], tip: (v) => `Ranged attacks of your units fly on and hit the next enemy behind the target for ${pct(v)} of the damage.` },
    { power: 'mark', name: 'Mark of the Sunwell', icon: 'ImmolationOn', values: [0.15, 0.3, 0.45], tip: (v) => `The first arrow lights an enemy up for 5 seconds. Your ranged units nearby turn their bows on it, and your whole army deals ${pct(v)} more damage to it. One mark for every 8 units in your army.` },
  ],
  // Rob the rich, give to the poor: sneaky, but with honor (Martinglage).
  Z: [
    { power: 'backstab', name: 'Stab in the Back', icon: 'DaggerOfEscape', values: [0.2, 0.35, 0.5], tip: (v) => `Never fight fair: attacks of your units deal ${pct(v)} more damage to an enemy who is busy fighting somebody else.` },
    { power: 'fingers', name: 'Sticky Fingers', icon: 'GoldRing', values: [0.4, 0.6, 0.8], tip: (v) => `One in four attacks steals the enemy's good weapon. For 5 seconds the enemy deals 25% less damage, and the thief ${pct(v)} more. Not from heroes, titans or buildings.` },
    { power: 'poor', name: 'Give to the Poor', icon: 'Devotion', values: [0.15, 0.25, 0.35], tip: (v) => `What they take, they share: ${pct(v)} of the damage your units deal with attacks heals whoever is hurt worst among them and the friends beside them. Not from buildings.` },
    { power: 'smoke', name: 'Gone in Smoke', icon: 'Cloak', values: [1.5, 2, 2.5], tip: (v) => `Once in its life, a unit that falls below a third of its health vanishes in a cloud of smoke. For ${v} seconds every attack on it misses.` },
  ],
}
const FORGE_OF = { H: 'hbla', O: 'ofor', E: 'edob', U: 'ugrv', B: 'oBfo', N: 'oNfo', M: 'oMfo', D: 'oDfo', P: 'oPfo', Q: 'oQfo', S: 'oSfo', Y: 'oYfo', Z: 'oZfo' }
const SPOTS = [['Q', 0, 0], ['W', 1, 0], ['E', 2, 0], ['R', 3, 0]] // the top row of the forge, for these alone (Chubes)
const NAMES = { H: 'Human', O: 'Orc', E: 'Night Elf', U: 'Undead', B: 'Blood Orc', N: 'Naga', M: 'Murloc', D: 'Draenei', P: 'Pandaren', Q: 'Quilboar', S: 'Satyr', Y: 'High Elf', Z: 'Bandit' }
const racialId = (code, n) => `R1${code}${n + 1}`

function build({ str, int, unreal, art }) {
  const upgrades = {}
  for (const [code, list] of Object.entries(RACIAL)) list.forEach((u, n) => {
    const [key, x, y] = SPOTS[n]
    upgrades[`${racialId(code, n)}:Rhlh`] = [
      int('glvl', 3), int('gbpx', x), int('gbpy', y), unreal('gba1', 0), unreal('gmo1', 0),
      int('gglb', PRICE.gold[0]), int('gglm', PRICE.gold[1]), int('glmb', PRICE.lumber[0]), int('glmm', PRICE.lumber[1]),
      ...u.values.flatMap((v, i) => [
        str('gnam', `${u.name} ${i + 1}`, i + 1), str('gtp1', `Research ${u.name} ${i + 1} [|cffffcc00${key}|r]`, i + 1), str('ghk1', key, i + 1),
        str('gub1', `|cffffcc00${NAMES[code]} upgrade.|r ${u.tip(v)}`, i + 1), str('greq', ['', 'TWN2', 'TWN3'][i], i + 1), str('gar1', art(u.icon), i + 1),
      ]),
    ]
  })
  return upgrades
}
const idsOf = (forge) => Object.entries(FORGE_OF).filter(([, id]) => id === forge).flatMap(([code]) => RACIAL[code].map((_, n) => racialId(code, n)))
const lua = `RACIAL = { ${Object.entries(RACIAL).flatMap(([code, list]) => list.map((u, n) =>
  `{ id = "${racialId(code, n)}", power = "${u.power}", values = { ${u.values.join(', ')} } }`)).join(', ')} }\n`

module.exports = { NAMES, RACIAL, FORGE_OF, racialId, build, idsOf, lua }
