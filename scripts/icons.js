// Usage: node scripts/icons.js [folder]. Draws icons into maps/endless-gold/icons from the models themselves:
// walls, gates and all towers (so an icon shows what gets built), and units and buildings that would share an icon
// with another of their race (Chubes). Run it after changing defense-skins.js or DRAWN. Needs the internet the first
// time, for the game's models. With a folder it also saves sheets of all icons there.
const fs = require('fs'), path = require('path')
const { scene, png, game, bounds, standing } = require('./models/preview')
const { texture } = require('./models/textures')
const { OPEN } = require('./models/kit')
const { files, fileOf, TEXTURES, RACES, KIND_NAMES } = require('../maps/endless-gold/defense-skins')
const OWN = ['murloc', 'quilboar', 'satyr', 'highelf', 'bandit'].map((race) => require(`../maps/endless-gold/${race}-buildings`)) // models of our own: 0/hall1 is a Murloc one, 1/hall1 a Quilboar one
const SIZE = 64, OUT = path.join(__dirname, '../maps/endless-gold/icons')
// Shape letter of the building: model, angle and how far away the camera is. The camera looks north, as in the game.
const SHAPES = { H: ['wall', 270, 560], V: ['side', 270, 560], S: ['stub', 270, 420], G: ['gate', 270, 560], T: ['gate', 0, 560] }

// Units and buildings: model (a file of the game, or one of OWN), color in the game, backdrop, for units the angle, and whether to show all of a wide one. Ids as in races.js.
const NAGA = 'buildings/naga/', OTHER = 'buildings/other/', CREEP = 'units/creeps/', DRANAI = 'units/other/'
const PLAIN = [255, 255, 255], SEA = [30, 70, 100], MOSS = [44, 78, 44], RUST = [100, 52, 30], DUSK = [74, 40, 100], NIGHT = [34, 44, 66], SAND = [112, 88, 40], WINE = [96, 28, 38], STEEL = [70, 78, 88]
const DRAWN = {
  oNto: [NAGA + 'spawninggrounds/spawninggrounds', [150, 170, 255], DUSK], oNfo: [NAGA + 'coralbed/coralbed', [255, 170, 120], RUST],
  oMh1: ['0/hall1', PLAIN, SEA], oMba: ['0/barracks', PLAIN, WINE], oMfo: ['0/forge', PLAIN, STEEL], oMal: ['0/altar', PLAIN, NIGHT],
  oMtb: ['0/farm', PLAIN, SAND], oMsl: ['0/lodge', PLAIN, DUSK], oMto: ['0/elite', PLAIN, MOSS],
  nM01: [CREEP + 'murloc/murloc', [200, 255, 200], WINE, 235], nM03: [CREEP + 'murlocwarrior/murlocwarrior', PLAIN, SAND, 300],
  nME1: [CREEP + 'giantseaturtle/giantseaturtle', PLAIN, SEA, 310, true], nM06: [CREEP + 'murlocmutant/murlocmutant', [255, 120, 255], MOSS, 300],
  nD01: [DRANAI + 'dranai/dranai', [255, 165, 165], STEEL, 300], nD06: [DRANAI + 'dranai/dranai', [150, 200, 160], MOSS, 235], nD07: [DRANAI + 'dranai/dranai', [255, 215, 130], SAND, 270],
  nD08: [DRANAI + 'dranai/dranai', [150, 110, 190], WINE, 310], O0DX: [DRANAI + 'dranaiwhite/dranaiwhite', PLAIN, SEA, 290],
  nD02: [DRANAI + 'dranaimage/dranaimage', [140, 255, 255], RUST, 300], nD04: [DRANAI + 'dranaimage/dranaimage', [255, 235, 150], SAND, 240], nD05: [DRANAI + 'dranaimage/dranaimage', [130, 170, 255], DUSK, 270],
  oBsh: [OTHER + 'centaurtent2/centaurtent2', [255, 150, 150], SAND], oBsl: [OTHER + 'centaurtent1/centaurtent1', [255, 150, 150], DUSK], oBal: [OTHER + 'sacrificialaltar/sacrificialaltar', [255, 150, 150], STEEL],
  oNsh: [OTHER + 'fountainofmana/fountainofmana', [150, 190, 255], SAND], oMsh: [OTHER + 'elvenfishvillagebuilding2/elvenfishvillagebuilding2', PLAIN, STEEL], oPtb: [OTHER + 'grainwarehouse/grainwarehouse', PLAIN, MOSS],
  O0TM: [CREEP + 'lobstrokkgreen/lobstrokkgreen', PLAIN, SEA, 300], nP05: [CREEP + 'furbolgpanda/furbolgpanda', [150, 255, 180], DUSK, 270],
  O0TH: ['units/human/uther/uther', PLAIN, SEA, 290], nEE2: [CREEP + 'medivh/medivh', PLAIN, DUSK, 300, true], nHE2: ['units/human/warwagon/warwagon', [190, 200, 220], RUST, 300, true],
  nOE4: ['units/orc/tauren/tauren', [170, 135, 120], WINE, 290], nUE4: ['units/undead/frostwyrm/frostwyrm', [170, 235, 190], MOSS, 300, true],
  nP01: [CREEP + 'furbolgpanda/furbolgpanda', PLAIN, MOSS, 300], nP02: [CREEP + 'furbolgpanda/furbolgpanda', [255, 195, 130], RUST, 235],
  nS01: [CREEP + 'satyr/satyr', PLAIN, WINE, 300], nS06: [CREEP + 'satyr/satyr', [190, 255, 170], MOSS, 235], nSE1: [CREEP + 'satyr/satyr', [255, 150, 200], NIGHT, 270], O0SK: [CREEP + 'satyr/satyr', [210, 190, 255], DUSK, 315],
  nS02: [CREEP + 'satyrtrickster/satyrtrickster', PLAIN, SAND, 300], nS04: [CREEP + 'satyrtrickster/satyrtrickster', [170, 150, 255], SEA, 240], O0SW: [CREEP + 'satyrtrickster/satyrtrickster', PLAIN, DUSK, 285],
  nS07: [CREEP + 'satyrhellcaller/satyrhellcaller', PLAIN, RUST, 300], O0SH: [CREEP + 'satyrhellcaller/satyrhellcaller', PLAIN, NIGHT, 270], O0TS: [CREEP + 'satyrhellcaller/satyrhellcaller', [190, 130, 255], WINE, 285],
  nS03: [CREEP + 'corruptedent/corruptedent', PLAIN, SAND, 300], nS08: [CREEP + 'corruptedent/corruptedent', PLAIN, DUSK, 240], nSE3: [CREEP + 'corruptedent/corruptedent', [200, 150, 230], MOSS, 270],
  oYh1: ['3/hall1', PLAIN, SEA], oYba: ['3/barracks', PLAIN, MOSS], oYfo: ['3/forge', PLAIN, STEEL], oYal: ['3/altar', PLAIN, NIGHT], oYtb: ['3/farm', PLAIN, SAND], oYsl: ['3/lodge', PLAIN, DUSK], oYto: ['3/elite', PLAIN, WINE], oYsh: ['3/shop', PLAIN, RUST],
  nY02: ['units/human/bloodelfspellthief/bloodelfspellthief', PLAIN, STEEL, 300], nY03: ['units/nightelf/ballista/ballista', [255, 225, 160], SAND, 300, true], nY06: [CREEP + 'humanmage/humanmage', [205, 175, 255], NIGHT, 300],
  nY08: [DRANAI + 'bloodelflieutenant/bloodelflieutenant', PLAIN, WINE, 300], O0YW: [DRANAI + 'bloodelflieutenant/bloodelflieutenant', PLAIN, SEA, 255], O0TY: ['units/human/phoenix/phoenix', PLAIN, RUST, 300, true],
  nYE1: [CREEP + 'highelfarcher/highelfarcher', [255, 220, 150], RUST, 300], nYE2: [CREEP + 'humanmage/humanmage', [255, 200, 140], WINE, 240], nYE3: ['units/nightelf/ballista/ballista', [255, 190, 110], DUSK, 330, true],
  oZh1: ['4/hall1', PLAIN, SEA], oZba: ['4/barracks', PLAIN, WINE], oZfo: ['4/forge', PLAIN, STEEL], oZal: ['4/altar', PLAIN, NIGHT], oZtb: ['4/farm', PLAIN, SAND], oZsl: ['4/lodge', PLAIN, DUSK], oZto: ['4/elite', PLAIN, RUST], oZsh: ['4/shop', PLAIN, MOSS],
  nZ01: [CREEP + 'bandit/bandit', PLAIN, MOSS, 300], nZ02: [CREEP + 'banditspearthrower/banditspearthrower', PLAIN, SAND, 240], nZ03: ['units/human/mortarteam/mortarteam', [190, 215, 170], RUST, 300, true], nZ04: [CREEP + 'humanmage/humanmage', [205, 170, 125], DUSK, 300],
  nZ05: [CREEP + 'humanmage/humanmage', [190, 225, 175], WINE, 240], nZ06: ['units/human/knight/knight', [120, 140, 110], NIGHT, 300], nZ08: ['units/human/gryphonrider/gryphonrider', [185, 160, 125], SEA, 300, true], nZE2: [CREEP + 'humanmage/humanmage', [225, 175, 235], NIGHT, 270],
  oSh1: ['2/hall1', PLAIN, MOSS], oSba: ['2/barracks', PLAIN, WINE], oSfo: ['2/forge', PLAIN, STEEL], oSal: ['2/altar', PLAIN, NIGHT], oStb: ['2/farm', PLAIN, SEA], oSsl: ['2/lodge', PLAIN, DUSK], oSto: ['2/elite', PLAIN, RUST], oSsh: ['2/shop', PLAIN, SAND],
  oQh1: ['1/hall1', PLAIN, SEA], oQba: ['1/barracks', PLAIN, WINE], oQfo: ['1/forge', PLAIN, STEEL], oQal: ['1/altar', PLAIN, NIGHT], oQtb: ['1/farm', PLAIN, SAND], oQsl: ['1/lodge', PLAIN, DUSK], oQto: ['1/elite', PLAIN, MOSS], oQsh: ['1/shop', PLAIN, RUST],
}

// The raised edge of the game's own buttons.
function framed(rgb) {
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const edge = Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y), lit = Math.min(x, y) < Math.min(SIZE - 1 - x, SIZE - 1 - y)
    if (edge > 3) continue
    const c = edge === 0 ? [12, 12, 14] : lit ? [176, 172, 160] : [74, 72, 70]
    for (let k = 0; k < 3; k++) rgb[(y * SIZE + x) * 3 + k] = edge === 3 ? rgb[(y * SIZE + x) * 3 + k] * 0.5 : c[k]
  }
  return rgb
}

// Gates are drawn open, which tells them from walls.
async function icon(name, yaw, far, race) {
  const eye = [0, -far * 0.62, far * 0.88], look = [0, 0, far > 500 ? 30 : 58]
  const { rgb } = await scene([{ model: files[fileOf(race, name)], textures: TEXTURES, at: [0, 0], yaw, time: name.startsWith('gate') ? OPEN[1] : 0 }],
    { eye, look, width: SIZE, height: SIZE, zoom: 3.1, ground: [34, 42, 58], grid: false, team: [200, 30, 30] })
  return framed(rgb)
}

// A thing in front of a backdrop. from and to are the part of its height to show, tilt how far the camera looks down.
async function portrait(model, { textures, tint, back, yaw = 270, from = 0, to = 1, tilt = 0.45, room = 1.08 }) {
  const time = standing(model), box = bounds(model, time), high = box[5] - Math.max(0, box[2]), low = Math.max(0, box[2])
  const wide = Math.max(box[3] - box[0], box[4] - box[1])
  const middle = low + high * (from + to) / 2, half = Math.max(high * (to - from), from ? 0 : wide * 0.85) / 2 * room, zoom = 4, far = half * zoom
  const N = 4, big = SIZE * N // drawn large and averaged, or fine textures turn into noise
  const { rgb } = await scene([{ model, textures, tint, at: [0, 0], yaw, time }],
    { eye: [0, -far * Math.cos(tilt), middle + far * Math.sin(tilt)], look: [0, 0, middle], width: big, height: big, zoom, back, team: [200, 30, 30] })
  const small = Buffer.alloc(SIZE * SIZE * 3)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) for (let k = 0; k < 3; k++) {
    let sum = 0
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) sum += rgb[((y * N + j) * big + x * N + i) * 3 + k]
    small[(y * SIZE + x) * 3 + k] = Math.min(255, sum / N / N * 1.15)
  }
  return framed(small)
}
const TOWER_BACK = { shot: STEEL, siege: SAND, splash: WINE, slow: SEA, air: DUSK }

async function main() {
  const folder = process.argv[2], rows = [], walls = []
  const save = (name, rgb) => { fs.writeFileSync(path.join(OUT, `BTNEg${name}.blp`), texture(SIZE, (x, y) => [...rgb.subarray((y * SIZE + x) * 3, (y * SIZE + x) * 3 + 3)]).blp); return rgb }
  const things = []
  for (const [id, [file, tint, back, yaw, whole]] of Object.entries(DRAWN)) {
    const own = /^\d\//.test(file) && OWN[file[0]], model = own ? own.files[own.fileOf(file.slice(2))] : await game(file + '.mdx')
    if (!model) throw new Error('no model ' + file)
    const look = whole ? { tint, back, yaw } : yaw ? { tint, back, yaw, from: 0.12, to: 1.02, tilt: 0.2, room: 1.1 } : { tint, back }
    things.push([id, await portrait(model, own ? { ...look, textures: own.TEXTURES } : look)])
  }
  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })
  things.forEach(([id, rgb]) => save('-' + id, rgb))
  for (const race of RACES) {
    const row = []
    for (const id of [1, 2, 3].flatMap((n) => Object.keys(SHAPES).map((s) => s + n))) {
      const shape = SHAPES[id[0]]
      row.push(save(race + id, await icon(shape[0] + id[1], shape[1], shape[2], race)))
    }
    walls.push(row)
    const towers = []
    for (const kind of KIND_NAMES) for (const n of [1, 2, 3]) {
      towers.push(save(race + kind + n, await portrait(files[fileOf(race, kind + n)], { textures: TEXTURES, back: TOWER_BACK[kind], from: 0.3, to: 1, tilt: 0.42, yaw: 290, room: 1.12 })))
    }
    rows.push(towers)
  }
  if (!folder) return
  const sheet = (name, rows, big = 1) => {
    const s = SIZE * big, W = Math.max(...rows.map((r) => r.length)) * s, all = Buffer.alloc(W * rows.length * s * 3)
    rows.forEach((row, r) => row.forEach((rgb, c) => { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (Math.floor(y / big) * SIZE + Math.floor(x / big)) * 3; rgb.copy(all, ((r * s + y) * W + c * s + x) * 3, i, i + 3) } }))
    fs.writeFileSync(path.join(folder, name), png(W, rows.length * s, all))
  }
  sheet('towers.png', rows); sheet('walls.png', walls)
  sheet('units.png', Array.from({ length: Math.ceil(things.length / 8) }, (_, i) => things.slice(i * 8, i * 8 + 8).map((t) => t[1])), 2)
}
main()
