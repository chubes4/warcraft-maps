// What stands on top of each race's towers (Chubes: every race's towers must look different, not only their walls).
// Five for every race, in the order of KIND_NAMES in defense-skins.js: single shot, siege, splash, slowing, anti-air.
// They stand at the origin, look towards +x, where the camera is, and stay within about 60 of the middle.
// Materials are the ones of the race in defense-skins.js, plus ice and cold.
const TAU = 2 * Math.PI
const around = (m, count, make, start = 0) => {
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * TAU, c = Math.cos(a), s = Math.sin(a)
    m.place(([x, y, z]) => [x * c - y * s, x * s + y * c, z], () => make(i))
  }
  return m
}
const sides = (make) => { for (const s of [-1, 1]) make(s) }
// Everything in make() leans back around the y line through the origin, so that +x points up by this many degrees.
const aim = (m, z, degrees, make) => {
  const c = Math.cos(degrees * TAU / 360), s = Math.sin(degrees * TAU / 360)
  m.place(([x, y, h]) => [x * c - h * s, y, x * s + h * c + z], make)
}
// A ring that stands upright and faces the camera, or lies flat.
const ring = (m, material, [x, y, z], r, thick, flat = false, from = 0, to = 1, count = 14) =>
  m.tube(material, Array.from({ length: count + 1 }, (_, i) => { const a = (from + (to - from) * i / count) * TAU; return [flat ? [x + Math.cos(a) * r, y + Math.sin(a) * r, z] : [x, y + Math.cos(a) * r, z + Math.sin(a) * r], thick] }), 5)
// A flat shape seen from the front: points are [y, z].
const plate = (m, material, x, thick, points) => m.solid(material, points.map(([y, z]) => [x - thick, y, z]), points.map(([y, z]) => [x + thick, y, z]))
const skull = (m, bone, eyes, x, z, s) => {
  m.ball(bone, [x, 0, z], [15 * s, 16 * s, 16 * s], 8, 5).box(bone, [x + 2 * s, -9 * s, z - 24 * s], [x + 15 * s, 9 * s, z - 8 * s], [1, 1.1])
  sides((y) => m.ball(eyes, [x + 13 * s, y * 7 * s, z + s], [4.5 * s, 5 * s, 5 * s], 6, 4))
}

module.exports = {
  H: [
    (m) => { // a ballista
      m.box('door', [-10, -10, 0], [10, 10, 16], [0.7, 0.7]).solid('door', [[-34, -5, 16], [-34, 5, 16], [-34, 5, 26], [-34, -5, 26]], [[34, -5, 24], [34, 5, 24], [34, 5, 34], [34, -5, 34]])
      sides((s) => m.tube('metal', [[[26, 0, 30], 6], [[22, s * 24, 33], 5], [[4, s * 46, 33], 3], [[-2, s * 50, 33], 0]], 5).tube('door', [[[4, s * 46, 33], 1.2], [[-24, 0, 29], 1.2]], 3))
      m.tube('metal', [[[-26, 0, 30], 2.5], [[44, 0, 37], 2.5]], 4).tube('gold', [[[42, 0, 37], 7], [[62, 0, 39], 0]], 4)
    },
    (m) => { // a cannon with gold bands on a wheeled carriage
      sides((s) => {
        m.solid('door', [[-34, s * 17, 6], [24, s * 17, 6], [24, s * 24, 6], [-34, s * 24, 6]], [[-20, s * 17, 32], [12, s * 17, 32], [12, s * 24, 32], [-20, s * 24, 32]])
        m.tube('door', [[[6, s * 25, 17], 17], [[6, s * 31, 17], 17]], 10).tube('gold', [[[6, s * 31, 17], 5], [[6, s * 34, 17], 4]], 6)
      })
      aim(m, 32, 24, () => {
        m.ball('metal', [-34, 0, 0], [8, 8, 8]).tube('metal', [[[-30, 0, 0], 17], [[-10, 0, 0], 19], [[36, 0, 0], 13], [[42, 0, 0], 18], [[52, 0, 0], 17]], 10)
        for (const [x, r] of [[-22, 20.5], [4, 19], [24, 17]]) m.tube('gold', [[[x, 0, 0], r], [[x + 5, 0, 0], r]], 10)
        m.tube('fire', [[[51, 0, 0], 10], [[53.5, 0, 0], 9]], 8)
      })
    },
    (m, tier) => { // a slim spire that holds a ball of fire in golden arms
      m.box('stone', [-15, -15, 0], [15, 15, 34], [0.7, 0.7]).box('gold', [-14, -14, 34], [14, 14, 39])
      around(m, 4, () => m.tube('gold', [[[10, 0, 36], 4.5], [[30, 0, 48], 4], [[32, 0, 72], 3], [[20, 0, 92], 0]], 5))
      m.ball('fire', [0, 0, 64], [19, 19, 19], 9, 6).halo('glow', [0, 0, 64], 50 + tier * 5)
    },
    (m) => { // frost held under a small blue roof
      around(m, 4, () => m.tube('stone', [[[24, 24, 0], 6], [[24, 24, 60], 5]], 6))
      m.crystal('ice', [0, 0, 2], 15, 60, [0, 0], 6)
      around(m, 4, () => m.crystal('ice', [18, 0, 0], 6, 30, [8, 0]))
      m.box('gold', [-32, -32, 58], [32, 32, 63]).solid('roof', [[-35, -35, 63], [35, -35, 63], [35, 35, 63], [-35, 35, 63]], [[0, 0, 104]], [true, false]).halo('cold', [0, 0, 34], 48)
    },
    (m) => { // four flak barrels that point up
      m.tube('metal', [[[0, 0, 0], 24], [[0, 0, 8], 24], [[0, 0, 10], 13], [[0, 0, 24], 13]], 9)
      aim(m, 30, 62, () => {
        m.box('door', [-22, -24, -16], [12, 24, 16])
        for (const y of [-12, 12]) for (const z of [-9, 9]) m.tube('metal', [[[4, y, z], 8], [[54, y, z], 6], [[56, y, z], 9], [[66, y, z], 9]], 7).tube('gold', [[[24, y, z], 9], [[29, y, z], 9]], 7)
      })
    },
  ],
  O: [
    (m) => { // a rack that throws three spears, between crossed tusks
      sides((s) => m.tube('tusk', [[[-6, s * 12, 0], 8], [[4, s * 40, 16], 7], [[2, s * 48, 44], 4.5], [[-4, s * 34, 68], 0]], 6))
      m.box('log', [-12, -30, 8], [6, 30, 20])
      for (const [y, z] of [[-18, 26], [0, 34], [18, 26]]) m.tube('door', [[[-34, y * 0.7, z - 8], 2.8], [[44, y, z + 4], 2.8]], 5).tube('metal', [[[42, y, z + 4], 7], [[64, y * 1.1, z + 7], 0]], 4)
      m.solid('hide', [[-20, -26, 40], [-20, 26, 40], [2, 26, 52], [2, -26, 52]], [[-20, -26, 43], [-20, 26, 43], [2, 26, 55], [2, -26, 55]])
    },
    (m) => { // a catapult, arm back, with a boulder
      sides((s) => m.tube('log', [[[-32, s * 22, 6], 6], [[36, s * 22, 6], 6]], 6).tube('log', [[[-14, s * 22, 6], 5], [[4, s * 20, 52], 5]], 6).tube('log', [[[28, s * 22, 6], 5], [[4, s * 20, 52], 5]], 6))
      m.tube('rope', [[[4, -26, 50], 7], [[4, 26, 50], 7]], 7).tube('log', [[[24, 0, 26], 5.5], [[4, 0, 50], 5.5], [[-26, 0, 78], 4.5]], 6)
      m.tube('hide', [[[-26, 0, 76], 8], [[-31, 0, 82], 18]], 8).ball('metal', [-33, 0, 94], [17, 18, 16], 7, 5)
    },
    (m, tier) => { // a pot of fire that hangs between three tusks
      around(m, 3, () => m.tube('tusk', [[[44, 0, 0], 8], [[46, 0, 36], 7], [[30, 0, 74], 5], [[2, 0, 98], 2]], 6), Math.PI / 3)
      m.tube('metal', [[[0, 0, 14], 12], [[0, 0, 20], 24], [[0, 0, 36], 28], [[0, 0, 46], 23], [[0, 0, 50], 27]], 10).tube('rope', [[[0, 0, 98], 2.5], [[0, 0, 50], 2.5]], 4)
      m.tube('fire', [[[0, 0, 48], 21], [[4, 2, 66], 14], [[-2, 0, 90], 0]], 7).tube('fire', [[[10, -8, 48], 9], [[16, -12, 74], 0]], 5).halo('glow', [0, 0, 62], 44 + tier * 5)
    },
    (m) => { // a totem with a horned face, ropes and weights that tangle legs
      m.tube('log', [[[0, 0, 0], 17], [[0, 0, 66], 15]], 8).box('log', [2, -15, 30], [21, 15, 62], [0.8, 0.9]).box('tusk', [18, -10, 33], [23, 10, 38])
      sides((s) => {
        m.ball('ice', [20, s * 7, 51], [4, 4.5, 4], 6, 4).tube('tusk', [[[0, s * 13, 60], 7], [[2, s * 34, 66], 6], [[4, s * 46, 88], 0]], 6)
        m.tube('log', [[[0, 0, 24], 4], [[6, s * 46, 32], 4]], 5).tube('rope', [[[6, s * 44, 32], 2.5], [[8, s * 44, 12], 2.5]], 4).ball('metal', [8, s * 44, 6], [9, 9, 9], 6, 4)
      })
      for (const z of [8, 64]) m.tube('rope', [[[0, 0, z], 19], [[0, 0, z + 8], 19]], 9)
      m.crystal('ice', [0, 0, 66], 9, 36).halo('cold', [0, 0, 82], 34)
    },
    (m) => { // a bundle of long spears that stab at the sky
      m.tube('log', [[[0, 0, 0], 26], [[0, 0, 20], 22]], 8).tube('rope', [[[0, 0, 18], 25], [[0, 0, 28], 25]], 8)
      around(m, 7, (i) => m.tube('door', [[[12, 0, 14], 3.5], [[32, 0, 74 + (i % 2) * 12], 3]], 5).tube(i % 2 ? 'tusk' : 'metal', [[[31, 0, 70 + (i % 2) * 12], 8], [[40, 0, 104 + (i % 2) * 14], 0]], 4))
      m.tube('door', [[[0, 0, 20], 4], [[0, 0, 100], 4]], 5).tube('metal', [[[0, 0, 96], 10], [[0, 0, 134], 0]], 4)
    },
  ],
  E: [
    (m) => { // a living bow with an arrow of moonlight
      m.tube('bark', [[[-4, 0, 0], 13], [[-4, 0, 30], 9]], 7)
      m.tube('bark', [[[-16, -46, 70], 0], [[2, -38, 60], 4], [[18, -18, 42], 7], [[22, 0, 36], 9], [[18, 18, 42], 7], [[2, 38, 60], 4], [[-16, 46, 70], 0]], 6)
      sides((s) => m.tube('metal', [[[-10, s * 43, 67], 1.2], [[-26, 0, 34], 1.2]], 3).ball('leaf', [6, s * 34, 60], [10, 11, 8], 6, 4))
      m.tube('fire', [[[-28, 0, 34], 3], [[46, 0, 41], 3]], 5).crystal('fire', [48, 0, 32], 8, 22).halo('glow', [48, 0, 42], 24)
    },
    (m) => { // a wooden hand that throws a rock
      m.tube('bark', [[[0, 0, 0], 22], [[-8, 0, 24], 15], [[-12, 0, 44], 17], [[-8, 0, 54], 23]], 8)
      around(m, 5, () => m.tube('bark', [[[17, 0, 48], 7], [[34, 0, 62], 6], [[34, 0, 82], 4.5], [[22, 0, 96], 0]], 5))
      m.ball('door', [-2, 0, 72], [23, 24, 21], 7, 5).ball('leaf', [-2, 0, 88], [15, 15, 7], 7, 4).ball('bloom', [-22, 14, 30], [10, 10, 9], 6, 4)
    },
    (m, tier) => { // a burning crescent moon
      m.tube('bark', [[[0, 0, 0], 17], [[0, 0, 18], 10], [[0, 0, 26], 14]], 7)
      const moon = Array.from({ length: 11 }, (_, i) => { const a = (0.62 + 0.76 * i / 10) * TAU; return [[0, Math.cos(a) * 34, 64 + Math.sin(a) * 34], i % 10 ? 4 + 8 * Math.sin(Math.PI * i / 10) : 0] })
      m.tube('metal', moon, 6).ball('fire', [0, 0, 66], [15, 15, 15], 8, 6)
      around(m, 3, () => m.tube('fire', [[[8, 0, 70], 6], [[12, 3, 86], 4], [[4, 0, 104], 0]], 5)).halo('glow', [0, 0, 66], 48 + tier * 5)
    },
    (m) => { // a great flower full of cold sap
      m.tube('bark', [[[0, 0, 0], 12], [[0, 0, 24], 9]], 7)
      around(m, 6, () => m.solid('bloom', [[8, -9, 24], [8, 9, 24], [36, 15, 44], [36, -15, 44]], [[54, 0, 72]], [true, false]))
      around(m, 6, () => m.solid('leaf', [[8, -8, 18], [8, 8, 18], [36, 10, 20], [36, -10, 20]], [[58, 0, 8]], [true, false]), Math.PI / 6)
      m.ball('ice', [0, 0, 46], [17, 17, 19], 8, 5)
      around(m, 5, () => m.tube('ice', [[[6, 0, 56], 2.5], [[14, 0, 82], 2]], 4).ball('ice', [15, 0, 85], [5, 5, 5], 6, 4)).halo('cold', [0, 0, 56], 46)
    },
    (m) => { // an owl of moon steel with raised wings
      m.tube('bark', [[[0, 0, 0], 16], [[0, 0, 18], 10]], 7).ball('metal', [0, 0, 42], [16, 17, 26], 8, 6).ball('metal', [6, 0, 72], [15, 17, 14], 8, 5).tube('door', [[[19, 0, 70], 5], [[27, 0, 62], 0]], 4)
      sides((s) => {
        m.ball('fire', [18, s * 7, 76], [4, 6, 6], 7, 4).tube('metal', [[[4, s * 11, 80], 5], [[2, s * 16, 96], 0]], 4)
        for (const [i, [y, z]] of [[56, 118], [58, 96], [52, 74]].entries()) m.solid('metal', [[-6, s * 12, 62 - i * 12], [2, s * 12, 62 - i * 12], [2, s * 14, 44 - i * 9], [-6, s * 14, 44 - i * 9]], [[-6, s * y, z]], [true, false])
      })
    },
  ],
  U: [
    (m) => { // a ghost held by two hands of bone
      sides((s) => { for (const x of [-14, 4, 20]) m.tube('bone', [[[x * 0.5, s * 12, 0], 6], [[x, s * 36, 22], 5], [[x, s * 38, 52], 4], [[x, s * 18, 72], 0]], 5) })
      m.crystal('fire', [2, 0, 14], 13, 62, [0, 0], 6).halo('glow', [2, 0, 44], 44)
    },
    (m) => { // a catapult of ribs that throws a skull
      sides((s) => { m.tube('bone', [[[-32, s * 24, 4], 6], [[34, s * 24, 4], 6]], 6); for (const x of [-20, -2, 16]) m.tube('bone', [[[x, s * 24, 4], 5], [[x, s * 34, 26], 4.5], [[x, s * 18, 46], 0]], 5) })
      m.tube('bone', [[[26, 0, 10], 7], [[0, 0, 44], 6], [[-24, 0, 66], 6]], 6).tube('bone', [[[-24, 0, 64], 8], [[-28, 0, 72], 21]], 8)
      m.place(([x, y, z]) => [x - 26, y, z + 92], () => skull(m, 'bone', 'fire', 0, 0, 1.15)); m.halo('glow', [-14, 0, 92], 30)
    },
    (m, tier) => { // a huge skull that burns
      m.box('stone', [-24, -24, 0], [24, 24, 10], [0.9, 0.9])
      skull(m, 'bone', 'fire', 0, 46, 1.65)
      sides((s) => m.tube('bone', [[[0, s * 22, 54], 7], [[2, s * 42, 62], 5], [[4, s * 46, 84], 0]], 5))
      around(m, 4, (i) => m.tube('fire', [[[9, 0, 66], 9], [[12, 4, 84], 6], [[5, 0, 100 + (i % 2) * 12], 0]], 5)).halo('glow', [0, 0, 82], 44 + tier * 5)
    },
    (m) => { // a spider's obelisk of ice
      m.box('stone', [-14, -14, 0], [14, 14, 26], [0.8, 0.8]).crystal('ice', [0, 0, 18], 14, 88, [0, 0], 4)
      around(m, 6, () => m.tube('stone', [[[10, 0, 22], 6], [[34, 0, 52], 5], [[48, 0, 34], 4], [[56, 0, 2], 0]], 5), Math.PI / 6)
      m.ball('stone', [0, 0, 26], [21, 21, 12], 8, 4).halo('cold', [0, 0, 62], 44)
    },
    (m) => { // a gargoyle with spread wings
      m.box('stone', [-18, -18, 0], [18, 18, 14], [0.8, 0.8]).tube('metal', [[[0, 0, 12], 14], [[2, 0, 34], 13], [[6, 0, 56], 17], [[8, 0, 64], 9]], 8).ball('metal', [14, 0, 72], [13, 12, 12], 7, 5).box('bone', [22, -6, 62], [30, 6, 67])
      sides((s) => {
        m.ball('fire', [24, s * 5, 75], [3.5, 3.5, 3.5], 6, 4).tube('bone', [[[10, s * 8, 80], 4], [[4, s * 16, 98], 0]], 4)
        m.tube('metal', [[[4, s * 12, 54], 7], [[20, s * 28, 40], 5], [[34, s * 24, 50], 0]], 5)
        m.tube('bone', [[[-6, s * 8, 56], 5], [[-10, s * 36, 104], 4], [[-12, s * 62, 116], 0]], 5)
        plate(m, 'metal', -10, 1.5, [[s * 8, 58], [s * 34, 104], [s * 62, 116], [s * 56, 76], [s * 44, 66], [s * 36, 44], [s * 20, 44], [s * 8, 28]])
      })
    },
  ],
  B: [
    (m) => { // a spiked double crossbow
      m.box('iron', [-14, -14, 0], [14, 14, 18], [0.7, 0.7]).box('iron', [-32, -9, 18], [34, 9, 42], [1, 0.7])
      for (const z of [26, 46]) sides((s) => {
        m.tube('steel', [[[28, 0, z], 5], [[24, s * 24, z + 2], 5], [[4, s * 46, z + 4], 3.5], [[16, s * 58, z + 6], 0]], 5).tube('steel', [[[22, s * 26, z], 4], [[40, s * 34, z], 0]], 4)
        m.tube('fire', [[[4, s * 46, z + 4], 1.4], [[-24, 0, z], 1.4]], 3)
      })
      for (const z of [30, 48]) m.tube('steel', [[[-22, 0, z], 3], [[44, 0, z], 3]], 4).tube('fire', [[[42, 0, z], 7], [[64, 0, z], 0]], 4)
      m.halo('glow', [48, 0, 40], 26)
    },
    (m) => { // a wide iron mortar with a burning mouth and teeth
      around(m, 4, () => m.tube('steel', [[[22, 0, 12], 7], [[46, 0, 8], 6], [[56, 0, 0], 0]], 5), Math.PI / 4)
      aim(m, 16, 52, () => {
        m.ball('iron', [0, 0, 0], [24, 28, 28], 9, 5).tube('iron', [[[0, 0, 0], 27], [[40, 0, 0], 26], [[46, 0, 0], 33], [[58, 0, 0], 32]], 10).tube('fire', [[[57, 0, 0], 24], [[60, 0, 0], 22]], 10)
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, y = Math.cos(a), z = Math.sin(a); m.tube('steel', [[[56, y * 28, z * 28], 5], [[76, y * 25, z * 25], 0]], 4) }
      })
      m.halo('glow', [36, 0, 66], 36)
    },
    (m, tier) => { // a demon's horned head on fire
      m.box('rock', [-24, -24, 0], [24, 24, 12], [0.9, 0.9]).box('iron', [-20, -20, 12], [22, 20, 52], [1.1, 1.15]).box('fire', [20, -13, 16], [24.5, 13, 27])
      for (const y of [-9, 0, 9]) m.solid('steel', [[23, y - 3, 28], [27, y - 3, 28], [27, y + 3, 28], [23, y + 3, 28]], [[26, y, 18]], [true, false])
      sides((s) => {
        m.solid('fire', [[23, s * 4, 36], [23, s * 16, 42], [23, s * 14, 34], [23, s * 6, 32]], [[27, s * 4, 36], [27, s * 16, 42], [27, s * 14, 34], [27, s * 6, 32]])
        m.tube('steel', [[[0, s * 18, 46], 10], [[4, s * 42, 52], 8], [[8, s * 54, 76], 5], [[8, s * 42, 102], 0]], 6)
      })
      around(m, 5, (i) => m.tube('fire', [[[10, 0, 50], 9], [[13, 3, 72], 7], [[6, 0, 92 + (i % 2) * 14], 0]], 5)).halo('glow', [0, 0, 74], 46 + tier * 5)
    },
    (m) => { // a gate of steel with chains and a cold rift in it
      m.box('iron', [-18, -30, 0], [18, 30, 12], [0.8, 0.9])
      ring(m, 'steel', [0, 0, 56], 40, 7)
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, y = Math.cos(a), z = Math.sin(a); if (z > -0.8) m.tube('steel', [[[0, y * 42, 56 + z * 42], 5], [[0, y * 60, 56 + z * 60], 0]], 4) }
      m.ball('ice', [0, 0, 56], [8, 20, 20], 9, 6).halo('cold', [0, 0, 56], 44)
      for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; m.tube('iron', [[[2, Math.cos(a) * 16, 56 + Math.sin(a) * 16], 3.5], [[2, Math.cos(a) * 40, 56 + Math.sin(a) * 40], 3.5]], 4) }
    },
    (m) => { // three barbed harpoons fanned towards the sky
      m.box('iron', [-20, -28, 0], [20, 28, 18], [0.8, 0.9])
      for (const y of [-1, 0, 1]) {
        const top = [16, y * 38, y ? 92 : 108], tip = [22, y * 50, y ? 120 : 142]
        m.tube('steel', [[[0, y * 14, 14], 6], [top, 4]], 6).tube('fire', [[top, 9], [tip, 0]], 4)
        sides((s) => m.tube('steel', [[[14, y * 36 + s * 4, top[2] - 8], 3.5], [[10, y * 34 + s * 17, top[2] - 24], 0]], 4))
      }
      ring(m, 'steel', [2, 0, 34], 24, 4, true); m.halo('glow', [18, 0, 104], 30)
    },
  ],
  N: [
    (m) => { // a sea serpent that spits
      m.tube('scale', [[[-4, 0, 0], 20], [[-16, 0, 22], 15], [[-14, 0, 48], 13], [[4, 0, 68], 13], [[20, 0, 70], 14], [[42, 0, 60], 7]], 8)
      m.solid('scale', [[14, -9, 58], [14, 9, 58], [38, 5, 50], [38, -5, 50]], [[14, -8, 54], [14, 8, 54], [36, 4, 45], [36, -4, 45]]).ball('fire', [38, 0, 54], [6, 6, 6], 6, 4).halo('glow', [42, 0, 54], 24)
      sides((s) => { m.ball('fire', [24, s * 11, 76], [4, 4, 4], 6, 4); plate(m, 'coral', 2, 1.5, [[s * 8, 60], [s * 42, 92], [s * 44, 70], [s * 38, 54], [s * 8, 48]]) })
      for (const [x, z] of [[-26, 36], [-22, 58], [-4, 80]]) m.solid('coral', [[x - 6, -2, z - 9], [x + 8, -2, z], [x + 8, 2, z], [x - 6, 2, z - 9]], [[x - 14, 0, z + 14]], [true, false])
    },
    (m) => { // an open clam that shoots its pearl
      const shell = (lift, tilt) => around(m, 1, () => {
        const fan = Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * Math.PI * 1.1, r = 48 + (i % 2) * 5; return [Math.cos(a) * r - 24, Math.sin(a) * r] })
        const put = ([x, y], z) => { const c = Math.cos(tilt), s = Math.sin(tilt), u = x + 26; return [-26 + u * c - z * s, y, lift + u * s + z * c] }
        m.solid('shell', fan.map((p) => put(p, 6)), fan.map(([x, y]) => put([x * 0.75 - 4, y * 0.7], tilt > 0.5 ? 18 : -6)))
      })
      m.tube('coral', [[[0, 0, 0], 26], [[0, 0, 12], 20]], 8); shell(18, 0.12); shell(24, 1.15)
      m.ball('metal', [4, 0, 44], [19, 19, 19], 10, 7).halo('glow', [4, 0, 44], 40)
    },
    (m, tier) => { // a wave that curls over a shell basin
      m.tube('shell', [[[0, 0, 0], 14], [[0, 0, 12], 11], [[0, 0, 22], 38], [[0, 0, 30], 42]], 10)
      m.tube('fire', [[[-14, 0, 24], 26], [[-24, 0, 48], 21], [[-18, 0, 74], 17], [[2, 0, 90], 13], [[22, 0, 84], 9], [[28, 0, 68], 0]], 9)
      sides((s) => m.tube('fire', [[[2, s * 18, 26], 13], [[-4, s * 28, 48], 9], [[8, s * 30, 66], 6], [[20, s * 26, 58], 0]], 6))
      m.halo('glow', [0, 0, 60], 44 + tier * 5)
    },
    (m) => { // a tall conch with ice in its mouth
      for (let i = 0; i < 8; i++) { const r = 32 - i * 3.8, a = i * 1.3; m.tube(i % 2 ? 'shell' : 'coral', [[[Math.cos(a) * 3, Math.sin(a) * 3, i * 12], r], [[Math.cos(a) * 3, Math.sin(a) * 3, i * 12 + 14], r * 0.78]], 9) }
      m.tube('shell', [[[0, 0, 94], 7], [[0, 0, 116], 0]], 6)
      m.tube('coral', [[[18, 0, 26], 15], [[36, 0, 30], 22]], 8).tube('ice', [[[34, 0, 30], 17], [[38, 0, 31], 15]], 8)
      for (const y of [-9, 0, 9]) m.crystal('ice', [32, y, 24], 5, 24, [22, y]); m.halo('cold', [38, 0, 32], 36)
    },
    (m) => { // three golden tridents
      m.tube('coral', [[[0, 0, 0], 28], [[0, 0, 16], 20]], 8)
      for (const [y, h] of [[-30, 62], [30, 62], [0, 86]]) {
        m.tube('metal', [[[0, y * 0.4, 8], 4], [[4, y, h], 4]], 6).tube('metal', [[[4, y - 14, h], 3.5], [[4, y + 14, h], 3.5]], 5)
        for (const s of [-1, 0, 1]) m.tube('metal', [[[4, y + s * 13, h], 4], [[4, y + s * 14, h + 16], 5.5], [[6, y + s * 14, h + (s ? 32 : 42)], 0]], 4)
      }
      m.ball('fire', [16, 0, 30], [9, 9, 9], 7, 5).halo('glow', [18, 0, 30], 28)
    },
  ],
  M: [
    (m) => { // a fish head that bristles with spears
      m.tube('drift', [[[0, 0, 0], 10], [[0, 0, 24], 9]], 6).tube('fish', [[[-44, 0, 40], 4], [[-22, 0, 40], 17], [[4, 0, 40], 24], [[26, 0, 38], 19], [[34, 0, 37], 13]], 9)
      m.solid('fish', [[-40, -2, 36], [-40, 2, 36], [-40, 2, 44], [-40, -2, 44]], [[-60, -2, 16], [-60, 2, 16], [-60, 2, 66], [-60, -2, 66]])
      sides((s) => m.ball('fire', [18, s * 17, 50], [7, 6, 7], 7, 5))
      for (const [y, z] of [[0, 40], [-9, 32], [9, 32]]) m.tube('drift', [[[24, y * 0.5, z], 2.5], [[50, y, z], 2.5]], 4).tube('metal', [[[48, y, z], 6], [[66, y * 1.2, z], 0]], 4)
    },
    (m) => { // a bent pole with a net full of rock
      m.tube('drift', [[[26, 0, 0], 9], [[20, 0, 34], 7], [[4, 0, 66], 6], [[-18, 0, 84], 5]], 6)
      sides((s) => m.tube('drift', [[[-26, s * 28, 0], 5], [[16, 0, 40], 5]], 5))
      m.ball('metal', [-24, 0, 62], [21, 22, 19], 7, 5)
      around(m, 1, () => { for (const a of [0, 1, 2, 3, 4, 5]) { const y = Math.cos(a / 6 * TAU), x = Math.sin(a / 6 * TAU); m.tube('net', [[[-20, 0, 86], 2.5], [[-24 + x * 22, y * 23, 64], 2.5], [[-24, 0, 41], 2.5]], 4) } })
      m.ball('metal', [6, 30, 9], [11, 12, 10], 6, 4).ball('metal', [18, -26, 8], [10, 10, 9], 6, 4)
    },
    (m, tier) => { // a cauldron that blows glowing bubbles
      m.tube('metal', [[[0, 0, 0], 20], [[0, 0, 10], 32], [[0, 0, 28], 34], [[0, 0, 36], 28], [[0, 0, 40], 33]], 10).tube('fire', [[[0, 0, 37], 27], [[0, 0, 41], 26]], 10)
      for (const [x, y, z, r] of [[6, -10, 50, 14], [-8, 12, 56, 16], [12, 12, 72, 9], [-6, -10, 78, 11], [4, 4, 98, 8], [-10, 14, 88, 5], [14, -20, 68, 6]]) m.ball('fire', [x, y, z], [r, r, r], 9, 6)
      m.halo('glow', [0, 0, 64], 42 + tier * 5)
    },
    (m) => { // a tipped barrel that drips cold slime
      sides((s) => m.tube('drift', [[[-16, s * 22, 0], 5], [[8, s * 24, 40], 5]], 5).tube('drift', [[[24, s * 22, 0], 5], [[-4, s * 24, 40], 5]], 5))
      aim(m, 52, -16, () => { m.tube('door', [[[-32, 0, 0], 19], [[0, 0, 0], 26], [[30, 0, 0], 20]], 10); for (const x of [-20, 14]) m.tube('metal', [[[x, 0, 0], 25], [[x + 5, 0, 0], 25.5]], 10); m.tube('ice', [[[29, 0, 0], 16], [[33, 0, 0], 15]], 9) })
      for (const [y, z, r] of [[-9, 6, 5], [2, -8, 6], [10, 12, 4]]) m.tube('ice', [[[31, y, 42], r], [[36, y, 28 + z], r], [[37, y, 12 + z], 0]], 6)
      m.ball('ice', [36, 0, 4], [18, 24, 6], 9, 4).halo('cold', [30, 0, 36], 40)
    },
    (m) => { // a mast with a fish hook, a net and harpoons for gulls
      m.tube('drift', [[[0, 0, 0], 9], [[0, 0, 118], 5]], 6).tube('drift', [[[0, -44, 84], 4], [[0, 44, 90], 4]], 5)
      m.tube('metal', [[[4, 42, 88], 3.5], [[4, 42, 62], 3.5], [[4, 38, 50], 3.5], [[4, 29, 45], 3.5], [[4, 20, 50], 3], [[4, 16, 64], 0]], 5)
      plate(m, 'net', 2, 1, [[-42, 84], [-6, 86], [-10, 46], [-34, 40]])
      for (const [y, x] of [[-16, 10], [0, 18], [16, 10]]) m.tube('drift', [[[x * 0.6, y * 0.5, 4], 3], [[x + 10, y, 74], 3]], 4).tube('metal', [[[x + 10, y, 70], 7], [[x + 16, y * 1.1, 100], 0]], 4)
      m.tube('thatch', [[[0, 0, 112], 20], [[0, 0, 136], 0]], 8)
    },
  ],
  D: [
    (m) => { // a long crystal that floats between two arcs
      m.tube('trim', [[[0, 0, 0], 20], [[0, 0, 10], 12]], 8)
      sides((s) => m.tube('stone', [[[-6, s * 8, 6], 7], [[0, s * 36, 22], 6], [[2, s * 38, 50], 5], [[0, s * 22, 70], 0]], 6))
      m.tube('crystal', [[[-40, 0, 38], 0], [[-10, 0, 40], 12], [[14, 0, 42], 12], [[62, 0, 46], 0]], 6).halo('glow', [30, 0, 42], 34)
    },
    (m) => { // a golden bowl that throws a cluster of crystals
      m.box('stone', [-22, -26, 0], [22, 26, 16], [0.8, 0.8])
      aim(m, 24, 48, () => {
        m.tube('stone', [[[-12, 0, 0], 16], [[6, 0, 0], 25], [[28, 0, 0], 30]], 8).tube('trim', [[[28, 0, 0], 34], [[34, 0, 0], 34]], 8).tube('crystal', [[[20, 0, 0], 17], [[44, 0, 0], 17], [[74, 0, 0], 0]], 6)
        for (let i = 0; i < 6; i++) { const y = Math.cos(i / 6 * TAU), z = Math.sin(i / 6 * TAU); m.tube('crystal', [[[24, y * 20, z * 20], 8], [[40, y * 26, z * 26], 7], [[56, y * 34, z * 34], 0]], 5) }
      })
      m.halo('glow', [34, 0, 66], 42)
    },
    (m, tier) => { // a great prism with shards in orbit
      m.tube('trim', [[[0, 0, 0], 18], [[0, 0, 8], 10], [[0, 0, 16], 14]], 8)
      m.solid('fire', [[27, 0, 62], [0, 27, 62], [-27, 0, 62], [0, -27, 62]], [[0, 0, 106]], [false, false]).solid('fire', [[27, 0, 62], [0, 27, 62], [-27, 0, 62], [0, -27, 62]], [[0, 0, 20]], [false, false])
      ring(m, 'trim', [0, 0, 62], 44, 3, true)
      around(m, 6, () => m.crystal('crystal', [46, 0, 48], 6, 30), 0.3).halo('glow', [0, 0, 62], 48 + tier * 5)
    },
    (m) => { // two crossed rings around a core of ice
      m.tube('stone', [[[0, 0, 0], 22], [[0, 0, 12], 14]], 8)
      m.place(([x, y, z]) => [x * 0.75 - y * 0.66, x * 0.66 + y * 0.75, z], () => ring(m, 'trim', [0, 0, 56], 42, 5))
      m.place(([x, y, z]) => [x * 0.75 + y * 0.66, -x * 0.66 + y * 0.75, z], () => ring(m, 'stone', [0, 0, 56], 36, 5))
      m.crystal('ice', [0, 0, 26], 16, 66, [0, 0], 6).halo('cold', [0, 0, 56], 46)
    },
    (m) => { // a single lance of crystal with fins
      m.tube('trim', [[[0, 0, 0], 22], [[0, 0, 10], 16]], 8).crystal('crystal', [0, 0, 6], 12, 142, [0, 0], 6)
      around(m, 4, () => m.solid('stone', [[12, -3, 8], [34, -3, 4], [34, 3, 4], [12, 3, 8]], [[42, 0, 62]], [true, false]).crystal('crystal', [44, 0, 58], 5, 30, [6, 0]), Math.PI / 4)
      ring(m, 'trim', [0, 0, 78], 20, 3, true); m.halo('glow', [0, 0, 118], 36)
    },
  ],
  P: [
    (m) => { // a keg on its side with a brass spout
      sides((s) => m.box('red', [-28, s * 18 - 4, 0], [28, s * 18 + 4, 16], [0.8, 1]))
      m.tube('door', [[[-34, 0, 38], 21], [[-14, 0, 38], 28], [[10, 0, 38], 28], [[30, 0, 38], 21]], 10)
      for (const [x, r] of [[-27, 25], [-4, 29.5], [18, 27]]) m.tube('metal', [[[x, 0, 38], r], [[x + 5, 0, 38], r]], 10)
      m.tube('metal', [[[30, 0, 38], 9], [[50, 0, 40], 7], [[52, 0, 40], 11], [[60, 0, 41], 11]], 8).tube('fire', [[[59, 0, 41], 7], [[62, 0, 41], 6]], 7).ball('plaster', [-6, 0, 68], [16, 14, 5], 8, 4)
    },
    (m) => { // a red box full of rockets
      m.box('stone', [-24, -26, 0], [24, 26, 10], [0.9, 0.9])
      aim(m, 28, 45, () => {
        m.box('red', [-22, -30, -20], [30, 30, 20]).box('metal', [26, -32, -22], [31, 32, 22])
        for (const y of [-19, 0, 19]) for (const z of [-9, 10]) m.tube('plaster', [[[28, y, z], 7.5], [[46, y, z], 7.5]], 7).tube(z > 0 ? 'fire' : 'tile', [[[46, y, z], 9], [[62, y, z], 0]], 7)
      })
    },
    (m, tier) => { // a golden dragon's head that breathes fire
      m.tube('tile', [[[-20, 0, 0], 18], [[-26, 0, 30], 16], [[-14, 0, 58], 16], [[4, 0, 66], 18]], 8)
      m.box('metal', [-4, -18, 54], [26, 18, 82], [0.8, 0.8]).box('metal', [24, -13, 60], [48, 13, 74], [0.9, 0.8]).solid('metal', [[16, -12, 50], [16, 12, 50], [44, 9, 42], [44, -9, 42]], [[16, -12, 55], [16, 12, 55], [44, 9, 47], [44, -9, 47]])
      sides((s) => { m.ball('fire', [20, s * 16, 78], [5, 4, 5], 6, 4).tube('plaster', [[[0, s * 12, 80], 5], [[-16, s * 22, 98], 4], [[-14, s * 30, 114], 0]], 5).tube('red', [[[46, s * 11, 68], 2], [[54, s * 28, 74], 1.6], [[48, s * 42, 62], 0]], 4); plate(m, 'red', -8, 2, [[s * 14, 56], [s * 40, 52], [s * 34, 68], [s * 42, 84], [s * 14, 82]]) })
      m.tube('fire', [[[30, 0, 55], 7], [[50, 0, 52], 13], [[62, 0, 54], 0]], 7).halo('glow', [48, 0, 54], 30 + tier * 4)
    },
    (m) => { // a gourd of ice-cold drink
      m.box('red', [-26, -26, 0], [26, 26, 8], [0.9, 0.9]).ball('tile', [0, 0, 36], [31, 31, 29], 11, 7).ball('tile', [0, 0, 74], [19, 19, 18], 10, 6).tube('metal', [[[0, 0, 88], 9], [[0, 0, 98], 8]], 8)
      ring(m, 'red', [0, 0, 59], 17, 5, true); m.crystal('ice', [0, 0, 92], 10, 34)
      around(m, 6, (i) => m.crystal('ice', [30, 0, 4], 7, 30 + (i % 2) * 12, [9, 0])).halo('cold', [0, 0, 104], 32).halo('cold', [0, 0, 24], 46)
    },
    (m) => { // bladed kites on poles
      m.box('stone', [-20, -20, 0], [20, 20, 10], [0.9, 0.9])
      for (const [y, z, s, cloth] of [[-34, 84, 0.85, 'tile'], [34, 90, 0.85, 'red'], [0, 118, 1.15, 'metal']]) {
        m.tube('door', [[[-4, y * 0.3, 8], 3], [[-2, y, z], 2.5]], 5)
        plate(m, cloth, 2, 1.5, [[y, z + 26 * s], [y + 24 * s, z], [y, z - 30 * s], [y - 24 * s, z]])
        plate(m, 'plaster', 4, 1, [[y, z + 13 * s], [y + 11 * s, z], [y, z - 14 * s], [y - 11 * s, z]])
        for (const t of [-1, 1]) m.tube('metal', [[[2, y + t * 22 * s, z], 4], [[4, y + t * 32 * s, z + 4], 0]], 4)
        m.tube('red', [[[2, y, z - 28 * s], 2.5], [[4, y + 7, z - 42 * s], 2.5], [[2, y - 3, z - 56 * s], 0]], 4)
      }
    },
  ],
  Y: [
    (m) => { // a great longbow with a burning arrow
      m.tube('stone', [[[0, 0, 0], 15], [[0, 0, 26], 9]], 10).tube('gold', [[[0, 0, 26], 12], [[0, 0, 31], 12]], 10)
      sides((s) => { m.tube('gold', [[[20, 0, 46], 5], [[22, s * 22, 50], 4.5], [[8, s * 42, 58], 3.5], [[-6, s * 52, 70], 0]], 7); m.tube('metal', [[[4, s * 46, 61], 1.1], [[-24, 0, 44], 1.1]], 4) })
      m.tube('door', [[[-26, 0, 44], 2.6], [[42, 0, 50], 2.6]], 6).tube('fire', [[[40, 0, 50], 7], [[60, 0, 52], 0]], 6).halo('glow', [48, 0, 51], 24)
    },
    (m) => { // a sunstone between two gold arms, tilted like a mortar
      m.box('base', [-28, -28, 0], [28, 28, 10], [0.9, 0.9])
      sides((s) => m.solid('stone', [[-14, s * 26 - 5, 8], [14, s * 26 - 5, 8], [14, s * 26 + 5, 8], [-14, s * 26 + 5, 8]], [[-7, s * 26 - 4, 48], [7, s * 26 - 4, 48], [7, s * 26 + 4, 48], [-7, s * 26 + 4, 48]]))
      aim(m, 44, 40, () => { m.tube('gold', [[[-26, 0, 0], 15], [[-18, 0, 0], 20], [[30, 0, 0], 17], [[34, 0, 0], 21], [[40, 0, 0], 21]], 12); m.ball('fire', [42, 0, 0], [12, 15, 15], 10, 7); m.halo('glow', [54, 0, 0], 34) })
    },
    (m, tier) => { // a prism that turns in upright rings
      m.tube('stone', [[[0, 0, 0], 20], [[0, 0, 14], 10], [[0, 0, 26], 18]], 10); ring(m, 'gold', [0, 0, 66], 38, 3.2); ring(m, 'gold', [0, 0, 66], 38, 2.6, true)
      m.crystal('fire', [0, 0, 34], 13 + tier, 62).halo('glow', [0, 0, 66], 44 + tier * 5)
    },
    (m) => { // a crescent moon that holds cold light
      m.tube('stone', [[[0, 0, 0], 18], [[0, 0, 22], 8]], 10).tube('gold', [[[0, 0, 22], 11], [[0, 0, 27], 11]], 10)
      ring(m, 'gold', [0, 0, 66], 36, 5, false, 0.36, 1.14, 18); m.ball('ice', [0, 0, 66], [17, 17, 17], 10, 7).halo('cold', [0, 0, 66], 46); around(m, 4, () => m.crystal('ice', [26, 0, 4], 5, 20, [6, 0]), 0.78)
    },
    (m) => { // a golden hawk with spread wings
      m.tube('stone', [[[0, 0, 0], 16], [[0, 0, 24], 9]], 10).ball('gold', [0, 0, 46], [12, 11, 20], 9, 7).ball('gold', [8, 0, 70], [10, 8, 9], 8, 6).tube('metal', [[[16, 0, 70], 4], [[27, 0, 65], 0]], 5)
      sides((s) => { m.ball('fire', [14, s * 5, 73], [2.5, 2.5, 2.5], 6, 4); for (let i = 0; i < 5; i++) m.solid('gold', [[-4, s * 8, 58 - i * 6], [0, s * 8, 58 - i * 6], [0, s * 8, 48 - i * 6], [-4, s * 8, 48 - i * 6]], [[-8 - i, s * (56 - i * 7), 100 - i * 15], [-6 - i, s * (56 - i * 7), 100 - i * 15], [-6 - i, s * (54 - i * 7), 93 - i * 15], [-8 - i, s * (54 - i * 7), 93 - i * 15]]) })
    },
  ],
  S: [
    (m) => { // a horned skull that spits claws
      m.tube('trunk', [[[-6, 0, 0], 24], [[-4, 0, 24], 13], [[0, 0, 44], 16]], 8).ball('horn', [4, 0, 56], [22, 19, 18], 9, 6).tube('horn', [[[18, 0, 52], 13], [[42, 0, 46], 9]], 8)
      sides((s) => { m.ball('fire', [18, s * 12, 62], [4, 4, 4], 6, 4).halo('glow', [20, s * 13, 62], 13); m.tube('horn', [[[0, s * 14, 66], 7], [[-12, s * 36, 82], 6], [[2, s * 46, 60], 4], [[20, s * 40, 52], 0]], 7) })
    },
    (m) => { // a bent tree that throws rot
      m.box('door', [-32, -24, 0], [32, 24, 10], [0.92, 0.92])
      m.tube('trunk', [[[24, 0, 8], 13], [[14, 0, 40], 10], [[-18, 0, 70], 7], [[-42, 0, 74], 5]], 8)
      sides((s) => m.tube('trunk', [[[-42, 0, 72], 4], [[-54, s * 14, 80], 3], [[-46, s * 15, 98], 0]], 5).tube('horn', [[[20, s * 24, 6], 7], [[30, s * 30, 34], 5], [[18, s * 26, 54], 0]], 6))
      m.ball('cap', [-44, 0, 88], [14, 14, 13], 8, 6)
    },
    (m, tier) => { // a pool of nightmare held up by claws
      m.tube('stone', [[[0, 0, 0], 26], [[0, 0, 26], 16], [[0, 0, 44], 36], [[0, 0, 52], 37]], 10).ball('fire', [0, 0, 52], [31, 31, 8], 10, 5).halo('glow', [0, 0, 74], 42 + tier * 4)
      around(m, 5, () => m.tube('horn', [[[30, 0, 36], 6], [[46, 0, 58], 5], [[34, 0, 88], 0]], 6))
    },
    (m) => { // a totem of cold hexes
      m.solid('stone', [[-15, -19, 0], [15, -19, 0], [15, 19, 0], [-15, 19, 0]], [[-9, -12, 74], [9, -12, 74], [9, 12, 74], [-9, 12, 74]])
      m.crystal('ice', [0, 0, 72], 12, 40).halo('cold', [0, 0, 92], 38)
      sides((s) => m.tube('horn', [[[0, s * 11, 58], 6], [[4, s * 34, 72], 5], [[2, s * 28, 98], 0]], 6)); around(m, 3, () => m.crystal('ice', [24, 0, 2], 6, 28, [7, 0]))
    },
    (m) => { // blades on a branch, all pointing up
      m.tube('trunk', [[[0, 0, 0], 13], [[0, 0, 40], 9], [[0, 0, 70], 8]], 8).tube('trunk', [[[0, -40, 74], 4], [[0, 0, 62], 7], [[0, 40, 74], 4]], 6)
      for (const y of [-38, -19, 0, 19, 38]) m.solid('metal', [[-2, y - 6, 66], [2, y - 6, 66], [2, y + 6, 66], [-2, y + 6, 66]], [[7, y - 5, 98], [10, y - 5, 98], [10, y + 5, 98], [7, y + 5, 98]]).solid('metal', [[7, y - 5, 98], [10, y - 5, 98], [10, y + 5, 98], [7, y + 5, 98]], [[24, y, 124 - Math.abs(y) * 0.2]])
      m.solid('team', [[5, -20, 58], [7, -20, 58], [7, 20, 58], [5, 20, 58]], [[7, -14, 30], [9, -14, 30], [9, 14, 30], [7, 14, 30]])
    },
  ],
  Q: [
    (m) => { // a crouching quilbeast's back: a fan of quills over a skull
      m.ball('hide', [-6, 0, 20], [30, 28, 24], 10, 7)
      for (let i = 0; i < 13; i++) { const a = -1.3 + (i % 5) * 0.65 + (i > 9 ? 0.3 : 0), row = Math.floor(i / 5); m.tube('thorn', [[[-4 - row * 8, Math.sin(a) * 18, 34 - row * 3], 3.5], [[6 - row * 12, Math.sin(a) * 42, 74 - Math.abs(a) * 14 + row * 6], 0]], 5) }
      skull(m, 'bone', 'fire', 24, 24, 0.85); sides((s) => m.tube('bone', [[[34, s * 8, 10], 4], [[50, s * 18, 12], 3.5], [[50, s * 20, 32], 0]], 5))
    },
    (m) => { // a catapult made of two great tusks
      m.box('door', [-32, -26, 0], [32, 26, 10], [0.92, 0.92])
      sides((s) => m.tube('bone', [[[14, s * 30, 6], 10], [[22, s * 34, 44], 8], [[4, s * 22, 78], 0]], 7).tube('door', [[[-24, s * 22, 8], 5], [[4, s * 24, 40], 5]], 5))
      m.tube('metal', [[[4, -28, 40], 5], [[4, 28, 40], 5]], 6)
      m.tube('bramble', [[[22, 0, 24], 6], [[4, 0, 40], 7], [[-40, 0, 74], 5]], 7).tube('hide', [[[-44, 0, 70], 8], [[-46, 0, 84], 17]], 8).ball('stone', [-46, 0, 90], [15, 15, 14], 8, 6)
    },
    (m, tier) => { // a cauldron of embers on three tusks
      around(m, 3, () => m.tube('bone', [[[34, 0, 0], 7], [[42, 0, 26], 6], [[30, 0, 54], 0]], 6), 0.5)
      m.tube('metal', [[[0, 0, 14], 16], [[0, 0, 28], 33], [[0, 0, 48], 30], [[0, 0, 56], 36]], 11).ball('fire', [0, 0, 55], [29, 29, 9], 10, 5).halo('glow', [0, 0, 72], 40 + tier * 4)
      around(m, 5, (i) => m.tube('fire', [[[14, 0, 56], 6], [[10, 5, 76], 5], [[14, 0, 90 + (i % 2) * 10], 0]], 5))
    },
    (m) => { // a snare of briars with cold thorns
      m.ball('mud', [0, 0, 6], [38, 38, 14], 10, 5)
      around(m, 6, (i) => m.tube('bramble', [[[30, 0, 0], 7], [[42, 8, 30], 6], [[24, 16, 62], 5], [[-6, 8, 72 + (i % 2) * 14], 0]], 6).tube('thorn', [[[41, 8, 30], 3], [[58, 10, 38], 0]], 5))
      m.crystal('ice', [0, 0, 14], 11, 46).halo('cold', [0, 0, 40], 40); around(m, 3, () => m.crystal('ice', [18, 0, 8], 6, 26, [7, 0]))
    },
    (m) => { // a tall rack of long spears that points at the sky
      sides((s) => m.tube('door', [[[-10, s * 34, 0], 6], [[-4, s * 32, 66], 5]], 6))
      m.tube('door', [[[-4, -38, 60], 5], [[-4, 38, 60], 5]], 6)
      for (const y of [-26, -9, 9, 26]) m.tube('bramble', [[[-26, y, 14], 3.5], [[20, y, 100], 3]], 6).tube('thorn', [[[20, y, 100], 7], [[34, y, 126], 0]], 6)
      m.solid('team', [[2, -24, 58], [4, -24, 58], [4, 24, 58], [2, 24, 58]], [[4, -18, 30], [6, -18, 30], [6, 18, 30], [4, 18, 30]])
    },
  ],
  Z: [
    (m, tier) => { // a great crossbow on a swivel
      m.tube('door', [[[0, 0, 0], 16], [[0, 0, 22], 10]], 8)
      aim(m, 30, 14, () => {
        m.box('door', [-44, -6, -5], [46, 6, 6]).box('metal', [24, -9, -7], [36, 9, 8])
        sides((s) => m.tube('log', [[[30, 0, 2], 6], [[24, s * 32, 2], 5], [[2, s * 54, 2], 2.5]], 6).tube('canvas', [[[2, s * 53, 3], 1.6], [[-26, 0, 7], 1.6]], 4))
        m.tube('log', [[[-28, 0, 10], 3], [[54, 0, 10], 3]], 6).tube('metal', [[[54, 0, 10], 7], [[74, 0, 10], 0]], 6)
      })
      if (tier > 1) sides((s) => m.tube('log', [[[-20, s * 32, 0], 9], [[-20, s * 32, 24], 11]], 8))
    },
    (m, tier) => { // a mortar with the king's crest filed off
      m.box('door', [-34, -28, 0], [30, 28, 12], [0.9, 0.9]); sides((s) => m.tube('metal', [[[-6, s * 32, 16], 16], [[-6, s * 25, 16], 16]], 10))
      aim(m, 26, 48, () => m.tube('metal', [[[-26, 0, 0], 17], [[-12, 0, 0], 20], [[34, 0, 0], 17], [[38, 0, 0], 22], [[46, 0, 0], 22]], 11).tube('canvas', [[[2, 0, 0], 20.5], [[10, 0, 0], 20]], 11).ball('fire', [46, 0, 0], [3, 13, 13], 8, 5))
      for (const [x, y] of [[26, 38], [6, 44], [30, -40]].slice(0, tier)) m.tube('door', [[[x, y, 0], 8], [[x, y, 11], 11], [[x, y, 22], 8]], 8)
    },
    (m, tier) => { // a kettle of burning tar on three poles
      around(m, 3, () => m.tube('log', [[[44, 0, 0], 5], [[4, 0, 84], 4]], 6), 0.5)
      m.tube('metal', [[[0, 0, 78], 2], [[0, 0, 56], 2]], 4).tube('metal', [[[0, 0, 14], 14], [[0, 0, 26], 28], [[0, 0, 42], 28], [[0, 0, 48], 32]], 11).ball('fire', [0, 0, 47], [26, 26, 8], 10, 5).halo('glow', [0, 0, 58], 40 + tier * 5)
      around(m, 4 + tier, (i) => m.tube('fire', [[[16, 0, 46], 5], [[12, 5, 62], 4], [[15, 0, 72 + (i % 2) * 9], 0]], 5))
    },
    (m) => { // a weighted net, wet and freezing, spread between two arms
      sides((s) => m.tube('log', [[[-6, s * 12, 0], 7], [[6, s * 38, 42], 6], [[14, s * 42, 84], 4]], 7).tube('metal', [[[14, s * 42, 82], 7], [[14, s * 42, 92], 7]], 7))
      for (let i = 0; i < 6; i++) { const z = 20 + i * 11, y = 26 + i * 3; m.tube('canvas', [[[4 + i * 2, -y, z], 1.8], [[20 + i * 2, 0, z - 7], 1.8], [[4 + i * 2, y, z], 1.8]], 4) }
      for (const y of [-26, -13, 0, 13, 26]) m.tube('canvas', [[[10, y * 0.8, 16], 1.8], [[24, y * 1.1, 72], 1.8]], 4)
      for (const y of [-22, 0, 22]) m.crystal('ice', [18, y, 4], 6, 28)
      m.halo('cold', [18, 0, 36], 42)
    },
    (m, tier) => { // a rack of fireworks that never reached the festival
      m.box('door', [-22, -36, 0], [22, 36, 12], [0.9, 0.95]); sides((s) => m.tube('log', [[[-12, s * 32, 8], 5], [[4, s * 32, 74], 4]], 6)); m.tube('log', [[[0, -36, 56], 4], [[0, 36, 56], 4]], 6)
      for (const y of [-24, -8, 8, 24]) m.tube(y % 3 ? 'team' : 'canvas', [[[-10, y, 16], 6], [[12, y, 84], 6]], 7).tube('metal', [[[12, y, 84], 8], [[19, y, 104 + tier * 3], 0]], 7).tube('log', [[[-10, y, 16], 2], [[-16, y, 4], 2]], 4)
    },
  ],
}
