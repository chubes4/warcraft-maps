// Usage: node scripts/preview-satyr.js <folder>. Draws the buildings of satyr-buildings.js.
const fs = require('fs'), path = require('path')
const { scene } = require('./models/preview')
const { files, TEXTURES, fileOf, NAMES } = require('../maps/endless-gold/satyr-buildings')
async function main() {
  fs.mkdirSync(process.argv[2], { recursive: true })
  const things = NAMES.map((n, i) => ({ model: files[fileOf(n)], textures: TEXTURES, at: i < 3 ? [(i - 1) * 520, 420] : [((i - 3) - 3) * 300, -60], yaw: 270, time: 700 }))
  const { image, backwards, faces } = await scene(things, { eye: [0, -1150, 1500], look: [0, 130, 90], width: 1700, height: 950, zoom: 1.5 })
  fs.writeFileSync(path.join(process.argv[2], 'satyr-buildings.png'), image)
  console.log(faces, 'faces,', backwards, 'backwards')
}
main()
