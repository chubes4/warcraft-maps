// Rock legends, heroes that every race can buy in the Kush Palace in the middle of the map (Matt, Chubes). They cost gold,
// also as a first hero, and count toward the three heroes. Stronger than a normal hero, weaker than a titan (Matt).
// The Grateful Dead (Chubes): everyone who was ever a member. Everyone else is in Rosa's Cantina (cantina: true), and the two Pranksters are at Furthur (bus: true). Most spells are named after their songs.
// Jerry's Ghost: large, slow, takes a beating, high intelligence, low agility, summons dancing bears. Neil Peart: agility, melee.
// Models are ours. Look at them with: node scripts/preview-decorations.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, hash, mix, shade } = require('../../scripts/models/textures')
const { plain, halo, wood } = surfaces
const FOLDER = 'war3mapImported\\'
const files = {}, TEXTURES = {}
const add = (name, t) => { const path = `${FOLDER}eg-${name}.blp`; TEXTURES[path] = t; files[path] = t.blp; return path }

// Everyone sold in the middle of the map is 12.5-15% stronger than the average race hero with the same main attribute, at every
// level, and far below a titan (Matt). `node scripts/hero-power.js` measures it, and the checks fail outside of it. Part of it is
// 1% more damage per level, up to 10% (Matt; the script does it, attacks and spells).
const LEGEND_DAMAGE = { each: 0.01, most: 0.1 }
// After level 50 they all take off (Matt; José had it first): this much more of their main attribute per level, on top of the 12.5-15%.
// Strength and intelligence add less power per point, so they get more. By level 100 that is 1.7 to 2.8 times a race hero, still below a titan.
const LEGEND_LATE = { after: 50, STR: 8, AGI: 5, INT: 12 }
const mainOf = (h) => h.primary || { Ofar: 'INT', Obla: 'AGI', Otch: 'STR' }[h.base]
const LEGEND_GOLD = 1000
const LEGENDS = [
  { id: 'O0JG', base: 'Ofar', name: "Jerry's Ghost", proper: 'Jerry Garcia', key: 'J', x: 0, y: 0, file: 'jerry', scale: 1.35, sound: 'HeroArchMage', speed: 240, range: 600, armor: 4,
    weapon: { ua1c: 2.4 },
    stats: { ustr: 14, uagi: 10, uint: 27, ustp: 2.47, uagp: 1.32, uinp: 3.26, uhpm: 305 }, tip: 'Slow, tough caster with a guitar.' },
  { id: 'O0NP', base: 'Obla', name: 'The Professor', proper: 'Neil Peart', key: 'N', x: 1, y: 0, cantina: true, file: 'neil', scale: 1.15, sound: 'HeroBladeMaster', speed: 310, range: 100, armor: 1,
    weapon: { ua1c: 1.6 },
    stats: { ustr: 18, uagi: 24, uint: 15, ustp: 1.42, uagp: 2.79, uinp: 1.68, uhpm: 140 }, tip: 'Fast melee drummer.' },
  { id: 'O0BB', base: 'Ofar', name: 'Bobby', proper: 'Bob Weir', key: 'B', x: 1, y: 0, file: 'bobby', scale: 1.15, sound: 'HeroArchMage', speed: 310, range: 600, armor: 1, primary: 'AGI',
    weapon: { ua1c: 1.9 },
    stats: { ustr: 22, uagi: 30, uint: 20, ustp: 1.63, uagp: 2.79, uinp: 2.11, uhpm: 80 }, tip: 'Quick cowboy with a guitar.' },
  { id: 'O0PL', base: 'Ofar', name: 'Phil', proper: 'Phil Lesh', key: 'P', x: 2, y: 0, file: 'phil', scale: 1.2, sound: 'HeroArchMage', speed: 280, range: 450, armor: 2, primary: 'STR',
    weapon: { ua1c: 2.28 },
    stats: { ustr: 32, uagi: 13, uint: 23, ustp: 3.32, uagp: 1.84, uinp: 2.32, uhpm: 170 }, tip: 'Sturdy bass player who drops bombs.' },
  { id: 'O0PP', base: 'Otch', name: 'Pigpen', proper: 'Ron McKernan', key: 'G', x: 3, y: 0, file: 'pigpen', scale: 1.25, sound: 'HeroTaurenChieftain', speed: 290, range: 100, armor: 2, primary: 'STR',
    weapon: { ua1c: 2.2 },
    stats: { ustr: 29, uagi: 15, uint: 15, ustp: 3.16, uagp: 1.89, uinp: 1.58, uhpm: 185 }, tip: 'Tough blues singer who swings his microphone stand.' },
  { id: 'O0TR', base: 'Ofar', name: 'Trey', proper: 'Trey Anastasio', key: 'T', x: 1, y: 1, cantina: true, file: 'trey', scale: 1.15, sound: 'HeroArchMage', speed: 300, range: 600, armor: 1, primary: 'INT',
    // Machine Gun Trey (Chubes): three times the shots of a normal guitar, a third of the damage each. The script takes the rest off.
    weapon: { ua1c: 0.58, udp1: 0.1 }, shot: 0.33,
    stats: { ustr: 15, uagi: 14, uint: 28, ustp: 1.68, uagp: 1.37, uinp: 3.37, uhpm: 105 }, tip: 'Machine Gun Trey: a caster who fires notes three times as fast as other guitarists. Each deals a third of the damage shown.' },
  { id: 'O0BK', base: 'Otch', name: 'Billy', proper: 'Bill Kreutzmann', key: 'K', x: 0, y: 1, file: 'billy', scale: 1.2, sound: 'HeroTaurenChieftain', speed: 290, range: 100, armor: 2, primary: 'STR',
    weapon: { ua1c: 1.9 },
    stats: { ustr: 26, uagi: 17, uint: 12, ustp: 2.84, uagp: 1.95, uinp: 1.26, uhpm: 170 }, tip: 'Steady drummer who holds the front line.' },
  { id: 'O0MH', base: 'Obla', name: 'Mickey', proper: 'Mickey Hart', key: 'M', x: 1, y: 1, file: 'mickey', scale: 1.15, sound: 'HeroBladeMaster', speed: 310, range: 100, armor: 1, primary: 'AGI',
    weapon: { ua1c: 1.95 },
    stats: { ustr: 18, uagi: 26, uint: 12, ustp: 1.8, uagp: 2.74, uinp: 1.16, uhpm: 195 }, tip: 'Wild drummer who wakes the dead and shakes buildings.' },
  { id: 'O0KG', base: 'Ofar', name: 'Keith', proper: 'Keith Godchaux', key: 'H', x: 2, y: 1, file: 'keith', scale: 1.15, sound: 'HeroArchMage', speed: 300, range: 600, armor: 1, primary: 'INT',
    weapon: { ua1c: 2.2 },
    stats: { ustr: 17, uagi: 17, uint: 30, ustp: 1.64, uagp: 1.4, uinp: 4.05, uhpm: 90 }, tip: 'Piano player who heals and burns.' },
  { id: 'O0DJ', base: 'Ofar', name: 'Donna Jean', proper: 'Donna Jean Godchaux', key: 'D', x: 3, y: 1, file: 'donna', scale: 1.15, sound: 'Banshee', speed: 310, range: 600, armor: 1, primary: 'INT',
    weapon: { ua1c: 2.13 },
    stats: { ustr: 14, uagi: 23, uint: 29, ustp: 1.63, uagp: 1.58, uinp: 3.21, uhpm: 90 }, tip: 'Half siren, half banshee. Lures them in, then screams until they run' },
  { id: 'O0TC', base: 'Ofar', name: 'TC', proper: 'Tom Constanten', key: 'C', x: 0, y: 2, file: 'tc', scale: 1.15, sound: 'HeroArchMage', speed: 300, range: 600, armor: 1, primary: 'INT',
    weapon: { ua1c: 2.4 },
    stats: { ustr: 21, uagi: 18, uint: 27, ustp: 1.21, uagp: 1.63, uinp: 4.68, uhpm: 65 }, tip: 'Strange organist who bends magic.' },
  { id: 'O0BM', base: 'Ofar', name: 'Brent', proper: 'Brent Mydland', key: 'R', x: 1, y: 2, file: 'brent', scale: 1.2, sound: 'HeroArchMage', speed: 300, range: 600, armor: 4, primary: 'INT',
    weapon: { ua1c: 2.3 },
    stats: { ustr: 15, uagi: 9, uint: 29, ustp: 2.39, uagp: 1.31, uinp: 3.31, uhpm: 235 }, tip: 'Hard-hitting organist, good against buildings.' },
  { id: 'O0VW', base: 'Ofar', name: 'Vince', proper: 'Vince Welnick', key: 'V', x: 2, y: 2, file: 'vince', scale: 1.15, sound: 'HeroArchMage', speed: 300, range: 600, armor: 1, primary: 'INT',
    weapon: { ua1c: 2.28 },
    stats: { ustr: 19, uagi: 17, uint: 26, ustp: 2.21, uagp: 1.47, uinp: 2.95, uhpm: 140 }, tip: 'Keyboard player with poison and fire.' },
  { id: 'O0AL', base: 'Otch', name: 'Honest Abe', proper: 'Abraham Lincoln', key: 'L', x: 2, y: 1, cantina: true, file: 'abe', scale: 1.3, sound: 'HeroTaurenChieftain', speed: 300, range: 100, armor: 5, primary: 'STR',
    weapon: { ua1c: 2.05 },
    stats: { ustr: 28, uagi: 8, uint: 20, ustp: 3.16, uagp: 1.84, uinp: 2.11, uhpm: 235 }, tip: 'Tall rail splitter with an axe, who frees units from magic and brings an army.' },
  { id: 'O0JC', base: 'Otch', name: 'José', proper: 'José', key: 'J', x: 0, y: 0, cantina: true, file: 'jose', scale: 1.5, sound: 'GrizzlyBear', speed: 270, range: 100, armor: 2, primary: 'AGI',
    weapon: { ua1c: 2.05 },
    stats: { ustr: 15, uagi: 25, uint: 9, ustp: 1.59, uagp: 2.89, uinp: 1.05, uhpm: 435 }, tip: 'Enormous black cat, slow and very hard to kill.' },
  { id: 'O0GL', base: 'Ofar', name: 'Geddy', proper: 'Geddy Lee', key: 'G', x: 2, y: 0, cantina: true, file: 'geddy', scale: 1.15, sound: 'HeroArchMage', speed: 300, range: 600, armor: 1, primary: 'INT',
    weapon: { ua1c: 2.05 },
    stats: { ustr: 12, uagi: 20, uint: 31, ustp: 1.42, uagp: 1.47, uinp: 4, uhpm: 125 }, tip: 'Caster with a bass, whose four spells all deal damage.' },
  { id: 'O007', base: 'Ofar', name: '007', proper: 'James Bond', key: 'B', x: 3, y: 0, cantina: true, file: 'bond', scale: 1.15, sound: 'Rifleman', speed: 320, range: 700, armor: 1, primary: 'AGI',
    // A pistol instead of the Far Seer's lightning: the bullet is there at once.
    weapon: { ua1w: 'instant', ua1m: 'Abilities\\Weapons\\Rifle\\RifleImpact.mdl', ua1c: 1.6, udp1: 0.2 },
    stats: { ustr: 14, uagi: 33, uint: 14, ustp: 0.84, uagp: 3.32, uinp: 1.58, uhpm: 105 }, tip: 'Assassin with a pistol. Shoots far and fast, kills one enemy or a whole crowd.' },
  { id: 'O0BF', base: 'Otch', name: 'The Big Fella', proper: 'The Big Fella', key: 'F', x: 0, y: 1, cantina: true, file: 'fella', scale: 1.35, sound: 'PandarenBrewmaster', speed: 340, range: 100, armor: 2, primary: 'STR',
    weapon: { ua1c: 2.1 },
    stats: { ustr: 29, uagi: 11, uint: 8, ustp: 3.26, uagp: 1.79, uinp: 0.84, uhpm: 255 }, tip: 'Big, brawny, thirsty and surprisingly light on his feet.' },
  { id: 'O0LX', base: 'Ofar', name: 'Alex', proper: 'Alex Lifeson', key: 'X', x: 3, y: 1, cantina: true, file: 'alex', scale: 1.15, sound: 'HeroArchMage', speed: 300, range: 500, armor: 2, primary: 'STR',
    weapon: { ua1c: 2.1 },
    stats: { ustr: 28, uagi: 20, uint: 18, ustp: 2.84, uagp: 2.05, uinp: 2, uhpm: 135 }, tip: 'Sturdy guitarist who keeps the band alive.' },
  { id: 'O0JB', base: 'Ofar', name: 'Jimmy', proper: 'Jimmy Buffett', key: 'M', x: 0, y: 2, cantina: true, file: 'jimmy', scale: 1.15, sound: 'HeroArchMage', speed: 310, range: 500, armor: 0, primary: 'AGI',
    weapon: { ua1c: 2.2 },
    stats: { ustr: 23, uagi: 30, uint: 17, ustp: 1.78, uagp: 2.86, uinp: 1.71, uhpm: 185 }, tip: 'Easygoing sailor with an acoustic guitar. Heals by himself, slips away and feeds his friends.' },
  { id: 'O0SR', base: 'Obla', name: 'Salem & Rosie', proper: 'Salem & Rosie', key: 'S', x: 1, y: 2, cantina: true, file: 'kittens', scale: 1.15, sound: 'QuillBeast', speed: 330, range: 100, armor: 0, primary: 'AGI',
    weapon: { ua1c: 1.45 },
    stats: { ustr: 11, uagi: 26, uint: 13, ustp: 1.28, uagp: 2.8, uinp: 1.29, uhpm: 225 }, tip: 'Two kittens who fight as one, like a Mortar Team. Fast, adorable, and wanted for domestic terrorism.' },
  { id: 'O0SS', base: 'Ofar', name: 'Slim Shady', proper: 'Slim Shady', key: 'E', x: 2, y: 2, cantina: true, file: 'slim', scale: 1.15, sound: 'Rifleman', speed: 320, range: 550, armor: 0, primary: 'INT',
    weapon: { ua1c: 1.75 },
    stats: { ustr: 12, uagi: 16, uint: 30, ustp: 1.65, uagp: 1.38, uinp: 3.41, uhpm: 150 }, tip: 'The real one. A quick caster with a microphone who finishes off the weak and makes everyone else nervous.' },
  { id: 'O0KK', base: 'Otch', name: 'Kesey', proper: 'Ken Kesey', key: 'N', x: 1, y: 2, bus: true, file: 'kesey', scale: 1.25, sound: 'HeroTaurenChieftain', speed: 300, range: 100, armor: 3, primary: 'STR',
    weapon: { ua1c: 2.35 },
    stats: { ustr: 32, uagi: 10, uint: 21, ustp: 3.42, uagp: 1.81, uinp: 2.4, uhpm: 205 }, tip: 'Wrestler and writer with a bucket of paint, who wears down whole crowds.' },
  { id: 'O0CY', base: 'Obla', name: 'Cassady', proper: 'Neal Cassady', key: 'C', x: 2, y: 2, bus: true, file: 'cassady', scale: 1.15, sound: 'HeroBladeMaster', speed: 340, range: 100, armor: 1, primary: 'AGI',
    weapon: { ua1c: 1.75 },
    stats: { ustr: 16, uagi: 29, uint: 18, ustp: 1.49, uagp: 2.8, uinp: 1.49, uhpm: 100 }, tip: 'The fastest man alive, with a sledgehammer. He drives the bus.' },
]

const CLIPS = { walk: [7000, 8000], attack: [8500, 9300], spell: [9500, 10700] }
const start = (name, looks) => {
  const m = new Model(name)
  m.clips = [{ name: 'Walk', range: CLIPS.walk }, { name: 'Attack', range: CLIPS.attack, once: true }, { name: 'Spell', range: CLIPS.spell, once: true }, { name: 'Dissipate', range: [11000, 12000], once: true, sunk: true }]
  for (const [part, t] of Object.entries(looks)) m.material(part, { texture: add(`${name.toLowerCase()}-${part}`, t) })
  return m.material('team', { team: true, twoSided: true })
}
// A back and forth movement: count swings between two angles in every animation. big makes attacks and spells wider.
const beat = (axis, low, high, { stand = 3, walk = 2, hit = 2, big = 1, flip = false } = {}) => [[0, 3000, stand, 1], [...CLIPS.walk, walk, 1], [...CLIPS.attack, hit, big], [...CLIPS.spell, 4, big]].flatMap(([from, to, count, size]) =>
  Array.from({ length: count * 2 + 1 }, (_, i) => [Math.round(from + ((to - from) * i) / count / 2), axis, (i % 2 === (flip ? 1 : 0) ? low : high) * size]))
const Y = [0, 1, 0], X = [1, 0, 0], Z = [0, 0, 1]
const hover = (h) => [[0, 0], [1500, h], [3000, 0], [7000, 0], [7500, h], [8000, 0], [8500, 0], [8900, h], [9300, 0], [9500, 0], [10100, h * 2.5], [10700, 0]].map(([t, z]) => [t, [0, 0, z]])

// A short sleeve: a round shoulder that sits in the body, and cloth that gets narrower down to the hem.
const sleeve = (m, [x, y, z], r, [tx, ty, tz], hem) => {
  const top = [x, y - Math.sign(y) * 3, z - 4], at = (k) => [top[0] + (tx - top[0]) * k, top[1] + (ty - top[1]) * k, top[2] + (tz - top[2]) * k]
  return m.ball('shirt', top, [r, r, r], 12, 8).tube('shirt', [[at(0), r * 0.97], [at(0.5), (r + hem) / 2 * 0.97], [at(1), hem * 0.92]], 12)
}

// The body of Trey's Languedoc (Chubes): hollow, with two horns, f-holes and cream edges. a runs along the neck, b across it.
const languedoc = (m) => {
  const [c, d] = [Math.cos(0.31), Math.sin(0.31)], at = (x, [a, b]) => [x, -5 + a * c - b * d, 58.5 + a * d + b * c]
  const slab = (look, points, x0, x1) => m.solid(look, points.map((p) => at(x0, p)), points.map((p) => at(x1, p)))
  const round = (a, w, h) => Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * 2 * Math.PI; return [a + Math.cos(t) * w, Math.sin(t) * h] })
  const horn = (k, grow) => [[4, 12], [13, 13.4], [21, 12.6], [25, 10.4], [24, 8], [17, 5], [4, 3]].map(([a, b]) => [14 + (a - 14) * (1 + grow / 11), k * (8.5 + (b - 8.5) * (1 + grow / 5))])
  for (const [look, grow, x0, x1] of [['edge', 1.1, 25, 28.8], ['wood', 0, 24, 30]]) {
    slab(look, round(-9, 15.5 + grow, 16 + grow), x0, x1); slab(look, round(5, 11 + grow, 12.6 + grow), x0, x1)
    for (const k of [-1, 1]) slab(look, horn(k, grow), x0, x1 - 0.2)
  }
  for (const k of [-1, 1]) for (const [look, r, x] of [['edge', 1.5, 29.6], ['dark', 0.9, 30.4]]) m.tube(look, [[-15, 7.6], [-14.5, 10], [-12, 10.6], [-7, 9], [-2, 8], [0.4, 9], [0, 11]].map(([a, b]) => [at(x, [a, k * b]), r]), 5)
  for (const a of [2, 11]) slab('dark', [[a - 1.7, -4], [a + 1.7, -4], [a + 1.7, 4], [a - 1.7, 4]], 29, 31.4) // pickups
  slab('dark', [[-7, -4.5], [-5.4, -4.5], [-5.4, 4.5], [-7, 4.5]], 29, 31.6); slab('dark', [[-20, -2], [-10, -3], [-10, 3], [-20, 2]], 29, 31)
}
// A guitar with its neck to the left, and the arms that play it. long makes it a bass.
// thin: how thick the arms are, 1 for most. Thin arms also sit closer to the body. hit: strokes per attack.
const guitar = (m, long = 0, thin = 1, body, hit = 2) => {
  const near = (1 - thin) * 15
  const slab = (material, y, z, a, c, x0, x1) => { const ring = (x) => Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * 2 * Math.PI; return [x, y + Math.cos(t) * a, z + Math.sin(t) * c] }); m.solid(material, ring(x0), ring(x1)) }
  if (body) body(m)
  else {
    for (const [y, z, a, c] of [[-13, 56, 16, 15], [6, 61, 12, 12]]) { slab('brass', y, z, a + 1.2, c + 1.2, 25, 28); slab('wood', y, z, a, c, 24, 30) }
    slab('brass', -14, 56, 5, 4, 29, 31); m.box('dark', [29, -6, 55], [31.5, -3, 64]).box('dark', [29, 1, 57], [31.5, 4, 66])
  }
  m.tube('dark', [[[29, 6, 61], 3], [[27, 56 + long, 77 + long / 4], 2.4]], 6).tube('wood', [[[27, 55 + long, 76.5 + long / 4], 4.5], [[26, 68 + long, 81 + long / 4], 3.5]], 6)
  for (const o of [-1.4, 0, 1.4]) m.tube('brass', [[[32, -15, 55 + o], 0.4], [[30.5, 58 + long, 78.5 + long / 4 + o * 0.6], 0.4]], 3)
  m.tube('team', [[[22, -20, 66], 2.6], [[16, -6, 86], 2.6], [[0, 14, 98], 2.6], [[-18, 20, 86], 2.6]], 5) // the strap
  m.joint([0, 29, 88], { turns: beat(Z, -4, 5, { stand: 3 }) }, () => sleeve(m, [0, 27 - near, 89], 10 * thin, [7, 38 - near, 76], 9 * thin).tube('skin', [[[7, 38 - near, 76], 6.5 * thin], [[25, 44, 73], 5 * thin]], 8).ball('skin', [28, 45, 73], [5, 5, 5], 8, 5))
  m.joint([0, -29, 88], { turns: beat(Y, -9, 9, { stand: hit * 3, walk: hit * 1.5, hit, big: hit > 2 ? 2 : 3 }) }, () => sleeve(m, [0, near - 27, 89], 10 * thin, [4, near - 38, 72], 9 * thin).tube('skin', [[[4, near - 38, 72], 6.5 * thin], [[29, -20, 60], 5 * thin]], 8).ball('skin', [32, -17, 59], [5, 5, 5], 8, 5))
}

// Jerry: grey cloud of hair, beard, glasses, black shirt and a guitar. Below the belt he is mist.
const jerry = start('EgJerry', {
  skin: plain([226, 178, 146], [240, 196, 164], 0.4, 31), hair: plain([176, 178, 186], [232, 234, 240], 0.55, 33), beard: plain([214, 216, 222], [250, 250, 252], 0.5, 35),
  shirt: plain([34, 34, 42], [58, 58, 70], 0.4, 37), wood: wood([150, 84, 38], 39, 5), dark: plain([22, 18, 20], [40, 34, 36], 0.3, 41), brass: plain([222, 180, 80], [255, 226, 140], 0.4, 43), lens: plain([92, 66, 110], [150, 110, 160], 0.4, 45),
})
jerry.material('mist', { texture: add('jerry-mist', plain([112, 160, 220], [190, 224, 255], 0.5, 47)), unlit: true }).material('aura', { texture: add('jerry-aura', halo([70, 120, 230])), filter: 'glow', twoSided: true, pulse: [0.4, 0.8] })
jerry.joint([0, 0, 0], { moves: hover(7) }, () => {
  jerry.tube('mist', [[[0, 0, 56], 25], [[-2, 0, 38], 23], [[-8, 2, 22], 15], [[-18, -2, 11], 8], [[-32, 3, 7], 0]], 12)
  jerry.ball('shirt', [0, 0, 66], [25, 29, 27], 14, 9).ball('shirt', [-1, 0, 84], [18, 30, 13], 14, 7)
  jerry.joint([0, 0, 92], { turns: beat(X, -5, 5, { stand: 2, big: 2 }) }, () => {
    jerry.ball('skin', [4, 0, 107], [15, 15, 18], 12, 8)
    for (let i = 0; i < 34; i++) { // the hair, everywhere but in front of the face
      const t = i / 34, a = i * 2.4, up = 1 - t * 1.25, r = Math.sqrt(Math.max(0, 1 - up * up)), p = [Math.cos(a) * r, Math.sin(a) * r]
      if (p[0] > 0.3 && up < 0.72) continue
      jerry.ball('hair', [-3 + p[0] * 15, p[1] * 19, 109 + up * 17], [9, 9, 9], 7, 5)
    }
    for (const [y, z, r] of [[0, 90, 11], [-9, 95, 9], [9, 95, 9], [-14, 102, 6.5], [14, 102, 6.5], [0, 83, 8]]) jerry.ball('beard', [11 - Math.abs(y) * 0.35, y, z], [r * 0.85, r, r], 9, 6)
    for (const k of [-1, 1]) {
      jerry.ball('beard', [18, k * 4.5, 101], [4, 6, 2.8], 8, 4)
      jerry.ball('dark', [18, k * 6.6, 111], [1.6, 5.8, 5.2], 12, 5).ball('lens', [19.4, k * 6.6, 111], [1.2, 4.5, 4], 12, 5)
      jerry.tube('dark', [[[18, k * 11, 112], 0.8], [[2, k * 16, 112], 0.8]], 4)
    }
    jerry.tube('dark', [[[20, -2, 112], 0.8], [[20, 2, 112], 0.8]], 4).ball('skin', [20, 0, 106], [4, 3.6, 4], 8, 5)
  })
  guitar(jerry)
})
jerry.halo('aura', [0, 0, 70], 85, 90)
files[`${FOLDER}eg-jerry.mdx`] = jerry.save({ click: [[-34, -36, 0], [36, 40, 135]] })

// Neil: round cap, moustache, black clothes, two sticks, and the kit he carries in front of him.
const neil = start('EgNeil', {
  skin: plain([222, 176, 146], [238, 196, 168], 0.4, 51), hair: plain([88, 62, 44], [124, 92, 66], 0.5, 53), shirt: plain([30, 30, 36], [56, 56, 66], 0.4, 55), pants: plain([44, 44, 58], [70, 70, 88], 0.4, 57),
  cap: texture(64, (x, y) => (y % 32 < 5 ? [216, 170, 62] : y % 32 < 16 && (x + (y % 16)) % 16 < 5 ? [190, 40, 40] : shade([26, 24, 34], 0.8 + rough(x, y, 64, 59) * 0.5))),
  drum: texture(64, (x, y) => mix(shade([150, 14, 26], 0.6 + rough(x, y, 64, 61) * 0.8), [255, 190, 160], hash(x >> 1, y >> 1, 63) > 0.93 ? 0.7 : 0)), head: plain([236, 234, 226], [255, 255, 255], 0.4, 65),
  brass: plain([232, 186, 66], [255, 236, 150], 0.5, 67), stick: plain([222, 184, 128], [244, 214, 166], 0.4, 69), dark: plain([18, 16, 18], [34, 30, 32], 0.3, 71),
})
neil.joint([0, 0, 0], { moves: hover(3) }, () => {
  for (const k of [-1, 1]) neil.joint([0, k * 9, 46], { turns: beat(Y, -28, 28, { stand: 0, flip: k > 0, big: 0.3 }).filter(([t]) => t >= 7000) }, () => neil.tube('pants', [[[0, k * 9, 50], 9], [[2, k * 10, 26], 7.5], [[0, k * 10, 6], 6.5]], 8).ball('dark', [5, k * 10, 5], [12, 7, 5], 8, 5))
  neil.tube('shirt', [[[0, 0, 44], 14], [[0, 0, 60], 16], [[0, 0, 78], 19], [[0, 0, 88], 9]], 10).ball('shirt', [0, 0, 80], [12, 24, 9], 12, 6)
  neil.joint([0, 0, 90], { turns: beat(Y, -4, 9, { stand: 3, big: 1.6 }) }, () => {
    neil.tube('skin', [[[0, 0, 86], 6], [[1, 0, 94], 6]], 8).ball('skin', [2, 0, 102], [12, 11.5, 14], 12, 8)
    neil.ball('hair', [-4, 0, 101], [11, 13, 12], 10, 7)
    neil.tube('cap', [[[0, 0, 107], 14], [[-1, 0, 117], 13.5]], 14)
    for (const k of [-1, 1]) neil.ball('hair', [13, k * 3.6, 97], [2.6, 5, 2], 8, 4).ball('dark', [13, k * 4.6, 105], [1.8, 1.9, 2.2], 7, 4).ball('hair', [12.6, k * 4.8, 108.5], [1.8, 3.4, 1], 6, 4)
    neil.ball('skin', [14.5, 0, 101.5], [3.2, 2.6, 3.4], 8, 5)
  })
  const drum = (x, y, z, r, h) => { neil.tube('drum', [[[x, y, z], r], [[x, y, z + h], r]], 14); for (const e of [z, z + h - 1.5]) neil.tube('brass', [[[x, y, e], r + 1], [[x, y, e + 1.8], r + 1]], 14); neil.tube('head', [[[x, y, z + h], r - 1], [[x, y, z + h + 0.9], r - 1]], 14) }
  drum(33, 0, 50, 13, 11); drum(28, -27, 54, 11, 12); drum(28, 27, 54, 11, 12); drum(6, -38, 46, 13, 17); drum(6, 38, 46, 13, 17)
  neil.tube('team', [[[24, -14, 60], 2], [[8, -14, 90], 2], [[-14, -10, 84], 2]], 5).tube('team', [[[24, 14, 60], 2], [[8, 14, 90], 2], [[-14, 10, 84], 2]], 5)
  for (const k of [-1, 1]) neil.tube('dark', [[[22, k * 44, 50], 1.2], [[22, k * 46, 86], 1.2]], 5).joint([22, k * 46, 86], { turns: beat(X, -7, 7, { stand: 6, walk: 4, big: 2.5 }) }, () => neil.tube('brass', [[[22, k * 46, 85], 17], [[22, k * 46, 87], 5], [[22, k * 46, 89], 2]], 16))
  for (const k of [-1, 1]) neil.joint([0, k * 22, 82], { turns: beat(Y, -26, 6, { stand: 6, walk: 4, flip: k > 0, big: 2.4 }) }, () => {
    sleeve(neil, [0, k * 21, 82], 8, [4, k * 30, 68], 7).tube('skin', [[[4, k * 30, 68], 5.5], [[20, k * 24, 70], 4.5]], 8).ball('skin', [22, k * 23, 70], [4.5, 4.5, 4.5], 8, 5)
    neil.tube('stick', [[[15, k * 26, 70], 1.6], [[48, k * 12, 78], 1.3]], 5).ball('stick', [49, k * 11.6, 78.3], [2.6, 2.2, 2.2], 6, 4)
  })
})
files[`${FOLDER}eg-neil.mdx`] = neil.save({ click: [[-30, -45, 0], [40, 45, 120]] })

// The rest of the band: people on two legs. head paints hair, beard and hat around a face at [4, 0, 107].
const skinTone = (seed) => plain([222, 176, 146], [240, 196, 168], 0.4, seed)
const common = (seed) => ({ skin: skinTone(seed), dark: plain([22, 18, 20], [40, 34, 36], 0.3, seed + 1), brass: plain([222, 180, 80], [255, 226, 140], 0.4, seed + 2) })
const person = (name, looks, { shorts, wide = 1, head, play }) => {
  const m = start(name, looks)
  m.joint([0, 0, 0], { moves: hover(3) }, () => {
    for (const k of [-1, 1]) m.joint([0, k * 10, 46], { turns: beat(Y, -28, 28, { stand: 0, flip: k > 0, big: 0.3 }).filter(([t]) => t >= 7000) }, () => {
      const slim = Math.min(1, wide)
      m.tube(shorts ? 'skin' : 'pants', [[[0, k * 10 * slim, 48], 8 * slim], [[2, k * 11 * slim, 26], 7 * slim], [[0, k * 11 * slim, 6], 6 * slim]], 8).ball('dark', [5, k * 11 * slim, 5], [12, 7, 5], 8, 5)
      if (shorts) m.tube('pants', [[[0, k * 10, 52], 11], [[1, k * 11, 28], 11.5]], 8)
    })
    m.tube('shirt', [[[0, 0, 44], 15 * wide], [[0, 0, 62], 18 * wide], [[0, 0, 80], 19 * Math.min(1, wide)], [[0, 0, 91], 8]], 12).ball('shirt', [0, 0, 82], [14, 27 * Math.min(1, wide), 11], 12, 6)
    m.joint([0, 0, 92], { turns: beat(X, -5, 5, { stand: 2, big: 2 }) }, () => {
      m.tube('skin', [[[0, 0, 86], 6], [[1, 0, 97], 6]], 8).ball('skin', [4, 0, 107], [14, 13, 17], 12, 8).ball('skin', [19, 0, 106], [3.6, 3, 3.8], 8, 5)
      for (const k of [-1, 1]) m.ball('dark', [16.8, k * 5.4, 111], [1.6, 2, 2.2], 7, 4)
      head(m)
    })
    play(m)
  })
  const file = name.slice(2).toLowerCase()
  files[`${FOLDER}eg-${file}.mdx`] = m.save({ click: [[-30, -36, 0], [36, 40, 130]] })
}
// Locks of hair over the head. keep picks the spots, by direction from the middle of the head.
const locks = (m, count, size, keep, [wx, wy, wz] = [14, 14, 16]) => {
  for (let i = 0; i < count; i++) {
    const up = 1 - (i / count) * 1.5, r = Math.sqrt(Math.max(0, 1 - up * up)), p = [Math.cos(i * 2.4) * r, Math.sin(i * 2.4) * r, up]
    if ((p[0] > 0.3 && up < 0.7) || !keep(p)) continue
    m.ball('hair', [1 + p[0] * wx, p[1] * wy, 109 + up * wz], [size, size, size], 7, 5)
  }
}
const chin = (m, size, spots) => { for (const [y, z] of spots) m.ball('beard', [12 - Math.abs(y) * 0.4, y, z], [size * 0.85, size, size], 8, 5) }
const lip = (m, wide, low) => { for (const k of [-1, 1]) m.ball('beard', [17, k * wide, 101 - low], [3, wide + 1.5, 2.4], 8, 4) }
const glasses = (m, r) => {
  for (const k of [-1, 1]) {
    const rim = Array.from({ length: 11 }, (_, i) => [[18.6, k * 6 + Math.cos(i * Math.PI / 5) * r, 111 + Math.sin(i * Math.PI / 5) * r * 0.85], 0.8])
    m.tube('dark', rim, 4).tube('dark', [[[18, k * (6 + r), 112], 0.8], [[2, k * 14, 112], 0.8]], 4)
  }
}

// Bobby: cowboy hat, big grey moustache and beard, and the short shorts.
person('EgBobby', { ...common(81), hair: plain([168, 166, 164], [214, 212, 210], 0.5, 84), beard: plain([190, 188, 186], [234, 232, 230], 0.5, 85), shirt: plain([176, 60, 48], [206, 92, 70], 0.4, 86), pants: plain([64, 92, 140], [96, 126, 176], 0.5, 87), hat: plain([120, 82, 50], [158, 112, 72], 0.4, 88), wood: wood([190, 120, 50], 89, 5) }, {
  shorts: true, play: (m) => guitar(m), head: (m) => {
    locks(m, 26, 6, (p) => p[2] < 0.35)
    chin(m, 7, [[0, 92], [-7, 95], [7, 95], [-11, 101], [11, 101], [0, 87]]); lip(m, 5, 0)
    for (const k of [-1, 1]) m.ball('beard', [15.5, k * 9.5, 97.5], [2.4, 2.4, 5], 7, 4)
    m.tube('hat', [[[0, 0, 119], 30], [[0, 0, 121], 30]], 18).tube('hat', [[[0, 0, 120], 15.5], [[-1, 0, 131], 14], [[-1, 0, 137], 10]], 14).tube('dark', [[[0, 0, 121], 16], [[0, 0, 124.5], 15.6]], 14)
    for (const k of [-1, 1]) m.box('hat', [-18, k > 0 ? 25 : -30, 119], [18, k > 0 ? 30 : -25, 127])
  },
})
// Phil: short sandy hair, glasses, tie-dye and a long bass.
const DYE = [[240, 70, 80], [250, 160, 50], [250, 226, 80], [80, 200, 110], [70, 130, 230], [160, 80, 210]]
person('EgPhil', { ...common(91), hair: plain([176, 146, 100], [212, 184, 136], 0.5, 94), pants: plain([58, 72, 104], [84, 100, 134], 0.4, 95), wood: wood([120, 40, 34], 96, 5),
  shirt: texture(64, (x, y) => { const a = Math.atan2(y - 32, x - 32) / (2 * Math.PI) + Math.hypot(x - 32, y - 32) / 46 + 2; return shade(DYE[Math.floor(a * 6) % 6], 0.8 + rough(x, y, 64, 97) * 0.4) }) }, {
  play: (m) => guitar(m, 22), head: (m) => { locks(m, 40, 6, (p) => p[2] > -0.45, [12, 12, 14]); glasses(m, 5) },
})
// Pigpen: long black hair, bandana, goatee, denim vest, and a microphone stand to swing.
person('EgPigpen', { ...common(101), hair: plain([30, 24, 24], [56, 46, 44], 0.5, 104), beard: plain([34, 28, 28], [60, 50, 48], 0.5, 105), shirt: plain([40, 58, 92], [66, 88, 128], 0.5, 106), pants: plain([34, 34, 40], [58, 58, 66], 0.4, 107), cloth: plain([170, 30, 36], [206, 60, 60], 0.4, 108), steel: plain([170, 174, 184], [230, 234, 242], 0.4, 109) }, {
  wide: 1.25, head: (m) => {
    locks(m, 40, 7, () => true, [13, 14, 15])
    for (const k of [-1, 1]) m.tube('hair', [[[-2, k * 15, 108], 7], [[-1, k * 17, 94], 6.5], [[2, k * 17, 80], 4]], 7)
    m.tube('hair', [[[-11, 0, 108], 11], [[-15, 0, 92], 10], [[-15, 0, 76], 5]], 8)
    m.tube('cloth', [[[2, 0, 115], 17.5], [[2, 0, 120], 17]], 16); chin(m, 5.5, [[0, 92], [-4, 94], [4, 94], [0, 87]]); lip(m, 5, 0)
  },
  play: (m) => {
    m.joint([0, 29, 86], { turns: beat(Y, -12, 12, { stand: 2, walk: 2, big: 2 }) }, () => sleeve(m, [0, 27, 87], 9.5, [2, 35, 74], 8.5).tube('skin', [[[2, 35, 74], 6.5], [[10, 36, 54], 5.5]], 8).ball('skin', [11, 36, 50], [5, 5, 5], 8, 5))
    m.joint([0, -29, 86], { turns: beat(Y, -10, 5, { stand: 2, walk: 2, big: 6 }) }, () => {
      sleeve(m, [0, -27, 87], 9.5, [5, -36, 74], 8.5).tube('skin', [[[5, -36, 74], 6.5], [[25, -32, 74], 5.5]], 8).ball('skin', [28, -31, 74], [5.5, 5.5, 5.5], 8, 5)
      m.tube('steel', [[[28, -31, 8], 1.8], [[28, -31, 116], 1.8]], 6).tube('steel', [[[28, -31, 5], 13], [[28, -31, 9], 11]], 14).tube('dark', [[[26, -31, 115], 2.4], [[17, -27, 119], 2.6]], 7).ball('steel', [15, -26, 120], [4.4, 4.4, 4.4], 8, 6)
      m.tube('team', [[[28, -31, 98], 3.4], [[28, -31, 106], 3.4]], 6)
    })
  },
})
// Trey: messy red hair, short red beard. No glasses (Chubes). He wears his yellow Jah Volunteer shirt from 1997 (Chubes): black
// words on the chest, blue jeans and a dark red-brown guitar, after his photo. The words on the back are extra, for the game's camera.
const LETTERS = {
  J: [[[1, 2], [1, 0.4], [0.5, 0], [0, 0.4]]], A: [[[0, 0], [0.5, 2], [1, 0]], [[0.2, 0.7], [0.8, 0.7]]], H: [[[0, 0], [0, 2]], [[1, 0], [1, 2]], [[0, 1], [1, 1]]], V: [[[0, 2], [0.5, 0], [1, 2]]],
  O: [[[0.5, 0], [0, 0.5], [0, 1.5], [0.5, 2], [1, 1.5], [1, 0.5], [0.5, 0]]], L: [[[0, 2], [0, 0], [0.9, 0]]], U: [[[0, 2], [0, 0.4], [0.5, 0], [1, 0.4], [1, 2]]], N: [[[0, 0], [0, 2]], [[0, 2], [1, 0]], [[1, 0], [1, 2]]],
  T: [[[0, 2], [1, 2]], [[0.5, 2], [0.5, 0]]], E: [[[1, 0], [0, 0], [0, 2], [1, 2]], [[0, 1], [0.8, 1]]], R: [[[0, 0], [0, 2], [0.9, 1.8], [0.9, 1.2], [0, 1]], [[0.4, 1], [1, 0]]],
}
// How far the shirt reaches from the middle at a spot: the chest is a ball around a round body, see person.
const SLIM = 0.82 // Trey has never been jacked (Chubes)
const chest = (y, z) => {
  const body = SLIM * (z < 80 ? 18 + (z - 62) / 18 : 19 - (z - 80)), ball = 1 - (y / 27 / SLIM) ** 2 - ((z - 82) / 11) ** 2
  return Math.max(Math.sqrt(Math.max(0, body * body - y * y)), 14 * Math.sqrt(Math.max(0, ball)))
}
const print = (m, text, side, middle, low, size, thick) => [...text].forEach((c, i) => {
  const from = (i - text.length / 2) * 1.4 * size + 0.2 * size
  // Long strokes get steps in between, so they follow the cloth.
  const bent = (line) => line.flatMap((p, k) => (k ? [1, 2, 3] : [3]).map((n) => (k ? p.map((v, d) => line[k - 1][d] + (v - line[k - 1][d]) * n / 3) : p)))
  for (const line of LETTERS[c]) m.tube('print', bent(line).map(([a, b]) => { const y = side * (middle + from + a * size), z = low + b * size; return [[side * (chest(y, z) + 0.5), y, z], thick] }), 4)
})
person('EgTrey', { ...common(111), hair: plain([176, 78, 34], [222, 120, 60], 0.55, 114), beard: plain([166, 80, 42], [206, 116, 68], 0.5, 115), shirt: plain([240, 196, 36], [255, 222, 84], 0.4, 116), print: plain([24, 22, 20], [40, 36, 32], 0.3, 119), pants: plain([44, 72, 124], [76, 106, 160], 0.5, 117), wood: wood([124, 52, 30], 118, 5), edge: plain([236, 226, 196], [250, 244, 222], 0.3, 120) }, {
  wide: SLIM, play: (m) => { guitar(m, 0, 0.7, languedoc, 8); print(m, 'JAH', 1, 3.5, 80.8, 2, 0.65); print(m, 'VOLUNTEER', 1, 3.5, 75.6, 1.85, 0.55); print(m, 'JAH', -1, 0, 74, 2.9, 0.85); print(m, 'VOLUNTEER', -1, 0, 67, 1.9, 0.6) }, head: (m) => { locks(m, 52, 7.5, () => true, [14, 15, 16]); chin(m, 4.8, [[0, 92], [-6, 94], [6, 94], [-10, 99], [10, 99]]); lip(m, 4, 0)
    for (const k of [-1, 1]) m.ball('edge', [16.9, k * 5.4, 111], [2, 3.3, 3.5], 8, 5).ball('print', [18.6, k * 5.4, 111], [0.9, 1.2, 1.3], 6, 4) } , // wide awake (Chubes)
})

// Things to play. sticks are two arms that drum, hands two arms on a keyboard.
const arms = (m, reach, extra, big) => {
  for (const k of [-1, 1]) m.joint([0, k * 27, 84], { turns: beat(Y, -14, 4, { stand: 5, walk: 4, flip: k > 0, big }) }, () => {
    sleeve(m, [0, k * 25, 85], 9, [4, k * 33, 70], 8).tube('skin', [[[4, k * 33, 70], 6], [[reach, k * 19, 69], 4.8]], 8).ball('skin', [reach + 2, k * 18, 69], [5, 4.6, 4], 8, 5)
    extra(k)
  })
}
const straps = (m) => { for (const k of [-1, 1]) m.tube('team', [[[24, k * 14, 62], 2], [[14, k * 13, 84], 2], [[-6, k * 11, 93], 2]], 5) }
const keyboard = (m) => {
  m.box('wood', [20, -42, 54], [42, 42, 62]).box('ivory', [21, -39, 62], [34, 39, 63.5]).box('wood', [35, -42, 62], [42, 42, 68])
  for (let i = 0; i < 16; i++) if (i % 7 !== 2 && i % 7 !== 6) m.box('dark', [27, -36.5 + i * 4.8, 63.5], [34, -34 + i * 4.8, 65.5])
  straps(m); arms(m, 24, () => {}, 2)
}
const kit = (m, drums) => {
  for (const [x, y, z, r, h] of drums) {
    m.tube('drum', [[[x, y, z], r], [[x, y, z + h], r]], 14).tube('ivory', [[[x, y, z + h], r - 1], [[x, y, z + h + 1], r - 1]], 14)
    for (const e of [z, z + h - 1.5]) m.tube('brass', [[[x, y, e], r + 1], [[x, y, e + 1.8], r + 1]], 14)
  }
  straps(m); arms(m, 20, (k) => m.tube('wood', [[[14, k * 21, 69], 1.6], [[45, k * 10, 76], 1.4]], 5).ball('ivory', [46, k * 9.6, 76.3], [3.4, 3, 3], 7, 5), 2.6)
}
// Long hair down to z.
const curtain = (m, z, width = 6.5) => {
  for (const k of [-1, 1]) m.tube('hair', [[[-2, k * 14, 112], width], [[-1, k * 16, 98], width], [[1, k * 16.5, z], width * 0.6]], 7)
  m.tube('hair', [[[-10, 0, 111], 11], [[-14, 0, 95], 10], [[-15, 0, z - 4], 5]], 8)
}
const player = (seed, hair, shirt, pants, more = {}) => ({ ...common(seed), hair: plain(hair, hair.map((v) => Math.min(255, v + 34)), 0.55, seed + 3), beard: plain(hair.map((v) => v * 0.9), hair.map((v) => Math.min(255, v * 0.9 + 32)), 0.5, seed + 4),
  shirt: plain(shirt, shirt.map((v) => Math.min(255, v + 26)), 0.4, seed + 5), pants: plain(pants, pants.map((v) => v + 26), 0.4, seed + 6), wood: wood([112, 62, 34], seed + 7, 5), ivory: plain([236, 234, 224], [255, 255, 250], 0.4, seed + 8), ...more })
const shell = (color, seed) => ({ drum: plain(color, color.map((v) => Math.min(255, v + 40)), 0.5, seed) })
const top = (p) => p[2] > -0.5

// Billy: dark hair, thick moustache, two toms and a snare. Mickey: dark curls, headband, one huge drum.
person('EgBilly', player(121, [70, 48, 36], [30, 84, 60], [52, 62, 92], shell([30, 70, 150], 130)), { wide: 1.15, head: (m) => { locks(m, 44, 6.5, top, [13, 13, 15]); lip(m, 5.4, 0) }, play: (m) => kit(m, [[32, 0, 48, 14, 13], [24, -28, 52, 12, 13], [24, 28, 52, 12, 13]]) })
person('EgMickey', player(131, [48, 36, 32], [120, 50, 130], [44, 44, 52], { ...shell([190, 110, 40], 140), cloth: plain([240, 190, 60], [255, 220, 110], 0.4, 141) }), {
  head: (m) => { locks(m, 60, 7.5, () => true, [15, 16, 16]); lip(m, 4, 0); m.tube('cloth', [[[2, 0, 115], 18.5], [[2, 0, 119], 18]], 16) }, play: (m) => kit(m, [[36, 0, 26, 22, 34]]) })
// Four keyboard players.
person('EgKeith', player(141, [92, 62, 40], [226, 214, 190], [70, 88, 126]), { head: (m) => { locks(m, 44, 6.5, () => true, [13, 13, 15]); curtain(m, 92, 5.5); chin(m, 4.6, [[0, 92], [-6, 94], [6, 94], [-10, 99], [10, 99]]); lip(m, 4, 0) }, play: keyboard })
person('EgTc', player(151, [150, 110, 66], [96, 40, 110], [40, 40, 50]), { head: (m) => { locks(m, 44, 6.5, () => true, [13, 13, 15]); curtain(m, 86, 5.5); lip(m, 6, 0); glasses(m, 5) }, play: keyboard })
// Brent as in his last summers, 1989 and 1990 (Chubes): short hair combed back from a high forehead, ears free, a big full beard and tired eyes.
person('EgBrent', player(161, [122, 86, 52], [52, 66, 92], [60, 76, 116], { bags: plain([164, 112, 104], [184, 132, 118], 0.4, 170) }), { wide: 1.1, play: keyboard, head: (m) => {
  locks(m, 62, 5.4, (p) => p[2] > -0.3 && p[0] < 0.42 && !(Math.abs(p[1]) > 0.8 && p[2] < 0.1), [13, 12.5, 14])
  m.tube('hair', [[[-9, 0, 110], 9], [[-10, 0, 101], 8], [[-9, 0, 95], 5]], 9) // down to the collar, no further
  for (const k of [-1, 1]) m.ball('skin', [3, k * 13.6, 107], [2.6, 2, 4], 7, 5).ball('bags', [16.4, k * 5.4, 107.8], [1.5, 2.8, 1.1], 7, 4).tube('beard', [[[6, k * 12.4, 108], 2.6], [[8, k * 11.5, 100], 4.5]], 6)
  chin(m, 7.4, [[0, 92], [-7, 94.5], [7, 94.5], [-11, 100], [11, 100], [0, 85.5], [-5, 88], [5, 88]]); lip(m, 5, 0)
} })
person('EgVince', player(171, [214, 180, 112], [220, 90, 60], [40, 44, 60]), { head: (m) => { locks(m, 40, 6.5, (p) => p[2] > -0.35, [13, 13, 15]); chin(m, 3.2, [[0, 91]]) }, play: keyboard })
// Donna Jean: long brown hair, a long dress and a microphone.
person('EgDonna', player(181, [112, 68, 40], [186, 60, 90], [186, 60, 90], { steel: plain([170, 174, 184], [230, 234, 242], 0.4, 190) }), {
  head: (m) => { locks(m, 44, 6.5, () => true, [13, 13, 14]); curtain(m, 70); m.ball('shirt', [17, 0, 98.5], [2, 4, 1.4], 8, 4) },
  play: (m) => {
    m.tube('shirt', [[[0, 0, 60], 17], [[0, 0, 40], 20], [[0, 0, 10], 28]], 14).tube('team', [[[0, 0, 60], 18.5], [[0, 0, 65], 18.5]], 14)
    m.joint([0, 26, 84], { turns: beat(Y, -20, 14, { stand: 2, walk: 2, big: 2 }) }, () => sleeve(m, [0, 24, 85], 8, [4, 34, 70], 9).tube('skin', [[[4, 34, 70], 5], [[22, 42, 74], 4]], 8).ball('skin', [25, 43, 75], [4.4, 4.4, 4.4], 8, 5))
    m.joint([0, -26, 84], { turns: beat(Y, -4, 4, { stand: 3, big: 3 }) }, () => sleeve(m, [0, -24, 85], 8, [8, -32, 72], 9).tube('skin', [[[8, -32, 72], 5], [[28, -10, 86], 4]], 8).ball('skin', [30, -8, 87], [4.4, 4.4, 4.4], 8, 5)
      .tube('dark', [[[33, -9, 80], 1.8], [[28, -4, 95], 2.4]], 7).ball('steel', [27, -3, 97], [4, 4, 4], 8, 6))
  },
})

// Jimmy Buffett (Chubes): sun-bleached hair, a moustache, a tan, a Hawaiian shirt with hibiscus flowers, shorts and an acoustic guitar.
const HIBISCUS = [[14, 12, [255, 96, 110]], [46, 22, [255, 236, 214]], [24, 42, [255, 190, 60]], [54, 54, [255, 96, 110]]]
const hawaiian = texture(64, (x, y) => {
  for (const [cx, cy, color] of HIBISCUS) {
    const wrap = (v) => ((v + 96) % 64) - 32, dx = wrap(x - cx), dy = wrap(y - cy), r = Math.hypot(dx, dy), a = Math.atan2(dy, dx)
    if (r < 2.4) return [250, 220, 70]
    if (r < 7.5 + 2.8 * Math.cos(a * 5)) return shade(color, 0.75 + r * 0.035)
    if (r < 14 && Math.abs(Math.sin(a * 1.5 + cx)) < 0.2) return [40, 150, 84]
  }
  return shade([18, 122, 164], 0.8 + rough(x, y, 64, 301) * 0.45)
})
const acoustic = (m) => {
  const slab = (look, y, z, a, c, x0, x1) => { const ring = (x) => Array.from({ length: 18 }, (_, i) => { const t = (i / 18) * 2 * Math.PI; return [x, y + Math.cos(t) * a, z + Math.sin(t) * c] }); m.solid(look, ring(x0), ring(x1)) }
  for (const [y, z, a, c] of [[-15, 55, 19, 18], [9, 62, 14.5, 14]]) { slab('wood', y, z, a, c, 20, 31); slab('ivory', y, z, a + 0.8, c + 0.8, 29.4, 30.6); slab('spruce', y, z, a - 0.8, c - 0.8, 30, 32) } // deep body, pale top
  slab('wood', 0, 59.5, 7, 7, 31, 32.5); slab('dark', 0, 59.5, 5.6, 5.6, 31, 33); m.box('dark', [31, -21, 47], [33.4, -18, 60]) // sound hole and bridge
}
person('EgJimmy', player(301, [214, 172, 96], [18, 122, 164], [206, 186, 140], { skin: plain([214, 154, 112], [234, 180, 138], 0.4, 302), shirt: hawaiian, spruce: plain([226, 178, 104], [246, 208, 142], 0.4, 310) }), {
  shorts: true, play: (m) => guitar(m, 6, 1, acoustic),
  head: (m) => { locks(m, 56, 6.4, (p) => p[2] > -0.45 && p[0] < 0.5, [13, 13.5, 14.5]); curtain(m, 97, 5); lip(m, 5.2, 0); for (const k of [-1, 1]) m.ball('beard', [15.6, k * 9, 98.4], [2.2, 2.2, 3], 7, 4) },
})

// Abe Lincoln: stovepipe hat, beard without a moustache, long black coat, white shirt, bow tie and an axe.
person('EgAbe', player(201, [44, 34, 30], [34, 34, 40], [30, 30, 36], { steel: plain([176, 182, 192], [232, 236, 244], 0.4, 210) }), {
  head: (m) => {
    locks(m, 36, 5.5, (p) => p[2] > -0.5, [13, 13, 15])
    chin(m, 4.8, [[0, 91], [-5, 93], [5, 93], [-9, 97], [9, 97], [-11, 102], [11, 102], [0, 86]])
    m.tube('dark', [[[1, 0, 119], 25], [[1, 0, 121.5], 25]], 18).tube('dark', [[[1, 0, 121], 15.5], [[1, 0, 158], 16.5], [[1, 0, 159], 15]], 18).tube('team', [[[1, 0, 121.5], 16.4], [[1, 0, 127], 16.5]], 18)
  },
  play: (m) => {
    m.tube('shirt', [[[-2, 0, 64], 19], [[-3, 0, 44], 20], [[-4, 0, 24], 23]], 14).box('ivory', [14, -5, 62], [20, 5, 86])
    for (const k of [-1, 1]) m.ball('dark', [18, k * 4, 87], [2.4, 4, 3], 7, 4)
    m.joint([0, 27, 86], { turns: beat(Y, -12, 12, { stand: 2, walk: 2, big: 2 }) }, () => m.ball('shirt', [0, 25, 87], [9.2, 9.2, 9.2], 12, 8).tube('shirt', [[[0, 25, 87], 9], [[2, 34, 70], 8], [[9, 35, 56], 7]], 8).ball('skin', [11, 35, 51], [5, 5, 5], 8, 5))
    m.joint([0, -27, 86], { turns: beat(Y, -12, 6, { stand: 2, walk: 2, big: 6 }) }, () => {
      m.ball('shirt', [0, -25, 87], [9.2, 9.2, 9.2], 12, 8).tube('shirt', [[[0, -25, 87], 9], [[5, -35, 72], 8], [[21, -33, 71], 7]], 8).ball('skin', [27, -32, 71], [5.5, 5.5, 5.5], 8, 5)
      m.tube('wood', [[[27, -32, 34], 2.4], [[27, -32, 124], 2.4]], 7).box('steel', [22, -34.5, 108], [34, -29.5, 121])
      m.solid('steel', [[34, -34.5, 108], [34, -29.5, 108], [34, -29.5, 121], [34, -34.5, 121]], [[48, -32.4, 101], [48, -31.6, 101], [48, -31.6, 127], [48, -32.4, 127]])
    })
  },
})

// Geddy: long straight dark hair with a middle parting, small round glasses, no beard, white shirt, and a long black bass.
person('EgGeddy', player(261, [54, 38, 32], [226, 224, 230], [40, 40, 50], { wood: plain([26, 24, 30], [54, 50, 60], 0.3, 270) }), {
  play: (m) => guitar(m, 22), head: (m) => {
    locks(m, 46, 6, (p) => p[2] > -0.35, [13, 13, 14]); curtain(m, 74, 6)
    glasses(m, 5); m.ball('skin', [20.5, 0, 105], [4.6, 3, 4.6], 8, 5).ball('dark', [16, 0, 97.5], [1.6, 4, 0.9], 7, 4)
  },
})

// Alex: wavy blond hair to the shoulders, no beard, a white jacket, and a white guitar with two necks.
person('EgAlex', player(281, [206, 164, 88], [232, 232, 238], [36, 36, 44], { wood: plain([232, 230, 222], [255, 254, 248], 0.3, 290) }), {
  play: (m) => { guitar(m); m.tube('dark', [[[28, 4, 70], 2.6], [[26, 44, 86], 2]], 6).tube('wood', [[[26, 43, 85.6], 4], [[25, 55, 90], 3.2]], 6) },
  head: (m) => { locks(m, 50, 6.8, (p) => p[2] > -0.4, [13.5, 14, 14.5]); curtain(m, 84, 7.5) },
})

// 007: black dinner jacket, white shirt, bow tie, short dark hair with a side parting, and a pistol with a silencer.
person('EgBond', player(281, [44, 32, 26], [24, 24, 30], [22, 22, 28], { steel: plain([62, 64, 72], [120, 124, 134], 0.4, 290), lapel: plain([44, 44, 54], [74, 74, 88], 0.4, 291), rose: plain([170, 20, 34], [220, 50, 60], 0.4, 292) }), {
  wide: 0.86,
  head: (m) => {
    m.ball('hair', [0, 0, 114], [14.5, 14, 13], 14, 9).ball('hair', [-4, 0, 107], [11, 14, 14], 12, 8)
    m.tube('hair', [[[13, 9, 119], 4], [[14, 0, 122], 5], [[11, -10, 119], 4.5]], 8) // combed to one side
    for (const k of [-1, 1]) m.ball('hair', [17, k * 5.6, 114.6], [1.6, 3.6, 1], 7, 4).ball('skin', [3, k * 13.4, 106], [3, 2, 4.4], 7, 5)
    m.tube('lapel', [[[17.4, -4, 98.6], 0.8], [[17.6, 3.5, 99.6], 0.8]], 4) // half a smile
  },
  play: (m) => {
    m.solid('ivory', [[17.5, -1.5, 60], [17.5, 1.5, 60], [12.5, 9, 90], [12.5, -9, 90]], [[19, -1.5, 60], [19, 1.5, 60], [15, 9, 90], [15, -9, 90]])
    for (const k of [-1, 1]) {
      m.tube('lapel', [[[19, k * 2.4, 60], 1.6], [[19, k * 8, 76], 3], [[12, k * 11, 91], 2]], 6)
      m.tube('dark', [[[16.6, k * 0.8, 90.5], 1.2], [[16, k * 7.5, 90.5], 3.4]], 7) // the bow tie
    }
    m.ball('rose', [18.5, 13, 80], [2.4, 3, 3], 8, 5).ball('dark', [18.8, 0, 66], [1, 1.2, 1.2], 6, 4)
    m.tube('team', [[[0, 0, 50], 15.4], [[0, 0, 54], 15.8]], 14)
    // Both arms raise the pistol in front of him. It kicks when he shoots.
    m.joint([0, 0, 84], { turns: beat(Y, -7, 1, { stand: 1, walk: 2, big: 2 }) }, () => {
      m.ball('shirt', [0, -24, 86], [9.2, 9.2, 9.2], 12, 8).tube('shirt', [[[0, -24, 86], 9], [[12, -30, 77], 7.5], [[32, -14, 84], 6]], 8).tube('ivory', [[[32, -14, 84], 5], [[35, -11.5, 85], 4.6]], 8).ball('skin', [39, -8, 86], [5.5, 4.6, 5], 8, 6)
      m.ball('shirt', [0, 24, 86], [9.2, 9.2, 9.2], 12, 8).tube('shirt', [[[0, 24, 86], 9], [[12, 28, 75], 7.5], [[31, 5, 81], 6]], 8).tube('ivory', [[[31, 5, 81], 5], [[34, 1, 82.5], 4.6]], 8).ball('skin', [38, -3, 84], [5, 4.6, 4.6], 8, 6)
      m.box('steel', [37, -8.4, 82], [42.5, -4.6, 92]).box('steel', [35, -8.8, 90], [58, -4.2, 96]).tube('dark', [[[58, -6.5, 93.4], 2.4], [[74, -6.5, 93.4], 2.4]], 8)
    })
  },
})

// The Big Fella: a brawler, 25-30% body fat (Matt): thick arms, big chest and shoulders, and some beer belly in a tight shirt, red beard, cap on backwards, a full mug and dainty shoes.
person('EgFella', player(301, [150, 70, 34], [206, 58, 44], [62, 74, 104], { beer: plain([226, 150, 34], [255, 200, 80], 0.5, 310), rosy: plain([226, 130, 110], [244, 160, 140], 0.4, 313), foam: plain([244, 240, 226], [255, 255, 255], 0.3, 311), cap: plain([32, 60, 120], [60, 92, 160], 0.4, 312) }), {
  shorts: true, wide: 1.3,
  head: (m) => {
    m.ball('skin', [3, 0, 102], [14.5, 15.5, 13], 12, 8) // a heavy jaw
    chin(m, 7.5, [[0, 92], [-8, 94], [8, 94], [-13, 100], [13, 100], [0, 85], [-5, 88], [5, 88]]); lip(m, 5, -0.5)
    m.ball('rosy', [19.2, 0, 106], [4.4, 4, 4.2], 8, 6)
    m.ball('cap', [1, 0, 116], [16.5, 16.5, 12.5], 14, 8).tube('cap', [[[-12, 0, 115.5], 13], [[-25, 0, 113], 9]], 10).tube('team', [[[1, 0, 114], 17], [[1, 0, 117.5], 16.8]], 16)
    for (const k of [-1, 1]) m.ball('beard', [17.4, k * 5.6, 115], [1.8, 4, 1.5], 7, 4)
  },
  play: (m) => {
    m.joint([0, 0, 62], { turns: beat(X, -3, 3, { stand: 2, walk: 2, big: 2 }) }, () => { // it wobbles
      m.ball('shirt', [5, 0, 62], [24.5, 27, 20], 18, 11)
      m.tube('dark', [[[2, 0, 46], 22], [[2, 0, 50], 23]], 16).box('brass', [23, -4, 45.5], [26.5, 4, 50.5]) // belt
    })
    // Chest, shoulders and a neck like a bull.
    for (const k of [-1, 1]) m.ball('shirt', [11, k * 12, 80], [14, 15, 11.5], 12, 8).ball('shirt', [0, k * 31, 87], [14, 13, 13], 12, 8).tube('shirt', [[[-3, k * 26, 90], 9], [[-1, k * 7, 97], 7]], 8)
    m.ball('shirt', [-6, 0, 78], [17, 33, 17], 14, 9).tube('skin', [[[0, 0, 88], 11], [[1, 0, 98], 10]], 10)
    m.joint([0, 30, 88], { turns: beat(Y, -16, 12, { stand: 2, walk: 2, big: 3 }) }, () => sleeve(m, [0, 30, 88], 13, [3, 41, 77], 12).ball('skin', [5, 44, 73], [10.5, 10.5, 12], 10, 7).tube('skin', [[[6, 46, 70], 8.5], [[13, 49, 65], 9.5], [[23, 52, 58], 6.5]], 9).ball('skin', [24, 52, 58], [8, 8, 8], 9, 6))
    m.joint([0, -30, 88], { turns: beat(Y, -14, 5, { stand: 2, walk: 2, big: 3 }) }, () => {
      sleeve(m, [0, -30, 88], 13, [5, -41, 81], 12).ball('skin', [9, -44, 79], [11.5, 10.5, 10.5], 10, 7).tube('skin', [[[11, -45, 79], 8.5], [[21, -46, 80], 9.5], [[36, -46, 83], 6.5]], 9).ball('skin', [39, -45, 84], [7.5, 8, 8], 9, 6)
      m.tube('beer', [[[47, -44, 73], 9.5], [[47, -44, 94], 10]], 12).tube('foam', [[[47, -44, 94], 10.5], [[47, -44, 98], 10.5]], 12)
      for (const [x, y] of [[43, -48], [51, -47], [47, -39]]) m.ball('foam', [x, y, 98], [5, 5, 4], 8, 5)
      for (const z of [74, 91]) m.tube('brass', [[[47, -44, z], 10.6], [[47, -44, z + 2], 10.6]], 12)
      m.tube('brass', [[[47, -54, 78], 1.6], [[47, -61, 80], 1.6], [[47, -61, 89], 1.6], [[47, -54, 91], 1.6]], 6)
    })
  },
})

// José: a very fat, bear-sized, very black cat on four stubby legs, with big yellow-green eyes. No collar (Chubes).
// His tail never stops.
{
  const m = start('EgJose', { fur: plain([12, 12, 15], [30, 29, 36], 0.5, 241), head: plain([12, 12, 15], [30, 29, 36], 0.5, 249), pale: plain([120, 116, 128], [150, 146, 158], 0.4, 242), eye: plain([186, 212, 60], [232, 246, 120], 0.3, 243), dark: plain([4, 4, 6], [10, 10, 12], 0.3, 244), nose: plain([196, 120, 136], [224, 150, 164], 0.3, 245), ear: plain([120, 78, 90], [150, 100, 112], 0.3, 246), shine: plain([250, 250, 250], [255, 255, 255], 0.2, 247) })
  m.joint([0, 0, 0], { moves: hover(3) }, () => {
    m.ball('fur', [-16, 0, 55], [62, 64, 49], 18, 12).ball('fur', [-36, 0, 52], [46, 67, 46], 16, 11).ball('fur', [22, 0, 56], [32, 42, 38], 14, 10)
    for (const k of [-1, 1]) for (const [x, front] of [[28, true], [-34, false]]) m.joint([x, k * 26, 30], { turns: beat(Y, -24, 24, { stand: 0, flip: (k > 0) === front, big: front ? 1.6 : 0.2 }).filter(([t]) => t >= 7000) }, () =>
      m.tube('fur', [[[x, k * 26, 38], 16], [[x + 1, k * 26, 18], 12], [[x + 1, k * 26, 6], 11]], 10).ball('fur', [x + 8, k * 26, 7], [14, 11, 8], 10, 7)
        .ball('nose', [x + 21, k * 26 - 5, 6], [2, 2.4, 2.4], 6, 4).ball('nose', [x + 22, k * 26, 7], [2, 2.4, 2.4], 6, 4).ball('nose', [x + 21, k * 26 + 5, 6], [2, 2.4, 2.4], 6, 4))
    m.joint([-60, 0, 58], { turns: beat(Z, -18, 18, { stand: 2, walk: 2, big: 1.5 }) }, () => m.tube('fur', [[[-70, 0, 56], 10], [[-86, 0, 60], 9.5], [[-94, 0, 78], 9], [[-97, 0, 100], 9], [[-88, 0, 117], 8.5], [[-76, 0, 121], 6]], 10))
    m.joint([30, 0, 78], { turns: beat(X, -6, 6, { stand: 1, walk: 2, big: 2 }) }, () => {
      m.ball('head', [44, 0, 98], [32, 39, 31], 18, 12)
      for (const k of [-1, 1]) {
        m.ball('head', [58, k * 18, 87], [17, 18, 14], 12, 8).ball('head', [72, k * 5, 87], [6, 6.5, 5], 10, 6)
        m.ball('eye', [68, k * 16, 101], [6, 10.5, 11], 14, 9).ball('dark', [72.6, k * 15, 101], [2.6, 7, 8.6], 12, 8).ball('shine', [75, k * 15 + 2.6, 105], [1.4, 2.6, 2.7], 7, 5).ball('shine', [75, k * 15 - 2.4, 98], [1.1, 1.2, 1.2], 6, 4)
        m.tube('head', [[[42, k * 23, 116], 14], [[41, k * 29, 141], 2]], 8).tube('ear', [[[50, k * 23, 117], 9], [[44.5, k * 28.4, 135], 1]], 6)
        for (const c of [-1, 0, 1]) m.tube('pale', [[[74, k * 10, 87 + c * 1.5], 0.9], [[70, k * 46, 87 + c * 7], 0.3]], 4)
        m.tube('nose', [[[78, 0, 86], 0.9], [[77.5, k * 3.5, 83], 0.9], [[76, k * 7.5, 84.5], 0.7]], 5)
      }
      m.ball('nose', [78, 0, 90], [2.6, 4.2, 2.6], 8, 6)
    })
  })
  files[`${FOLDER}eg-jose.mdx`] = m.save({ click: [[-82, -67, 0], [82, 67, 140]] })
}

// Mom's spaghetti: a heap with sauce and meatballs.
{
  const m = new Model('EgSpaghetti'), looks = { noodle: plain([232, 196, 104], [252, 228, 150], 0.4, 381), sauce: plain([176, 32, 20], [220, 66, 36], 0.6, 382), meat: plain([92, 48, 30], [134, 76, 48], 0.7, 383) }
  for (const [part, t] of Object.entries(looks)) m.material(part, { texture: add(`spaghetti-${part}`, t) })
  m.ball('noodle', [0, 0, 2], [50, 50, 22], 18, 8)
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, far = 14 + (i * 17) % 44, turn = i * 1.3
    m.tube('noodle', Array.from({ length: 9 }, (_, k) => { const b = turn + k * 0.7, x = Math.cos(a) * far + Math.cos(b) * 17, y = Math.sin(a) * far + Math.sin(b) * 17; return [[x, y, 3 + 24 * Math.max(0, 1 - Math.hypot(x, y) / 58) + (k % 2) * 3], 2.6] }), 5)
  }
  m.ball('sauce', [0, 0, 20], [27, 25, 10], 14, 7)
  for (const [x, y, z] of [[0, 0, 33], [17, 9, 27], [-14, 13, 27], [3, -19, 26]]) m.ball('meat', [x, y, z], [9, 9, 8.5], 10, 7)
  files[`${FOLDER}eg-spaghetti.mdx`] = m.save({ click: [[-50, -50, 0], [50, 50, 45]] })
}

// Salem and Rosie (Chubes): two kittens, one black, one white with grey patches. One hero with two bodies, like the Mortar Team.
let pod // the two lying in a little bed, only for the loading screen (Matt)
{
  const looks = { black: plain([14, 14, 18], [34, 33, 40], 0.5, 801), white: plain([232, 230, 226], [255, 254, 250], 0.4, 802), grey: plain([112, 116, 126], [148, 152, 162], 0.5, 803),
    gold: plain([226, 172, 40], [252, 214, 96], 0.3, 804), green: plain([110, 190, 120], [170, 232, 160], 0.3, 805), dark: plain([4, 4, 6], [10, 10, 12], 0.3, 806), pink: plain([226, 140, 154], [246, 176, 186], 0.3, 807),
    shine: plain([250, 250, 250], [255, 255, 255], 0.2, 808), whisker: plain([170, 170, 178], [200, 200, 206], 0.3, 809) }
  let m = start('EgKittens', looks)
  // A kitten at x, y: big head, big ears, short legs, tail straight up. first: who pounces first when they attack.
  const kitten = (x, y, fur, eye, first, patches, turn) => { // turn: lies down, looking that way
    const leap = (from, to) => { const t = (k) => Math.round(from + (to - from) * k); return first ? [[from, 0, 0], [t(0.22), 26, 24], [t(0.45), 0, 0], [to, 0, 0]] : [[from, 0, 0], [t(0.5), 0, 0], [t(0.75), 26, 24], [to, 0, 0]] }
    const bounce = [[0, 0, 0], [first ? 1100 : 1900, 0, 2], [3000, 0, 0], [7000, 0, 0], [7250, 0, 7], [7500, 0, 0], [7750, 0, 7], [8000, 0, 0]]
    const moves = [...bounce, ...leap(...CLIPS.attack), ...leap(...CLIPS.spell)].map(([t, dx, dz]) => [t, [dx, 0, dz]])
    const lies = turn !== undefined, c0 = Math.cos(turn || 0), s0 = Math.sin(turn || 0)
    m.place(([a, b, c]) => [a * c0 - b * s0 + x, a * s0 + b * c0 + y, c - (lies ? 8 : 0)], () => m.joint([0, 0, 0], { moves }, () => {
      m.ball(fur, [-10, 0, 27], [27, 17, 16], 16, 10).ball(fur, [10, 0, 29], [15, 15, 15], 14, 9)
      if (lies) for (const k of [-1, 1]) m.tube(fur, [[[14, k * 10, 20], 7], [[34, k * 10, 16], 5.5], [[46, k * 9, 15], 5]], 9).ball(fur, [48, k * 9, 15], [7, 6, 5], 9, 6).ball(fur, [-20, k * 14, 20], [15, 9, 11], 10, 7)
      else for (const k of [-1, 1]) for (const [lx, front] of [[13, true], [-24, false]]) m.joint([lx, k * 9, 20], { turns: beat(Y, -30, 30, { stand: 0, flip: (k > 0) === front, big: front ? 1.5 : 0.3 }).filter(([t]) => t >= 7000) }, () =>
        m.tube(fur, [[[lx, k * 9, 24], 7], [[lx + 1, k * 9, 10], 5], [[lx + 1, k * 9, 4], 5]], 9).ball(fur, [lx + 4, k * 9, 4], [7.5, 5.6, 4], 9, 6))
      if (lies) m.tube(fur, [[[-32, 0, 24], 5], [[-40, 12, 20], 4.8], [[-30, 27, 18], 4.6], [[-10, 31, 18], 4.2], [[4, 28, 18], 2]], 9)
      else m.joint([-34, 0, 32], { turns: beat(X, first ? -14 : -20, first ? 14 : 20, { stand: 2, walk: 2, big: 1.3, flip: !first }) }, () => m.tube(fur, [[[-32, 0, 30], 5], [[-42, 0, 38], 4.8], [[-45, 0, 54], 4.6], [[-43, 0, 68], 4.2], [[-38, 0, 76], 2]], 9))
      m.joint([18, 0, 40], { turns: beat(X, first ? -9 : -13, first ? 9 : 13, { stand: 1, walk: 1, flip: !first }) }, () => {
        m.ball(fur, [24, 0, 54], [19, 23, 19.5], 18, 12)
        for (const k of [-1, 1]) {
          m.ball(eye, [38, k * 9.6, 56], [4.4, 7, 7.6], 12, 8).ball('dark', [41, k * 9.2, 56], [2.2, 4.4, 5.8], 10, 7).ball('shine', [43, k * 9.2 + 1.8, 58.8], [0.9, 1.7, 1.8], 6, 4)
          m.ball(fur, [38, k * 4, 47], [6, 5.6, 4.4], 10, 6)
          m.tube(fur, [[[22, k * 13, 65], 9.5], [[21, k * 18, 86], 1.2]], 8).tube('pink', [[[27.6, k * 13.4, 67], 5.6], [[23.5, k * 17.6, 81], 0.6]], 6)
          for (const c of [-1, 0, 1]) m.tube('whisker', [[[41, k * 7, 47 + c * 1.2], 0.5], [[37, k * 29, 47 + c * 5], 0.2]], 4)
        }
        m.ball('pink', [43.6, 0, 50], [1.8, 2.6, 1.8], 8, 5)
        if (patches) m.ball('grey', [20, 10, 62], [17, 13.6, 13], 14, 9) // over one ear and the forehead
      })
      if (patches) m.ball('grey', [-15, 8, 33], [14, 11.5, 11.5], 12, 8).ball('grey', [2, -9, 33], [9.5, 8.6, 9], 12, 8).ball('grey', [-30, -5, 30], [8, 9, 9], 10, 7)
    }))
  }
  kitten(6, 31, 'black', 'gold', true, false)
  kitten(-6, -31, 'white', 'green', false, true)
  files[`${FOLDER}eg-kittens.mdx`] = m.save({ click: [[-52, -62, 0], [54, 62, 92]] })
  m = start('EgKittens', looks)
  m.tube('pink', [[[0, 0, 0], 66], [[0, 0, 9], 66]], 28)
  m.tube('team', Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * 2 * Math.PI; return [[Math.cos(a) * 66, Math.sin(a) * 66, 11], 10] }), 10)
  kitten(2, 28, 'black', 'gold', true, false, -0.3)
  kitten(2, -28, 'white', 'green', false, true, 0.3)
  pod = m.save({ click: [[-76, -76, 0], [76, 76, 80]] })
}
// The vase that they push off the shelf.
{
  const m = new Model('EgVase'), looks = { china: texture(64, (x, y) => (Math.abs((y % 32) - 16 - Math.sin(x / 64 * 8 * Math.PI) * 6) < 2.4 || Math.hypot((x % 32) - 16, (y % 32) - 3) < 3 ? [40, 76, 170] : shade([240, 242, 248], 0.95 + rough(x, y, 64, 811) * 0.1))), leaf: plain([60, 140, 60], [110, 190, 90], 0.5, 812), bloom: plain([220, 60, 80], [250, 120, 130], 0.4, 813) }
  for (const [part, t] of Object.entries(looks)) m.material(part, { texture: add(`vase-${part}`, t) })
  m.tube('china', [[[0, 0, 0], 16], [[0, 0, 4], 17], [[0, 0, 26], 30], [[0, 0, 44], 27], [[0, 0, 60], 13], [[0, 0, 70], 13], [[0, 0, 76], 19]], 20)
  for (let i = 0; i < 5; i++) { const a = i * 1.257, top = [Math.cos(a) * 22, Math.sin(a) * 22, 108 + (i % 2) * 12]; m.tube('leaf', [[[0, 0, 72], 2], [top, 1.4]], 5).ball('bloom', top, [9, 9, 7], 9, 6) }
  files[`${FOLDER}eg-vase.mdx`] = m.save({ click: [[-30, -30, 0], [30, 30, 125]] })
}

// Their faces for the buttons, and a grey copy for when the button is off.
const oval = (x, y, a, b, c, d) => Math.hypot((x - a) / c, (y - b) / d) < 1
const portrait = (name, back, paint) => {
  const frame = (x, y) => Math.min(x, y, 63 - x, 63 - y), pixel = (x, y) => (frame(x, y) < 3 ? shade([190, 160, 90], 1.2 - (x + y) / 160) : shade(paint(x, y) || mix(back, [10, 10, 20], Math.hypot(x - 32, y - 32) / 50), 0.85 + rough(x, y, 64, 73) * 0.3))
  files[`ReplaceableTextures\\CommandButtons\\BTNEg${name}.blp`] = texture(64, pixel).blp
  files[`ReplaceableTextures\\CommandButtonsDisabled\\DISBTNEg${name}.blp`] = texture(64, (x, y) => { const v = pixel(x, y).reduce((q, c) => q + c, 0) / 6; return [v, v, v] }).blp
}
const pair = (x, y, cx, cy, a, b) => oval(x, y, 32 - cx, cy, a, b) || oval(x, y, 32 + cx, cy, a, b)
portrait('Jerry', [70, 100, 190], (x, y) =>
  pair(x, y, 7.5, 29, 5, 4.5) ? [70, 50, 90] : pair(x, y, 7.5, 29, 6.5, 6) || (Math.abs(y - 28) < 1 && Math.abs(x - 32) < 3) ? [20, 18, 22] : oval(x, y, 32, 35, 3.5, 4) ? [214, 158, 128]
    : pair(x, y, 5, 41, 7, 3) ? [244, 244, 248] : oval(x, y, 32, 47, 14, 12) ? shade([212, 214, 222], 0.8 + hash(x >> 1, y >> 2, 3) * 0.4) : oval(x, y, 32, 31, 12.5, 15) ? [226, 178, 146]
      : oval(x, y, 32, 27, 23, 21) || pair(x, y, 17, 37, 8, 12) ? shade([176, 178, 188], 0.7 + hash(x >> 1, y >> 1, 5) * 0.5) : y > 54 ? [30, 30, 38] : null)
portrait('Neil', [130, 20, 30], (x, y) =>
  Math.abs(x - y * 0.9 - 28) < 1.6 && x > 44 || Math.abs(64 - x - y * 0.9 - 28) < 1.6 && x < 20 ? [232, 196, 140] : pair(x, y, 6, 31, 2.6, 2) ? [24, 20, 24] : pair(x, y, 6, 27, 4.5, 1.3) ? [84, 58, 40]
    : oval(x, y, 32, 36, 3, 4) ? [204, 152, 124] : pair(x, y, 4, 42, 5.5, 2.4) ? [92, 64, 44] : y > 11 && y < 24 && Math.abs(x - 32) < 15 ? (y > 19 ? [216, 170, 62] : (x + y) % 8 < 3 ? [190, 40, 40] : [28, 26, 36])
      : oval(x, y, 32, 35, 13, 17) ? [222, 176, 146] : oval(x, y, 32, 34, 16, 15) ? [88, 62, 44] : y > 50 && oval(x, y, 32, 64, 26, 14) ? [30, 30, 36] : null)

// The two Pranksters (Chubes). Kesey: a wrestler, bald on top with sandy curls at the sides, a striped shirt, a big brush and a bucket of paint.
const STRIPES = [[214, 44, 52], [244, 242, 236], [44, 84, 190], [244, 242, 236]]
const glow = (seed) => texture(64, (x, y) => shade(DYE[Math.floor(rough(x, y, 64, seed) * 11.9) % 6], 1.05))
const arm = (m, k, look, swing) => m.joint([0, k * 27, 86], { turns: beat(Y, -12, 8, { stand: 2, walk: 2, big: swing, flip: k > 0 }) }, () => {
  sleeve(m, [0, k * 27, 87], 9.5, [4, k * 35, 74], 8.5).tube('skin', [[[4, k * 35, 74], 6.5], [[k > 0 ? 9 : 24, k * 34, k > 0 ? 54 : 73], 5.5]], 8).ball('skin', k > 0 ? [10, 35, 50] : [27, -33, 73], [5.5, 5.5, 5.5], 8, 5)
  look()
})
person('EgKesey', player(321, [176, 140, 88], [240, 240, 236], [232, 228, 214], { shirt: texture(64, (x, y) => shade(STRIPES[(y >> 3) % 4], 0.85 + rough(x, y, 64, 330) * 0.25)), paint: glow(331), steel: plain([170, 174, 184], [230, 234, 242], 0.4, 332) }), {
  wide: 1.25, head: (m) => { locks(m, 44, 6.5, (p) => p[2] < 0.35 && p[2] > -0.5, [13, 14, 14]); m.ball('ivory', [17, 0, 98.5], [2, 5, 1.6], 8, 4) },
  play: (m) => {
    arm(m, 1, () => { m.tube('steel', [[[10, 35, 26], 9], [[10, 35, 42], 11.5]], 14).tube('paint', [[[10, 35, 42], 10.6], [[10, 35, 43], 10.6]], 14).tube('dark', [[[10, 24, 42], 0.8], [[10, 35, 50], 0.8], [[10, 46, 42], 0.8]], 4); m.ball('paint', [21, 37, 36], [2, 4, 7], 7, 5) }, 2)
    arm(m, -1, () => { m.tube('wood', [[[27, -33, 40], 2.4], [[27, -33, 104], 2.4]], 7).box('steel', [23, -44, 102], [31, -22, 109]).box('paint', [22, -45, 109], [32, -21, 124]) }, 6)
    m.tube('team', [[[-2, 0, 45], 24], [[-2, 0, 49], 24]], 14)
  },
})
// The wooks (Chubes): hippie zombies who come out of the bus for nitrous. Grey-green, dreadlocks, a beard, wide eyes and a balloon.
person('EgWook', player(361, [104, 82, 48], [200, 90, 160], [96, 82, 60], { skin: plain([136, 160, 112], [172, 190, 142], 0.5, 370), shirt: glow(371), balloon: plain([236, 60, 130], [255, 130, 180], 0.4, 372),
  pants: texture(64, (x, y) => shade([[96, 72, 46], [70, 92, 66], [122, 52, 48], [64, 70, 104]][((x >> 4) * 3 + (y >> 4)) % 4], (x % 16 < 1.5 || y % 16 < 1.5 ? 0.6 : 0.9) + rough(x, y, 64, 373) * 0.25)) }), {
  wide: 0.9, head: (m) => {
    locks(m, 40, 6, () => true, [13, 13, 14]); chin(m, 8, [[0, 92], [-7, 96], [7, 96], [0, 85], [-3, 79], [3, 80]])
    for (let i = 0; i < 13; i++) { const a = 1.15 + (i / 12) * 3.98, x = Math.cos(a) * 13, y = Math.sin(a) * 15; m.tube('hair', [[[x, y, 114], 3.6], [[x * 1.3, y * 1.3, 96], 3.2], [[x * 1.25 - 2, y * 1.4, 70 + (i * 7) % 13], 1.6]], 5) }
    for (const k of [-1, 1]) m.ball('ivory', [16.4, k * 5.4, 111], [1.6, 3.6, 3.8], 8, 5)
  },
  play: (m) => {
    for (const k of [-1, 1]) m.joint([0, k * 24, 84], { turns: beat(Y, -9, 7, { stand: 2, walk: 2, big: 3, flip: k > 0 }) }, () => {
      sleeve(m, [0, k * 24, 85], 8.5, [15, k * 27, 80], 7.5).tube('skin', [[[15, k * 27, 80], 5], [[39, k * 22, 84], 4]], 8).ball('skin', [42, k * 21, 84], [5, 4.6, 4.6], 8, 5)
      if (k < 0) m.tube('ivory', [[[43, -21, 86], 0.8], [[45, -23, 104], 0.8]], 4).ball('balloon', [46, -24, 118], [12, 12, 14.5], 10, 7)
    })
    m.tube('team', [[[0, 0, 46], 17], [[0, 0, 49], 17]], 14)
  },
})
// Cassady: lean, short dark hair, white T-shirt, blue jeans, and the hammer that he always flipped.
person('EgCassady', player(341, [60, 42, 32], [236, 236, 232], [52, 76, 122], { steel: plain([110, 114, 124], [170, 176, 186], 0.4, 350) }), {
  wide: 0.88, head: (m) => { locks(m, 44, 5.4, (p) => p[2] > -0.25, [12.5, 12.5, 14.5]); m.ball('hair', [9, 3, 122], [7, 9, 4.5], 8, 5).ball('ivory', [17, 0, 98.5], [2, 4.4, 1.4], 8, 4) },
  play: (m) => {
    arm(m, 1, () => {}, 2)
    arm(m, -1, () => { m.tube('wood', [[[27, -33, 44], 2.3], [[27, -33, 112], 2.3]], 7).box('steel', [15, -39, 108], [39, -27, 121]) }, 6)
    m.tube('team', [[[0, 0, 46], 16], [[0, 0, 50], 16]], 14)
  },
})

// Slim Shady (Chubes) as on MTV around 2000: bleached buzz cut, big white tee, baggy jeans, a chain and a microphone at his mouth.
person('EgSlim', player(361, [226, 202, 132], [240, 240, 240], [96, 124, 168], { steel: plain([176, 180, 190], [236, 238, 246], 0.4, 370), lips: plain([190, 110, 104], [208, 130, 122], 0.3, 371), blue: plain([70, 120, 180], [110, 160, 220], 0.3, 372) }), {
  wide: 0.95,
  head: (m) => {
    m.ball('hair', [0.8, 0, 114], [14.4, 13.8, 13], 18, 12) // a cap as short as a buzz cut
    for (const k of [-1, 1]) m.ball('skin', [2, k * 13.6, 106], [3, 2, 4.6], 8, 5).ball('hair', [16.8, k * 5.4, 114.8], [1.4, 3.4, 0.8], 7, 4).ball('blue', [17.8, k * 5.4, 111], [1, 1.2, 1.3], 6, 4).ball('steel', [3.5, k * 15, 102.6], [1.2, 1.2, 1.2], 6, 4)
    m.ball('lips', [16.6, 0, 98.4], [2, 4, 1.3], 8, 4)
  },
  play: (m) => {
    m.tube('shirt', [[[0, 0, 38], 19.5], [[0, 0, 60], 19.2], [[0, 0, 78], 18.8], [[0, 0, 86], 14]], 14) // three sizes too big
    m.tube('steel', Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * Math.PI; return [[9 + Math.cos(a) * 9, Math.sin(a) * 11, 91 - Math.cos(a) * 14], 0.9] }), 5)
    arm(m, 1, () => {}, 4)
    m.joint([0, -27, 86], { turns: beat(Y, -7, 5, { stand: 2, walk: 2, big: 2 }) }, () => {
      sleeve(m, [0, -27, 87], 10, [7, -36, 72], 10).tube('skin', [[[7, -36, 72], 6], [[26, -14, 93], 5]], 8).ball('skin', [27, -12, 94], [5.2, 5.2, 5.2], 8, 5)
      m.tube('dark', [[[31, -19, 87], 2], [[24.5, -5, 97], 2.6]], 8).ball('steel', [23.5, -3, 98.5], [4.2, 4.2, 4.2], 10, 7)
    })
  },
})

const face = (x, y) => oval(x, y, 32, 34, 13, 16), rims = (x, y) => pair(x, y, 6.5, 31, 5.8, 5) && !pair(x, y, 6.5, 31, 4.6, 3.8), eyes = (x, y) => pair(x, y, 6, 31, 2.2, 1.9), nose = (x, y) => oval(x, y, 32, 37, 2.8, 3.6)
const TAN = [224, 178, 148], NOSE = [206, 154, 126], INK = [22, 20, 24]
const strands = (c, x, y, seed) => shade(c, 0.7 + hash(x >> 1, y >> 1, seed) * 0.5)
portrait('Bobby', [200, 130, 60], (x, y) =>
  oval(x, y, 32, 21, 26, 3.6) || (y < 21 && y > 6 && Math.abs(x - 32) < 15 - (y < 10 ? 3 : 0)) ? (y > 15 && y < 19 ? INK : [136, 94, 58]) : eyes(x, y) ? INK : nose(x, y) ? NOSE : pair(x, y, 6, 42, 8, 3.2) || pair(x, y, 12, 46, 2.6, 5) ? [236, 234, 230]
    : oval(x, y, 32, 47, 12, 9) ? strands([196, 194, 192], x, y, 11) : face(x, y) ? TAN : oval(x, y, 32, 34, 18, 16) ? strands([176, 174, 172], x, y, 12) : y > 52 ? [190, 70, 56] : null)
portrait('Phil', [60, 150, 120], (x, y) =>
  rims(x, y) ? INK : eyes(x, y) ? [40, 50, 70] : nose(x, y) ? NOSE : oval(x, y, 32, 44, 5.5, 1.3) ? [170, 90, 84] : face(x, y) && y > 23 + hash(x >> 1, 1, 13) * 3 ? TAN : oval(x, y, 32, 28, 16.5, 16) ? strands([200, 170, 120], x, y, 14)
    : y > 50 && oval(x, y, 32, 66, 28, 16) ? DYE[(Math.floor(Math.hypot(x - 32, y - 66) / 3)) % 6] : null)
portrait('Pigpen', [120, 60, 30], (x, y) =>
  y > 18 && y < 25 && Math.abs(x - 32) < 16 ? [190, 40, 44] : eyes(x, y) ? INK : nose(x, y) ? NOSE : pair(x, y, 4.5, 42, 6, 2) || oval(x, y, 32, 49, 6, 5) ? [44, 36, 36] : face(x, y) ? TAN
    : oval(x, y, 32, 28, 19, 19) || pair(x, y, 16, 44, 7, 17) ? strands([52, 42, 42], x, y, 15) : y > 50 && oval(x, y, 32, 66, 28, 16) ? [58, 78, 116] : null)
const JAH = ['001010101', '001101101', '001111111', '101101101', '010101101'].map((row) => row.slice(0, 3) + '0' + row.slice(3, 6) + '0' + row.slice(6))
portrait('Trey', [70, 60, 150], (x, y) =>
  x > 20 && x < 43 && y > 53 && y < 64 && JAH[(y - 54) >> 1][(x - 21) >> 1] === '1' ? [24, 22, 20] : pair(x, y, 6, 33, 1.3, 1.4) ? INK : pair(x, y, 6, 33, 4, 3.9) ? [250, 250, 244] : nose(x, y) ? NOSE : pair(x, y, 4, 42, 5.5, 2) ? [186, 96, 50] : oval(x, y, 32, 47, 11, 6) ? strands([196, 104, 56], x, y, 16) : face(x, y) && y > 21 ? TAN
    : oval(x + hash(y >> 1, 3, 17) * 4 - 2, y, 32, 27, 20, 19) ? strands([208, 104, 48], x, y, 18) : y > 51 && oval(x, y, 32, 66, 28, 16) ? [246, 204, 44] : null)

// The other seven: hair around a face, with what is on it. long is how far the hair comes down.
const simple = (name, back, hair, shirt, { long = 0, beard, lips = 0, round, band, bush = 0 }) => portrait(name, back, (x, y) =>
  (round && rims(x, y)) ? INK : eyes(x, y) ? INK : nose(x, y) ? NOSE : band && y > 18 && y < 24 && Math.abs(x - 32) < 17 ? band : lips && pair(x, y, 4.5, 42, lips, 2.2) ? hair.map((v) => v * 0.8) : beard && oval(x, y, 32, 47, beard, beard * 0.65) ? strands(hair, x, y, 21)
    : !beard && oval(x, y, 32, 45, 4.5, 1.4) ? [180, 80, 80] : face(x, y) && y > 21 ? TAN : oval(x, y, 32, 28, 17 + bush, 17 + bush) || (long && y > 28 && y < long && Math.abs(Math.abs(x - 32) - 15) < 5) ? strands(hair, x, y, 22) : y > 50 && oval(x, y, 32, 66, 28, 16) ? shirt : null)
simple('Billy', [40, 80, 150], [84, 58, 44], [40, 100, 72], { lips: 7 })
simple('Mickey', [180, 90, 30], [62, 48, 42], [130, 60, 140], { lips: 5, band: [240, 190, 60], bush: 3 })
simple('Keith', [90, 110, 60], [108, 74, 50], [226, 214, 190], { long: 48, beard: 10, lips: 5 })
simple('Tc', [40, 30, 90], [164, 122, 74], [110, 50, 124], { long: 52, lips: 8, round: true })
portrait('Brent', [50, 90, 110], (x, y) =>
  eyes(x, y) ? INK : pair(x, y, 6, 34.4, 3.4, 1.2) ? [176, 124, 112] : nose(x, y) ? NOSE : pair(x, y, 6, 27.4, 3.6, 1) ? [96, 68, 44] : oval(x, y, 32, 45.4, 4, 1.1) ? [150, 80, 74]
    : pair(x, y, 4.5, 42, 6, 2.2) || oval(x, y, 32, 47, 14, 10.5) && y > 39 || (pair(x, y, 12.5, 38, 2.4, 7) && y > 33) ? strands([124, 88, 54], x, y, 21) : face(x, y) && y > 19 + Math.abs(x - 32) * 0.12 ? TAN : pair(x, y, 14, 34, 2.4, 4) ? NOSE
      : oval(x, y, 32, 25, 15.5, 13.5) ? strands([134, 96, 58], x, y >> 1, 22) : y > 50 && oval(x, y, 32, 66, 28, 16) ? [60, 76, 104] : null)
simple('Vince', [150, 40, 80], [220, 186, 116], [220, 90, 60], {})
simple('Donna', [210, 130, 160], [124, 78, 46], [186, 60, 90], { long: 62 })
portrait('Bond', [60, 70, 90], (x, y) => pair(x, y, 5, 57, 4.5, 3) ? INK : y > 53 && Math.abs(x - 32) < 9 - (y - 53) * 0.5 ? [240, 240, 236] : eyes(x, y) ? [60, 80, 110] : pair(x, y, 6, 27, 4, 1.1) ? [44, 32, 28] : nose(x, y) ? NOSE
  : oval(x, y, 33, 43, 5, 1.1) ? [168, 92, 84] : oval(x, y, 32, 35, 12.5, 16) && y > 21 - (x - 32) * 0.18 ? TAN : oval(x, y, 32, 28, 15, 16) ? strands([52, 38, 32], x, y, 23) : y > 49 && oval(x, y, 32, 66, 28, 16) ? [26, 26, 34] : null)
portrait('Fella', [190, 130, 40], (x, y) => oval(x, y, 32, 36, 4.2, 4) ? [226, 124, 104] : eyes(x, y) ? INK : pair(x, y, 6, 27, 4.4, 1.4) ? [150, 74, 40] : y < 23 && oval(x, y, 32, 23, 19, 17) ? (y > 19 ? [220, 180, 70] : [44, 74, 140]) : pair(x, y, 11, 38, 4, 3) ? [232, 150, 128]
  : oval(x, y, 32, 44, 5, 1.6) ? [120, 40, 40] : oval(x, y, 32, 47, 17, 12) && y > 39 ? strands([176, 84, 42], x, y, 24) : oval(x, y, 32, 34, 18, 17) ? TAN : y > 48 && oval(x, y, 32, 66, 31, 17) ? [206, 58, 44] : null)
simple('Geddy', [150, 30, 40], [66, 46, 38], [228, 226, 232], { long: 60, round: true })
simple('Alex', [40, 70, 130], [216, 172, 92], [232, 232, 240], { long: 56, bush: 2 })
portrait('Abe', [120, 130, 150], (x, y) => y < 17 && Math.abs(x - 32) < 14 ? (y > 12 ? [170, 30, 36] : INK) : y >= 17 && y < 21 && Math.abs(x - 32) < 23 ? INK : eyes(x, y) ? INK : nose(x, y) ? NOSE
  : oval(x, y, 32, 44, 5, 1.4) ? [170, 90, 84] : oval(x, y, 32, 47, 14, 11) && !oval(x, y, 32, 40, 10, 9) ? strands([58, 44, 38], x, y, 21) : face(x, y) ? TAN : oval(x, y, 32, 30, 16, 15) ? strands([52, 40, 34], x, y, 22)
    : y > 54 && Math.abs(x - 32) < 5 ? [236, 234, 224] : y > 50 && oval(x, y, 32, 66, 28, 16) ? [34, 34, 40] : null)
portrait('Jose', [190, 120, 50], (x, y) => pair(x, y, 9.5, 32, 1.6, 1.8) && x % 32 !== 0 && y < 32 ? [255, 255, 255] : pair(x, y, 9, 33, 4, 5.4) ? [4, 4, 6] : pair(x, y, 9.5, 33, 7, 7.5) ? [206, 230, 80]
  : oval(x, y, 32, 42, 3, 2) ? [224, 150, 164] : Math.abs(y - 45 - Math.abs(Math.abs(x - 32) - 4) * -0.5) < 0.9 && Math.abs(x - 32) < 8 ? [196, 120, 136]
    : [-1, 0, 1].some((c) => Math.abs(x - 32) > 13 && Math.abs(x - 32) < 27 && Math.abs(y - 43 - c * (Math.abs(x - 32) - 8) * 0.25) < 0.6) ? [170, 166, 178]
      : [-1, 1].some((k) => y > 9 && y < 24 && Math.abs(x - 32 - k * 15) < (y - 9) * 0.28) ? [150, 100, 112] : oval(x, y, 32, 37, 23, 19) || [-1, 1].some((k) => y > 5 && y < 26 && Math.abs(x - 32 - k * 15) < (y - 5) * 0.5) || y > 50 ? [24, 23, 29] : null)
portrait('Jimmy', [60, 170, 200], (x, y) => eyes(x, y) ? [50, 90, 130] : nose(x, y) ? [196, 130, 92] : pair(x, y, 5, 42, 6.4, 2.5) ? strands([206, 160, 84], x, y, 31) : oval(x, y, 32, 46.4, 6, 1.7) ? [250, 246, 236]
  : face(x, y) && y > 20 + hash(x >> 1, 1, 32) * 3 ? [216, 158, 116] : oval(x, y, 32, 28, 18.5, 17) || pair(x, y, 15, 38, 4.5, 10) ? strands([220, 178, 100], x, y, 33) : y > 49 && oval(x, y, 32, 66, 28, 17) ? (oval(x, y, 32, 49, 7, 9) ? [206, 148, 106] : hawaiian.rgb[((y * 2) % 64) * 64 + ((x * 2) % 64)]) : null)
// His spells: a tin cup, a sailboat into the sunset, a margarita with a lime, and the burger.
portrait('TinCup', [40, 90, 120], (x, y) => oval(x, y, 29, 19, 15, 4) ? (oval(x, y, 29, 19.6, 12.5, 2.8) ? [150, 24, 50] : [232, 236, 242]) : y > 19 && y < 51 && Math.abs(x - 29) < 15 - (y - 19) * 0.1 ? shade([172, 180, 190], 1.25 - Math.abs(x - 23) * 0.035 - (y % 11 === 0 ? 0.25 : 0))
  : oval(x, y, 44, 33, 11, 11) && !oval(x, y, 44, 33, 7, 7.5) ? [150, 158, 168] : null)
portrait('Sail', [255, 150, 80], (x, y) => y > 46 + Math.sin(x / 4) * 1.2 ? shade([20, 100, 140], 1.2 - (y - 46) * 0.03 + (Math.abs(x - 46) < 6 && y % 4 < 2 ? 0.8 : 0)) : y > 40 && Math.abs(x - 28) < 18 - (y - 40) * 0.9 ? [122, 66, 36] : Math.abs(x - 28) < 1 && y > 8 ? [84, 52, 34]
  : x > 29 && y > 10 && y < 38 && x - 29 < (y - 10) * 0.6 ? [250, 246, 234] : x < 27 && y > 15 && y < 38 && 27 - x < (y - 15) * 0.55 ? [236, 224, 206] : oval(x, y, 47, 42, 11, 11) ? [255, 226, 110] : null)
portrait('Buzz', [250, 120, 90], (x, y) => oval(x, y, 47, 17, 9, 9) ? (oval(x, y, 47, 17, 7, 7) && Math.abs(Math.sin(Math.atan2(y - 17, x - 47) * 3)) > 0.2 ? [190, 230, 100] : [70, 150, 40]) : y > 15 && y < 19 && Math.abs(x - 28) < 19 ? [255, 255, 255]
  : y >= 19 && y < 37 && Math.abs(x - 28) < 18 * Math.sqrt(Math.max(0, 1 - ((y - 19) / 19) ** 2)) ? shade([120, 220, 130], 1.25 - (x - 14) * 0.015) : y >= 36 && y < 53 && Math.abs(x - 28) < 1.8 || oval(x, y, 28, 54, 12, 2.6) ? [220, 244, 240] : null)
portrait('Burger', [60, 150, 210], (x, y) => oval(x, y, 32, 27, 23, 16) && y < 27 ? ((x * 7 + y * 13) % 41 < 3 ? [255, 244, 210] : shade([214, 138, 60], 1.2 - Math.hypot(x - 24, y - 16) * 0.018)) : y >= 27 && y < 30 && Math.abs(x - 32) < 24 ? [214, 48, 38] : y >= 30 && y < 33 + (x % 9 < 5 ? 1.5 : 0) && Math.abs(x - 32) < 25 ? [110, 196, 62]
  : y >= 33 && y < 36 + Math.max(0, 5 - Math.abs((x % 20) - 10)) && Math.abs(x - 32) < 24 ? [255, 190, 40] : y >= 34 && y < 43 && Math.abs(x - 32) < 23 ? shade([112, 62, 36], 0.7 + hash(x >> 1, y >> 1, 34) * 0.6) : y >= 43 && y < 53 && Math.abs(x - 32) < 23 - Math.max(0, y - 49) * 1.4 ? [206, 132, 58] : null)
portrait('Kesey', [240, 130, 40], (x, y) => eyes(x, y) ? [40, 70, 110] : pair(x, y, 6, 27, 4, 1.2) ? [170, 134, 84] : nose(x, y) ? NOSE : oval(x, y, 32, 43, 6.5, 2.6) && y > 42 ? [250, 250, 246] : oval(x, y, 32, 32, 14, 19) ? TAN
  : pair(x, y, 15, 32, 6.5, 11) ? strands([186, 148, 92], x, y, 25) : y > 50 && oval(x, y, 32, 66, 30, 16) ? STRIPES[(y >> 2) % 4] : null)
simple('Cassady', [60, 130, 200], [66, 46, 36], [238, 238, 234], {})
// Salem in front on the left, Rosie on the right, then their crimes: the vase, four in the morning, two paws, and the couch.
const kittenFace = (x, y, a, b, fur, eye, patch) => pair(x - a + 32, y, 5, b, 1.2, 1.5) && y < b ? [255, 255, 255] : pair(x - a + 32, y, 5, b + 0.5, 1.9, 3.4) ? [4, 4, 6] : pair(x - a + 32, y, 5.2, b + 0.5, 4, 4.4) ? eye : oval(x, y, a, b + 6.5, 1.8, 1.3) ? [240, 150, 165]
  : [-1, 1].some((k) => y > b - 17 && y < b - 6 && Math.abs(x - a - k * 9) < (y - b + 17) * 0.24) ? [226, 140, 154] : oval(x, y, a, b + 1, 14, 12) || [-1, 1].some((k) => y > b - 20 && y < b - 4 && Math.abs(x - a - k * 9) < (y - b + 20) * 0.42) || oval(x, y, a, b + 25, 12, 16) ? (patch && oval(x, y, a + 9, b - 9, 9, 10) ? [130, 134, 146] : fur) : null
portrait('Kittens', [190, 70, 60], (x, y) => kittenFace(x, y, 20, 36, [26, 25, 31], [246, 200, 70], false) || kittenFace(x, y, 44, 31, [246, 244, 240], [140, 214, 140], true))
portrait('Vase', [120, 90, 60], (x, y) => { // tipped over the edge
  const u = (x - 34) * 0.86 + (y - 32) * 0.5, v = (y - 32) * 0.86 - (x - 34) * 0.5, w = v < -12 ? 6 + Math.max(0, -14 - v) * 0.8 : 13 - Math.abs(v - 1) * 0.35
  return x < 20 && y > 46 ? [92, 56, 32] : v > -19 && v < 17 && Math.abs(u) < w ? (Math.abs(v - 1 - Math.sin(u / 2) * 2.5) < 1.6 ? [40, 76, 170] : [240, 242, 248]) : null
})
portrait('FourAm', [20, 24, 60], (x, y) => { // a clock at four, and the moon
  const r = Math.hypot(x - 28, y - 36), hand = (deg, long) => { const a = deg * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), t = (x - 28) * dx + (y - 36) * dy; return t > -1 && t < long && Math.abs((x - 28) * dy - (y - 36) * dx) < 1.4 }
  return r < 17 ? (hand(0, 14) || hand(120, 9) ? [200, 40, 40] : r > 14 && Math.abs(Math.sin(Math.atan2(y - 36, x - 28) * 6)) < 0.25 ? [40, 40, 50] : [246, 244, 230]) : r < 20 ? [200, 160, 70] : oval(x, y, 50, 14, 8, 8) && !oval(x, y, 46, 12, 7, 7) ? [250, 240, 180] : null
})
const paw = (x, y, a, b, fur) => [[-6, -8], [0, -10.5], [6, -8]].some(([dx, dy]) => oval(x, y, a + dx, b + dy, 2.2, 2.8)) || oval(x, y, a, b, 5, 4) ? [240, 150, 165] : oval(x, y, a, b - 3, 12, 13) ? fur : null
portrait('Paws', [200, 140, 50], (x, y) => paw(x, y, 21, 30, [26, 25, 31]) || paw(x, y, 43, 42, [246, 244, 240]))
portrait('Couch', [70, 60, 80], (x, y) => [0, 1, 2, 3].some((i) => y > 18 && y < 50 && Math.abs(x - 22 - i * 7 - (y - 34) * -0.25) < 1.5 - Math.abs(y - 34) * 0.05) ? [250, 236, 200] : y > 14 && y < 40 && Math.abs(x - 32) < 21 || y >= 30 && y < 50 && Math.abs(x - 32) < 27 ? shade([176, 40, 48], y > 36 && y < 38 ? 0.6 : 1) : y >= 50 && y < 55 && Math.abs(Math.abs(x - 32) - 21) < 3 ? [90, 56, 32] : null)
// Slim Shady, then his spells: one shot, everyone who stands up, the punchline, and mom's spaghetti.
const BLOND = [232, 210, 146]
portrait('Slim', [60, 110, 170], (x, y) => pair(x, y, 6, 31.5, 2.4, 1.9) ? [60, 110, 170] : pair(x, y, 6, 27.5, 4, 1) ? [176, 146, 90] : nose(x, y) ? NOSE : oval(x, y, 32, 44, 4.8, 1.4) ? [186, 104, 98] : oval(x, y, 32, 35, 12.5, 16) && y > 20.5 + Math.abs(x - 32) * 0.05 ? TAN : pair(x, y, 13.5, 35, 2.4, 4) ? NOSE
  : oval(x, y, 32, 30, 13.6, 15) ? strands(BLOND, x, y, 24) : y > 52 && Math.abs(Math.hypot(x - 32, y - 48) - 10) < 1.1 ? [170, 176, 190] : Math.abs(x - 32) < 6.5 && y > 46 && y < 55 ? NOSE : y > 50 && oval(x, y, 32, 68, 29, 18) ? [244, 244, 244] : null)
portrait('OneShot', [120, 30, 30], (x, y) => { const r = Math.hypot(x - 32, y - 32); return r < 3 ? [250, 60, 40] : Math.abs(r - 18) < 1.8 || Math.abs(r - 9) < 1.2 || r > 6 && r < 25 && (Math.abs(x - 32) < 1.3 || Math.abs(y - 32) < 1.3) ? [244, 244, 244] : null })
const slimHead = (x, y, a, b) => pair(x - a + 32, y, 3, b, 1.1, 1.2) ? INK : oval(x, y, a, b + 1.5, 6.5, 8.5) && y > b - 4 ? TAN : oval(x, y, a, b - 1, 7.2, 8) ? BLOND : y > b + 9 && oval(x, y, a, b + 21, 11, 13) ? [240 - b, 240 - b, 240 - b] : null
portrait('StandUp', [40, 60, 110], (x, y) => slimHead(x, y, 32, 32) || slimHead(x, y, 17, 23) || slimHead(x, y, 47, 23) || slimHead(x, y, 32, 14))
portrait('Punchline', [90, 40, 130], (x, y) => { // a microphone, and what comes out of it
  const u = (x - 38) * 0.707 - (y - 26) * 0.707, v = (x - 38) * 0.707 + (y - 26) * 0.707, across = (x - 24) * 0.707 + (y - 40) * 0.707, along = (y - 40) * 0.707 - (x - 24) * 0.707
  return Math.hypot(u, v) < 10 ? ((x + y) % 4 < 1 || (x - y + 64) % 4 < 1 ? [110, 114, 126] : [206, 210, 220]) : along > -13 && along < 20 && Math.abs(across) < 4.6 - along * 0.07 ? [40, 40, 48] : u > 12 && [15, 20].some((r) => Math.abs(Math.hypot(u, v) - r) < 1.2) && Math.abs(v) < u * 0.7 ? [250, 220, 90] : null
})
portrait('Spaghetti', [50, 90, 60], (x, y) => [[32, 21], [23, 27], [41, 27]].some(([a, b]) => oval(x, y, a, b, 5.5, 5.2)) ? [110, 60, 36] : oval(x, y, 32, 29, 15, 7) ? [204, 48, 28]
  : oval(x, y, 32, 39, 23, 13) && y < 47 ? (Math.sin(x * 0.9 + Math.sin(y * 0.7) * 3) > 0.55 ? [196, 150, 70] : [248, 220, 136]) : oval(x, y, 32, 46, 28, 8) ? [238, 238, 244] : null)
// Bobby's six-shooter: a revolver seen from the side, at sunset.
portrait('SixShooter', [214, 110, 50], (x, y) => y > 19 && y < 26 && x > 5 && x < 40 || x > 5 && x < 9 && y > 15 && y < 20 ? shade([150, 158, 172], 1.3 - (y - 19) * 0.06) : x >= 26 && x < 42 && y > 17 && y < 34 ? shade([176, 184, 198], (y - 18) % 5 < 1 ? 0.55 : 1.15 - (y - 18) * 0.02)
  : x >= 40 && x < 50 && y > 17 && y < 33 || Math.abs(x - 49 - (18 - y) * 0.5) < 2 && y > 9 && y < 19 ? [120, 128, 142] : y >= 30 && y < 56 && Math.abs(x - 45 - (y - 30) * 0.4) < 6 ? shade([128, 70, 36], y % 5 === 0 ? 0.8 : 1.15) : oval(x, y, 35, 37, 7, 6) && !oval(x, y, 35, 37, 5, 4) ? [110, 116, 130] : null)
// Phil's Unbroken Chain: three golden links in a row, and the waves of a bass note.
portrait('UnbrokenChain', [58, 26, 92], (x, y) => {
  const along = ((x - 32) + (y - 32)) * 0.7071, off = ((x - 32) - (y - 32)) * 0.7071
  for (const [at, wide] of [[0, 5], [-19, 7.5], [19, 7.5]]) if (oval(along, off, at, 0, 13, wide) && !oval(along, off, at, 0, 8.5, wide - 3.5)) return shade([240, 192, 72], 1.2 - (y - 10) * 0.009)
  const r = Math.hypot(x - 32, y - 32)
  return r < 31 && r > 12 && Math.abs((r % 6) - 3) < 0.9 ? [150, 90, 220] : null
})
// Phil's box of rain: an open box with a cloud above it and drops below.
portrait('BoxOfRain', [34, 58, 120], (x, y) => {
  if ([[22, 17, 9, 7], [33, 13, 11, 9], [44, 18, 8, 6]].some(([a, b, c, d]) => oval(x, y, a, b, c, d))) return shade([224, 232, 248], 1.15 - y * 0.012)
  if (y >= 22 && y < 44 && Math.abs(x - 32) < 19) return y < 25 || y > 41 || Math.abs(x - 32) > 16 ? [226, 182, 80] : oval(x, y, 32, 33, 5, 5) ? [214, 36, 54] : shade([158, 108, 62], y % 6 === 0 ? 0.7 : 1.1)
  return y > 46 && y < 61 && (x + 1) % 8 < 2 && (y + x * 3) % 9 < 6 && Math.abs(x - 32) < 22 ? [150, 214, 255] : null
})
// Bobby's train from the front: a dark boiler with a terrapin on it, the headlight above and the cowcatcher below.
portrait('Terrapin', [66, 44, 110], (x, y) => {
  if (oval(x, y, 32, 11, 7, 7)) return oval(x, y, 32, 11, 5, 5) ? [255, 246, 200] : [206, 156, 48]
  if (oval(x, y, 32, 32, 9, 8)) return Math.abs(x - 32) < 1 || Math.abs(y - 32) < 1 ? [40, 84, 34] : [96, 176, 74]
  if (oval(x, y, 32, 21.5, 3.5, 4) || [[22, 26], [42, 26], [23, 39], [41, 39]].some(([a, b]) => oval(x, y, a, b, 4, 3))) return [176, 214, 106]
  if (oval(x, y, 32, 32, 19, 18)) return oval(x, y, 32, 32, 16.5, 15.5) ? shade([52, 52, 60], 1.3 - (y - 16) * 0.02) : [206, 156, 48]
  if (y >= 48 && y < 52 && Math.abs(x - 32) < 25) return [176, 40, 32]
  if (y >= 52 && y < 62 && Math.abs(x - 32) < 24 - (y - 52) * 0.4) return (x + 64) % 6 < 3 ? [180, 184, 194] : [30, 28, 34]
  return Math.hypot(x - 32, y - 11) < 24 && y < 22 ? [150, 116, 96] : null
})
// Neil's drum solo: a red drum from above, two sticks and the shock around it.
portrait('Solo', [70, 10, 16], (x, y) => {
  for (const k of [-1, 1]) { const along = (x - 32) * k * 0.6 + (32 - y) * 0.8, off = (x - 32) * k * 0.8 - (32 - y) * 0.6; if (Math.hypot(along - 3, off) < 3 || (along > 3 && along < 33 && Math.abs(off) < 1.7)) return [240, 204, 140] }
  const r = Math.hypot(x - 32, y - 34)
  return r < 14 ? shade([238, 234, 222], 1.05 - r * 0.012) : r < 17 ? [226, 180, 70] : r < 20 ? [170, 24, 34] : r < 31 && Math.abs((r % 5.5) - 2) < 1.1 && Math.sin(Math.atan2(y - 34, x - 32) * 9) > -0.5 ? [255, 130, 50] : null
})
// Donna shouting, her song, and the tent of Shakedown Street.
portrait('Shout', [150, 20, 60], (x, y) => oval(x, y, 32, 45, 7, 10) ? [70, 10, 20] : pair(x, y, 6, 28, 3.4, 1.4) ? INK : oval(x, y, 32, 35, 13, 19) ? TAN : oval(x, y, 32, 32, 21, 23) || y > 30 && Math.abs(Math.abs(x - 32) - 16) < 6 ? strands([112, 68, 40], x, y, 41) : Math.abs(Math.sin(Math.hypot(x - 32, y - 45) / 3)) > 0.8 ? [255, 210, 90] : null)
portrait('Siren', [30, 90, 130], (x, y) => oval(x, y, 21, 46, 7, 5) || oval(x, y, 43, 41, 7, 5) || Math.abs(x - 26.5) < 1.6 && y > 15 && y < 46 || Math.abs(x - 48.5) < 1.6 && y > 10 && y < 41 || x > 25 && x < 50 && Math.abs(y - (18 - (x - 26) * 0.22)) < 3.4 ? [255, 170, 220] : Math.abs(y - 54 - Math.sin(x / 4) * 2) < 1.5 ? [120, 210, 230] : null)
portrait('Disco', [60, 20, 90], (x, y) => { const r = Math.hypot(x - 32, y - 34); return Math.abs(x - 32) < 1 && y < 18 ? [200, 200, 210] : r < 17 ? (x % 5 === 0 || y % 5 === 0 ? [70, 70, 90] : shade([[210, 220, 240], [255, 150, 220], [130, 210, 255], [255, 230, 130]][(Math.floor(x / 5) * 3 + Math.floor(y / 5) * 5) % 4], 1.25 - Math.hypot(x - 26, y - 28) * 0.03)) : Math.abs(Math.sin(Math.atan2(y - 34, x - 32) * 5)) < 0.14 ? [255, 220, 130] : null })
portrait('Lot', [60, 120, 60], (x, y) => y > 12 && y < 34 && Math.abs(x - 32) < (y - 12) * 1.1 + 1 ? [[232, 36, 60], [255, 150, 24], [255, 224, 40], [60, 196, 70], [36, 130, 236], [150, 56, 206]][Math.floor(Math.hypot(x - 32, y - 12) / 3.5) % 6] : y >= 34 && y < 54 && Math.abs(Math.abs(x - 32) - 21) < 1.6 ? [220, 224, 230] : y > 44 && y < 48 && Math.abs(x - 32) < 14 ? [140, 96, 56] : null)
portrait('Balloon', [90, 60, 160], (x, y) => oval(x, y, 25, 17, 3, 5) ? [255, 226, 240] : oval(x, y, 32, 25, 15, 18) ? shade([240, 60, 130], 1.3 - Math.hypot(x - 25, y - 17) * 0.02) : y > 42 && y < 46 && Math.abs(x - 32) < y - 41 ? [190, 30, 90] : y >= 46 && y < 60 && Math.abs(x - 32 - Math.sin(y / 3) * 2) < 1 ? [240, 240, 240] : null)
// José's ultimate: a cheese stick, half out of its wrapper.
portrait('Cheese', [60, 90, 150], (x, y) => {
  const along = (x - 32) * 0.6 - (y - 32) * 0.8, off = (x - 32) * 0.8 + (y - 32) * 0.6
  if (Math.abs(off) > 8 || Math.abs(along) > 25) return null
  if (along < -2 + (Math.floor(off / 3) % 2) * 3) return Math.abs(off) < 2 ? [240, 240, 250] : [200, 50, 50]
  return shade([252, 236, 190], 1.05 - Math.abs(off + 2) * 0.035 - (Math.round(off) % 4 === 0 ? 0.12 : 0))
})

function build({ str, int, real, unreal, label, button, HERO_TIERS, kits }) {
  return Object.fromEntries(LEGENDS.map((h) => [`${h.id}:${h.base}`, [
    ...label('Hire', h.name, h.key, `${h.tip} ${kits[h.id].tip} Stronger than a normal hero. Deals ${LEGEND_DAMAGE.each * 100}% more damage per level, up to ${LEGEND_DAMAGE.most * 100}%. After level ${LEGEND_LATE.after}, gains ${LEGEND_LATE[mainOf(h)]} more ${{ STR: 'strength', AGI: 'agility', INT: 'intelligence' }[mainOf(h)]} per level. Counts as one of your three.`), ...button(h.x, h.y), int('ugol', LEGEND_GOLD), int('ulum', 0), int('usma', 4), int('usrg', 10), int('usst', 0), unreal('udef', h.armor), ...HERO_TIERS, ...(h.primary ? [str('upra', h.primary)] : []), str('upro', h.proper), int('upru', 1), str('uhab', kits[h.id].ids),
    str('umdl', `${FOLDER}eg-${h.file}.mdx`), str('uico', `ReplaceableTextures\\CommandButtons\\BTNEg${h.file[0].toUpperCase()}${h.file.slice(1)}.blp`), real('usca', h.scale), str('usnd', h.sound), int('umvs', h.speed), int('ua1r', h.range),
    ...Object.entries(h.weapon || {}).map(([f, v]) => (typeof v === 'string' ? str(f, v) : unreal(f, v))),
    ...Object.entries(h.stats).map(([f, v]) => (f.endsWith('p') ? unreal(f, v) : int(f, v))),
  ].filter((m, i, all) => all.findLastIndex((o) => o.id === m.id) === i)]))
}
module.exports = { POD: pod, LEGENDS, LEGEND_GOLD, LEGEND_DAMAGE, LEGEND_LATE, mainOf, files, TEXTURES, FOLDER, CLIPS, build }
