// Usage: node scripts/preview-gates.js <folder>. Draws every race's walls and gates at all three levels, with the gate
// closed and open, as objects.js has them now. Needs rsvg-convert for the captions.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process')
const { scene, game } = require('./models/preview')
const objects = require('../maps/endless-gold/objects')
const { files, TEXTURES } = require('../maps/endless-gold/walls')
const GATES = ['Doodads/Ruins/Terrain/RuinsGate/RuinsGate', 'Doodads/LordaeronSummer/Terrain/Gate/Gate', 'Doodads/Icecrown/Terrain/IceCrownGate/IceCrownGate']
const CLOSED = 0, OPEN = 2000 // the end of "Death Alternate", which is how the game opens a gate
const W = 760, H = 330

const field = (code, id) => Object.entries(objects.units.custom).find(([key]) => key.startsWith(code + ':'))[1].find((m) => m.id === id).value
async function wall(code, x, twoPosts) {
  const file = field(code, 'umdl'), model = objects.imports[file] || files[file] || await game(file.replace(/\.md[lx]$/i, '.mdx'))
  const thing = { model, textures: TEXTURES, at: [x, 0], scale: field(code, 'usca') }
  return twoPosts ? [thing, { ...thing, yaw: 90 }] : [thing] // the mirrored copy the script adds
}

async function sheet(title, letter, out) {
  const pictures = []
  for (const n of [1, 2, 3]) {
    for (const [col, time] of [CLOSED, OPEN].entries()) {
      const wallCode = `h${letter}H${n}`, posts = letter === 'W'
      const door = { model: await game(GATES[n - 1] + '.mdx'), time, at: [0, 0], scale: 0.4 }
      const things = [...await wall(wallCode, -256, posts), door, ...await wall(wallCode, 256, posts), ...await wall(`h${letter}S${n}`, 430, false)]
      const { image } = await scene(things, { eye: [120, -760, 500], look: [45, 0, 55], width: W, height: H, zoom: 1.75 })
      pictures.push(`<image x="${col * (W + 10) + 10}" y="${(n - 1) * (H + 10) + 90}" width="${W}" height="${H}" href="data:image/png;base64,${image.toString('base64')}"/>
        <text x="${col * (W + 10) + 24}" y="${(n - 1) * (H + 10) + 122}" font-size="24">Level ${n}, ${time ? 'open' : 'closed'}</text>`)
    }
  }
  const width = 2 * W + 30, height = 3 * (H + 10) + 90
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#181a20"/>
    <g fill="#fff" font-family="sans-serif" font-weight="bold"><text x="20" y="56" font-size="32">${title}</text>${pictures.join('')}</g></svg>`
  execFileSync('rsvg-convert', ['--unlimited', '-o', out], { input: svg, maxBuffer: 1e9 })
}
async function main() {
  const folder = process.argv[2]
  fs.mkdirSync(folder, { recursive: true })
  await sheet('Human, Orc, Night Elf, Undead, Naga, Murloc, Draenei, Pandaren', 'W', path.join(folder, 'walls-gates-shared.png'))
  await sheet('Blood Orc', 'B', path.join(folder, 'walls-gates-blood-orc.png'))
}
main()
