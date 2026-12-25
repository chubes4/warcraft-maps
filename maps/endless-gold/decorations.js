// Things that only look nice: nobody can click, hit or bump into them. The script puts them on the map as effects.
// kush: the Kush Palace in the ring around the middle of the map, a building that sells heroes: a giant burning bud (Chubes, Matt).
// bear: the dancing bear that Jerry summons (Chubes). The game tints each one in a color of its own.
// bears: six dancing bears marching around the palace (Matt).
// stealie: a giant skull with a lightning bolt behind the palace (Chubes).
// shroom: a giant red mushroom in the ring around the arena, with small ones around its foot (Chubes).
// pillar: the fires around the arena, with banners in the color of who holds the fountain (Matt).
// mark: a few flat stones at each checkpoint of the roads, on fire (Chubes).
// Look at them with: node scripts/preview-decorations.js <folder>
const { Model } = require('../../scripts/models/kit')
const { surfaces, texture, noise, rough, hash, mix, shade } = require('../../scripts/models/textures')
const { plain, halo } = surfaces
const { KING, CENTER_TILE } = require('./layout')
const FOLDER = 'war3mapImported\\'

const files = {}, TEXTURES = {}
const add = (name, t) => { const path = `${FOLDER}eg-${name}.blp`; TEXTURES[path] = t; files[path] = t.blp; return path }
const at = (m, [x, y, z], angle, make) => { const c = Math.cos(angle), s = Math.sin(angle); return m.place(([a, b, d]) => [x + a * c - b * s, y + a * s + b * c, z + d], make) }

// Green with a dusting of frost.
const bud = (color, seed) => texture(64, (x, y) => {
  const c = shade(color, 0.6 + rough(x, y, 64, seed) * 0.8)
  return hash(x, y, seed) > 0.9 ? mix(c, [240, 255, 235], 0.75) : mix(c, [205, 235, 190], (noise(x, y, 64, 6, seed + 3) - 0.6) * 1.2)
})
const kush = new Model('EgKush')
const looks = {
  green: bud([92, 158, 52], 3), lime: bud([150, 200, 74], 5), purple: bud([124, 74, 158], 7),
  leaf: texture(64, (x, y) => mix(shade([58, 134, 44], 0.7 + rough(x, y, 64, 9) * 0.6), [150, 205, 100], Math.abs(y - 32) < 3 ? 0.8 : (y + Math.abs(x - 32)) % 16 < 2 ? 0.3 : 0)),
  hair: plain([240, 128, 30], [255, 180, 70], 0.4, 11),
}
for (const [name, t] of Object.entries(looks)) kush.material(name, { texture: add('kush-' + name, t), twoSided: name === 'leaf', tile: 40 })
kush.material('frost', { texture: add('kush-frost', plain([225, 245, 225], [255, 255, 255], 0.5, 13)), unlit: true })
kush.material('glow', { texture: add('kush-glow', halo([70, 220, 60])), filter: 'glow', twoSided: true, pulse: [0.35, 0.8] })

// One saw-toothed leaflet from a point outward, bending down toward the tip.
function leaflet(m, start, angle, length, rise, droop) {
  const N = 9, c = Math.cos(angle), s = Math.sin(angle)
  const spine = (t) => [start[0] + c * length * t, start[1] + s * length * t, start[2] + rise * t - droop * t * t]
  const side = (t, w) => { const p = spine(t); return [p[0] - s * w, p[1] + c * w, p[2] + Math.abs(w) * 0.25] }
  const width = (t) => length * 0.15 * Math.sin(Math.PI * t ** 0.75)
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N, under = [spine(a)[0], spine(a)[1], spine(a)[2] - 50]
    for (const k of [-1, 1]) {
      const tooth = side(Math.min(1, b + 0.03), k * width(a + 0.6 / N) * 1.25), notch = side(b, k * width(b) * 0.75), back = side(a, k * width(a) * 0.75)
      m.face('leaf', [spine(a), back, tooth], under, [[a * 4, 0.5], [a * 4, 0.9], [b * 4, 1]])
      m.face('leaf', [spine(a), tooth, notch], under, [[a * 4, 0.5], [b * 4, 1], [b * 4, 0.9]])
      m.face('leaf', [spine(a), notch, spine(b)], under, [[a * 4, 0.5], [b * 4, 0.9], [b * 4, 0.5]])
    }
  }
}

const HIGH = 330, FAT = 92, GOLDEN = Math.PI * (3 - Math.sqrt(5))
const girth = (t) => FAT * Math.sin(Math.PI * (0.13 + 0.87 * t)) ** 0.75 * (1 - 0.35 * t) // plump below, narrow on top
const surface = (t, a, more = 0) => [Math.cos(a) * (girth(t) + more), Math.sin(a) * (girth(t) + more), t * HIGH]
// The palace that the bud grows out of. The door is on the x side, which faces south in the game.
const LIFT = 105, FACING = 270
kush.material('stone', { texture: add('palace-stone', texture(64, (x, y) => shade([196, 186, 168], (y % 16 < 1.5 || (x + (y >> 4) % 2 * 16) % 32 < 1.5 ? 0.55 : 0.85) + rough(x, y, 64, 31) * 0.3))) })
kush.material('gold', { texture: add('palace-gold', plain([226, 178, 58], [255, 232, 140], 0.45, 33)) }).material('door', { texture: add('palace-door', plain([70, 34, 92], [120, 66, 150], 0.4, 35)) })
kush.material('lamp', { texture: add('palace-lamp', plain([255, 214, 110], [255, 246, 190], 0.4, 37)), unlit: true })
kush.tube('stone', [[[0, 0, 0], 158], [[0, 0, 12], 158]], 16).tube('stone', [[[0, 0, 12], 144], [[0, 0, 24], 144]], 16).tube('stone', [[[0, 0, 24], 112], [[0, 0, 92], 104]], 16)
kush.tube('gold', [[[0, 0, 92], 118], [[0, 0, 101], 118]], 16).tube('gold', [[[0, 0, 24], 117], [[0, 0, 30], 117]], 16)
for (let i = 0; i < 12; i++) { // columns, with a gap for the door
  const a = ((i + 0.5) / 12) * 2 * Math.PI, x = Math.cos(a) * 130, y = Math.sin(a) * 130
  kush.tube('stone', [[[x, y, 24], 9], [[x, y, 88], 8]], 8).tube('gold', [[[x, y, 84], 12], [[x, y, 92], 13]], 8)
  kush.solid('gold', Array.from({ length: 8 }, (_, n) => [x + Math.cos(n * Math.PI / 4) * 14, y + Math.sin(n * Math.PI / 4) * 14, 92]), [[x, y, 128]])
}
kush.box('gold', [100, -32, 24], [118, 32, 88]).box('door', [104, -25, 24], [121, 25, 80]).box('gold', [104, -1.5, 24], [122.5, 1.5, 80])
for (const k of [-1, 1]) kush.ball('gold', [123, k * 7, 50], [3, 3, 3], 6, 4).ball('lamp', [140, k * 46, 62], [8, 8, 10], 8, 6)
for (let i = 0; i < 3; i++) kush.box('stone', [140, -44 + i * 3, 0], [186 - i * 14, 44 - i * 3, 8 * (i + 1)])

const puff = add('kush-smoke', texture(64, (x, y) => shade([215, 225, 215], Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 31) ** 1.5 * (0.35 + rough(x, y, 64, 15) * 0.9))))
const WIND = [(Math.atan2(KING.center[1] - CENTER_TILE[1], KING.center[0] - CENTER_TILE[0]) * 180) / Math.PI - FACING, 14]
const TRAIL = { width: 50, speed: 150, life: 11, rate: 5, sizes: [40, 120, 260], color: [0.8, 0.88, 0.8], alphas: [110, 55, 0], wind: WIND, spread: 7 }
kush.place(([x, y, z]) => [x, y, z + LIFT], () => {
kush.joint([0, 0, 0], { loop: 16000, turns: [0, 90, 180, 270, 360].map((d) => [(d / 360) * 16000, [0, 0, 1], d]), moves: [[0, [0, 0, 0]], [4000, [0, 0, 14]], [8000, [0, 0, 0]], [12000, [0, 0, 14]], [16000, [0, 0, 0]]] }, () => {
  kush.tube('leaf', [[[0, 0, -70], 13], [[4, 0, -20], 11], [[0, 0, 20], 16]], 7)
  kush.ball('green', [0, 0, HIGH * 0.44], [FAT * 0.8, FAT * 0.8, HIGH * 0.46], 10, 8)
  for (let i = 0; i < 190; i++) { // fat pointed calyxes, wound around like on a pine cone
    const t = (i + 0.5) / 190, a = i * GOLDEN, r = 19 - t * 7, out = 0.75 - t * 0.55
    const from = surface(t, a, -r * 0.9), long = 46 - t * 10, tip = [Math.cos(a) * long * out, Math.sin(a) * long * out]
    kush.crystal(hash(i, 1, 2) > 0.82 ? 'purple' : hash(i, 2, 2) > 0.55 ? 'lime' : 'green', [from[0], from[1], from[2] - 8], r, long, tip, 6)
  }
  for (let i = 0; i < 75; i++) { // orange hairs that curl
    const t = 0.04 + 0.92 * hash(i, 4, 6), a = i * GOLDEN + 0.9, turn = (hash(i, 5, 6) - 0.5) * 0.5
    kush.tube('hair', [[surface(t, a, 0), 2.6], [surface(t + 0.03, a + turn * 0.6, 22), 2.2], [surface(t + 0.075, a + turn * 1.6, 27), 0]], 4)
  }
  for (let i = 0; i < 80; i++) { const p = surface(0.03 + 0.93 * hash(i, 7, 8), i * GOLDEN + 0.4, 13 + hash(i, 8, 8) * 9); kush.crystal('frost', p, 2.6, 9, [0, 0], 4) }
  for (let i = 0; i < 12; i++) leaflet(kush, surface(0.12 + i * 0.055, i * GOLDEN, -12), i * GOLDEN, 85 - i * 3, 48, 22) // small leaves between the buds
  for (let i = 0; i < 5; i++) { // five whole fan leaves underneath, seven fingers each
    const a = (i / 5) * 2 * Math.PI, from = [Math.cos(a) * 62, Math.sin(a) * 62, 14]
    kush.tube('leaf', [[[0, 0, 4], 5], [from, 3.5]], 5)
    for (const [turn, length] of [[0, 150], [0.45, 128], [-0.45, 128], [0.95, 95], [-0.95, 95], [1.6, 52], [-1.6, 52]]) leaflet(kush, from, a + turn, length, 34, 46)
  }
})
kush.halo('glow', [0, 0, HIGH * 0.45], 250, 270)
// It is lit (Chubes): the top burns, and the smoke trails off toward the enemy fortress.
kush.material('ember', { texture: add('kush-ember', texture(64, (x, y) => { const h = rough(x, y, 64, 23); return h > 0.55 ? [255, 170 + h * 60, 60] : mix([60, 16, 8], [240, 80, 16], h * 1.7) })), unlit: true })
kush.material('fire', { texture: add('kush-fire', plain([176, 48, 4], [214, 84, 10], 0.5, 25)), filter: 'glow', twoSided: true }).material('core', { texture: add('kush-core', plain([150, 92, 14], [190, 130, 30], 0.5, 27)), filter: 'glow', twoSided: true })
kush.material('blaze', { texture: add('kush-blaze', halo([255, 120, 30])), filter: 'glow', twoSided: true, pulse: [0.55, 1] })
for (let i = 0; i < 34; i++) { const t = 0.8 + 0.2 * (i / 34), a = i * GOLDEN + 0.3, p = surface(t, a, -3); kush.crystal('ember', p, 13 - (t - 0.8) * 25, 30, [Math.cos(a) * 9, Math.sin(a) * 9], 6) } // the burning tip
for (let i = 0; i < 13; i++) { // flames, each flickering on its own
  const a = i * GOLDEN, r = i ? 14 + 26 * hash(i, 3, 9) : 0, p = [Math.cos(a) * r, Math.sin(a) * r, HIGH * 0.9 - r * 0.7], tall = 150 - r * 2 + hash(i, 5, 9) * 30, tick = 90 + Math.round(hash(i, 6, 9) * 60)
  const flick = Array.from({ length: 9 }, (_, n) => [n * tick, [0, 1, 0], n % 8 ? (hash(i, n, 10) - 0.5) * 34 : 0]), jump = Array.from({ length: 9 }, (_, n) => [n * tick, [0, 0, n % 8 ? hash(i, n, 12) * 26 - 13 : 0]])
  kush.joint(p, { loop: 8 * tick, turns: flick, moves: jump }, () => kush.crystal('fire', p, 19, tall, [Math.cos(a) * 8, Math.sin(a) * 8], 6).crystal('core', p, 10, tall * 0.6, [0, 0], 5))
}
kush.halo('blaze', [0, 0, HIGH + 45], 150, 170)
kush.smoke(add('kush-flame', halo([255, 255, 255])), [0, 0, HIGH - 5], { width: 55, speed: 130, life: 1.1, rate: 32, sizes: [42, 34, 8], colors: [[1, 0.85, 0.35], [1, 0.45, 0.08], [0.7, 0.1, 0.02]], alphas: [200, 230, 0], spread: 14 })
kush.smoke(puff, [0, 0, HIGH + 70], TRAIL)
})
files[`${FOLDER}eg-kush.mdx`] = kush.save({ click: [[-150, -150, 0], [150, 150, LIFT + HIGH]], reach: TRAIL.speed * TRAIL.life }) // or the smoke would vanish when the bud is off the screen

// The bears. Each is built looking along x and marches: knees up, arms swinging, body rocking.
const bears = new Model('EgBears'), RING = 420, TALL = 1.35, BEAT = 1000, COUNT = 6
const FUR = [['red', [224, 52, 60], 'gold'], ['orange', [244, 134, 36], 'sky'], ['gold', [246, 208, 50], 'red'], ['lime', [84, 190, 72], 'pink'], ['sky', [58, 132, 226], 'orange'], ['pink', [226, 96, 178], 'lime']]
for (const [name, color] of FUR) bears.material(name, { texture: add('bear-' + name, plain(color, shade(color, 1.15), 0.4, 17)) })
bears.material('snout', { texture: add('bear-snout', plain([246, 226, 184], [255, 240, 210], 0.4, 19)) }).material('dark', { texture: add('bear-dark', plain([24, 18, 22], [40, 32, 36], 0.4, 21)) })
const beats = [0, 1, 2], Y = [0, 1, 0]
const swing = (phase, back, forward) => [...beats.flatMap((n) => [[0, 0], [0.25, 0.5], [0.5, 1], [0.75, 0.5]].map(([f, v]) => [(n + f) * BEAT, phase ? 1 - v : v])), [3 * BEAT, phase ? 1 : 0]].map(([t, v]) => [t, Y, back + (forward - back) * v])
function bear(m, fur, ruff) {
  const rock = [...beats.flatMap((n) => [[n * BEAT, -7], [(n + 0.5) * BEAT, 7]]), [3 * BEAT, -7]].map(([t, a]) => [t, [1, 0, 0], a])
  const bounce = Array.from({ length: 13 }, (_, i) => [i * BEAT / 4, [0, 0, i % 2 ? 9 : 0]])
  m.joint([0, 0, 40], { turns: rock, moves: bounce }, () => {
    m.ball(fur, [0, 0, 66], [27, 29, 34], 12, 8)
    m.ball('snout', [9, 0, 63], [21, 21, 25], 12, 8) // the belly
    m.ball(fur, [-27, 0, 52], [8, 8, 8], 8, 5)
    for (const k of [-1, 1]) {
      const phase = k > 0 ? 1 : 0
      m.joint([0, k * 14, 46], { turns: swing(phase, 22, -72) }, () => m.tube(fur, [[[0, k * 14, 50], 14], [[3, k * 15, 28], 12.5], [[1, k * 15, 8], 11]], 9).ball(fur, [8, k * 15, 6], [18, 11, 8], 9, 5))
      m.joint([0, k * 25, 86], { turns: swing(1 - phase, 30, -75) }, () => m.tube(fur, [[[0, k * 24, 87], 10], [[4, k * 35, 68], 9.5], [[14, k * 37, 54], 8.5]], 8).ball(fur, [17, k * 37, 51], [10, 9, 9], 8, 5))
    }
    for (let i = 0; i < 11; i++) { // the jagged collar
      const a = (i / 11) * 2 * Math.PI, p = (r, z, d) => [Math.cos(a + d) * r, Math.sin(a + d) * r, z]
      m.solid(ruff, [p(15, 101, -0.29), p(15, 101, 0.29), p(17, 93, 0.29), p(17, 93, -0.29)], [p(39, 88, 0)])
    }
    m.joint([0, 0, 98], { turns: rock.map(([t, axis, a]) => [t, axis, a * 1.6]) }, () => {
      m.ball(fur, [3, 0, 119], [25, 26, 24], 12, 8).ball('snout', [25, 0, 112], [14, 13, 10], 10, 6).ball('dark', [38, 0, 116], [5, 6, 4], 8, 4)
      for (const k of [-1, 1]) m.ball(fur, [-1, k * 21, 139], [7, 10, 10], 8, 5).ball('snout', [4, k * 21, 139], [4.5, 6, 6], 8, 4).ball('dark', [24, k * 10, 125], [3.5, 3.5, 4.5], 7, 4)
    })
  })
}
bears.joint([0, 0, 0], { loop: 28000, turns: [0, 90, 180, 270, 360].map((d) => [(d / 360) * 28000, [0, 0, 1], d]) }, () => {
  for (let i = 0; i < COUNT; i++) {
    const a = (i / COUNT) * 2 * Math.PI
    at(bears, [Math.cos(a) * RING, Math.sin(a) * RING, 0], a + Math.PI / 2, () => bears.place((p) => p.map((v) => v * TALL), () => bear(bears, FUR[i][0], FUR[i][2])))
  }
})
files[`${FOLDER}eg-bears.mdx`] = bears.save()

// The stealie leans back, so that it looks straight at the game's camera. u and v run from -1 to 1, v up.
const DOME = [0, 0.34, 0.6], BOLT = [[0.2, 1], [0.04, 0.5], [0.28, 0.58], [0.08, 0.1], [0.3, 0.18], [0.08, -0.3], [0.26, -0.24], [-0.04, -1], [-0.02, -0.44], [-0.22, -0.36], [-0.08, 0], [-0.3, 0.08], [-0.16, 1]] // thirteen points
const within = (poly, x, y) => poly.reduce((odd, [ax, ay], i) => { const [bx, by] = poly[(i + 1) % poly.length]; return (ay > y) !== (by > y) && x < ax + ((y - ay) / (by - ay)) * (bx - ax) ? !odd : odd }, false)
const oval = (u, v, x, y, a, b) => Math.hypot((u - x) / a, (v - y) / b)
const teeth = (u, v) => Math.max(Math.abs(u) / 0.37, Math.abs(v + 0.8) / 0.19)
const inSkull = (u, v) => Math.hypot(u, v - DOME[1]) < 0.7 - Math.max(0, -v) * 0.1 || oval(u, v, 0, -0.42, 0.64, 0.33) < 1 || teeth(u, v) < 1
const face = texture(512, (px, py) => {
  const u = (px + 0.5) / 256 - 1, v = 1 - (py + 0.5) / 256, x = u / DOME[2], y = (v - DOME[1]) / DOME[2], r = Math.hypot(x, y), grit = 0.92 + rough(px, py, 512, 23) * 0.14
  const bone = shade([244, 240, 226], grit), ink = [16, 14, 20]
  if (r < 1) return within(BOLT, x, y) ? shade([255, 255, 250], grit) : within(BOLT.map(([a, b]) => [a * 1.2 + 0.008, b * 1.02]), x, y) ? ink : shade(x < 0 ? [214, 28, 40] : [30, 74, 190], grit)
  if (r < 1.05) return ink
  const eye = Math.min(oval(u, v, 0.28, -0.46, 0.2, 0.15), oval(u, v, -0.28, -0.46, 0.2, 0.15))
  if (eye < 1) return ink
  if (v < -0.5 && v > -0.68 && Math.abs(u) < 0.03 + (-0.5 - v) * 0.5 && Math.abs(u) > 0.012) return ink // the nose
  if (v < -0.74 && v > -0.96 && Math.abs(u) < 0.36 && (Math.abs(((u + 10.05) % 0.1) - 0.05) < 0.008 || Math.abs(v + 0.75) < 0.01)) return ink // between the teeth
  return eye < 1.12 ? shade(bone, 0.72) : bone
})
const stealie = new Model('EgStealie'), HALF = 300, LEAN = (34 * Math.PI) / 180
stealie.material('face', { texture: add('stealie', face), unlit: true }).material('edge', { texture: add('stealie-edge', plain([206, 200, 184], [150, 140, 126], 0.4, 25)) })
stealie.material('stone', { texture: add('stealie-stone', surfaces.blocks([112, 108, 118], [70, 84, 60], 0.4, 27)), tile: 128 }).material('halo', { texture: add('stealie-glow', halo([120, 90, 255])), filter: 'glow', twoSided: true, pulse: [0.3, 0.9] })
{
  const outline = Array.from({ length: 96 }, (_, i) => { // from the middle outward until the skull ends
    const a = (i / 96) * 2 * Math.PI
    let r = 1.3
    while (!inSkull(Math.cos(a) * r, Math.sin(a) * r)) r -= 0.004
    return [Math.cos(a) * r, Math.sin(a) * r]
  })
  const put = ([u, v], up) => [u * HALF, v * HALF * Math.cos(LEAN) - up * Math.sin(LEAN), 185 + v * HALF * Math.sin(LEAN) + up * Math.cos(LEAN)]
  const uv = ([u, v]) => [(u + 1) / 2, (1 - v) / 2]
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]
    stealie.face('face', [put([0, 0], 14), put(p, 14), put(q, 14)], put([0, 0], -14), [uv([0, 0]), uv(p), uv(q)])
    stealie.face('edge', [put([0, 0], -14), put(p, -14), put(q, -14)], put([0, 0], 14))
    stealie.face('edge', [put(p, 14), put(q, 14), put(q, -14), put(p, -14)], put([0, 0], 0))
  })
  stealie.box('stone', [-120, 60, 0], [120, 150, 225], [0.8, 0.8]).box('stone', [-190, -190, 0], [190, 190, 14], [0.94, 0.94])
  stealie.face('halo', [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => put([u * 1.55, v * 1.55 + 0.05], -18)), put([0, 0], -40), [[0, 1], [1, 1], [1, 0], [0, 0]])
}
files[`${FOLDER}eg-stealie.mdx`] = stealie.save()

// The giant shroom (Chubes): a red cap with raised white spots, pale gills that glow, a skirt around the stem and a few small ones.
const shroom = new Model('EgShroom')
shroom.material('cap', { texture: add('shroom-cap', texture(64, (x, y) => shade([206, 30, 34], 0.72 + rough(x, y, 64, 41) * 0.5))), tile: 90 })
shroom.material('spot', { texture: add('shroom-spot', plain([250, 244, 226], [226, 214, 188], 0.5, 43)) })
shroom.material('spot2', { texture: `${FOLDER}eg-shroom-spot.blp` })
shroom.material('stem', { texture: add('shroom-stem', texture(64, (x, y) => shade([238, 226, 196], 0.74 + rough(x * 4 % 64, y, 64, 45) * 0.4))), tile: 60 })
shroom.material('gill', { texture: add('shroom-gill', plain([255, 214, 160], [226, 160, 120], 0.5, 47)), unlit: true, twoSided: true })
shroom.material('glow', { texture: add('shroom-glow', halo([255, 90, 150])), filter: 'glow', twoSided: true, pulse: [0.25, 0.7] })
function mushroom(m, [x, y], high, wide, lean, sides, spots) {
  const top = [x + lean, y, high], dome = wide * 0.72
  const rim = (t) => [Math.cos(t * Math.PI / 2) * wide, Math.sin(t * Math.PI / 2) * dome] // radius and height, from the rim up
  m.tube('stem', [[[x, y, 0], wide * 0.36], [[x + lean * 0.1, y, high * 0.14], wide * 0.29], [[x + lean * 0.5, y, high * 0.55], wide * 0.2], [[top[0], y, high + 6], wide * 0.23]], sides)
  m.tube('stem', [[[x + lean * 0.62, y, high * 0.62], wide * 0.42], [[x + lean * 0.76, y, high * 0.76], wide * 0.2]], sides) // the skirt
  m.tube('cap', [[[top[0], y, high - wide * 0.1], wide * 0.94], ...[0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.92].map((t) => [[top[0], y, high + rim(t)[1]], rim(t)[0]]), [[top[0], y, high + dome], 0]], sides)
  for (let i = 0; i < sides * 2; i++) { // gills, hanging just below the cap
    const a = (i / (sides * 2)) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), p = (r, z) => [top[0] + c * r, y + s * r, z]
    m.face('gill', [p(wide * 0.22, high - wide * 0.1), p(wide * 0.9, high - wide * 0.1), p(wide * 0.22, high - wide * 0.27)], [p(0, high)[0] - s * 40, p(0, high)[1] + c * 40, high])
  }
  for (let i = 0; i < spots; i++) { // wound around like seeds, so they never line up
    const t = 0.14 + 0.82 * ((i + 0.5) / spots) ** 1.1, a = i * GOLDEN, [r, z] = rim(t), size = wide * (0.075 + hash(i, 3, 49) * 0.065)
    m.ball(i % 2 ? 'spot' : 'spot2', [top[0] + Math.cos(a) * r, y + Math.sin(a) * r, high + z], [size, size, size * 0.62], 8, 4)
  }
}
mushroom(shroom, [0, 0], 330, 235, 26, 24, 26)
for (const [x, y, high, wide, lean] of [[185, -70, 92, 62, 12], [-170, -105, 120, 74, -14], [70, -185, 58, 42, 6], [-60, -165, 40, 30, -4]]) mushroom(shroom, [x, y], high, wide, lean, 14, 7)
shroom.halo('glow', [26, 0, 290], 330, 190)
files[`${FOLDER}eg-shroom.mdx`] = shroom.save()

// One bear on its own, for Jerry. White fur, because the script tints it. It never stops dancing, also when it walks and fights.
const single = new Model('EgBear')
single.material('fur', { texture: add('bear-white', plain([236, 236, 236], [255, 255, 255], 0.4, 39)) }).material('snout', { texture: `${FOLDER}eg-bear-snout.blp` }).material('dark', { texture: `${FOLDER}eg-bear-dark.blp` }).material('team', { team: true })
single.clips = [{ name: 'Walk', range: [7000, 8000] }, { name: 'Attack', range: [8500, 9300], once: true }, { name: 'Dissipate', range: [11000, 12000], once: true, sunk: true }]
bear(single, 'fur', 'team')
for (const d of single.doors) for (const part of ['turns', 'moves']) {
  const step = d[part].filter(([t]) => t <= BEAT)
  d[part].push(...step.map(([t, ...rest]) => [7000 + t, ...rest]), ...step.map(([t, ...rest]) => [8500 + t * 0.8, ...rest]))
}
files[`${FOLDER}eg-bear.mdx`] = single.save()

// The mark of a checkpoint on the roads: a small ring of flat stones sunk in the ground, each with a small flame (Chubes).
const mark = new Model('EgMark').material('stone', { texture: add('mark-stone', plain([92, 88, 78], [128, 122, 108], 0.6, 31)), tile: 40 })
for (const part of ['fire', 'core']) mark.material(part, { texture: `${FOLDER}eg-kush-${part}.blp`, filter: 'glow', twoSided: true })
for (let i = 0; i < 7; i++) {
  const angle = (i / 7) * 2 * Math.PI + hash(i, 1, 5) * 0.3, size = 6 + hash(i, 2, 5) * 3
  const x = Math.cos(angle) * 34, y = Math.sin(angle) * 34
  mark.ball('stone', [x, y, 0.5], [size, size * 0.8, 3], 8, 5)
  const tick = 90 + Math.round(hash(i, 6, 9) * 60), flick = Array.from({ length: 9 }, (_, n) => [n * tick, [0, 1, 0], n % 8 ? (hash(i, n, 10) - 0.5) * 34 : 0])
  mark.joint([x, y, 2], { loop: 8 * tick, turns: flick }, () => mark.crystal('fire', [x, y, 2], size * 0.55, 20 + hash(i, 3, 9) * 9, [0, 0], 6).crystal('core', [x, y, 2], size * 0.3, 13, [0, 0], 5))
  mark.smoke(`${FOLDER}eg-kush-flame.blp`, [x, y, 3], { width: 5, speed: 26, life: 0.7, rate: 14, sizes: [7, 5.5, 1.5], colors: [[1, 0.85, 0.35], [1, 0.45, 0.08], [0.7, 0.1, 0.02]], alphas: [190, 210, 0], spread: 12 })
}
files[`${FOLDER}eg-mark.mdx`] = mark.save()

// The fires around the arena in the middle (Matt): a stone pillar with a burning bowl and two banners in the color of who holds the fountain.
const pillar = new Model('EgPillar').material('stone', { texture: `${FOLDER}eg-stealie-stone.blp`, tile: 96 }).material('gold', { texture: `${FOLDER}eg-palace-gold.blp` }).material('team', { team: true, twoSided: true })
for (const part of ['fire', 'core']) pillar.material(part, { texture: `${FOLDER}eg-kush-${part}.blp`, filter: 'glow', twoSided: true })
pillar.box('stone', [-46, -46, 0], [46, 46, 22], [0.9, 0.9]).box('stone', [-32, -32, 22], [32, 32, 210], [0.76, 0.76]).box('gold', [-36, -36, 200], [36, 36, 214])
pillar.tube('gold', [[[0, 0, 214], 16], [[0, 0, 226], 30], [[0, 0, 246], 44]], 10)
for (const k of [-1, 1]) {
  pillar.face('team', [[-20, k * 34, 196], [20, k * 34, 196], [18, k * 38, 90], [0, k * 39, 68], [-18, k * 38, 90]], [0, 0, 140])
  pillar.box('gold', [-25, k * 34 - 3, 194], [25, k * 34 + 3, 200])
}
for (let i = 0; i < 9; i++) {
  const a = i * GOLDEN, r = i ? 24 * hash(i, 3, 9) + 6 : 0, p = [Math.cos(a) * r, Math.sin(a) * r, 240], tick = 90 + Math.round(hash(i, 6, 9) * 60)
  const flick = Array.from({ length: 9 }, (_, n) => [n * tick, [0, 1, 0], n % 8 ? (hash(i, n, 10) - 0.5) * 34 : 0])
  pillar.joint(p, { loop: 8 * tick, turns: flick }, () => pillar.crystal('fire', p, 13, 78 - r, [0, 0], 6).crystal('core', p, 7, 46, [0, 0], 5))
}
files[`${FOLDER}eg-pillar.mdx`] = pillar.save()

module.exports = { files, TEXTURES, FOLDER }

// Stands in for the smoke in the preview, which has no particles.
module.exports.trail = () => {
  const m = new Model('EgTrail').material('puff', { texture: puff, filter: 'glow', twoSided: true }), [a, e] = WIND.map((d) => (d * Math.PI) / 180)
  for (let i = 1; i < 60; i++) {
    const t = i / 60, far = t * TRAIL.speed * TRAIL.life, off = (n) => (hash(i, n, 29) - 0.5) * far * 0.2, size = 50 + 280 * t
    if (hash(i, 9, 29) > t * 0.8) m.halo('puff', [Math.cos(a) * far * Math.cos(e) + off(1), Math.sin(a) * far * Math.cos(e) + off(2), LIFT + HIGH + 70 + far * Math.sin(e) + off(3)], size * 0.5)
  }
  return m.save()
}
