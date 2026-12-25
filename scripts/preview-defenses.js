// Usage: node scripts/preview-defenses.js <folder> [race letters]. Draws the walls, gates and towers of defense-skins.js.
const fs = require('fs'), path = require('path')
const { scene } = require('./models/preview')
const { OPEN } = require('./models/kit')
const { files, fileOf, TEXTURES, KIND_NAMES, RACES } = require('../maps/endless-gold/defense-skins')
async function main() {
  const [, , folder, letters = RACES.join('')] = process.argv
  fs.mkdirSync(folder, { recursive: true })
  for (const race of letters) {
    const put = (name, x, y, time) => ({ model: files[fileOf(race, name)], textures: TEXTURES, at: [x, y], time })
    const things = [1, 2, 3].flatMap((n) => {
      const y = 560 - n * 230
      return [put('wall' + n, -768, y), put('gate' + n, -512, y, 0), put('wall' + n, -256, y), put('gate' + n, 0, y, OPEN[1]), put('stub' + n, 160, y), ...KIND_NAMES.map((k, i) => put(k + n, 280 + i * 140, y))]
    })
    things.push(put('base', 280, 520), put('side3', -930, 100))
    const { image, backwards, faces } = await scene(things, { eye: [0, -1500, 1250], look: [0, 60, 40], width: 1600, height: 900, zoom: 1.75 })
    fs.writeFileSync(path.join(folder, `defenses-${race}.png`), image)
    console.log(race, faces, 'faces,', backwards, 'backwards')
  }
}
main()
