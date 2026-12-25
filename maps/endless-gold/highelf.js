// The High Elves (Martinglage: give them range). They outrange everyone: fighters hold the line from 350 away, archers shoot 700 far and siege 1200.
// Close by they are weak: little health, and nobody here is quick on their feet. Their tools throw enemies back, so that the distance stays.
// Units use the game's own elves. Buildings are our own, from highelf-buildings.js. races.js explains the fields.
const looks = require('./highelf-buildings')
const HUMAN = 'units\\human\\', CREEP = 'units\\creeps\\', OTHER = 'units\\other\\'
const AIR = 'ground,structure,debris,air,item,ward'

module.exports = {
  name: 'High Elf', code: 'Y', sound: 'Archer',
  worker: { name: 'Elven Artisan', model: 'units\\critters\\HighElfPeasant\\HighElfPeasant', icon: 'BloodElfPeasant', scale: 0.9 },
  shop: ['Silk Pavilion', looks.fileOf('shop'), 'BloodElfSupplyWagon', 1],
  farm: { name: 'Garden House', gold: 120, lumber: 40, health: 480 },
  buildings: {
    hall: [['Sunlit Court', 'Sunlit Palace', 'Throne of the Dawn'], [1, 2, 3].map((n) => looks.fileOf('hall' + n)), 'ArcaneSanctum', 1],
    barracks: ['Archery Range', looks.fileOf('barracks'), 'ElvenGuardTower', 1],
    forge: ['Sun Lens', looks.fileOf('forge'), 'ArcaneVault', 1],
    altar: ['Altar of the Phoenix', looks.fileOf('altar'), 'PhoenixEgg', 1],
    farm: ['Garden House', looks.fileOf('farm'), 'ElvenFarm', 1],
    lodge: ['Tower of Study', looks.fileOf('lodge'), 'ArcaneObservatory', 1],
    elite: ['Dragonhawk Aerie', looks.fileOf('elite'), 'GryphonAviary', 1],
  },
  research: { barracks: [], lodge: [], elite: [] },
  units: [
    { at: 'barracks', base: 'nhea', name: 'Farstrider', key: 'F', gold: 175, lumber: 20, food: 2, time: 21, hp: 290, armor: 0, plus: 15, sides: 5, cooldown: 1.6, range: 700, speed: 270, targets: AIR, tip: 'Archer who shoots further than any other. Falls over when touched. Hits ground and air.' },
    { at: 'barracks', base: 'hspt', name: 'Glaive Guard', key: 'G', gold: 185, lumber: 10, food: 2, time: 22, hp: 480, armor: 3, plus: 12, sides: 4, cooldown: 1.6, range: 350, speed: 270, abilities: '', tip: 'Holds the front line, and throws glaives from behind a shield to do it.' },
    { at: 'barracks', base: 'ebal', name: 'Sunpiercer', key: 'S', gold: 230, lumber: 70, food: 3, time: 40, hp: 300, armor: 1, plus: 44, sides: 10, attack: 'siege', cooldown: 3.5, range: 1200, speed: 220, tint: [255, 225, 160], abilities: '', needs: 'FORGE,TWN2', tip: 'Ranged siege. Outranges most towers. Cannot shoot at what stands beside it.' },
    { at: 'lodge', base: 'hmpr', name: 'Sunpriest', key: 'P', gold: 150, lumber: 25, food: 2, time: 27, hp: 300, armor: 0, plus: 8, sides: 3, attack: 'magic', cooldown: 2, range: 750, speed: 270, tint: [255, 235, 180], abilities: 'Anh1', targets: AIR, tip: 'Caster. Heals friends.' },
    { at: 'lodge', base: 'hsor', name: 'Windcaller', key: 'W', gold: 180, lumber: 35, food: 2, time: 28, hp: 310, armor: 0, plus: 11, sides: 4, attack: 'magic', cooldown: 1.75, range: 750, speed: 270, tint: [190, 225, 255], abilities: '', targets: AIR, tip: 'Caster. Learns to take enemies out of a fight before they reach it.' },
    { at: 'lodge', base: 'nchp', name: 'Stargazer', key: 'Z', gold: 240, lumber: 60, food: 3, time: 32, hp: 340, armor: 0, plus: 27, sides: 7, attack: 'magic', cooldown: 2.2, range: 900, speed: 260, tint: [205, 175, 255], abilities: '', targets: AIR, needs: 'TWN2', tip: 'Slow, heavy bolts of starlight from very far away.' },
    { at: 'elite', base: 'hdhw', name: 'Dragonhawk Lancer', key: 'D', gold: 330, lumber: 80, food: 4, time: 38, hp: 680, armor: 1, plus: 25, sides: 7, cooldown: 1.75, range: 650, speed: 330, abilities: '', targets: AIR, tip: 'Flies, and strikes from further than other flyers. Hits ground and air.' },
    { at: 'elite', base: 'nbel', name: 'Royal Sunguard', key: 'R', gold: 400, lumber: 100, food: 5, time: 45, hp: 1050, armor: 5, plus: 32, sides: 9, cooldown: 1.5, range: 450, weapon: 'missile', missile: 'BloodElfSpellThiefMISSILE\\BloodElfSpellThiefMISSILE', speed: 280, scale: 1.25, abilities: '', targets: AIR, tip: 'The toughest elf there is. Throws blades of light.' },
  ],
  heroes: [
    { id: 'O0YF', base: 'Ofar', name: 'Farstrider Captain', proper: 'Ilyssa Farshot', key: 'F', primary: 'AGI', model: CREEP + 'SylvanusWindrunner\\SylvanusWindrunner', icon: 'SylvanusWindrunner', scale: 1.15, sound: 'Archer', missile: 'Arrow\\ArrowMissile', range: 900, speed: 310, tip: 'Archer with the longest shot of any hero.' },
    { id: 'O0YM', base: 'Ofar', name: 'Magister', proper: 'Valorian Dawnquill', key: 'M', model: HUMAN + 'Kael\\Kael', icon: 'HeroBloodElfPrince', scale: 1.15, sound: 'HeroBloodElf', missile: 'FireBallMissile\\FireBallMissile', range: 750, speed: 300, tip: 'Ranged caster who burns and pushes.' },
    { id: 'O0YW', base: 'Ofar', name: 'Dawn Warden', proper: 'Aurelen Lightward', key: 'W', primary: 'STR', model: OTHER + 'BloodElfLieutenant\\BloodElfLieutenant', icon: 'SpellBreakerMagicDefend', scale: 1.5, sound: 'SpellBreaker', missile: 'BloodElfSpellThiefMISSILE\\BloodElfSpellThiefMISSILE', range: 450, speed: 300, tip: 'Tank who fights at arm\'s length and keeps enemies off the archers.' },
  ],
}
