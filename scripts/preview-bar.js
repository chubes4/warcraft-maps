// Usage: node scripts/preview-bar.js <folder>. Draws the Roadside Tavern (dive-bar.js) Rosa's Cantina (rosas-cantina.js) the Spring Lounge (spring-lounge.js) and Furthur (furthur.js), each from the front and turned.
const fs = require('fs'), path = require('path')
const { scene } = require('./models/preview')
async function main() {
  fs.mkdirSync(process.argv[2], { recursive: true })
  for (const [name, apart] of [['dive-bar', 190], ['rosas-cantina', 235], ['spring-lounge', 200], ['pink-pony', 220], ['furthur', 190], ['shakedown', 130], ['trampoline', 60], ['cheeseburger', 90]]) {
    const { FILE, files, TEXTURES } = require('../maps/endless-gold/' + name)
    const one = (at, yaw) => ({ model: files[FILE], textures: TEXTURES, at, yaw, time: 300 })
    const { image, backwards, faces } = await scene([one([-apart, 0], 270), one([apart, 0], 235)], { eye: [0, -700 * apart / 190, 560 * apart / 190], look: [0, 0, 70], width: 1500, height: 800, zoom: 1.75 })
    fs.writeFileSync(path.join(process.argv[2], name + '.png'), image)
    console.log(name, faces, 'faces,', backwards, 'backwards,', files[FILE].length, 'bytes')
  }
}
main()
