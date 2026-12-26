// Elite units (Matt): one extra unit for every building that trains an army, unlocked by a tier 3 town hall.
// Each has its own look and uses its race's weapon and armor research. Prices are 550 to 1000 gold (Matt: 500 to 1000).
// For its price an elite is about as strong as the best normal units. What it adds is that strength in one body, better damage and a spell.
// Fields: base is the game unit that gives model, sounds and missile. plus and sides are the damage roll: plus + 1 to sides.
// model, sound and missile replace what the base looks and sounds like. Icons without a name here are drawn by scripts/icons.js.
// Every weapon research level adds one more roll of `sides`. Spells the script has to cast are in SPELLS in script/.
const AIR = 'ground,structure,debris,air,item,ward'
const [HM, HR, OM, OR, EM, EW, UM, UR] = ['Rhme,Rhar', 'Rhme,Rhar', 'Rome,Roar', 'Rome,Roar', 'Resm,Rema', 'Resm,Rema', 'Rume,Ruar', 'Rume,Ruar']
const own = (code) => `R0${code}W,R0${code}A`
const ELITES = [
  { at: 'hbar', base: 'hcth', name: 'Captain of the Guard', key: 'C', gold: 700, hp: 1900, armor: 7, plus: 52, sides: 14, cooldown: 1.2, scale: 1.4, up: HM, abilities: 'ACav', tip: 'Melee fighter. Nearby allies get more armor.' },
  { at: 'harm', base: 'ninc', name: 'Thunder Cannon', key: 'N', gold: 750, hp: 1300, armor: 3, plus: 70, sides: 20, cooldown: 2, range: 800, attack: 'siege', scale: 1.4, up: HR, abilities: '', targets: AIR,
    model: 'units\\human\\WarWagon\\WarWagon', sound: 'SteamTank', tint: [190, 200, 220], missile: 'Mortar\\MortarMissile', tip: 'Siege machine with splash damage. Hits ground and air.' },
  { at: 'hars', base: 'hsor', name: 'Archmage of Dalaran', key: 'A', gold: 600, hp: 950, armor: 2, plus: 44, sides: 12, cooldown: 1.6, range: 600, attack: 'magic', scale: 1.2, up: HR, abilities: 'ACfn,ACba', mana: 500, targets: AIR,
    model: 'units\\human\\Jaina\\Jaina', icon: 'Jaina', missile: 'FireBallMissile\\FireBallMissile', tip: 'Caster. Frost Nova, and nearby allies regain mana faster.' },
  { at: 'hgra', base: 'nrwm', name: 'Crimson Dragon', key: 'R', gold: 1000, hp: 1900, armor: 4, plus: 58, sides: 18, cooldown: 1.5, range: 500, scale: 1.4, up: HR, abilities: 'ACbc', mana: 400, targets: AIR, tip: 'Dragon. Splash damage and Breath of Fire. Hits ground and air.' },

  { at: 'obar', base: 'nogl', name: 'Ogre Warlord', key: 'W', gold: 750, hp: 2100, armor: 5, plus: 58, sides: 14, scale: 1.5, up: OM, abilities: 'ACce,ACsh', mana: 400, tip: 'Melee fighter. Cleaving attacks and Shockwave.' },
  { at: 'obea', base: 'nstw', name: 'Storm Lizard', key: 'S', gold: 800, hp: 1500, armor: 4, plus: 52, sides: 14, cooldown: 1.6, range: 500, scale: 1.2, up: OR, abilities: 'ACcl', mana: 400, targets: AIR, spot: [0, 1], tip: 'Ranged beast. Splash damage and Chain Lightning. Hits ground and air.' },
  { at: 'osld', base: 'nomg', name: 'Ogre Magus', key: 'O', gold: 650, hp: 1600, armor: 4, plus: 44, sides: 12, scale: 1.3, up: OM, abilities: 'ACbb,ACtc', mana: 500, tip: 'Melee caster. Bloodlust and Thunder Clap.' },
  { at: 'otto', base: 'nmgw', name: 'Tauren Ancient', key: 'N', gold: 900, hp: 2600, armor: 6, plus: 68, sides: 18, cooldown: 1.5, scale: 1.7, tint: [170, 135, 120], up: OM, abilities: 'ACpv',
    model: 'units\\orc\\Tauren\\Tauren', sound: 'Tauren', tip: 'Huge melee fighter. Attacks can pulverize everyone around it.' },

  { at: 'eaom', base: 'eshd', name: 'Sentinel Commander', key: 'C', gold: 700, hp: 1100, armor: 3, plus: 50, sides: 14, cooldown: 1.2, range: 650, scale: 1.3, up: EM, abilities: 'ACct', targets: AIR, tip: 'Archer with Critical Strike. Hits ground and air.' },
  { at: 'eaow', base: 'nmdm', name: 'Raven Lord', key: 'R', gold: 800, hp: 1150, armor: 3, plus: 40, sides: 12, cooldown: 1.1, range: 600, scale: 1.4, up: EW, abilities: 'ACcl', mana: 400, targets: AIR, tip: 'Flyer with Chain Lightning. Hits ground and air.' },
  { at: 'eaoe', base: 'nowk', name: 'Wildkin Elder', key: 'W', gold: 750, hp: 2200, armor: 5, plus: 58, sides: 16, scale: 1.4, up: EW, abilities: 'ACbh', tip: 'Melee fighter. Attacks can stun.' },
  { at: 'edos', base: 'nbzd', name: 'Bronze Dragon', key: 'D', gold: 1000, hp: 1900, armor: 4, plus: 60, sides: 18, cooldown: 1.5, range: 500, scale: 1.4, up: EW, abilities: 'ACmi', targets: AIR, tip: 'Dragon. Splash damage. Magic does not affect it. Hits ground and air.' },

  { at: 'usep', base: 'nnwq', name: 'Nerubian Queen', key: 'Q', gold: 750, hp: 1300, armor: 4, plus: 50, sides: 14, cooldown: 1.5, range: 600, scale: 1.3, up: UR, abilities: 'ACca,ACua', mana: 500, targets: AIR, tip: 'Ranged. Carrion Swarm, and nearby allies move faster. Hits ground and air.' },
  { at: 'utod', base: 'nrvd', name: 'Death Revenant', key: 'R', gold: 700, hp: 1800, armor: 5, plus: 56, sides: 14, scale: 1.3, up: UM, abilities: 'ACvp', tip: 'Melee fighter. It and nearby allies heal with every melee attack.' },
  { at: 'uslh', base: 'nfgl', name: 'Flesh Golem', key: 'G', gold: 900, hp: 2800, armor: 4, plus: 62, sides: 16, scale: 1.5, up: UM, abilities: 'ACcr,ACsk', mana: 400, tip: 'Huge melee fighter. Cripple and Resistant Skin.' },
  { at: 'ubon', base: 'nadr', name: 'Elder Frost Wyrm', key: 'E', gold: 1000, hp: 1900, armor: 4, plus: 56, sides: 18, cooldown: 1.5, range: 500, scale: 1.4, tint: [170, 235, 190], up: UR, abilities: 'Afrb', targets: AIR,
    model: 'units\\undead\\FrostWyrm\\FrostWyrm', sound: 'FrostWyrm', tip: 'Undead dragon. Splash damage that slows. Hits ground and air.' },

  { at: 'oBba', base: 'nfov', name: 'Fel Overlord', key: 'O', gold: 750, hp: 2050, armor: 5, plus: 58, sides: 14, scale: 1.4, up: own('B'), abilities: 'ACce', tip: 'Melee fighter. Cleaving attacks.' },
  { at: 'oBbe', base: 'npfm', name: 'Fel Ravager', key: 'V', gold: 700, hp: 1700, armor: 4, plus: 52, sides: 14, scale: 1.4, up: own('B'), abilities: 'ACct', spot: [0, 1], tip: 'Fast melee hunter with Critical Strike.' },
  { at: 'oBsl', base: 'ndqp', name: 'Maiden of Pain', key: 'P', gold: 650, hp: 1050, armor: 3, plus: 48, sides: 12, range: 550, scale: 1.3, up: own('B'), abilities: 'ACss', mana: 400, targets: AIR, tip: 'Ranged. Shadow Strike. Hits ground and air.' },
  { at: 'oBto', base: 'njgb', name: 'Blood Behemoth', key: 'B', gold: 900, hp: 2600, armor: 5, plus: 66, sides: 18, scale: 1.5, tint: [255, 130, 130], up: own('B'), abilities: 'ACtc', mana: 400, tip: 'Huge melee beast. Thunder Clap.' },

  { at: 'oNba', base: 'nlsn', name: 'Makrura Crusher', key: 'C', gold: 700, hp: 1950, armor: 8, plus: 52, sides: 14, scale: 1.2, up: own('N'), abilities: 'ACce', spot: [0, 1], tip: 'Armored melee fighter. Cleaving attacks.' },
  { at: 'oNsl', base: 'nelb', name: 'Tidal Elemental', key: 'T', gold: 650, hp: 1200, armor: 3, plus: 46, sides: 12, cooldown: 1.5, range: 450, scale: 1.4, tint: [120, 255, 220], up: own('N'), abilities: 'ACfn', mana: 400, targets: AIR, tip: 'Ranged. Frost Nova. Hits ground and air.' },
  { at: 'oNto', base: 'nlrv', name: 'Deeplord Revenant', key: 'D', gold: 950, hp: 2600, armor: 6, plus: 70, sides: 18, scale: 1.5, tint: [100, 175, 175], up: own('N'), abilities: 'ACcv', mana: 500, tip: 'Huge melee fighter. Crushing Wave.' },

  { at: 'oMba', base: 'ntrg', name: 'Ancient Shellback', key: 'A', gold: 650, hp: 2100, armor: 8, plus: 42, sides: 12, scale: 1, up: own('M'), abilities: 'ANth', mana: 300, spot: [0, 1], tip: 'Very tough melee beast. Its spiked shell hurts attackers.' },
  { at: 'oMsl', base: 'nsln', name: 'Sludge Horror', key: 'S', gold: 550, hp: 1700, armor: 2, plus: 40, sides: 10, scale: 2, tint: [170, 255, 150], up: own('M'), abilities: 'ACsw', mana: 400, tip: 'Melee fighter that slows enemies.' },
  { at: 'oMto', base: 'nanb', name: 'Venom Crab', key: 'B', gold: 700, hp: 1200, armor: 3, plus: 52, sides: 14, cooldown: 1.5, range: 600, scale: 1.2, up: own('M'), abilities: 'Aspo', targets: AIR,
    model: 'units\\creeps\\SpiderCrabCreep\\SpiderCrabCreep', icon: 'SpiderCrab', tip: 'Ranged. Slowing poison. Hits ground and air.' },

  { at: 'oDba', base: 'nggr', name: 'Crystal Golem', key: 'C', gold: 800, hp: 2300, armor: 8, plus: 56, sides: 14, cooldown: 1.5, scale: 1.3, tint: [190, 150, 255], up: own('D'), abilities: 'ACbh', tip: 'Tough melee fighter. Attacks can stun.' },
  { at: 'oDsl', base: 'nvde', name: 'Bound Voidwalker', key: 'V', gold: 700, hp: 1200, armor: 3, plus: 48, sides: 14, cooldown: 1.4, range: 500, scale: 1.4, tint: [170, 140, 255], up: own('D'), abilities: 'ACfn', mana: 400, targets: AIR, tip: 'Ranged. Frost Nova. Hits ground and air.' },
  { at: 'oDto', base: 'nubw', name: 'Unbroken Champion', key: 'U', gold: 800, hp: 1900, armor: 5, plus: 56, sides: 16, cooldown: 1.2, scale: 1.1, up: own('D'), abilities: 'ACev,ACct', tip: 'Melee fighter. Evasion and Critical Strike.' },

  { at: 'oPba', base: 'nfpu', name: 'Ursa Champion', key: 'U', gold: 750, hp: 2100, armor: 5, plus: 56, sides: 14, scale: 1.4, up: own('P'), abilities: 'ACac', model: 'units\\creeps\\Furbolg\\Furbolg', icon: 'Furbolg', tip: 'Melee fighter. Nearby allies deal more damage.' },
  { at: 'oPsl', base: 'nsqe', name: 'Mountain Sage', key: 'S', gold: 700, hp: 1750, armor: 4, plus: 48, sides: 14, scale: 1.2, up: own('P'), abilities: 'ACtc,ACbh', mana: 500, tip: 'Melee caster. Thunder Clap, and attacks can stun.' },
  { at: 'oPto', base: 'nbds', name: 'Jade Dragonspawn', key: 'D', gold: 850, hp: 2200, armor: 6, plus: 60, sides: 16, scale: 1.5, up: own('P'), abilities: 'ACfn', mana: 400, tip: 'Melee fighter. Frost Nova.' },

  { at: 'oSba', base: 'nsgn', name: 'Blade of the Nightmare', key: 'N', gold: 700, hp: 1500, armor: 4, plus: 27, sides: 8, cooldown: 0.65, scale: 1.7, tint: [255, 150, 200], speed: 310, up: own('S'), abilities: 'ACev',
    model: 'Units\\Creeps\\Satyr\\Satyr', sound: 'Satyr', icon: 'Satyr', tip: 'Melee fighter with the fastest hands in the game. Dodges some attacks.' },
  { at: 'oSsl', base: 'nfel', name: 'Dream Eater', key: 'E', gold: 650, hp: 1450, armor: 3, plus: 25, sides: 7, cooldown: 0.65, scale: 1.6, tint: [170, 255, 160], speed: 330, up: own('S'), abilities: 'ACvp', tip: 'Beast that bites without pause. It and nearby allies heal with every melee attack.' },
  { at: 'oSto', base: 'nenp', name: 'Father of Rot', key: 'F', gold: 900, hp: 2700, armor: 5, plus: 40, sides: 10, cooldown: 0.85, scale: 2.3, tint: [200, 150, 230], speed: 270, up: own('S'), abilities: 'Aap3', tip: 'Giant treant that spreads disease and swings fast for its size.' },

  { at: 'oYba', base: 'nhea', name: 'Dawnstring', key: 'D', gold: 700, hp: 950, armor: 2, plus: 60, sides: 16, cooldown: 1.5, range: 1000, scale: 1.6, tint: [255, 220, 150], speed: 290, up: own('Y'), abilities: 'ACct', targets: AIR,
    missile: 'SearingArrow\\SearingArrowMissile', tip: 'Master archer. Shoots from 1000 away, sometimes for double damage. Hits ground and air.' },
  { at: 'oYsl', base: 'nchp', name: 'High Astromancer', key: 'A', gold: 700, hp: 1000, armor: 2, plus: 50, sides: 14, cooldown: 1.6, range: 900, scale: 1.4, tint: [255, 200, 140], speed: 280, up: own('Y'), abilities: 'ACcl', mana: 500, targets: AIR, tip: 'Caster. Chain Lightning. Hits ground and air.' },
  { at: 'oYto', base: 'ebal', name: 'Long Arm of the Sun', key: 'L', gold: 900, hp: 1300, armor: 5, plus: 130, sides: 30, cooldown: 3, range: 1400, scale: 1.7, tint: [255, 190, 110], speed: 220, up: own('Y'), abilities: '', tip: 'A siege engine that hits from 1400 away, further than anything else you can train. Helpless against whoever reaches it. Ground only.' },

  { at: 'oQba', base: 'nmdr', name: 'Dire Boar', key: 'D', gold: 700, hp: 1750, armor: 3, plus: 52, sides: 14, cooldown: 1.2, scale: 3.2, speed: 380, up: own('Q'), abilities: 'ACpv',
    model: 'units\\critters\\Felboar\\Felboar', sound: 'QuillBeast', tip: 'Huge and very fast melee beast. Attacks can shake everyone around it.' },
  { at: 'oQsl', base: 'nqb3', name: 'Elder Spinehide', key: 'E', icon: 'MonsterLure', gold: 650, hp: 1150, armor: 2, plus: 44, sides: 12, cooldown: 1.2, range: 600, scale: 1.8, tint: [200, 120, 110], speed: 340, up: own('Q'), abilities: 'Aroa', mana: 400, targets: AIR, tip: 'Fast ranged beast with splash damage. Its roar makes friends hit harder. Hits ground and air.' },
  { at: 'oQto', base: 'nogr', name: 'Avatar of Thorns', key: 'A', gold: 900, hp: 2300, armor: 4, plus: 64, sides: 18, scale: 2.4, tint: [150, 190, 120], speed: 340, up: own('Q'), abilities: 'ACah',
    model: 'Units\\Creeps\\Bristleback\\Bristleback', sound: 'Bristleback', tip: 'Huge, fast melee fighter. Enemies that hit nearby friends in melee are hurt by thorns.' },

  { at: 'oZba', base: 'nass', name: 'Silent Partner', key: 'S', icon: 'Assassin', gold: 650, hp: 1250, armor: 3, plus: 38, sides: 10, cooldown: 0.95, scale: 1.4, speed: 340, up: own('Z'), abilities: 'ACev', tip: 'Fast melee fighter who is never where the blow lands. Dodges some attacks.' },
  { at: 'oZsl', base: 'nwzd', name: 'Fortune Teller', key: 'E', gold: 700, hp: 1000, armor: 2, plus: 48, sides: 13, cooldown: 1.6, range: 600, scale: 1.4, tint: [225, 175, 235], speed: 280, up: own('Z'), abilities: 'Acri', mana: 500, targets: AIR, tip: 'Caster. Sees a short future for an enemy, who then moves, attacks and hits much weaker. Hits ground and air.' },
  { at: 'oZto', base: 'nogm', name: 'Tax Collector', key: 'T', model: 'Units\\Creeps\\OgreLord\\OgreLord', sound: 'OgreLord', icon: 'OgreLord', gold: 900, hp: 2300, armor: 5, plus: 60, sides: 16, cooldown: 1.4, scale: 1.6, speed: 280, up: own('Z'), abilities: 'ACtc', tip: "Collects the king's taxes, and hands them back. Huge melee fighter whose club shakes the ground." },
]
// What the game's own buildings train. The other races' lists are in races.js and objects.js.
const STOCK_TRAINS = {
  hbar: 'hfoo,hrif,hkni', harm: 'hgyr,hmtm,hmtt,hrtt', hars: 'hmpr,hsor,hspt', hgra: 'hgry,hdhw',
  obar: 'ogru,ohun,otbk,ocat', obea: 'orai,okod,owyv,otbr', osld: 'oshm,odoc,ospm', otto: 'otau',
  eaom: 'earc,esen,ebal', eaow: 'ehip,edot,efdr', eaoe: 'edry,edoc,emtg', edos: 'echm',
  usep: 'ugho,ucry,ugar', utod: 'unec,uban', uslh: 'umtw,uabo,uobs', ubon: 'ufro',
}
const raceOf = (at) => (at[0] === 'o' && /[A-Z]/.test(at[1]) ? at[1] : at[0].toUpperCase())
const eliteId = (e) => `n${raceOf(e.at)}E${ELITES.filter((o) => raceOf(o.at) === raceOf(e.at)).indexOf(e) + 1}`

function build({ str, int, real, unreal, label, button }) {
  return Object.fromEntries(ELITES.map((e) => {
    const [r, g, b] = e.tint || [255, 255, 255]
    return [`${eliteId(e)}:${e.base}`, [
      ...label('Train', e.name, e.key, `Elite. ${e.tip}${e.attack ? '' : ' Chaos damage.'}`), ...button(...(e.spot || [3, 0])), str('ureq', 'TWN3'),
      int('ugol', e.gold), int('ulum', 0), int('ufoo', Math.round(e.gold / 125)), int('uhpm', e.hp), unreal('udef', e.armor), unreal('udup', 2), str('udty', 'large'),
      int('uaen', 1), int('ua1b', e.plus), int('ua1d', 1), int('ua1s', e.sides), str('ua1t', e.attack || 'chaos'), unreal('ua1c', e.cooldown || 1.35),
      ...(e.range ? [int('ua1r', e.range), unreal('uacq', Math.max(600, e.range))] : []), ...(e.targets ? [str('ua1g', e.targets)] : []),
      ...(e.speed ? [int('umvs', e.speed)] : []), str('uabi', e.abilities), int('umpm', e.mana || 0), int('umpi', e.mana || 0), unreal('umpr', e.mana ? 3 : 0),
      real('usca', e.scale), int('uclr', r), int('uclg', g), int('uclb', b),
      ...(e.model ? [str('umdl', e.model)] : []), ...(e.sound ? [str('usnd', e.sound)] : []), ...(e.icon ? [str('uico', `ReplaceableTextures\\CommandButtons\\BTN${e.icon}.blp`)] : []),
      ...(e.missile ? [str('ua1m', `Abilities\\Weapons\\${e.missile}.mdl`)] : []), str('upgr', e.up),
    ]]
  }))
}
module.exports = { ELITES, STOCK_TRAINS, eliteId, build }
