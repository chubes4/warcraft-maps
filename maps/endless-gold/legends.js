// Rock legends, heroes that every race can buy in the Kush Palace in the middle of the map (Matt, Chubes). They cost gold,
// also as a first hero, and count toward the three heroes. Stronger than a normal hero, weaker than a titan (Matt).
// Jerry's Ghost: large, slow, takes a beating, high intelligence, low agility, summons dancing bears. Neil Peart: agility, melee.
// Models are ours. Look at them with: node scripts/preview-decorations.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, hash, mix, shade } = require('../../scripts/models/textures')
const { plain, halo, wood } = surfaces
const FOLDER = 'war3mapImported\\'
const files = {}, TEXTURES = {}
const add = (name, t) => { const path = `${FOLDER}eg-${name}.blp`; TEXTURES[path] = t; files[path] = t.blp; return path }

// Final numbers. A normal hero starts with 58 attributes and gains 6.6 per level, a titan has 95 and 11.
const LEGEND_GOLD = 1000
const LEGENDS = [
  { id: 'O0JG', base: 'Ofar', name: "Jerry's Ghost", proper: 'Jerry Garcia', key: 'J', x: 3, y: 0, file: 'jerry', scale: 1.35, sound: 'HeroArchMage', speed: 240, range: 600, armor: 4,
    stats: { ustr: 31, uagi: 11, uint: 30, ustp: 3.3, uagp: 0.9, uinp: 4.1, uhpm: 500 }, tip: 'Slow, tough caster with a guitar.' },
  { id: 'O0NP', base: 'Obla', name: 'The Professor', proper: 'Neil Peart', key: 'N', x: 3, y: 1, file: 'neil', scale: 1.15, sound: 'HeroBladeMaster', speed: 310, range: 100, armor: 2,
    stats: { ustr: 24, uagi: 31, uint: 17, ustp: 2.7, uagp: 3.5, uinp: 2.1, uhpm: 300 }, tip: 'Fast melee drummer.' },
]

const CLIPS = { walk: [7000, 8000], attack: [8500, 9300], spell: [9500, 10700] }
const start = (name, looks) => {
  const m = new Model(name)
  m.clips = [{ name: 'Walk', range: CLIPS.walk }, { name: 'Attack', range: CLIPS.attack, once: true }, { name: 'Spell', range: CLIPS.spell, once: true }, { name: 'Dissipate', range: [11000, 12000], once: true, sunk: true }]
  for (const [part, t] of Object.entries(looks)) m.material(part, { texture: add(`${name.toLowerCase()}-${part}`, t) })
  return m.material('team', { team: true, twoSided: true })
}
// A back and forth movement: count swings between two angles in every animation. big makes attacks and spells wider.
const beat = (axis, low, high, { stand = 3, walk = 2, big = 1, flip = false } = {}) => [[0, 3000, stand, 1], [...CLIPS.walk, walk, 1], [...CLIPS.attack, 2, big], [...CLIPS.spell, 4, big]].flatMap(([from, to, count, size]) =>
  Array.from({ length: count * 2 + 1 }, (_, i) => [Math.round(from + ((to - from) * i) / count / 2), axis, (i % 2 === (flip ? 1 : 0) ? low : high) * size]))
const Y = [0, 1, 0], X = [1, 0, 0], Z = [0, 0, 1]
const hover = (h) => [[0, 0], [1500, h], [3000, 0], [7000, 0], [7500, h], [8000, 0], [8500, 0], [8900, h], [9300, 0], [9500, 0], [10100, h * 2.5], [10700, 0]].map(([t, z]) => [t, [0, 0, z]])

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
  // The guitar, neck to his left.
  const slab = (material, y, z, a, c, x0, x1) => { const ring = (x) => Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * 2 * Math.PI; return [x, y + Math.cos(t) * a, z + Math.sin(t) * c] }); jerry.solid(material, ring(x0), ring(x1)) }
  for (const [y, z, a, c] of [[-13, 56, 16, 15], [6, 61, 12, 12]]) { slab('brass', y, z, a + 1.2, c + 1.2, 25, 28); slab('wood', y, z, a, c, 24, 30) }
  slab('brass', -14, 56, 5, 4, 29, 31); jerry.box('dark', [29, -6, 55], [31.5, -3, 64]).box('dark', [29, 1, 57], [31.5, 4, 66])
  jerry.tube('dark', [[[29, 6, 61], 3], [[27, 56, 77], 2.4]], 6).tube('wood', [[[27, 55, 76.5], 4.5], [[26, 68, 81], 3.5]], 6)
  for (const o of [-1.4, 0, 1.4]) jerry.tube('brass', [[[32, -15, 55 + o], 0.4], [[30.5, 58, 78.5 + o * 0.6], 0.4]], 3)
  jerry.tube('team', [[[22, -20, 66], 2.6], [[16, -6, 86], 2.6], [[0, 14, 98], 2.6], [[-18, 20, 86], 2.6]], 5) // the strap
  jerry.joint([0, 29, 88], { turns: beat(Z, -4, 5, { stand: 3 }) }, () => jerry.tube('shirt', [[[0, 27, 89], 10], [[7, 38, 76], 9]], 8).tube('skin', [[[7, 38, 76], 6.5], [[25, 44, 73], 5]], 8).ball('skin', [28, 45, 73], [5, 5, 5], 8, 5))
  jerry.joint([0, -29, 88], { turns: beat(Y, -9, 9, { stand: 6, walk: 3, big: 3 }) }, () => jerry.tube('shirt', [[[0, -27, 89], 10], [[4, -38, 72], 9]], 8).tube('skin', [[[4, -38, 72], 6.5], [[29, -20, 60], 5]], 8).ball('skin', [32, -17, 59], [5, 5, 5], 8, 5))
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
    neil.tube('shirt', [[[0, k * 21, 82], 8], [[4, k * 30, 68], 7]], 8).tube('skin', [[[4, k * 30, 68], 5.5], [[20, k * 24, 70], 4.5]], 8).ball('skin', [22, k * 23, 70], [4.5, 4.5, 4.5], 8, 5)
    neil.tube('stick', [[[15, k * 26, 70], 1.6], [[48, k * 12, 78], 1.3]], 5).ball('stick', [49, k * 11.6, 78.3], [2.6, 2.2, 2.2], 6, 4)
  })
})
files[`${FOLDER}eg-neil.mdx`] = neil.save({ click: [[-30, -45, 0], [40, 45, 120]] })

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

function build({ str, int, real, unreal, label, button, HERO_TIERS, kits }) {
  return Object.fromEntries(LEGENDS.map((h) => [`${h.id}:${h.base}`, [
    ...label('Hire', h.name, h.key, `${h.tip} ${kits[h.id].tip} Stronger than a normal hero. Counts as one of your three.`), ...button(h.x, h.y), int('ugol', LEGEND_GOLD), int('ulum', 0), int('usma', 4), int('usrg', 10), int('usst', 0), unreal('udef', h.armor), ...HERO_TIERS, str('upro', h.proper), int('upru', 1), str('uhab', kits[h.id].ids),
    str('umdl', `${FOLDER}eg-${h.file}.mdx`), str('uico', `ReplaceableTextures\\CommandButtons\\BTNEg${h.file[0].toUpperCase()}${h.file.slice(1)}.blp`), real('usca', h.scale), str('usnd', h.sound), int('umvs', h.speed), int('ua1r', h.range),
    ...Object.entries(h.stats).map(([f, v]) => (f.endsWith('p') ? unreal(f, v) : int(f, v))),
  ].filter((m, i, all) => all.findLastIndex((o) => o.id === m.id) === i)]))
}
module.exports = { LEGENDS, LEGEND_GOLD, files, TEXTURES, FOLDER, CLIPS, build }
