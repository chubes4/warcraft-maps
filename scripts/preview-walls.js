// Usage: node scripts/preview-walls.js <file.png> [close]. Draws our own walls, all three levels, beside a Peon.
const fs = require('fs')
const { scene, game } = require('./models/preview')
const { files, fileOf, TEXTURES } = require('../maps/endless-gold/walls')
async function main() {
  const [, , out, close] = process.argv
  const put = (code, x, y) => ({ model: files[fileOf(code)], textures: TEXTURES, at: [x, y] })
  const things = close ? [put('WH3', 0, 0)] : [1, 2, 3].flatMap((n) => { const y = 420 - n * 230; return [put('WH' + n, -256, y), put('WH' + n, 0, y), put('WS' + n, 160, y), put('WV' + n, 320, y)] })
  things.push({ model: await game('units/orc/peon/peon.mdx'), at: [close ? -170 : -440, close ? -40 : -80] })
  const { image, backwards, faces } = await scene(things, close ? { eye: [60, -420, 260], look: [0, 0, 60], zoom: 1.7 } : { eye: [0, -1050, 1050], look: [-20, -40, 20], zoom: 1.75 })
  fs.writeFileSync(out, image)
  console.log(`${faces} faces, ${backwards} backwards`)
}
main()
