// The tie-dye cloud of Down With Disease (Chubes): the opposite of the green Disease Cloud. It hangs on Trey: puffs in six colors
// that drift outward, and a spiral that turns on the ground. Built by scripts/models/kit.js.
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, shade, mix, rough } = require('../../scripts/models/textures')
const FOLDER = 'war3mapImported\\', FILE = `${FOLDER}eg-tie-dye.mdx`, files = {}, TEXTURES = {}
const DYE = [[255, 50, 60], [255, 140, 30], [255, 225, 50], [50, 210, 90], [50, 120, 255], [190, 70, 240]]
const spiral = (x, y, size) => { // the color of a spot on a shirt that was twisted and dyed
  const dx = x - size / 2 + 0.5, dy = y - size / 2 + 0.5, r = Math.hypot(dx, dy) / (size / 2)
  const t = ((Math.atan2(dy, dx) / (2 * Math.PI) + 1) * 6 + r * 5 + rough(x, y, size, 611) * 1.2) % 6, i = Math.floor(t)
  return { r, color: mix(DYE[i], DYE[(i + 1) % 6], (t - i) * 3 - 2) }
}
const add = (name, t) => { const path = `${FOLDER}eg-${name}.blp`; files[path] = t.blp; TEXTURES[path] = t; return path }
const puff = add('tie-dye-puff', surfaces.halo([255, 255, 255]))
const m = new Model('EgTieDye')
m.material('spiral', { texture: add('tie-dye-spiral', texture(128, (x, y) => { const { r, color } = spiral(x, y, 128); return shade(color, Math.max(0, Math.min(1, (0.97 - r) * 3)) * 0.6) })), filter: 'glow', twoSided: true })
m.joint([0, 0, 8], { loop: 9000, turns: [0, 1, 2, 3].map((i) => [i * 3000, [0, 0, 1], i * 120]) }, () => {
  m.face('spiral', [[-150, -150, 8], [150, -150, 8], [150, 150, 8], [-150, 150, 8]], [0, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]])
})
DYE.forEach((color, i) => {
  const a = (i / 6) * 2 * Math.PI
  m.smoke(puff, [Math.cos(a) * 110, Math.sin(a) * 110, 30], { width: 70, speed: 85, life: 2.6, rate: 7, sizes: [45, 80, 105], color: color.map((v) => v / 255), alphas: [0, 130, 0], wind: [i * 60, 14], spread: 18 })
})
files[FILE] = m.save({ click: [[-20, -20, 0], [20, 20, 20]], reach: 420 })

// Its button: the same spiral, with a frame like the heroes' buttons, and a grey copy.
const button = (x, y) => (Math.min(x, y, 63 - x, 63 - y) < 3 ? shade([190, 160, 90], 1.2 - (x + y) / 160) : shade(spiral(x, y, 64).color, 1.05 - Math.hypot(x - 32, y - 32) / 90))
files['ReplaceableTextures\\CommandButtons\\BTNEgTieDye.blp'] = texture(64, button).blp
files['ReplaceableTextures\\CommandButtonsDisabled\\DISBTNEgTieDye.blp'] = texture(64, (x, y) => { const v = button(x, y).reduce((q, c) => q + c, 0) / 6; return [v, v, v] }).blp
module.exports = { FILE, files, TEXTURES }
