// The Quilboar (Martinglage): the fastest race. They run in, tear at things and lose anyone who gets caught. Low armor pays for it.
// Most ground units of other races move at 260 to 300. Fighters here do 320 to 380, and even their siege does 270.
// Units use the game's five boar models. Buildings are our own, from quilboar-buildings.js. races.js explains the fields.
const looks = require('./quilboar-buildings')
const CREEP = 'Units\\Creeps\\'
const CHIEF = CREEP + 'RazorManeChief\\RazorManeChief', MANE = CREEP + 'RazorMane\\RazorMane', BACK = CREEP + 'Bristleback\\Bristleback'
const QUILLS = 'BristleBackMissile\\BristleBackMissile'

module.exports = {
  name: 'Quilboar', code: 'Q', sound: 'RazorMane',
  worker: { name: 'Mudsnout Digger', model: MANE, icon: 'Pig', scale: 0.85 },
  shop: ['Loot Cart', looks.fileOf('shop'), 'Merchant', 1],
  farm: { name: 'Pig Sty', gold: 120, lumber: 30, health: 450 },
  buildings: {
    hall: [['Bramble Den', 'Bramble Warren', 'Bramble Kraul'], [1, 2, 3].map((n) => looks.fileOf('hall' + n)), 'Razorback', 1],
    barracks: ['Fighting Pit', looks.fileOf('barracks'), 'Razorback', 1],
    forge: ['Tusk Kiln', looks.fileOf('forge'), 'Razorback', 1],
    altar: ['Altar of the Great Boar', looks.fileOf('altar'), 'Razorback', 1],
    farm: ['Pig Sty', looks.fileOf('farm'), 'PigFarm', 1],
    lodge: ["Thornweaver's Tent", looks.fileOf('lodge'), 'Razorback', 1],
    elite: ['Hollow Thorn', looks.fileOf('elite'), 'Razorback', 1],
  },
  research: { barracks: [], lodge: [], elite: [] },
  units: [
    { at: 'barracks', base: 'nrzs', name: 'Thornrunner', key: 'T', gold: 145, lumber: 0, food: 2, time: 17, hp: 430, armor: 0, plus: 14, sides: 4, speed: 340, scale: 1.1, tip: 'Very fast melee fighter with little armor.' },
    { at: 'barracks', base: 'nrzt', name: 'Quill Thrower', key: 'Q', icon: 'ImprovedBows', gold: 180, lumber: 20, food: 2, time: 21, hp: 330, armor: 0, plus: 16, sides: 5, speed: 320, abilities: '', tip: 'Fast ranged fighter. Hits ground and air.' },
    { at: 'barracks', base: 'nqb1', name: 'Spinebeast', key: 'S', icon: 'CreatureCarapace', gold: 220, lumber: 60, food: 3, time: 34, hp: 420, armor: 1, plus: 50, sides: 14, attack: 'siege', range: 700, cooldown: 3.5, speed: 270, scale: 1.4,
      tint: [200, 170, 140], targets: 'ground,structure,debris,item,ward', abilities: '', needs: 'FORGE,TWN2', tip: 'Fires spines from afar. Strong against buildings, and quick for siege.' },
    { at: 'lodge', base: 'nrzm', name: 'Thornweaver', key: 'W', icon: 'NatureTouchGrow', gold: 150, lumber: 25, food: 2, time: 26, hp: 340, armor: 0, plus: 9, sides: 3, attack: 'magic', speed: 310, scale: 1.1, tint: [170, 230, 150], abilities: 'AChw', tip: 'Caster. Plants healing wards.' },
    { at: 'lodge', base: 'nspp', name: 'Ancestor Boar', key: 'B', icon: 'AncestralSpirit', gold: 190, lumber: 35, food: 3, time: 24, hp: 460, armor: 0, plus: 18, sides: 5, speed: 380, scale: 1.2, abilities: '', tip: 'The spirit of a war boar, and the fastest thing on the road.' },
    { at: 'lodge', base: 'nqb2', name: 'Raging Quilbeast', key: 'R', gold: 215, lumber: 40, food: 3, time: 28, hp: 480, armor: 1, plus: 20, sides: 6, speed: 320, scale: 1.3, abilities: 'Afzy', tip: 'Ranged beast that flies into a frenzy. Hits ground and air.' },
    { at: 'elite', base: 'nrzb', name: 'Tuskbreaker', key: 'T', icon: 'CreatureAttack', gold: 380, lumber: 100, food: 5, time: 44, hp: 1150, armor: 3, plus: 36, sides: 8, speed: 330, scale: 1.7, abilities: '', tip: 'Huge melee fighter that is as fast as it is angry.' },
    { at: 'elite', base: 'nrzg', name: 'Kraul Warlord', key: 'W', icon: 'OrcBattleStandard', gold: 440, lumber: 120, food: 6, time: 48, hp: 1250, armor: 4, plus: 42, sides: 8, attack: 'normal', speed: 320, scale: 1.6, abilities: '', tip: 'Leads from the front, at a run.' },
  ],
  heroes: [
    { id: 'O0QC', base: 'Otch', name: 'Razormane Chieftain', proper: 'Chief Goretusk', key: 'C', model: CHIEF, icon: 'RazorManeChief', scale: 1.9, speed: 320, tip: 'Fast melee tank.' },
    { id: 'O0QB', base: 'Obla', name: 'Bristleback', proper: 'Old Needles', key: 'B', model: MANE, icon: 'ResistantSkin', scale: 1.8, speed: 340, tip: 'The fastest hero of any race altar.' },
    { id: 'O0QS', base: 'Ofar', name: 'Bramble Seer', proper: 'Mother Briarhide', key: 'S', model: BACK, icon: 'PipeOfInsight', scale: 1.7, sound: 'Bristleback', missile: QUILLS, speed: 310, tip: 'Ranged caster.' },
  ],
}
