// Spells of the custom heroes and the titans. No two heroes share a spell (Chubes): the 16 heroes of the normal game keep
// theirs, and everyone else gets one nobody has. `build` throws when a spell is used twice.
// Every spell is a copy with its own button and Q, W, E, R, because spells from different heroes would cover each other.
const heroSpells = require('./hero-spells.json'), unitSpells = require('./unit-spells.json') // from scripts/hero-spells.py
const raceSpells = require('./race-spells')
const NORMAL = 30, ULTIMATE = 10

const KITS = { // the ultimate comes last. Summoning is written as 'army:' and the unit, a spell the script does as 'script:'.
  // Blood Orc
  O0FW: ['ANca', 'ANht', 'Absk', 'ANdo'], O0BW: ['ANdr', 'ANso', 'ANrf', 'ANrc'], O0WR: ['Aens', 'Aven', 'Asal', 'army:n0SR'],
  // Naga
  O0NS: ['ANfl', 'ANfa', 'ANms', 'ANto'], O0NC: ['Assk', 'Atau', 'Adef', 'army:nahy'], O0NO: ['ANhs', 'Acyc', 'ANwm', 'ANmo'],
  // Murloc
  O0MC: ['ANbr', 'Arel', 'AIat', 'ANst'], O0MN: ['Aspo', 'Aivs', 'AIsx', 'script:bites'], O0MS: ['Aslo', 'Asta', 'Alsh', 'ANtm'],
  O0DE: [], O0DX: [], O0DF: [], // Draenei: in race-spells.js. They keep their place here, because it decides the spell ids
  // Pandaren
  O0PB: ['ANbf', 'ANdh', 'ANdb', 'ANef'], O0PE: ['ANic', 'Ablo', 'Aliq', 'ANvc'], O0PM: ['Arej', 'Adsm', 'Ahwd', 'script:serpent'],
  // Rock legends (legends.js), sold in the Kush Palace
  O0JG: ['Arpm', 'Aroa', 'army:n0DB', 'script:dew'], O0NP: ['Aakb', 'AIms', 'Apig', 'script:solo'],
  O0PL: ['ACtc', 'ACnr', 'AIsr', 'script:sound'], O0BB: ['Afzy', 'Afra', 'Asps', 'script:stones'], O0PP: ['ANse', 'Aasl', 'Adda', 'script:lovelight'], O0TR: ['ACbf', 'script:disease', 'ACde', 'script:bouncing'],
  O0BK: ['ACtb', 'Aweb', 'AIlf', 'script:eleven'], O0MH: ['AIfb', 'ACad', 'Atdg', 'script:devils'], O0TC: ['Aadm', 'Acmg', 'AImb', 'script:darkstar'], O0KG: ['Arpb', 'AIsi', 'ANpi', 'script:flood'],
  O0DJ: ['script:siren', 'script:wail', 'script:dancin', 'script:band'], O0BM: ['AIob', 'Acor', 'AIx1', 'script:engines'], O0VW: ['ANss', 'Apo2', 'ANia', 'script:roses'],
  O0AL: ['Adts', 'Adch', 'Aabr', 'army:n0SU'], // Abe Lincoln
  O0JC: ['Apxf', 'AIsp', 'ACrn', 'script:cheese'], // José the cat. The script does his ultimate
  O0GL: ['script:limelight', 'script:yyz', 'script:sawyer', 'script:cygnus'], // Geddy Lee, all damage (Matt). The script does all four
  // Titans
  O0TH: ['ANde', 'Arpl', 'Aprg', 'army:hkni'], O0TO: ['Auhf', 'AIcb', 'ANsq', 'army:owyv'], O0TE: ['ANsw', 'AEpa', 'ANpa', 'army:emtg'],
  O0TU: ['ANba', 'Acrs', 'Aap3', 'army:ufro'], O0TB: ['Awar', 'Acri', 'ANlm', 'ANdp'], O0TN: ['Afbk', 'AIva', 'Apsh', 'army:nvdg'],
  O0TM: ['AId1', 'Amls', 'ANcs', 'army:ntrd'], O0TD: ['ANfb', 'AIrm', 'ANsy', 'army:nsgg'], O0TP: ['ANsg', 'AHca', 'ANab', 'army:nmdr'],
  // Added later, so everybody else's spell ids stay the same
  O007: ['script:licence', 'script:martini', 'script:goldeneye', 'script:skyfall'], // James Bond (Matt). The script does all four
  O0BF: ['script:bodyslam', 'script:coldone', 'again:ANdb', 'script:lastcall'], // The Big Fella: beers and body slams (Matt)
  O0LX: ['script:bytor', 'script:heart', 'script:working', 'script:suite'], // Alex Lifeson (Matt)
  O0JB: ['script:chalice', 'script:latitudes', 'script:buzz', 'script:burger'], // Jimmy Buffett (Chubes)
  O0SR: ['script:shelf', 'script:fouram', 'script:partners', 'script:terrorism'], // Salem & Rosie (Chubes)
  O0SS: ['script:oneshot', 'script:standup', 'script:punchline', 'script:spaghetti'], // Slim Shady (Chubes)
  O0KK: ['script:paint', 'script:medication', 'script:inch', 'script:acid'], O0CY: ['script:hammer', 'script:fastest', 'script:talk', 'script:wheel'], // Ken Kesey and Neal Cassady (Chubes)
  // The Quilboar and later races: all scripted, see race-spells.js
  ...Object.fromEntries(Object.entries(raceSpells.KITS).map(([hero, list]) => [hero, list.map((spell) => 'script:' + spell)])),
}
// Matt asked for Drunken Brawler on the Big Fella, so he shares it with the Pandaren Brewmaster. 'again:' marks that.
const STOCK_KITS = {
  Hpal: 'AHhb,AHds,AHad,AHre', Hamg: 'AHbz,AHwe,AHab,AHmt', Hmkg: 'AHtc,AHtb,AHbh,AHav', Hblm: 'AHfs,AHbn,AHdr,AHpx',
  Obla: 'AOwk,AOcr,AOmi,AOww', Ofar: 'AOfs,AOsf,AOcl,AOeq', Otch: 'AOsh,AOws,AOae,AOre', Oshd: 'AOhw,AOhx,AOsw,AOvd',
  Edem: 'AEmb,AEim,AEev,AEme', Ekee: 'AEer,AEfn,AEah,AEtq', Emoo: 'AEst,AHfa,AEar,AEsf', Ewar: 'AEbl,AEfk,AEsh,AEsv',
  Udea: 'AUdc,AUdp,AUau,AUan', Udre: 'AUcs,AUsl,AUav,AUin', Ulic: 'AUfn,AUfu,AUdr,AUdd', Ucrl: 'AUim,AUts,AUcb,AUls',
}

// Summoning ultimates: [name, icon, plural, how many at level 1]. Twice as many at level 10. The counts even out health times
// damage: about 500 for a normal hero and 650 for a titan, as the square root of total health times damage a second.
const ARMIES = {
  n0SR: ['Warband', 'Raider', 'Raiders', 6], nahy: ['Wake the Hydra', 'GreenHydra', 'Ancient Hydras', 2],
  hkni: ['Silver Hand', 'Knight', 'Knights', 5],
  owyv: ['Wyvern Raid', 'WyvernRider', 'Wind Riders', 6], emtg: ['Waking Mountains', 'MountainGiant', 'Mountain Giants', 5], ufro: ['Frozen Sky', 'FrostWyrm', 'Frost Wyrms', 3],
  nvdg: ['Out of the Void', 'VoidWalker', 'Greater Voidwalkers', 5], ntrd: ['Tide Elders', 'SeaTurtleRed', 'Dragon Turtles', 2],
  nsgg: ['Crystal Guard', 'ArmorGolem', 'Siege Golems', 3], nmdr: ['Mammoth Charge', 'BlackMammoth', 'Dire Mammoths', 2],
 
 
  n0SU: ['Union Army', 'Rifleman', 'Riflemen', 8],
}

const CHEESE = { range: 500, seconds: 8, blast: (n) => 200 + 100 * n, joy: (n) => 25 + 5 * n, mud: (n) => 30 + 20 * n }
const cheeseLua = () => `CHEESE = { range = ${CHEESE.range}.0, seconds = ${CHEESE.seconds}, ${['blast', 'joy', 'mud'].map((f) => `${f} = { ${Array.from({ length: ULTIMATE }, (_, i) => CHEESE[f](i + 1) + '.0').join(', ')} }`).join(', ')} }`

// Geddy Lee's spells (Matt: a damage caster): empty spells too. onGeddy in the script reads the same numbers from GEDDY.
// aim: 1 a unit, 3 a spot with a circle, 0 at once. order: every empty spell of one hero needs its own.
const GEDDY = {
  limelight: { name: 'Limelight', icon: 'BTNHolyBolt', aim: 3, order: 'flamestrike', count: NORMAL, cool: () => 8, cost: 90, range: 800, area: (n) => Math.min(400, 245 + 5 * n), damage: (n) => 75 + 45 * n,
    text: (n) => `Turns the stage lights on a spot: ${75 + 45 * n} damage to every enemy within ${Math.min(400, 245 + 5 * n)}.` },
  yyz: { name: 'YYZ', icon: 'BTNLightningShield', aim: 0, order: 'roar', count: NORMAL, cool: () => 20, cost: 120, range: 800, area: () => 800, damage: (n) => 10 + 5 * n,
    text: (n) => `Plays YYZ in Morse code while he walks and fights. Each of the 12 notes strikes a random enemy within 800: ${10 + 5 * n} damage for a dot, ${2 * (10 + 5 * n)} for a dash.` },
  sawyer: { name: 'Tom Sawyer', icon: 'BTNSearingArrows', aim: 1, order: 'thunderbolt', count: NORMAL, cool: () => 10, cost: 100, range: 700, area: () => 0, damage: (n) => 100 + 75 * n,
    text: (n) => `Hits one enemy for ${100 + 75 * n} damage, or half as much again when it has less than half of its health.` },
  cygnus: { name: 'Cygnus X-1', icon: 'BTNDarkSummoning', aim: 3, order: 'blizzard', count: ULTIMATE, cool: (n) => 125 - 5 * n, cost: 150, range: 800, area: () => 600, damage: (n) => 40 + 30 * n, blast: (n) => 200 + 150 * n,
    text: (n) => `Opens a black hole for 6 seconds. It drags in enemy units within 600, but not heroes, and deals ${40 + 30 * n} damage a second to all enemies. Then it collapses for ${200 + 150 * n} damage.` },
}
const geddyLua = (ids) => {
  const list = (s, f) => `{ ${Array.from({ length: s.count }, (_, i) => s[f](i + 1) + '.0').join(', ')} }`
  return `GEDDY = { ${Object.entries(GEDDY).map(([key, s], i) => `${key} = { id = "${ids[i]}", area = ${list(s, 'area')}, damage = ${list(s, 'damage')}${s.blast ? `, blast = ${list(s, 'blast')}` : ''} }`).join(', ')} }`
}

// James Bond and the Big Fella (Matt). onBond, onFella and onDamage in the script read the same numbers from BOND and FELLA.
const BOND = {
  licence: { name: 'Licence to Kill', icon: 'BTNDwarvenLongRifle', aim: 1, order: 'thunderbolt', count: NORMAL, cool: () => 10, cost: 90, range: 900, area: () => 0, damage: (n) => 110 + 80 * n,
    text: (n) => `Shoots one enemy for ${110 + 80 * n} damage. When the shot kills, it is ready again at once.` },
  martini: { name: 'Shaken, Not Stirred', icon: 'BTNPotionGreen', aim: 3, order: 'flamestrike', count: NORMAL, cool: () => 14, cost: 110, range: 800, area: () => 350, damage: (n) => 50 + 30 * n, stun: 2, heroStun: 1,
    text: (n) => `Throws an exploding martini: ${50 + 30 * n} damage to every enemy within 350, who cannot do anything for 2 seconds, heroes for 1.` },
  goldeneye: { name: 'Goldeneye', icon: 'BTNMarksmanship', aim: 0, order: 'roar', count: NORMAL, cool: () => 22, cost: 100, range: 0, area: () => 300, damage: (n) => 39 + n, seconds: 10,
    text: (n) => `For 10 seconds every shot goes on through the crowd: all other enemies within 300 of the target take ${39 + n}% of its damage.` },
  skyfall: { name: 'Skyfall', icon: 'BTNFireRocks', aim: 3, order: 'blizzard', count: ULTIMATE, cool: (n) => 125 - 5 * n, cost: 150, range: 900, area: () => 500, damage: (n) => 60 + 35 * n, waves: 8,
    text: (n) => `Calls in an air strike: 8 waves of missiles in 4 seconds, each ${60 + 35 * n} damage to every enemy within 500.` },
}
const FELLA = {
  bodyslam: { name: 'Body Slam', icon: 'BTNWarStomp', aim: 3, order: 'flamestrike', count: NORMAL, cool: () => 10, cost: 90, range: 600, area: () => 300, damage: (n) => 80 + 50 * n, stun: 1.5, heroStun: 0.75,
    text: (n) => `Leaps up to 600 away and lands on his belly: ${80 + 50 * n} damage to every enemy within 300, who cannot do anything for 1.5 seconds, heroes for 0.75.` },
  coldone: { name: 'Cold One', icon: 'BTNBarrel', aim: 0, order: 'roar', count: NORMAL, cool: () => 18, cost: 80, range: 0, area: () => 0, damage: (n) => 19 + n, heal: (n) => 100 + 60 * n, seconds: 10,
    text: (n) => `Cracks open a beer: heals ${100 + 60 * n} health, and his attacks deal ${19 + n}% more damage for 10 seconds.` },
  lastcall: { name: 'Last Call', icon: 'BTNBattleStations', aim: 0, order: 'stomp', count: ULTIMATE, cool: (n) => 125 - 5 * n, cost: 150, range: 0, area: () => 500, damage: (n) => 100 + 60 * n, waves: 5, stun: 0.5, heroStun: 0.25,
    text: (n) => `Empties the keg, then belly flops once a second, 5 times, wherever he walks: each ${100 + 60 * n} damage to every enemy within 500 and a short stun.` },
}
const SCRIPTED = { ...GEDDY, ...BOND, ...FELLA, ...require('./ultimates').SPELLS, ...raceSpells.SPELLS }
// The numbers of a hero's scripted spells for the script. ids are the ids those spells got.
const spellsLua = (name, hero, ids) => {
  const list = (s, f) => `{ ${Array.from({ length: s.count }, (_, i) => s[f](i + 1) + '.0').join(', ')} }`
  return `${name} = { ${KITS[hero].flatMap((spell, i) => {
    if (!spell.startsWith('script:')) return []
    const s = SCRIPTED[spell.slice(7)]
    return [`${spell.slice(7)} = { id = "${ids[i]}", area = ${list(s, 'area')}, damage = ${list(s, 'damage')}${s.heal ? `, heal = ${list(s, 'heal')}` : ''}${['stun', 'heroStun', 'seconds', 'waves'].filter((f) => s[f]).map((f) => `, ${f} = ${s[f]}`).join('')} }`]
  }).join(', ')} }`
}

// Attributes before the 10% bonus: strength, agility, intelligence, then what each gains per level.
// Everyone starts with 53 in total and gains 6 per level, like the heroes of the normal game, so nobody is simply better.
const STATS = {
  O0FW: [26, 13, 14, 3.1, 1.6, 1.3], O0NC: [28, 9, 16, 3.4, 1, 1.6], O0MC: [24, 16, 13, 2.7, 2.1, 1.2], O0DX: [23, 10, 20, 2.7, 1.1, 2.2], O0PB: [25, 14, 14, 2.9, 1.7, 1.4],
  O0WR: [20, 23, 10, 2.2, 2.2, 1.6], O0MN: [16, 25, 12, 1.8, 2.6, 1.6], O0DE: [17, 19, 17, 1.8, 2.2, 2], O0PE: [19, 22, 12, 2.3, 2.1, 1.6],
  O0BW: [17, 13, 23, 2, 0.9, 3.1], O0NS: [15, 18, 20, 1.7, 1.4, 2.9], O0NO: [18, 14, 21, 2.2, 1, 2.8], O0MS: [16, 16, 21, 2, 1.2, 2.8], O0DF: [14, 15, 24, 1.6, 1, 3.4], O0PM: [19, 15, 19, 2.3, 1.1, 2.6],
  O0QC: [25, 17, 11, 2.7, 2.1, 1.2], O0QB: [18, 25, 10, 2, 2.7, 1.3], O0QS: [15, 17, 21, 1.6, 1.4, 3],
  O0SK: [16, 27, 10, 1.8, 3, 1.2], O0SH: [24, 18, 11, 2.6, 2.2, 1.2], O0SW: [13, 18, 22, 1.4, 1.5, 3.1],
  O0YF: [14, 26, 13, 1.6, 2.9, 1.5], O0YM: [13, 16, 24, 1.3, 1.5, 3.2], O0YW: [23, 14, 16, 2.6, 1.4, 2],
}

// Changes to spells of the game's other heroes, some of which are free or harm friends in the campaign.
const CHANGES = {
  ANfd: { name: 'Judgment', cool: (n) => 63 - 3 * n, cost: 150, targets: 'air,ground,enemy,neutral,nonhero,structure,ancient,nonancient' },
  ANrc: { cool: (n) => 155 - 5 * n, cost: 200 }, ANdp: { cool: (n) => 155 - 5 * n, cost: 200 },
  ANmo: { cool: (n) => 93 - 3 * n, cost: 200, data: { Esf1: [1, (n) => 40 + 20 * n] } },
  ANhs: { cool: () => 12, cost: 75 }, // no cooldown at all in the campaign
  ANia: { name: 'Way to Go Home' },
  ANvc: { targets: 'ground,structure,notself,debris' },
  ANch: { data: { Nch1: [1, (n) => 5 + Math.floor(n / 2)] } }, ANtm: { data: { Ntm3: [3, (n) => 5 + Math.floor(n / 2)] } },
}

const upTo = (max, v) => Math.min(max, v), pct = (v) => `${Math.round(v * 100)}%`
// Passives and auras: every level adds the same (Matt, Chubes).
const even = (from, to) => (n) => from + (to - from) * (n - 1) / (NORMAL - 1)
const tenth = (v) => String(Math.round(v * 10) / 10), exact = (v) => `${tenth(v * 100)}%`
const hold = (n) => Math.min(n, 3) // stuns and holds stop getting longer at level 3
const down = (from, to) => (n) => from - (from - to) * (n - 1) / (NORMAL - 1)
const bloodlust = (n) => upTo(0.75, 0.16 + 0.04 * n), slow = (n) => upTo(0.6, 0.27 + 0.03 * n)
// Unit spells as hero spells. Anything not listed keeps the unit spell's value. Data letters are the game's columns.
const UNITS = {
  Arpm: { name: 'Ripple', icon: 'BTNReplenishManaOn', auto: true, cost: 10, B: (n) => 4 * n, E: (n) => upTo(15, 5 + Math.floor(n / 3)), targets: 'ground,air,friend,notself,organic,vuln,invu', text: (n) => `Gives up to ${upTo(15, 5 + Math.floor(n / 3))} friends nearby ${4 * n} mana.` },
  Aroa: { name: 'Touch of Grey', icon: 'BTNBattleRoar', cool: 10, cost: 75, dur: 45, hero: 45, A: (n) => upTo(1, 0.22 + 0.03 * n), B: (n) => Math.ceil(n / 2), area: (n) => upTo(900, 490 + 15 * n), text: (n) => `Friends within ${upTo(900, 490 + 15 * n)} deal ${pct(upTo(1, 0.22 + 0.03 * n))} more damage and get ${Math.ceil(n / 2)} armor for 45 seconds.` },
  Aakb: { name: 'War Drums', icon: 'BTNDrum', A: even(0.1, 0.6), text: (n) => `Friends nearby deal ${exact(even(0.1, 0.6)(n))} more damage.` },
  AIms: { name: 'Red Barchetta', icon: 'BTNBootsOfSpeed', A: (n) => 10 + 2 * n, text: (n) => `Moves ${10 + 2 * n} faster.` },
  Apig: { name: 'Cymbal Crash', icon: 'BTNImmolationOn', A: (n) => 8 * n, text: (n) => `Enemies on the ground beside this hero take ${8 * n} damage a second.` },
  ACtc: { name: 'Phil Bomb', icon: 'BTNGolemThunderclap', cool: 8, cost: 90, A: (n) => 40 + 35 * n, C: (n) => slow(n), D: (n) => slow(n), area: (n) => upTo(450, 245 + 10 * n), targets: 'ground,enemy,neutral', text: (n) => `A bass note that deals ${40 + 35 * n} damage to enemies on the ground around and slows them by ${pct(slow(n))}.` },
  ACnr: { name: 'Box of Rain', icon: 'BTNRegenerate', A: even(0.005, 0.02), area: 900, text: (n) => `Friends nearby regain ${(even(0.5, 2)(n)).toFixed(2)}% of their health a second.` },
  AIsr: { name: 'Unbroken Chain', icon: 'BTNSpellShieldAmulet', B: even(0.15, 0.5), text: (n) => `Spells deal ${exact(even(0.15, 0.5)(n))} less damage to this hero.` },
  Afzy: { name: 'Hell in a Bucket', icon: 'BTNBerserk', cool: down(30, 20), A: (n) => upTo(1, 0.27 + 0.03 * n), C: (n) => upTo(0.4, 0.14 + 0.01 * n), text: (n) => `Attacks ${pct(upTo(1, 0.27 + 0.03 * n))} and moves ${pct(upTo(0.4, 0.14 + 0.01 * n))} faster for 20 seconds.` },
  Afra: { name: 'Cold Rain and Snow', icon: 'BTNFrost', dur: even(1.5, 8), hero: even(1.25, 5), text: (n) => `Attacks chill the target, which moves and attacks slower for ${tenth(even(1.5, 8)(n))} seconds, heroes for ${tenth(even(1.25, 5)(n))}.` },
  Asps: { name: 'Me and My Uncle', icon: 'BTNSpellStealOn', auto: true, cool: down(3, 1), cost: (n) => 77 - 2 * n, text: (n) => `Steals a good spell from an enemy for a friend, or moves a bad one from a friend to an enemy. ${77 - 2 * n} mana.` },
  ANse: { name: 'Hard to Handle', icon: 'BTNLionHorn', A: down(40, 15), area: (n) => upTo(900, 385 + 15 * n), text: (n) => `Blocks an enemy spell against friends within ${upTo(900, 385 + 15 * n)} every ${Math.round(down(40, 15)(n))} seconds.` },
  Aasl: { name: 'Easy Wind', icon: 'BTNWandOfCyclone', A: even(-0.15, -0.4), area: (n) => upTo(900, 385 + 15 * n), text: (n) => `Enemies within ${upTo(900, 385 + 15 * n)} move ${exact(even(0.15, 0.4)(n))} slower.` },
  Adda: { name: "Death Don't Have No Mercy", icon: 'BTNDeathPact', A: 250, B: (n) => 200 + 150 * n, C: 450, D: (n) => 100 + 75 * n, targets: 'ground,structure,debris,enemy', text: (n) => `Explodes when he dies: ${200 + 150 * n} damage to enemies close by, ${100 + 75 * n} further out.` },
  ACbf: { name: "It's Ice", icon: 'BTNBreathOfFrost', cost: 100, A: (n) => 50 + 40 * n, E: (n) => 5 * n, text: (n) => `Breathes ice over a line of enemies for ${50 + 40 * n} damage, and slows them for 5 seconds.` },
  ACde: { name: 'Divided Sky', icon: 'BTNDevourMagic', cool: down(10, 4), cost: 50, area: (n) => upTo(500, 240 + 10 * n), text: (n) => `Eats all magic within ${upTo(500, 240 + 10 * n)} of a spot. Every unit it eats from gives health and mana.` },
  ACtb: { name: 'The Other One', icon: 'BTNStormBolt', cool: 9, cost: 75, dur: (n) => 2 + hold(n), hero: (n) => 1 + 0.5 * hold(n), A: (n) => 60 + 50 * n, text: (n) => `Hits a unit for ${60 + 50 * n} damage and stuns it for ${2 + hold(n)} seconds, heroes for ${1 + 0.5 * hold(n)}.` },
  Aweb: { name: 'Slipknot!', icon: 'BTNWeb', auto: true, cool: down(14, 6), cost: 40, dur: (n) => 6 + 2 * hold(n), hero: (n) => 2 + hold(n), text: (n) => `Ties a flyer to the ground for ${6 + 2 * hold(n)} seconds, heroes for ${2 + hold(n)}.` },
  AIlf: { name: 'Not Fade Away', icon: 'BTNPeriapt', A: (n) => 100 * n, text: (n) => `Adds ${100 * n} health.` },
  AIfb: { name: 'Fire on the Mountain', icon: 'BTNOrbOfFire', A: (n) => 6 * n, area: (n) => upTo(250, 137 + 3 * n), text: (n) => `Adds ${6 * n} fire damage to attacks, which spreads to enemies beside the target.` },
  ACad: { name: 'Greatest Story Ever Told', icon: 'BTNAnimateDead', cool: down(90, 50), cost: 150, dur: 40, hero: 40, A: (n) => 2 + Math.floor(n / 3), text: (n) => `The dead are grateful: ${2 + Math.floor(n / 3)} corpses nearby get up and fight for 40 seconds.` },
  Atdg: { name: 'Planet Drum', icon: 'BTNEarthquake', A: (n) => 8 * n, B: 200, C: (n) => 4 * n, text: (n) => `Enemy buildings nearby shake for ${8 * n} damage a second, or ${4 * n} further out.` },
  Aadm: { name: 'China Cat Sunflower', icon: 'BTNDispelMagic', auto: true, cost: (n) => 52 - n, B: (n) => 200 * n, text: (n) => `Removes magic from a unit. Deals ${200 * n} damage to summoned units. ${52 - n} mana.` },
  Acmg: { name: "What's Become of the Baby", icon: 'BTNControlMagic', cool: down(20, 8), A: (n) => 4 + Math.floor(n / 3), B: (n) => 0.45 - 0.01 * n, text: (n) => `Takes over a summoned unit up to level ${4 + Math.floor(n / 3)}. Costs mana for ${pct(0.45 - 0.01 * n)} of its health.` },
  AImb: { name: 'Mountains of the Moon', icon: 'BTNPendantOfMana', A: (n) => 75 * n, text: (n) => `Adds ${75 * n} mana.` },
  Arpb: { name: 'Let Me Sing Your Blues Away', icon: 'BTNMinorRejuvPotion', auto: true, cost: 10, A: (n) => 10 + 5 * n, B: (n) => 5 + 2 * n, E: (n) => upTo(15, 5 + Math.floor(n / 3)), targets: 'ground,air,friend,notself,organic,vuln,invu', text: (n) => `Gives up to ${upTo(15, 5 + Math.floor(n / 3))} friends nearby ${10 + 5 * n} health and ${5 + 2 * n} mana.` },
  AIsi: { name: 'Eyes of the World', icon: 'BTNFarSight', A: (n) => 100 + 50 * n, text: (n) => `Sees ${100 + 50 * n} further.` },
  ANpi: { name: 'Here Comes Sunshine', icon: 'BTNCloakOfFlames', A: (n) => 7 * n, area: (n) => upTo(400, 215 + 5 * n), text: (n) => `Enemies on the ground within ${upTo(400, 215 + 5 * n)} burn for ${7 * n} damage a second.` },
  AIob: { name: 'Far From Me', icon: 'BTNOrbOfFrost', A: (n) => 5 * n, dur: even(2.2, 6), hero: even(1.1, 3), text: (n) => `Adds ${5 * n} attack damage, and attacks chill the target so it moves and attacks slower.` },
  AIx1: { name: 'Just a Little Light', icon: 'BTNMantleOfIntelligence', A: 0, B: (n) => 3 * n, C: 0, text: (n) => `Adds ${3 * n} intelligence.` },
  Acor: { name: 'Tons of Steel', icon: 'BTNCorrosiveBreath', A: (n) => 15 * n, text: (n) => `Attacks on enemy buildings eat them away for ${15 * n} damage a second.` },
  ANss: { name: 'Easy Answers', icon: 'BTNSpellShieldAmulet', cool: down(40, 10), text: (n) => `Blocks an enemy spell against this hero every ${Math.round(down(40, 10)(n))} seconds.` },
  Apo2: { name: 'Samba in the Rain', icon: 'BTNEnvenomedSpear', A: (n) => 7 * n, text: (n) => `Attacks poison the target for ${7 * n} damage a second, for 8 seconds.` },
  Apxf: { name: 'Hairball', icon: 'BTNCorrosiveBreath', cool: down(3, 1.5), A: (n) => 20 + 20 * n, B: (n) => 5 * n, targets: 'ground,air,enemy,neutral,organic', text: (n) => `Coughs a hairball at a nearby enemy every few seconds for ${20 + 20 * n} damage, and ${5 * n} more every second for a while.` },
  AIsp: { name: 'Zoomies', icon: 'BTNBootsOfSpeed', cool: down(30, 15), cost: 50, dur: (n) => upTo(20, 8 + 0.5 * n), hero: (n) => upTo(20, 8 + 0.5 * n), A: (n) => upTo(1, 0.4 + 0.03 * n), text: (n) => `For no reason at all, moves ${pct(upTo(1, 0.4 + 0.03 * n))} faster for ${upTo(20, 8 + 0.5 * n)} seconds.` },
  ACrn: { name: 'Nine Lives', icon: 'BTNReincarnation', cool: down(240, 60), A: 5, text: (n) => `Gets back up 5 seconds after dying. Works again after ${Math.round(down(240, 60)(n))} seconds.` },
  Adts: { name: 'Honest Abe', icon: 'BTNScout', range: (n) => upTo(1800, 850 + 50 * n), text: (n) => `Nobody hides the truth from him: sees invisible units within ${upTo(1800, 850 + 50 * n)}.` },
  Adch: { name: 'Emancipation Proclamation', icon: 'BTNScrollOfProtection', cool: down(10, 5), cost: 75, area: (n) => upTo(450, 190 + 10 * n), B: (n) => 200 * n, targets: 'air,ground,ward,invu,vuln', text: (n) => `Frees every unit in the area from magic. Deals ${200 * n} damage to summoned units.` },
  Aabr: { name: 'Gettysburg Address', icon: 'BTNSpellBookBLS', A: even(0.004, 0.02), area: 900, targets: 'ground,air,organic,vuln,invu,friend,self', text: (n) => `Friends nearby regain ${(even(0.4, 2)(n)).toFixed(2)}% of their health a second.` },
  Aens: { name: 'Net', icon: 'BTNEnsnare', cool: (n) => Math.max(7, 14 - 0.25 * Math.max(0, n - 3)), cost: 75, dur: (n) => 3 + 3 * hold(n), hero: (n) => 1 + hold(n), text: (n) => `Pins a unit for ${3 + 3 * hold(n)} seconds, or a hero for ${1 + hold(n)}. Works on flyers.` },
  Aven: { name: 'Envenomed Blade', icon: 'PASBTNEnvenomedSpear', dur: 10, hero: 10, A: (n) => 5 * n, text: (n) => `Attacks poison the target for ${5 * n} damage a second, for 10 seconds.` },
  Asal: { name: 'Pillage', icon: 'PASBTNPillage', A: (n) => 0.4 + 0.1 * n, text: () => 'Attacks on enemy buildings earn gold. Every level earns more.' },
  Absk: { name: 'Berserk', icon: 'BTNBerserkForTrolls', cool: down(30, 18), A: (n) => upTo(0.4, 0.19 + 0.01 * n), B: (n) => upTo(1.5, 0.45 + 0.05 * n), C: 0.25, text: (n) => `Moves ${pct(upTo(0.4, 0.19 + 0.01 * n))} and attacks ${pct(upTo(1.5, 0.45 + 0.05 * n))} faster for 12 seconds, but takes 25% more damage.` },
  Assk: { name: 'Hardened Scales', icon: 'PASBTNHardenedSkin', B: even(5, 60), C: 3, text: (n) => `Every attack against this hero deals ${tenth(even(5, 60)(n))} less damage.` },
  Atau: { name: 'Taunt', icon: 'BTNTaunt', cool: down(15, 8), area: (n) => upTo(900, 435 + 15 * n), text: (n) => `Enemies within ${upTo(900, 435 + 15 * n)} attack this hero.` },
  Adef: { name: 'Shell Guard', icon: 'BTNDefend', A: even(0.6, 0.3), C: even(0.3, 0.1), F: (n) => upTo(60, 29 + n), text: (n) => `While on, piercing attacks deal ${exact(even(0.6, 0.3)(n))} damage and may bounce back, but this hero walks ${exact(even(0.3, 0.1)(n))} slower.` },
  Acyc: { name: 'Cyclone', icon: 'BTNCyclone', cool: down(20, 10), cost: 100, dur: (n) => 5 + 5 * hold(n), hero: (n) => 2 + hold(n), text: (n) => `Lifts a unit into the air for ${5 + 5 * hold(n)} seconds, or a hero for ${2 + hold(n)}.` },
  Arel: { name: 'Thick Slime', icon: 'BTNRingSkull', A: (n) => 3 * n, text: (n) => `Restores ${3 * n} health a second.` },
  AIat: { name: 'Big Claws', icon: 'BTNClawsOfAttack', A: (n) => 8 * n, text: (n) => `Adds ${8 * n} attack damage.` },
  Aspo: { name: 'Crippling Venom', icon: 'PASBTNSlowPoison', hero: 3, A: (n) => 4 * n, B: even(0.3, 0.6), C: 0.25, text: (n) => `Attacks deal ${4 * n} damage a second and slow the target's movement by ${exact(even(0.3, 0.6)(n))}.` },
  Aivs: { name: 'Vanish', icon: 'BTNInvisibility', cool: 15, dur: (n) => upTo(120, 15 + 5 * n), hero: (n) => upTo(120, 15 + 5 * n), targets: 'air,ground,organic,friend,self,nonsapper,neutral', text: (n) => `Makes a friend invisible for ${upTo(120, 15 + 5 * n)} seconds, until it attacks or casts.` },
  AIsx: { name: 'Feeding Frenzy', icon: 'BTNGlove', A: even(0.15, 0.6), text: (n) => `Attacks ${exact(even(0.15, 0.6)(n))} faster.` },
  Aslo: { name: 'Mudslow', icon: 'BTNSlowOn', auto: true, cool: 3, dur: 20, hero: 8, A: slow, B: 0.25, text: (n) => `Slows an enemy's movement by ${pct(slow(n))} and attacks by 25%.` },
  Asta: { name: 'Stasis Trap', icon: 'BTNStasisTrap', cool: down(30, 15), hero: (n) => 1 + 0.5 * hold(n), C: (n) => upTo(600, 385 + 15 * n), D: (n) => 3 + hold(n), text: (n) => `Hides a trap that stuns enemies within ${upTo(600, 385 + 15 * n)} for ${3 + hold(n)} seconds, heroes for ${1 + 0.5 * hold(n)}.` },
  Alsh: { name: 'Lightning Shield', icon: 'BTNLightningShield', cool: 8, A: (n) => 12 + 8 * n, text: (n) => `Lightning around a unit deals ${12 + 8 * n} damage a second to everyone beside it.` },
  Aspl: { name: 'Spirit Link', icon: 'BTNSpiritLink', cool: 10, dur: 30, hero: 30, B: (n) => 3 + Math.ceil(n / 2), text: (n) => `Links ${3 + Math.ceil(n / 2)} friends for 30 seconds. They share half of the damage they take.` },
  Afae: { name: 'Faerie Fire', icon: 'BTNFaerieFireOn', auto: true, dur: 30, hero: 15, A: (n) => 3 + n, text: (n) => `Lowers an enemy's armor by ${3 + n} and reveals it.` },
  Aamk: { name: 'Elder Wisdom', icon: 'BTNStatUp', attributes: (n) => 2 * n, text: (n) => `Adds ${2 * n} strength, agility and intelligence.` },
  Ahea: { name: 'Mending Light', icon: 'BTNHealOn', auto: true, cool: 3, cost: 20, A: (n) => 50 * n, text: (n) => `Heals a friend for ${50 * n}.` },
  Ainf: { name: 'Inner Fire', icon: 'BTNInnerFireOn', auto: true, A: (n) => upTo(0.75, 0.07 + 0.03 * n), B: (n) => 4 + n, text: (n) => `Gives a friend ${pct(upTo(0.75, 0.07 + 0.03 * n))} more damage and ${4 + n} armor for 60 seconds.` },
  Aams: { name: 'Anti-magic Shell', icon: 'BTNAntiMagicShell', cool: 20, dur: (n) => upTo(90, 10 + 5 * n), hero: (n) => upTo(90, 10 + 5 * n), text: (n) => `Spells cannot touch the target for ${upTo(90, 10 + 5 * n)} seconds.` },
  Amfl: { name: 'Mana Flare', icon: 'BTNManaFlare', A: (n) => 2 + n, C: (n) => 60 + 30 * n, D: (n) => 30 + 20 * n, text: (n) => `Enemies that cast nearby are burned for up to ${60 + 30 * n} damage, heroes up to ${30 + 20 * n}.` },
  Aply: { name: 'Polymorph', icon: 'BTNPolymorph', cool: down(30, 15), cost: 150, dur: (n) => 15 * hold(n), hero: (n) => 15 * hold(n), A: (n) => 5 + Math.floor(n / 5), text: (n) => `Turns a unit up to level ${5 + Math.floor(n / 5)} into a sheep for ${15 * hold(n)} seconds. Not heroes.` },
  Ablo: { name: 'Bloodlust', icon: 'BTNBloodLustOn', auto: true, cool: 2, A: bloodlust, B: (n) => upTo(0.5, 0.13 + 0.02 * n), C: 0.15, text: (n) => `A friend attacks ${pct(bloodlust(n))} and moves ${pct(upTo(0.5, 0.13 + 0.02 * n))} faster for 60 seconds.` },
  Aliq: { name: 'Liquid Fire', icon: 'PASBTNLiquidFire', A: (n) => 10 * n, text: (n) => `Attacks set buildings on fire for ${10 * n} damage a second and slow their attacks.` },
  Arej: { name: 'Rejuvenation', icon: 'BTNRejuvenation', cool: 5, cost: 90, A: (n) => 150 * n, text: (n) => `Heals a friend for ${150 * n} over 12 seconds.` },
  Adsm: { name: 'Dispel Magic', icon: 'BTNDispelMagic', area: (n) => upTo(400, 190 + 10 * n), B: (n) => 200 * n, targets: 'air,ground,ward,invu,vuln', text: (n) => `Removes magic from an area and deals ${200 * n} damage to summoned units.` },
  Ahwd: { name: 'Healing Ward', icon: 'BTNHealingWard', cool: down(30, 15), cost: 100, dur: (n) => upTo(60, 13 + 2 * n), hero: (n) => upTo(60, 13 + 2 * n), text: (n) => `Places a ward that heals friends around it for ${upTo(60, 13 + 2 * n)} seconds.` },
  ANde: { name: 'Hammer of Justice', icon: 'PASBTNDemolish', B: (n) => 1.25 + 0.25 * n, text: (n) => `Attacks on buildings deal ${1.25 + 0.25 * n} times the damage.` },
  Arpl: { name: "Light's Grace", icon: 'BTNReplenishHealthOn', auto: true, A: (n) => 8 + 2 * n, E: (n) => upTo(15, 5 + Math.floor(n / 3)), text: (n) => `Heals up to ${upTo(15, 5 + Math.floor(n / 3))} friends nearby for ${8 + 2 * n}.` },
  Aprg: { name: 'Purge', icon: 'BTNPurge', cool: down(12, 6), dur: (n) => 5 + hold(n), hero: (n) => 2 + hold(n), C: (n) => 400 * n, targets: 'air,ground,ward,vuln,invu', text: (n) => `Removes magic and slows the target for ${5 + hold(n)} seconds, heroes for ${2 + hold(n)}. Deals ${400 * n} damage to summoned units.` },
  Auhf: { name: 'Demon Blood', icon: 'BTNUnholyFrenzy', cool: 5, dur: 30, hero: 30, A: (n) => upTo(1, 0.37 + 0.03 * n), text: (n) => `The target attacks ${pct(upTo(1, 0.37 + 0.03 * n))} faster for 30 seconds, but loses 4 health a second.` },
  AIcb: { name: 'Gorehowl', icon: 'BTNOrbOfCorruption', A: (n) => 5 * n, B: (n) => 2 + n, text: (n) => `Adds ${5 * n} attack damage, and attacks lower the target's armor by ${2 + n}.` },
  ANpa: { name: 'Strangling Seed', icon: 'BTNParasiteOn', auto: true, A: (n) => 5 * n, UnitID: 'efon', text: (n) => `Deals ${5 * n} damage a second for 30 seconds. A Treant grows from a unit that dies with it. Not heroes.` },
  Acrs: { name: 'Curse', icon: 'BTNCurseOn', auto: true, dur: 60, hero: 30, A: (n) => upTo(0.6, 0.18 + 0.02 * n), text: (n) => `An enemy misses ${pct(upTo(0.6, 0.18 + 0.02 * n))} of its attacks.` },
  Aap3: { name: 'Disease Cloud', icon: 'PASBTNPlagueCloud', B: (n) => 2 * n, text: (n) => `Enemies nearby fall ill and lose ${2 * n} health a second.` },
  Awar: { name: 'Pulverize', icon: 'PASBTNSmash', A: even(20, 35), B: (n) => 40 + 20 * n, text: (n) => `Attacks have a ${tenth(even(20, 35)(n))}% chance to deal ${40 + 20 * n} damage to everyone around.` },
  Acri: { name: 'Cripple', icon: 'BTNCripple', cost: 100, dur: 30, hero: 8, A: (n) => slow(n), B: (n) => slow(n), C: (n) => slow(n), text: (n) => `Lowers an enemy's movement, attack speed and damage by ${pct(slow(n))}.` },
  Afbk: { name: 'Feedback', icon: 'PASBTNFeedBack', A: (n) => 10 + 10 * n, C: (n) => 4 * n, E: (n) => 10 * n, text: (n) => `Attacks burn ${10 + 10 * n} mana, or ${4 * n} from heroes, and deal that much more damage.` },
  AIva: { name: 'Life Steal', icon: 'BTNMaskOfDeath', A: even(0.15, 0.5), text: (n) => `Attacks heal this hero for ${exact(even(0.15, 0.5)(n))} of the damage.` },
  Apsh: { name: 'Phase Shift', icon: 'BTNPhaseShiftOn', auto: true, cool: down(6.5, 4), dur: (n) => upTo(2.5, 1.4 + 0.1 * n), hero: (n) => upTo(2.5, 1.4 + 0.1 * n), text: (n) => `Leaves the world for ${upTo(2.5, 1.4 + 0.1 * n).toFixed(1)} seconds to avoid harm.` },
  AId1: { name: 'Ancient Shell', icon: 'BTNRingGreen', A: even(1.5, 20), text: (n) => `Adds ${tenth(even(1.5, 20)(n))} armor.` },
  Amls: { name: 'Pincer Grip', icon: 'BTNMagicLariet', cool: 20, dur: (n) => 4 + 2 * hold(n), hero: (n) => 1 + hold(n), A: (n) => 15 * n, targets: 'air,ground,enemy,neutral,organic', text: (n) => `Holds a unit for ${4 + 2 * hold(n)} seconds, or a hero for ${1 + hold(n)}, and deals ${15 * n} damage a second.` },
  AIrm: { name: 'Crystal Core', icon: 'BTNSobiMask', A: (n) => 0.5 * n, text: (n) => `Mana comes back ${50 * n}% faster.` },
}

function build({ str, int, real, unreal }) {
  const each = (count, make) => Array.from({ length: count }, (_, i) => make(i + 1)).flat()
  const at = (v, n) => { const x = typeof v === 'function' ? v(n) : v; return typeof x === 'number' ? Math.round(x * 10000) / 10000 : x }
  const icon = (name) => `ReplaceableTextures\\${name.startsWith('PAS') ? 'PassiveButtons' : 'CommandButtons'}\\${name}.blp`
  // Curse's field is the only one with three letters. The file needs four bytes.
  const data = (type, id, value, level, column) => ({ id: id.padEnd(4, '\0'), type, level, column, value: type === 'int' ? Math.round(value) : value })
  const placed = (x, key, last) => [int('abpx', x), int('abpy', 2), int('arpx', x), int('arpy', 0), int('aubx', x), int('auby', 2),
    str('ahky', key), str('arhk', key), str('auhk', key), int('aher', 1), int('arlv', last ? 6 : 1), int('alsk', last ? 10 : 2), str('areq', '')]
  const named = (name, key, count) => [str('anam', name), str('aret', `Learn ${name} [|cffffcc00${key}|r] - [|cffffcc00Level %d|r]`),
    ...each(count, (n) => str('atp1', `${name} [|cffffcc00${key}|r] - [|cffffcc00Level ${n}|r]`, n))]
  // The learn button shows the first and the last level.
  const learn = (text, count) => str('arut', text(1) === text(count) ? text(1) : `${text(1)}|n|n|cffffcc00Level ${count}|r - ${text(count)}`)
  const off = (name, key, count) => each(count, (n) => [str('aut1', `Stop ${name} [|cffffcc00${key}|r]`, n), str('auu1', 'Stops casting it automatically.', n)])

  function fromHero(base, x, key, last) {
    const change = CHANGES[base] || {}, mods = heroSpells[base], count = mods[0].value
    const name = change.name || mods.find((m) => m.id === 'atp1').value.split(' - ')[0]
    const replaced = new Set(['atp1', 'alsk', ...(change.cool ? ['acdn'] : []), ...(change.cost ? ['amcs'] : []), ...(change.targets ? ['atar'] : []), ...Object.keys(change.data || {})])
    // The generated texts list numbers that a change makes wrong.
    if (change.cool || change.cost || change.data) replaced.add('aub1').add('arut')
    return [...mods.filter((m) => !replaced.has(m.id)), ...placed(x, key, last), ...named(name, key, count),
      ...(replaced.has('arut') ? [learn(HERO_TEXT[base], count)] : []),
      ...each(count, (n) => [
        ...(change.cool ? [unreal('acdn', at(change.cool, n), n)] : []), ...(change.cost ? [int('amcs', change.cost, n)] : []), ...(change.targets ? [str('atar', change.targets, n)] : []),
        ...Object.entries(change.data || {}).map(([id, [column, v]]) => data(heroSpells[base].find((m) => m.id === id)?.type || 'int', id, at(v, n), n, column)),
        ...(replaced.has('aub1') ? [str('aub1', HERO_TEXT[base](n), n)] : []),
      ])]
  }

  function fromUnit(base, x, key, last) {
    const s = UNITS[base], fields = unitSpells[base]
    if (!s) throw new Error(`no hero version of ${base}`)
    const own = { Cool: s.cool, Cost: s.cost, Dur: s.dur, HeroDur: s.hero, Area: s.area, Rng: s.range, targs: s.targets, UnitID: s.UnitID }
    for (const c of 'ABCDEF') own[`Data${c}`] = s[c]
    for (const f of Object.keys(own)) if (own[f] !== undefined && !fields[f]) throw new Error(`${base} has no ${f}`)
    return [int('alev', NORMAL), int('achd', 0), int('aite', 0), ...placed(x, key, last), ...named(s.name, key, NORMAL), learn(s.text, NORMAL), str('aart', icon(s.icon)), str('arar', icon(s.icon)),
      ...(!fields.aut1 && s.auto ? off(s.name, key, NORMAL) : []),
      ...each(NORMAL, (n) => [str('aub1', s.text(n), n), ...Object.entries(fields).flatMap(([f, m]) => {
        let v = own[f] === undefined ? m.value : at(own[f], n)
        if (s.attributes && ['Iagi', 'Iint', 'Istr'].includes(m.id)) v = s.attributes(n)
        if (m.id === 'Ihid') v = 0
        return v === '' ? [] : [data(m.type, m.id, v, n, m.column)]
      })])]
  }

  // Always on, and the script does the work: an item's bonus of 0 intelligence, so the button is a passive one.
  function passive(s, x, key) {
    return [int('alev', s.count), int('achd', 0), int('aite', 0), ...placed(x, key, false), ...named(s.name, key, s.count), learn(s.text, s.count), str('aart', icon(s.icon)), str('arar', icon(s.icon)),
      ...each(s.count, (n) => [str('aub1', s.text(n), n), ...['DataA', 'DataB', 'DataC', 'DataD'].map((f) => { const m = unitSpells.AIx1[f]; return data(m.type, m.id, 0, n, m.column) })])]
  }

  // Jimmy's own Wind Walk (Chubes): the game makes him invisible, without the Blademaster's extra damage. The script adds the wave.
  function sail(s, x, key) {
    const set = { acdn: s.cool, amcs: () => s.cost, Owk2: (n) => s.haste(n) / 100, Owk3: () => 0, Owk4: () => 0, adur: s.seconds, ahdu: s.seconds, aub1: s.text }
    return [...heroSpells.AOwk.filter((m) => !['atp1', 'alsk', 'arut'].includes(m.id)).map((m) => (set[m.id] ? { ...m, value: set[m.id](m.level) } : m)), ...placed(x, key, false), ...named(s.name, key, s.count),
      learn(s.text, s.count), str('aart', icon(s.icon)), str('arar', icon(s.icon))]
  }

  function army(unit, x, key) {
    const [name, picture, plural, first] = ARMIES[unit], count = (n) => Math.round(first * (1 + (n - 1) / 9))
    return [int('alev', ULTIMATE), ...placed(x, key, true), ...named(name, key, ULTIMATE), str('arut', `Calls ${plural} to fight for 60 seconds.`), str('aart', icon('BTN' + picture)), str('arar', icon('BTN' + picture)),
      ...each(ULTIMATE, (n) => [str('aub1', `Calls ${count(n)} ${count(n) === 1 ? plural.replace(/s$/, '') : plural} for 60 seconds.`, n), unreal('acdn', 155 - 5 * n, n), int('amcs', 150, n), unreal('aran', 800, n), unreal('aare', 200, n),
        unreal('adur', 60, n), unreal('ahdu', 60, n), str('abuf', 'BOsf', n), data('string', 'Osf1', unit, n, 0), data('int', 'Osf2', count(n), n, 2)])]
  }

  // Jerry's bears: a normal spell since Chubes gave him a guitar solo as his ultimate. Fewer of them, more often.
  function bears(x, key) {
    const name = 'Dancing Bears', count = (n) => 1 + Math.floor((n - 1) / 6)
    return [int('alev', NORMAL), ...placed(x, key, false), ...named(name, key, NORMAL), str('arut', 'Calls Dancing Bears to fight for 45 seconds. More of them at higher levels.'), str('aart', icon('BTNEnchantedBears')), str('arar', icon('BTNEnchantedBears')),
      ...each(NORMAL, (n) => [str('aub1', `Calls ${count(n)} Dancing Bear${count(n) === 1 ? '' : 's'} for 45 seconds.`, n), unreal('acdn', at(down(60, 45), n), n), int('amcs', 125, n), unreal('aran', 800, n), unreal('aare', 200, n),
        unreal('adur', 45, n), unreal('ahdu', 45, n), str('abuf', 'BOsf', n), data('string', 'Osf1', 'n0DB', n, 0), data('int', 'Osf2', count(n), n, 2)])]
  }

  // Cheese Stick (Chubes): an empty spell. onCheese in the script reads the same numbers from CHEESE.
  function cheese(x, key) {
    const name = 'Cheese Stick', c = CHEESE
    return [int('alev', ULTIMATE), int('aher', 1), int('achd', 0), ...placed(x, key, true), ...named(name, key, ULTIMATE), str('aart', icon('BTNEgCheese')), str('arar', icon('BTNEgCheese')),
      str('arut', 'Munches a mozzarella stick, explodes with cheese and pure joy, and mud butts all over every enemy nearby.'), str('acat', ''), str('aeat', ''), str('atat', ''), str('aani', 'spell'),
      ...each(ULTIMATE, (n) => [str('aub1', `Munches a mozzarella stick. The cheese explosion deals ${c.blast(n)} damage to enemies within ${c.range}, and pure joy heals him for ${c.joy(n)}% of his health. Then he mud butts all over them: ${c.mud(n)} damage a second and half speed for ${c.seconds} seconds.`, n),
        unreal('acdn', 125 - 5 * n, n), int('amcs', 150, n), data('unreal', 'Ncl1', 0, n, 1), data('int', 'Ncl2', 0, n, 2), data('int', 'Ncl3', 1, n, 3), data('unreal', 'Ncl4', 0, n, 4), data('int', 'Ncl5', 0, n, 5), data('string', 'Ncl6', 'stomp', n, 6)])]
  }

  function scripted(s, x, key, last) {
    return [int('alev', s.count), int('aher', 1), int('achd', 0), ...placed(x, key, last), ...named(s.name, key, s.count), learn(s.text, s.count), str('aart', icon(s.icon)), str('arar', icon(s.icon)),
      str('acat', ''), str('aeat', ''), str('atat', ''), str('aani', 'spell'),
      ...each(s.count, (n) => [str('aub1', s.text(n), n), unreal('acdn', s.cool(n), n), int('amcs', s.cost, n), unreal('aran', s.range, n), unreal('aare', s.area(n), n), ...(s.aim === 1 ? [str('atar', 'air,ground,enemy,neutral,organic,mechanical', n)] : []),
        data('unreal', 'Ncl1', 0, n, 1), data('int', 'Ncl2', s.aim === 3 ? 2 : s.aim, n, 2), data('int', 'Ncl3', s.aim === 3 ? 3 : 1, n, 3), data('unreal', 'Ncl4', 0, n, 4), data('int', 'Ncl5', 0, n, 5), data('string', 'Ncl6', s.order, n, 6)])]
  }

  const used = new Map()
  const again = 'again:'
  const use = (spell, hero) => {
    if (used.has(spell)) throw new Error(`${hero} and ${used.get(spell)} share ${spell}`)
    used.set(spell, hero)
  }
  for (const [hero, list] of Object.entries(STOCK_KITS)) for (const spell of list.split(',')) use(spell, hero)
  const abilities = {}, kits = {}, casts = {}
  Object.entries(KITS).forEach(([hero, list], h) => {
    const names = []
    const ids = list.map((entry, x) => {
      const shared = entry.startsWith(again), spell = shared ? entry.slice(again.length) : entry
      if (!shared) use(spell, hero)
      const id = `A${5 + Math.floor(h / 36)}${(h % 36).toString(36).toUpperCase()}${x + 1}`, key = 'QWER'[x], last = x === 3
      const [base, mods] = spell === 'script:cheese' ? ['ANcl', cheese(x, key)] : spell === 'script:latitudes' ? ['AOwk', sail(SCRIPTED.latitudes, x, key)] : SCRIPTED[spell.slice(7)]?.passive && spell.startsWith('script:') ? ['AIi3', passive(SCRIPTED[spell.slice(7)], x, key)] : spell.startsWith('script:') ? ['ANcl', scripted(SCRIPTED[spell.slice(7)], x, key, last)] : spell === 'army:n0DB' ? ['AOsf', bears(x, key)] : spell.startsWith('army:') ? ['AOsf', army(spell.slice(5), x, key)] : [spell, heroSpells[spell] ? fromHero(spell, x, key, last) : fromUnit(spell, x, key, last)]
      // How long until it works again, unless the text says so already.
      for (const m of mods) {
        const cool = m.id === 'aub1' && mods.filter((c) => c.id === 'acdn' && c.level === m.level).pop()?.value
        if (cool > 0 && !/cooldown|every [\d.]+ seconds|again after/i.test(m.value)) m.value += `|n|cffffcc00Cooldown:|r ${tenth(cool)} second${tenth(cool) === '1' ? '' : 's'}.`
      }
      abilities[`${id}:${base}`] = mods
      if (spell.startsWith('script:') && SCRIPTED[spell.slice(7)]?.cast) casts[id] = SCRIPTED[spell.slice(7)].cast
      const name = mods.find((m) => m.id === 'anam').value
      if (!shared) use(name, hero)
      names.push(name)
      return id
    })
    kits[hero] = { ids: ids.join(','), names, tip: `${names.slice(0, 3).join(', ')} and ${names[3]}.` }
  })
  return { abilities, kits, casts }
}
const HERO_TEXT = {
  ANhs: (n) => `Sprays healing over an area, ${25 + 15 * n} health a wave. 12 second cooldown.`,
  ANfd: (n) => `Deals ${500 + 125 * (n - 1)} damage to a unit or building. Not heroes.`,
  ANrc: () => 'Calls several Infernals down from the sky.', ANdp: () => 'Opens a portal that Doom Guards and Fel Stalkers walk out of.',
  ANmo: (n) => `Calls a storm whose lightning strikes enemies in an area for ${40 + 20 * n} damage a bolt.`,
  ANch: (n) => `Takes over an enemy unit up to level ${5 + Math.floor(n / 2)}. Not heroes.`, ANtm: (n) => `Turns an enemy unit up to level ${5 + Math.floor(n / 2)} into gold. Not heroes.`,
}
module.exports = { cheeseLua, geddyLua, spellsLua, KITS, STOCK_KITS, STATS, build }
