// The Satyrs (Martinglage: give them attack speed). Nobody hits as often: fighters strike every 0.7 to 0.95 seconds, where 1.35 is usual.
// Each hit is small and they have little health, so armor and splash damage hurt them. Speed of movement is ordinary; that belongs to the Quilboar.
// Units use the game's satyrs, felstalkers and corrupted treants. Buildings are our own, from satyr-buildings.js. races.js explains the fields.
const looks = require('./satyr-buildings')
const CREEP = 'Units\\Creeps\\'
const ROGUE = CREEP + 'Satyr\\Satyr', TRICKSTER = CREEP + 'SatyrTrickster\\SatyrTrickster', HELLCALLER = CREEP + 'satyrhellcaller\\satyrhellcaller'
const AIR = 'ground,structure,debris,air,item,ward'

module.exports = {
  name: 'Satyr', code: 'S', sound: 'Satyr',
  worker: { name: 'Hoofed Thrall', model: ROGUE, icon: 'Satyr', scale: 0.75 },
  shop: ["Fence's Hollow", looks.fileOf('shop'), 'Merchant', 1],
  farm: { name: 'Tainted Well', gold: 130, lumber: 35, health: 470 },
  buildings: {
    hall: [['Corrupted Grove', 'Nightmare Grove', 'Heart of the Nightmare'], [1, 2, 3].map((n) => looks.fileOf('hall' + n)), 'CorruptedTreeOfLife', 1],
    barracks: ['Den of Knives', looks.fileOf('barracks'), 'CorruptedAncientOfWar', 1],
    forge: ['Claw Grinder', looks.fileOf('forge'), 'CorruptedAncientOfWar', 1],
    altar: ['Altar of Whispers', looks.fileOf('altar'), 'CorruptedAncientOfWar', 1],
    farm: ['Tainted Well', looks.fileOf('farm'), 'CorruptedMoonWell', 1],
    lodge: ['Hexing Circle', looks.fileOf('lodge'), 'CorruptedMoonWell', 1],
    elite: ['Nightmare Gate', looks.fileOf('elite'), 'CorruptedAncientProtector', 1],
  },
  research: { barracks: [], lodge: [], elite: [] },
  units: [
    { at: 'barracks', base: 'nsty', name: 'Knifehoof', key: 'K', gold: 150, lumber: 0, food: 2, time: 18, hp: 400, armor: 1, plus: 8, sides: 3, cooldown: 0.75, speed: 290, tip: 'Melee fighter that strikes almost twice as often as others. Dies quickly.' },
    { at: 'barracks', base: 'nsat', name: 'Hexdart', key: 'H', gold: 185, lumber: 20, food: 2, time: 21, hp: 310, armor: 0, plus: 10, sides: 3, cooldown: 0.85, range: 500, speed: 280, targets: AIR, tip: 'Throws hexes in a steady stream. Hits ground and air.' },
    { at: 'barracks', base: 'nenc', name: 'Rotwood Batterer', key: 'B', gold: 225, lumber: 60, food: 3, time: 34, hp: 620, armor: 2, plus: 24, sides: 6, attack: 'siege', cooldown: 1.6, speed: 270, needs: 'FORGE,TWN2', tip: 'Melee siege. Drums on buildings with both arms.' },
    { at: 'lodge', base: 'nsts', name: 'Shadowmender', key: 'M', gold: 155, lumber: 25, food: 2, time: 27, hp: 330, armor: 0, plus: 6, sides: 2, attack: 'magic', cooldown: 1, range: 600, speed: 280, tint: [170, 150, 255], abilities: 'Anh1', tip: 'Caster. Heals friends.' },
    { at: 'lodge', base: 'npfl', name: 'Nightstalker', key: 'N', gold: 195, lumber: 35, food: 3, time: 25, hp: 450, armor: 1, plus: 9, sides: 3, cooldown: 0.7, speed: 320, tint: [150, 130, 200], abilities: '', tip: 'Beast that bites faster than anything else you can train.' },
    { at: 'lodge', base: 'nstl', name: 'Soulthief', key: 'S', gold: 215, lumber: 45, food: 3, time: 29, hp: 500, armor: 1, plus: 11, sides: 4, cooldown: 0.8, speed: 290, scale: 1.2, tint: [190, 255, 170], abilities: 'Afbk', tip: 'Fast melee fighter. Every hit burns mana.' },
    { at: 'elite', base: 'nsth', name: 'Hellcaller', key: 'H', gold: 390, lumber: 100, food: 5, time: 44, hp: 1050, armor: 3, plus: 20, sides: 6, cooldown: 0.85, speed: 300, scale: 1.3, abilities: '', tip: 'Huge fighter with a flurry of claws.' },
    { at: 'elite', base: 'nepl', name: 'Nightmare Treant', key: 'T', gold: 430, lumber: 130, food: 6, time: 48, hp: 1450, armor: 4, plus: 26, sides: 7, cooldown: 0.95, speed: 270, scale: 1.7, abilities: '', tip: 'The one thing in this army that can take a beating.' },
  ],
  heroes: [
    { id: 'O0SK', base: 'Obla', name: 'Shadowdancer', proper: 'Vexis Quickclaw', key: 'D', model: ROGUE, icon: 'Satyr', scale: 1.6, speed: 320, tip: 'Melee hero who lives off attack speed.' },
    { id: 'O0SH', base: 'Otch', name: 'Nightmare Lord', proper: 'Xarthos the Hollow', key: 'L', model: HELLCALLER, icon: 'Satyr', scale: 1.5, speed: 300, tip: 'Melee tank who feeds on the hurt.' },
    { id: 'O0SW', base: 'Ofar', name: 'Hexweaver', proper: 'Lady Morwhisper', key: 'W', model: TRICKSTER, icon: 'SatyrTrickster', scale: 1.6, missile: 'ShadowHunterMissile\\ShadowHunterMissile', speed: 300, tip: 'Ranged caster of curses.' },
  ],
}
