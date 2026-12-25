// Usage: node scripts/preview-bar.js <folder>. Draws the Roadside Tavern of dive-bar.js: from the front, and as the game shows it.
const fs = require('fs'), path = require('path')
const { scene } = require('./models/preview')
const { FILE, files, TEXTURES } = require('../maps/endless-gold/dive-bar')
async function main() {
  fs.mkdirSync(process.argv[2], { recursive: true })
  const one = (at, yaw) => ({ model: files[FILE], textures: TEXTURES, at, yaw, time: 700 })
  const { image, backwards, faces } = await scene([one([-190, 0], 270), one([190, 0], 235)], { eye: [0, -700, 560], look: [0, 0, 70], width: 1500, height: 800, zoom: 1.75 })
  fs.writeFileSync(path.join(process.argv[2], 'dive-bar.png'), image)
  console.log(faces, 'faces,', backwards, 'backwards,', files[FILE].length, 'bytes')
}
main()
