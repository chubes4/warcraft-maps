// Usage: node scripts/preview-decorations.js <folder>. Draws what is in decorations.js. Smoke is not drawn.
const fs = require('fs'), path = require('path')
const { scene } = require('./models/preview')
const { files, TEXTURES, FOLDER, trail } = require('../maps/endless-gold/decorations')
async function main() {
  const folder = process.argv[2]
  fs.mkdirSync(folder, { recursive: true })
  for (const [name, high, far, times, models] of [['pillar', 130, 0.7, [0], ['pillar']], ['kush', 230, 1.25, [0], ['kush']], ['stealie', 200, 1.2, [0], ['stealie']], ['shroom', 220, 1.2, [0], ['shroom']]]) {
    for (const time of times) {
      const things = models.map((m) => ({ model: files[`${FOLDER}eg-${m}.mdx`], textures: TEXTURES, at: [0, 0], yaw: name === 'kush' ? 270 : 0, time }))
      const { image, backwards, faces } = await scene(things, { eye: [0, -520 * far, high + 770 * far], look: [0, 0, high], width: 1100, height: 850, zoom: 1.7 })
      fs.writeFileSync(path.join(folder, `${name}-${time}.png`), image)
      console.log(name, time, faces, 'faces,', backwards, 'backwards')
    }
  }
  // The bud from far off, to see where the smoke goes. North is up.
  const wide = await scene([{ model: files[`${FOLDER}eg-kush.mdx`], textures: TEXTURES, at: [0, 0], yaw: 270, time: 0 }, { model: trail(), textures: TEXTURES, at: [0, 0], yaw: 270, time: 0 }],
    { eye: [350, -1500, 1500], look: [350, 350, 250], width: 1200, height: 800, zoom: 1.5 })
  fs.writeFileSync(path.join(folder, 'kush-smoke.png'), wide.image)
  // The whole middle of the map.
  const all = await scene([['kush', [0, 0], 270], ['bears', [0, 0], 0], ['stealie', [0, 832], 0], ['pillar', [-700, 0], 0], ['pillar', [700, 0], 0]].map(([m, at, yaw]) => ({ model: files[`${FOLDER}eg-${m}.mdx`], textures: TEXTURES, at, yaw, time: 250 })), { eye: [0, -1050, 1650], look: [0, 280, 100], width: 1200, height: 900, zoom: 1.4 })
  fs.writeFileSync(path.join(folder, 'middle.png'), all.image)
  const legends = require('../maps/endless-gold/legends')
  const things = legends.LEGENDS.flatMap((h, n) => [0].map((time, i) => ({ model: legends.files[`${FOLDER}eg-${h.file}.mdx`], textures: legends.TEXTURES, at: [(n % 7 - 3) * 170, Math.floor(n / 7) * -230 + 60], yaw: 270 + (i ? 35 : 0), time })))
  const { image, backwards } = await scene(things, { eye: [0, -760, 480], look: [0, -90, 60], width: 1300, height: 700, zoom: 1.4 })
  fs.writeFileSync(path.join(folder, 'legends.png'), image)
  console.log('legends', backwards, 'backwards')
  for (const h of legends.LEGENDS) { // each one up close: front, side, attack
    const model = legends.files[`${FOLDER}eg-${h.file}.mdx`]
    const poses = [[270, 0], [320, 0], [270, legends.CLIPS.attack[0] + 200]].map(([yaw, time], i) => ({ model, textures: legends.TEXTURES, at: [(i - 1) * 140, 0], yaw, time }))
    const close = await scene(poses, { eye: [0, -420, 150], look: [0, 0, 68], width: 1400, height: 700, zoom: 1.7 })
    fs.writeFileSync(path.join(folder, `${h.file}.png`), close.image)
  }
}
main()
