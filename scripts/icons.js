// Usage: node scripts/icons.js [picture.png]. Draws the build menu icons of walls, gates and base towers from their own
// models into maps/endless-gold/icons, so an icon shows what gets built and which way it runs. Run it after changing
// defense-skins.js. With a file name it also saves a sheet of all icons.
const fs = require('fs'), path = require('path')
const { scene, png } = require('./models/preview')
const { texture } = require('./models/textures')
const { OPEN } = require('./models/kit')
const { files, fileOf, TEXTURES, RACES } = require('../maps/endless-gold/defense-skins')
const SIZE = 64, OUT = path.join(__dirname, '../maps/endless-gold/icons')
// Shape letter of the building: model, angle and how far away the camera is. The camera looks north, as in the game.
const SHAPES = { H: ['wall', 270, 560], V: ['side', 270, 560], S: ['stub', 270, 420], G: ['gate', 270, 560], T: ['gate', 0, 560] }

// Gates are drawn open, which tells them from walls.
async function icon(name, yaw, far, race) {
  const eye = [0, -far * 0.62, far * 0.88], look = [0, 0, far > 500 ? 30 : 58]
  const { rgb } = await scene([{ model: files[fileOf(race, name)], textures: TEXTURES, at: [0, 0], yaw, time: name.startsWith('gate') ? OPEN[1] : 0 }],
    { eye, look, width: SIZE, height: SIZE, zoom: 3.1, ground: [34, 42, 58], grid: false, team: [200, 30, 30] })
  // The raised edge of the game's own buttons.
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const edge = Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y), lit = Math.min(x, y) < Math.min(SIZE - 1 - x, SIZE - 1 - y)
    if (edge > 3) continue
    const c = edge === 0 ? [12, 12, 14] : lit ? [176, 172, 160] : [74, 72, 70]
    for (let k = 0; k < 3; k++) rgb[(y * SIZE + x) * 3 + k] = edge === 3 ? rgb[(y * SIZE + x) * 3 + k] * 0.5 : c[k]
  }
  return rgb
}

async function main() {
  const sheet = process.argv[2], rows = []
  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })
  for (const race of RACES) {
    const jobs = ['base', ...[1, 2, 3].flatMap((n) => Object.keys(SHAPES).map((s) => s + n))]
    const row = []
    for (const id of jobs) {
      const shape = SHAPES[id[0]]
      const rgb = await (id === 'base' ? icon('base', 270, 500, race) : icon(shape[0] + id[1], shape[1], shape[2], race))
      fs.writeFileSync(path.join(OUT, `BTNEg${race}${id}.blp`), texture(SIZE, (x, y) => [...rgb.subarray((y * SIZE + x) * 3, (y * SIZE + x) * 3 + 3)]).blp)
      row.push(rgb)
    }
    rows.push(row)
  }
  if (!sheet) return
  const W = rows[0].length * SIZE, all = Buffer.alloc(W * rows.length * SIZE * 3)
  rows.forEach((row, r) => row.forEach((rgb, c) => { for (let y = 0; y < SIZE; y++) rgb.copy(all, ((r * SIZE + y) * W + c * SIZE) * 3, y * SIZE * 3, (y + 1) * SIZE * 3) }))
  fs.writeFileSync(sheet, png(W, rows.length * SIZE, all))
}
main()
