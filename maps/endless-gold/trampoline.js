// The trampoline of You Enjoy Myself (Chubes): a black mat, a blue rim and steel legs. One lies under Trey and every enemy that bounces.
// Built by scripts/models/kit.js. Look at it with: node scripts/preview-bar.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces } = require('../../scripts/models/textures')
const { plain } = surfaces
const FILE = 'war3mapImported\\eg-trampoline.mdx', files = {}, TEXTURES = {}
const LOOKS = { mat: plain([22, 22, 28], [44, 44, 54], 0.4, 501), pad: plain([40, 92, 214], [70, 130, 240], 0.4, 502), steel: plain([150, 154, 162], [196, 200, 206], 0.4, 503) }
const m = new Model('EgTrampoline')
for (const [look, t] of Object.entries(LOOKS)) {
  const path = `war3mapImported\\eg-trampoline-${look}.blp`
  files[path] = t.blp; TEXTURES[path] = t
  m.material(look, { texture: path, tile: 64 })
}
const around = (n, r, z) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 2 * Math.PI) * r, Math.sin(i / n * 2 * Math.PI) * r, z])
m.tube('mat', [[[0, 0, 17], 50], [[0, 0, 19], 50], [[0, 0, 19.5], 0]], 16)
m.tube('pad', around(16, 52, 19).map((p) => [p, 5]), 6)
for (const [x, y] of around(6, 50, 0).slice(0, 6)) m.tube('steel', [[[x * 1.08, y * 1.08, 0], 2.2], [[x, y, 18], 2.2]], 5)
files[FILE] = m.save({ click: [[-55, -55, 0], [55, 55, 24]] })
module.exports = { FILE, files, TEXTURES }
