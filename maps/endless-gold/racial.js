// Four upgrades that only one race has, sold in its forge (Chubes, Matt). Each should fit its race and play differently (Chubes). Three levels each, one per town hall tier.
// The game has no upgrade fields for most of this, so the objects are only buttons with a price. The script does the
// work (see "Race upgrades" in script/), with the values from here. Shares are fractions: 0.1 is 10%.
const PRICE = { gold: [500, 750], lumber: [200, 200] } // first level, and more for each next one
const pct = (v) => `${Math.round(v * 1000) / 10}%`

const RACIAL = {
  // Discipline and healing.
  H: [
    { power: 'shield', name: 'Shield Wall', icon: 'Defend', values: [0.1, 0.2, 0.3], tip: (v) => `Your units take ${pct(v)} less damage from ranged attackers.` },
    { power: 'medics', name: 'Field Medics', icon: 'Heal', values: [0.005, 0.01, 0.015], tip: (v) => `Your units recover ${pct(v)} of their health every second, everywhere, also in a fight.` },
    { power: 'avenge', name: 'Avenge the Fallen', icon: 'HoodOfCunning', values: [0.15, 0.3, 0.45], tip: (v) => `When one of your units falls, your units around it deal ${pct(v)} more damage for 6 seconds.` },
    { power: 'combined', name: 'Combined Arms', icon: 'OrcBattleStandard', values: [0.15, 0.3, 0.45], tip: (v) => `Melee and ranged units work together: an enemy just hit by one kind takes ${pct(v)} more damage from attacks of the other.` },
  ],
  // Brute force.
  O: [
    { power: 'brutal', name: 'Brutal Strikes', icon: 'CriticalStrike', values: [0.08, 0.14, 0.2], tip: (v) => `Attacks of your units have a ${pct(v)} chance to deal double damage.` },
    { power: 'rage', name: 'Berserker Rage', icon: 'BerserkForTrolls', values: [0.15, 0.3, 0.45], tip: (v) => `Your units deal ${pct(v)} more damage while they have less than half of their health.` },
    { power: 'quake', name: 'Earthshaker Blows', icon: 'Volcano', values: [0.5, 0.75, 1], tip: (v) => `Every tenth attack or so shakes the ground: enemies around the target take ${pct(v)} of the damage too.` },
    { power: 'overkill', name: 'Overkill', icon: 'HornOfDoom', values: [0.5, 0.75, 1], tip: (v) => `When an attack kills, ${pct(v)} of the damage left over hits the next enemy beside the target.` },
  ],
  // The moon and speed.
  E: [
    { power: 'elune', name: 'Blessing of Elune', icon: 'ElunesBlessing', values: [0.08, 0.16, 0.24], tip: (v) => `Attacks of your units deal ${pct(v)} more damage, and ${pct(v * 2)} more at night.` },
    { power: 'dodge', name: 'Elusive Grace', icon: 'Evasion', values: [0.06, 0.12, 0.18], tip: (v) => `Your units have a ${pct(v)} chance to dodge an attack.` },
    { power: 'ambush', name: 'From the Shadows', icon: 'LesserInvisibility', values: [0.25, 0.5, 0.75], tip: (v) => `Attacks of your units deal ${pct(v)} more damage to enemies that are still almost unhurt.` },
    { power: 'regrowth', name: 'Return to Nature', icon: 'HealthStone', values: [0.05, 0.1, 0.15], tip: (v) => `When one of your units falls, your units around it recover ${pct(v)} of the health it had.` },
  ],
  // The dead keep fighting.
  U: [
    { power: 'leech', name: 'Vampiric Hunger', icon: 'VampiricAura', values: [0.1, 0.2, 0.3], tip: (v) => `Your units heal ${pct(v)} of the damage their attacks deal. Not from buildings.` },
    { power: 'legion', name: 'Endless Legion', icon: 'SkeletonWarrior', values: [0.15, 0.3, 0.45], tip: (v) => `Your fallen ground units have a ${pct(v)} chance to rise as a skeleton with half of their health and damage. It fights on for 40 seconds.` },
    { power: 'burst', name: 'Corpse Explosion', icon: 'CorpseExplode', values: [0.1, 0.2, 0.3], tip: (v) => `Your fallen units burst. Enemies around them take ${pct(v)} of the health the unit had, but never more than a quarter of their own.` },
    { power: 'reap', name: 'Grim Harvest', icon: 'FrostMourne', values: [0.1, 0.15, 0.2], tip: (v) => `Attacks of your units kill enemies with less than ${pct(v)} of their health at once. Not heroes, titans or buildings.` },
  ],
  // Power paid for in blood.
  B: [
    { power: 'frenzy', name: 'Fel Frenzy', icon: 'UnholyFrenzy', values: [0.12, 0.24, 0.36], tip: (v) => `Attacks of your units deal ${pct(v)} more damage, but your units take ${pct(v / 3)} more.` },
    { power: 'bloodbath', name: 'Bloodbath', icon: 'DarkRitual', values: [0.15, 0.3, 0.45], tip: (v) => `Your units recover ${pct(v)} of their health with every kill.` },
    { power: 'boil', name: 'Boiling Blood', icon: 'FountainOfLifeBlood', values: [0.4, 0.8, 1.2], tip: (v) => `One in four melee attacks on your units spills boiling blood, which deals ${pct(v)} of the damage back to the attacker.` },
    { power: 'rampage', name: 'Rampage', icon: 'MarkOfFire', values: [0.05, 0.08, 0.11], tip: (v) => `Your units deal ${pct(v)} more damage for every kill they made, up to 10 kills.` },
  ],
  // The sea wears enemies down.
  N: [
    { power: 'crush', name: 'Crushing Depths', icon: 'CrushingWave', values: [0.08, 0.16, 0.24], tip: (v) => `Enemies your units hit take ${pct(v)} more damage from everyone for 4 seconds.` },
    { power: 'numb', name: 'Numbing Cold', icon: 'FrostArmor', values: [0.08, 0.16, 0.24], tip: (v) => `Enemies your units hit deal ${pct(v)} less damage for 4 seconds.` },
    { power: 'tide', name: 'High Tide', icon: 'TidalGuardian', values: [0.25, 0.5, 0.75], tip: (v) => `The tide comes in every minute and stays for 20 seconds. Until it goes out, attacks of your units deal ${pct(v)} more damage.` },
    { power: 'drown', name: 'Drag Under', icon: 'Tentacle', values: [0.03, 0.05, 0.07], tip: (v) => `Attacks of your units have a ${pct(v)} chance to drown the enemy for a quarter of its full health. Not heroes, titans or buildings.` },
  ],
  // There is always another murloc.
  M: [
    { power: 'eggs', name: 'Overflowing Eggs', icon: 'ThunderLizardEgg', values: [0.1, 0.2, 0.3], tip: (v) => `Every training has a ${pct(v)} chance to hatch the same again for free. Free ones use no food and add no income.` },
    { power: 'swarm', name: 'Strength in Numbers', icon: 'MurlocMutant', values: [0.004, 0.007, 0.01], tip: (v) => `Attacks of your units deal ${pct(v)} more damage for every unit in your army, up to 40%.` },
    { power: 'playdead', name: 'Play Dead', icon: 'SkeletalLongevity', values: [0.15, 0.25, 0.35], tip: (v) => `A deadly blow has a ${pct(v)} chance to only fool the enemy. Your unit gets up again with a quarter of its health.` },
    { power: 'bigfish', name: 'Biggest Fish', icon: 'MonsterLure', values: [0.2, 0.4, 0.6], tip: (v) => `Attacks of your units deal ${pct(v)} more damage to anyone with more health than they have themselves.` },
  ],
  // Light and crystal keep them standing.
  D: [
    { power: 'barrier', name: 'Crystal Barrier', icon: 'NeutralManaShield', values: [12, 9, 6], tip: (v) => `A crystal barrier stops one attack on each of your units, and is back after ${v} seconds.` },
    { power: 'light', name: 'Light of the Naaru', icon: 'HolyBolt', values: [0.1, 0.15, 0.2], tip: (v) => `Attacks of your units have a ${pct(v)} chance to heal your units around them for the damage dealt.` },
    { power: 'resonance', name: 'Crystal Resonance', icon: 'Talisman', values: [0.4, 0.3, 0.2], tip: (v) => `No single blow takes more than ${pct(v)} of the full health of your unit.` },
    { power: 'stored', name: 'Stored Light', icon: 'StarWand', values: [0.2, 0.4, 0.6], tip: (v) => `Your units store ${pct(v)} of the damage they take, up to a quarter of their health, and add it to their next attack.` },
  ],
  // Balance and brew.
  P: [
    { power: 'flow', name: 'Flowing Strikes', icon: 'DrunkenDodge', values: [0.4, 0.8, 1.2], tip: (v) => `Every fourth attack of each of your units deals ${pct(v)} more damage.` },
    { power: 'brew', name: 'Iron Brew', icon: 'StrongDrink', values: [0.1, 0.2, 0.3], tip: (v) => `Your units take ${pct(v)} less damage while they have more than half of their health.` },
    { power: 'tiger', name: "Tiger's Focus", icon: 'RingJadeFalcon', values: [0.05, 0.1, 0.15], tip: (v) => `Each attack in a row on the same enemy deals ${pct(v)} more damage, adding up to ${pct(v * 4)} from the fifth attack on.` },
    { power: 'stagger', name: 'Drunken Stagger', icon: 'PotionOfOmniscience', values: [0.2, 0.35, 0.5], tip: (v) => `Your units shrug off ${pct(v)} of every blow and feel it bit by bit over the next seconds. That part never kills them.` },
  ],
  // Speed (Martinglage): run in, hit first, and nobody slower gets away.
  Q: [
    { power: 'gallop', name: 'Stampede', icon: 'CallToArms', values: [0.06, 0.12, 0.18], tip: (v) => `Your units move ${pct(v)} faster.` },
    { power: 'charge', name: 'Headlong Charge', icon: 'BattleStations', values: [0.5, 1, 1.5], tip: (v) => `The first attack of a unit that has not attacked for 4 seconds deals ${pct(v)} more damage.` },
    { power: 'rundown', name: 'Run Them Down', icon: 'Raider', values: [0.1, 0.2, 0.3], tip: (v) => `Attacks of your units deal ${pct(v)} more damage to anyone slower than they are. Not to buildings.` },
    { power: 'bleed', name: 'Barbed Quills', icon: 'QuillSpray', values: [0.12, 0.24, 0.36], tip: (v) => `Attacks of your units leave wounds that bleed for ${pct(v)} of the damage over 4 seconds. Not on buildings.` },
  ],
  // Attack speed (Martinglage): a storm of small hits.
  S: [
    { power: 'quick', name: 'Restless Claws', icon: 'StrengthOfTheWild', values: [0.12, 0.24, 0.36], tip: (v) => `Your units attack ${pct(v)} faster.` },
    { power: 'cuts', name: 'Thousand Cuts', icon: 'ArcaniteMelee', values: [0.01, 0.02, 0.03], tip: (v) => `Every hit of your units makes the enemy take ${pct(v)} more damage from their next ones, up to 15 hits deep. The cuts close after 4 seconds without a hit.` },
    { power: 'echo', name: 'Both Hands', icon: 'BoneChimes', values: [0.1, 0.2, 0.3], tip: (v) => `Attacks of your units have a ${pct(v)} chance to strike with the other hand too, at a second enemy beside the target. With nobody there it hits the same one again.` },
    { power: 'rush', name: 'Killing Spree', icon: 'BloodLustOn', values: [0.25, 0.5, 0.75], tip: (v) => `A unit that kills an enemy attacks ${pct(v)} faster for 5 seconds.` },
  ],
  // Range (Martinglage): the further away the better, and nobody gets close.
  Y: [
    { power: 'distance', name: 'Clear Sightlines', icon: 'FarSight', values: [0.03, 0.06, 0.09], tip: (v) => `Attacks of your units deal ${pct(v)} more damage for every 100 of distance beyond the first 300, up to ${pct(v * 8)}.` },
    { power: 'repel', name: 'Force Bolts', icon: 'WandOfCyclone', values: [0.1, 0.17, 0.24], tip: (v) => `Attacks of your units have a ${pct(v)} chance to throw the enemy 150 back. Not heroes, titans or buildings, and nobody twice within 2 seconds.` },
    { power: 'pierce', name: 'Threading Shots', icon: 'ImprovedBows', values: [0.25, 0.5, 0.75], tip: (v) => `Ranged attacks of your units fly on and hit the next enemy behind the target for ${pct(v)} of the damage.` },
    { power: 'fade', name: 'Never There', icon: 'Invisibility', values: [0.2, 0.35, 0.5], tip: (v) => `When a melee attack hits one of your units, it has a ${pct(v)} chance to slip 300 away from the attacker. Once every 6 seconds for each unit.` },
  ],
}
const FORGE_OF = { H: 'hbla', O: 'ofor', E: 'edob', U: 'ugrv', B: 'oBfo', N: 'oNfo', M: 'oMfo', D: 'oDfo', P: 'oPfo', Q: 'oQfo', S: 'oSfo', Y: 'oYfo' }
const SPOTS = [['Q', 0, 0], ['W', 1, 0], ['E', 2, 0], ['R', 3, 0]] // the top row of the forge, for these alone (Chubes)
const NAMES = { H: 'Human', O: 'Orc', E: 'Night Elf', U: 'Undead', B: 'Blood Orc', N: 'Naga', M: 'Murloc', D: 'Draenei', P: 'Pandaren', Q: 'Quilboar', S: 'Satyr', Y: 'High Elf' }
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
