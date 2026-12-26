// The Bandits (Martinglage: a sneaky bunch with Robin Hood-like honor, despite their shady dealings). Outlaws of the greenwood who
// rob whoever has too much and share it out among whoever has too little.
// Man for man they are thinly armored and lose a fair fight, so they never fight fair. Everything they own was somebody else's first.
// Units use the game's own bandits, ogres and stolen human gear. Buildings are our own, from bandit-buildings.js. races.js explains the fields.
const looks = require('./bandit-buildings')
const HUMAN = 'units\\human\\', CREEP = 'units\\creeps\\'
const AIR = 'ground,structure,debris,air,item,ward'

module.exports = {
  name: 'Bandit', code: 'Z', sound: 'Bandit',
  worker: { name: 'Runaway Serf', model: 'units\\critters\\VillagerMan\\VillagerMan', icon: 'Peasant', scale: 0.95 },
  shop: ['The Fence', looks.fileOf('shop'), 'MercenaryCamp', 1],
  farm: { name: 'Hideout', gold: 120, lumber: 40, health: 500 },
  buildings: {
    hall: [['Outlaw Camp', 'Greenwood Hall', "Thieves' Court"], [1, 2, 3].map((n) => looks.fileOf('hall' + n)), 'ChestOfGold', 1],
    barracks: ['Den of Thieves', looks.fileOf('barracks'), 'Pillage', 1],
    forge: ["Smuggler's Workshop", looks.fileOf('forge'), 'HumanLumberMill', 1],
    altar: ['The Hanging Oak', looks.fileOf('altar'), 'AltarOfKings', 1],
    farm: ['Hideout', looks.fileOf('farm'), 'Farm', 1],
    lodge: ['Forest Chapel', looks.fileOf('lodge'), 'ArcaneSanctum', 1],
    elite: ['Toll Gate', looks.fileOf('elite'), 'GryphonAviary', 1],
  },
  research: { barracks: [], lodge: [], elite: [] },
  units: [
    { at: 'barracks', base: 'nban', name: 'Cutpurse', key: 'C', gold: 145, lumber: 0, food: 2, time: 19, hp: 470, armor: 1, plus: 13, sides: 4, cooldown: 1.3, speed: 290, abilities: '', tip: 'Quick, cheap fighter with two blades and no manners.' },
    { at: 'barracks', base: 'nbrg', name: 'Poacher', key: 'P', gold: 175, lumber: 20, food: 2, time: 22, hp: 370, armor: 0, plus: 16, sides: 5, cooldown: 1.6, range: 500, speed: 280, abilities: '', targets: AIR, tip: "Hunts the king's deer, and the king's men. Hits ground and air." },
    { at: 'barracks', base: 'hmtm', name: 'Powder Thieves', key: 'T', gold: 225, lumber: 65, food: 3, time: 38, hp: 370, armor: 0, plus: 46, sides: 11, attack: 'siege', cooldown: 3.5, range: 1050, speed: 250, tint: [190, 215, 170], abilities: '', needs: 'FORGE,TWN2', tip: 'Ranged siege with a stolen mortar. Ground only.' },
    { at: 'lodge', base: 'nwiz', name: 'Hedge Friar', key: 'F', gold: 150, lumber: 25, food: 2, time: 27, hp: 340, armor: 0, plus: 8, sides: 3, attack: 'magic', cooldown: 2, range: 600, speed: 270, tint: [205, 170, 125], abilities: 'Anh1', targets: AIR, tip: 'Caster. Heals friends, and asks nothing for it.' },
    { at: 'lodge', base: 'nwzr', name: 'Charlatan', key: 'L', gold: 180, lumber: 35, food: 2, time: 28, hp: 330, armor: 0, plus: 12, sides: 4, attack: 'magic', cooldown: 1.75, range: 600, speed: 270, tint: [190, 225, 175], abilities: '', targets: AIR, tip: 'Caster. Learns tricks that make a stronger enemy look foolish.' },
    { at: 'elite', base: 'hkni', name: 'Highwayman', key: 'H', gold: 270, lumber: 60, food: 4, time: 40, hp: 900, armor: 4, plus: 30, sides: 8, cooldown: 1.4, speed: 350, tint: [120, 140, 110], abilities: '', tip: 'Rides fast on a horse that belongs to somebody else.' },
    { at: 'elite', base: 'nogr', name: 'Ogre Bouncer', key: 'O', gold: 340, lumber: 70, food: 5, time: 44, hp: 1250, armor: 3, plus: 38, sides: 9, cooldown: 1.7, speed: 270, scale: 1.2, abilities: '', tip: 'The one honest fighter among them. Stands in front and takes the blows.' },
    { at: 'elite', base: 'hgry', name: 'Gryphon Rustler', key: 'G', gold: 320, lumber: 80, food: 4, time: 40, hp: 780, armor: 1, plus: 36, sides: 9, attack: 'magic', cooldown: 2.2, range: 400, speed: 320, tint: [185, 160, 125], abilities: '', targets: AIR, tip: 'Flies a gryphon that Ironforge would like back. Hits ground and air.' },
  ],
  heroes: [
    { id: 'O0ZP', base: 'Ofar', name: 'Prince of Thieves', proper: 'Robin Lackland', key: 'P', primary: 'AGI', model: CREEP + 'BanditSpearThrower\\BanditSpearThrower', icon: 'BanditSpearThrower', scale: 1.4, sound: 'Bandit', missile: 'Arrow\\ArrowMissile', range: 650, speed: 320, tip: 'Archer who robs the strong and shares it with his men.' },
    { id: 'O0ZW', base: 'Ofar', name: 'Hedge Wizard', proper: 'Mother Nightshade', key: 'W', model: CREEP + 'BanditMage\\BanditMage', icon: 'BanditMage', scale: 1.35, sound: 'Bandit', missile: 'FireBallMissile\\FireBallMissile', range: 600, speed: 300, tip: 'Caster of smoke, poison and bad luck.' },
    { id: 'O0ZC', base: 'Otch', name: 'Turncoat Captain', proper: 'Guy the Unhanged', key: 'C', primary: 'STR', model: HUMAN + 'TheCaptain\\TheCaptain', icon: 'TheCaptain', scale: 1.3, sound: 'Captain', speed: 300, tip: "Tank who was once the sheriff's man, and knows how the sheriff fights." },
  ],
}
