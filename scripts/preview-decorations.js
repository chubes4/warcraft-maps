// Usage: node scripts/preview-decorations.js <folder>. Draws what is in decorations.js. Smoke is not drawn.
const fs = require('fs'), path = require('path')
const { scene } = require('./models/preview')
const { files, TEXTURES, FOLDER } = require('../maps/endless-gold/decorations')
async function main() {
  const folder = process.argv[2]
  fs.mkdirSync(folder, { recursive: true })
  for (const [name, high, far, times, models] of [['kush', 160, 1, [0], ['kush']], ['bears', 60, 1.55, [0, 250, 500], ['stealie', 'bears']]]) {
    for (const time of times) {
      const things = models.map((m) => ({ model: files[`${FOLDER}eg-${m}.mdx`], textures: TEXTURES, at: [0, 0], yaw: 0, time }))
      const { image, backwards, faces } = await scene(things, { eye: [0, -520 * far, high + 770 * far], look: [0, 0, high], width: 1100, height: 850, zoom: 1.7 })
      fs.writeFileSync(path.join(folder, `${name}-${time}.png`), image)
      console.log(name, time, faces, 'faces,', backwards, 'backwards')
    }
  }
}
main()
