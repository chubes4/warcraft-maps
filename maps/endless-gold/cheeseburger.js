// Jimmy Buffett's cheeseburger (Chubes), as in the song: lettuce, tomato, melted cheese, onion and a kosher pickle.
// It falls from the sky and friends eat from it. Built by scripts/models/kit.js. Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, rough, shade } = require('../../scripts/models/textures')
const { plain } = surfaces
const FILE = 'war3mapImported\\eg-cheeseburger.mdx', files = {}, TEXTURES = {}
const LOOKS = {
  bun: plain([206, 132, 58], [236, 176, 96], 0.5, 701), crumb: plain([244, 220, 166], [255, 240, 204], 0.4, 702), seed: plain([252, 238, 198], [255, 250, 228], 0.4, 703),
  meat: texture(64, (x, y) => shade([112, 62, 36], 0.5 + rough(x, y, 64, 704) * 1.1)), cheese: plain([255, 178, 28], [255, 208, 80], 0.4, 705), leaf: plain([92, 176, 52], [150, 220, 92], 0.6, 706),
  tomato: plain([212, 44, 34], [242, 92, 66], 0.4, 707), onion: plain([240, 230, 240], [206, 160, 206], 0.4, 708), pickle: plain([96, 136, 44], [148, 180, 72], 0.5, 709),
}
const m = new Model('EgCheeseburger')
for (const [look, t] of Object.entries(LOOKS)) {
  const path = `war3mapImported\\eg-burger-${look}.blp`
  files[path] = t.blp; TEXTURES[path] = t
  m.material(look, { texture: path, tile: 64 })
}
const disc = (look, r, z0, z1, sides = 22) => m.tube(look, [[[0, 0, z0], r * 0.96], [[0, 0, (z0 + z1) / 2], r], [[0, 0, z1], r * 0.96]], sides)
m.tube('bun', [[[0, 0, 0], 58], [[0, 0, 7], 67], [[0, 0, 17], 66]], 22); disc('crumb', 64, 17, 19)
for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * Math.PI; m.ball('leaf', [Math.cos(a) * 62, Math.sin(a) * 62, 21 + (i % 2) * 3.5], [15, 15, 3], 8, 4) } // frilly lettuce
disc('leaf', 60, 19, 23); disc('meat', 68, 23, 38)
m.solid('cheese', [[-62, -62, 38], [62, -62, 38], [62, 62, 38], [-62, 62, 38]], [[-60, -60, 41], [60, -60, 41], [60, 60, 41], [-60, 60, 41]])
for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.tube('cheese', [[[a * 50, b * 50, 40], 11], [[a * 55, b * 55, 33], 8], [[a * 56, b * 56, 24], 3.5]], 8) // it melts over the corners
for (const [x, y] of [[26, 22], [-28, 20], [2, -30]]) m.tube('tomato', [[[x, y, 41], 34], [[x, y, 47], 34]], 18)
for (const [x, y] of [[20, -18], [-22, -14], [0, 24]]) m.tube('onion', [[[x, y, 47], 36], [[x, y, 50], 36]], 18)
m.tube('crumb', [[[0, 0, 50], 62], [[0, 0, 53], 65]], 22).tube('bun', [[[0, 0, 53], 67], [[0, 0, 63], 68], [[0, 0, 76], 60], [[0, 0, 86], 44], [[0, 0, 92], 22], [[0, 0, 93.5], 0]], 22)
for (let i = 1; i < 34; i++) { // sesame
  const r = Math.sqrt(i / 34) * 56, a = i * 2.4, z = 93.5 - (r / 68) ** 2.6 * 28
  m.ball('seed', [Math.cos(a) * r, Math.sin(a) * r, z], [3.4, 2.4, 1.8], 6, 4)
}
m.tube('pickle', [[[-30, -88, 7], 0], [[-24, -88, 8], 6], [[0, -91, 9], 9], [[24, -88, 8], 6], [[30, -88, 7], 0]], 9)
files[FILE] = m.save({ click: [[-70, -96, 0], [70, 70, 94]] })
module.exports = { FILE, files, TEXTURES }
