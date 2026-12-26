// Draws every custom hero for the bottom of the loading screen (Matt) into maps/endless-gold/loading-heroes.blp: the Grateful
// Dead on risers in the middle, Rush on their own riser in front of them between the other regulars of Rosa's Cantina, the heroes of the custom
// races in groups on both sides. Run it after adding or changing a hero. A new race takes its place by itself.
// Usage: node scripts/hero-shot.js. Needs the internet the first time, for the game's models.
const fs = require('fs'), path = require('path')
const { scene, game, bounds, standing } = require('./models/preview'), blp = require('./blp')
const dir = path.join(__dirname, '../maps/endless-gold')
const legends = require(dir + '/legends'), { RACES } = require(dir + '/races')
// Places are in pixels of a 1728 x 1080 screen. The picture is 2048 x 1024, and the game stretches it over the screen.
const { WIDTH, HEIGHT, TOP, COLORS } = require('./loading-layout').HEROES
const SX = 2048 / 1728, SY = 1024 / 1080
const DEAD = [['keith', 'brent', 'vince', 'tc', 'donna'], ['billy', 'phil', 'jerry', 'bobby', 'pigpen', 'mickey']]
const RUSH = ['geddy', 'neil', 'alex'] // on their own riser in the middle (Matt)
const FRONT = [['abe', 'fella', 'jose', 'bond'], ['trey', 'jimmy', 'kesey', 'cassady', 'slim']] // left and right of Rush
// Salem and Rosie lie in front of everyone (Matt)
const canvas = new Float32Array(WIDTH * HEIGHT * 3)

// Light behind a group, and the step it stands on.
function light(x, y, rx, ry, color) {
  for (let j = 0; j < HEIGHT; j++) for (let i = 0; i < WIDTH; i++) {
    const d = Math.hypot((i / SX - x) / rx, (j / SY + TOP - y) / ry)
    if (d < 1) for (let k = 0; k < 3; k++) canvas[(j * WIDTH + i) * 3 + k] += color[k] * (1 - d) ** 1.5
  }
}
function step(x0, x1, y, deep, color) {
  for (let j = 0; j < HEIGHT; j++) for (let i = 0; i < WIDTH; i++) {
    const x = i / SX, v = (j / SY + TOP - y) / deep, side = Math.min(x - x0, x1 - x) / 60
    if (v < 0 || v > 1 || side < 0) continue
    const l = (v < 0.05 ? 2.2 : 1 - v) * Math.min(1, side), n = (j * WIDTH + i) * 3
    for (let k = 0; k < 3; k++) canvas[n + k] = canvas[n + k] * (1 - Math.min(1, side)) + color[k] * l
  }
}
// One hero with the feet at x, y. No higher than high and no wider than wide.
async function hero(model, { textures, tint, x, y, high, wide, yaw = 270 }) {
  const time = standing(model), box = bounds(model, time), low = Math.max(box[2], -20), tall = box[5] - low, middle = low + tall / 2
  const size = 640, zoom = 4, half = Math.max(tall, box[3] - box[0], box[4] - box[1]) * 0.62, far = half * zoom, tilt = 0.12
  const { rgb, solid } = await scene([{ model, textures, tint, at: [0, 0], yaw, time }], { eye: [0, -far * Math.cos(tilt), middle + far * Math.sin(tilt)], look: [0, 0, middle], width: size, height: size, zoom, back: [0, 0, 0], team: [190, 30, 30] })
  let [x0, x1, y0, y1] = [size, 0, size, 0]
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) if (solid[j * size + i] > 0.5) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j) }
  const s = Math.min(high / (y1 - y0), wide / (x1 - x0)), cx = (x0 + x1) / 2
  const N = 4
  for (let j = Math.floor((y - TOP - high * 1.3) * SY); j < Math.min(HEIGHT, (y - TOP + 12) * SY); j++) for (let i = Math.max(0, Math.floor((x - wide) * SX)); i < Math.min(WIDTH, (x + wide) * SX); i++) {
    if (j < 0) continue
    const sum = [0, 0, 0]; let cover = 0
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
      const u = Math.floor(cx + ((i + (a + 0.5) / N) / SX - x) / s), v = Math.floor(y1 + ((j + (b + 0.5) / N) / SY + TOP - y) / s)
      if (u < 0 || v < 0 || u >= size || v >= size) continue
      cover += solid[v * size + u]
      for (let k = 0; k < 3; k++) sum[k] += rgb[(v * size + u) * 3 + k]
    }
    const n = (j * WIDTH + i) * 3
    for (let k = 0; k < 3; k++) canvas[n + k] = canvas[n + k] * (1 - cover / N / N) + sum[k] / N / N * 1.3
  }
}
// A palette by cutting the colors in halves, then every pixel to its nearest, with the error passed on.
function reduce(count) {
  const rgb = Array.from({ length: WIDTH * HEIGHT }, (_, i) => [0, 1, 2].map((k) => Math.max(0, Math.min(255, canvas[i * 3 + k]))))
  const boxes = [rgb.filter((c) => c[0] + c[1] + c[2] > 12)]
  const spread = (list) => [0, 1, 2].map((k) => { let a = 255, b = 0; for (const c of list) { if (c[k] < a) a = c[k]; if (c[k] > b) b = c[k] } return b - a })
  while (boxes.length < count - 1) {
    const worth = boxes.map((b) => Math.max(...spread(b)) * Math.sqrt(b.length)), at = worth.indexOf(Math.max(...worth)), box = boxes[at], s = spread(box), k = s.indexOf(Math.max(...s))
    box.sort((a, b) => a[k] - b[k])
    boxes.splice(at, 1, box.slice(0, box.length >> 1), box.slice(box.length >> 1))
  }
  const palette = [[0, 0, 0], ...boxes.map((b) => [0, 1, 2].map((k) => Math.round(b.reduce((q, c) => q + c[k], 0) / b.length)))]
  const pixels = Buffer.alloc(WIDTH * HEIGHT)
  for (let j = 0; j < HEIGHT; j++) for (let i = 0; i < WIDTH; i++) {
    const c = rgb[j * WIDTH + i]
    if (c[0] + c[1] + c[2] < 3) continue
    let best = 0, least = 1e9
    palette.forEach((p, n) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < least) { least = d; best = n } })
    pixels[j * WIDTH + i] = best
    const pass = (dx, dy, part) => { const t = rgb[(j + dy) * WIDTH + i + dx]; if (i + dx >= 0 && i + dx < WIDTH && t) for (let k = 0; k < 3; k++) t[k] = Math.max(0, Math.min(255, t[k] + Math.max(-24, Math.min(24, c[k] - palette[best][k])) * part * 0.8)) }
    pass(1, 0, 7 / 16); pass(-1, 1, 3 / 16); pass(0, 1, 5 / 16); pass(1, 1, 1 / 16)
  }
  return { palette, pixels }
}
async function main() {
  const by = Object.fromEntries(legends.LEGENDS.map((h) => [h.file, h]))
  const missing = Object.keys(by).filter((f) => ![...DEAD.flat(), ...RUSH, ...FRONT.flat(), 'kittens'].includes(f))
  if (missing.length) throw new Error('not in the picture: ' + missing)
  const legend = (file, place) => hero(legends.files[`${legends.FOLDER}eg-${file}.mdx`] || legends.files[Object.keys(legends.files).find((f) => f.endsWith(`${file}.mdx`))], { textures: legends.TEXTURES, ...place })
  light(864, 660, 330, 260, [70, 30, 95]); light(300, 860, 330, 150, [20, 60, 75]); light(1428, 860, 330, 150, [80, 50, 20])
  const SIZES = { fella: 1.08, jose: 0.8 } // the rest are all as tall
  const LAYER = (f) => (f === 'jose' ? 1 : f === 'fella' ? -1 : 0) // José last, or a guitar hides his face. The Big Fella first, or his beer hides Abe's
  const row = async (files, x0, x1, y, high, wide = 2.1) => { const w = (x1 - x0) / files.length; for (const [i, f] of [...files.entries()].sort((a, b) => LAYER(a[1]) - LAYER(b[1]))) await legend(f, {
    x: x0 + w * (i + 0.5), y, high: high * (SIZES[f] || 1), wide: w * wide, yaw: 270 + (i - (files.length - 1) / 2) * -5 }) }
  step(615, 1113, 648, 150, [58, 40, 30]); await row(DEAD[0], 640, 1088, 655, 145)
  step(595, 1133, 798, 160, [58, 40, 30]); await row(DEAD[1], 612, 1116, 806, 148)
  step(0, 1728, 940, 60, [40, 38, 44])
  light(864, 870, 150, 110, [120, 24, 28]); step(752, 976, 934, 30, [110, 36, 36]); await row(RUSH, 760, 968, 940, 146)
  await row(FRONT[0], 548, 748, 952, 142, 2.7); await row(FRONT[1], 976, 1184, 952, 142, 2.7)
  await hero(legends.POD, { textures: legends.TEXTURES, x: 864, y: 977, high: 62, wide: 120 })
  // Every race is a group of three: one behind, two in front.
  const half = Math.ceil(RACES.length / 2)
  for (const [side, races] of [RACES.slice(0, half), RACES.slice(half)].entries()) {
    const w = 545 / races.length
    for (const [i, race] of races.entries()) {
      const middle = (side ? 1174 : 9) + w * (i + 0.5)
      for (const [n, dx, y] of [[2, 0, 918], [0, -0.25, 963], [1, 0.25, 963]]) {
        const h = race.heroes[n], bytes = await game(h.model.replace(/\\/g, '/') + '.mdx')
        if (!bytes) throw new Error('no model ' + h.model)
        await hero(bytes, { tint: h.tint, x: middle + dx * w, y, high: n === 2 ? 148 : 138, wide: w * 0.8, yaw: 270 + (side ? -14 : 14) })
      }
    }
  }
  const { palette, pixels } = reduce(COLORS)
  fs.writeFileSync(dir + '/loading-heroes.blp', blp(WIDTH, HEIGHT, palette, pixels))
}
main()
