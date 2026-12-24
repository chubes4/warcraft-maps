// Usage: node scripts/click-areas.js <map>. Some of the game's models have no collision shape, so units that
// wear them cannot be clicked. This saves copies with a box added in maps/<map>/models/, which objects.js uses.
// Run it again after giving a unit a new model. It needs the internet, the build does not.
const fs = require('fs')
const path = require('path')
const dir = path.join(__dirname, '..', 'maps', process.argv[2])
const out = path.join(dir, 'models')
const CDN = 'https://cdn.hiveworkshop.com/assets/wc3/war3.w3mod/'
const { units, modelFile } = require(path.join(dir, 'objects.js'))

function chunks(b) {
  const list = []
  for (let i = 4; i + 8 <= b.length;) {
    const size = b.readUInt32LE(i + 4)
    list.push({ tag: b.toString('latin1', i, i + 4), body: b.subarray(i + 8, i + 8 + size) })
    i += 8 + size
  }
  return list
}
// The box around the model as it stands, or around all its points when that is not given.
function bounds(list) {
  const seqs = list.find((c) => c.tag === 'SEQS')?.body || Buffer.alloc(0)
  for (let i = 0; i < seqs.length; i += 132) {
    const name = seqs.toString('latin1', i, i + 80)
    const box = Array.from({ length: 6 }, (_, n) => seqs.readFloatLE(i + 108 + n * 4))
    if (/^stand/i.test(name) && box[3] - box[0] > 20 && box[4] - box[1] > 20 && box[5] > 20) return box
  }
  const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], geos = list.find((c) => c.tag === 'GEOS').body
  for (let i = geos.indexOf('VRTX'); i >= 0; i = geos.indexOf('VRTX', i + 4)) {
    for (let n = 0, count = geos.readUInt32LE(i + 4); n < count * 3; n++) {
      const v = geos.readFloatLE(i + 8 + n * 4)
      box[n % 3] = Math.min(box[n % 3], v)
      box[3 + n % 3] = Math.max(box[3 + n % 3], v)
    }
  }
  return box
}
function addBox(b) {
  const list = chunks(b)
  if (list.some((c) => c.tag === 'CLID')) return null
  const box = bounds(list)
  box[2] = Math.max(0, box[2])
  let pivots = list.find((c) => c.tag === 'PIVT')
  if (!pivots) list.push(pivots = { tag: 'PIVT', body: Buffer.alloc(0) })
  const shape = Buffer.alloc(124)
  shape.writeUInt32LE(96, 0)
  shape.write('ClickArea', 4, 'latin1')
  shape.writeInt32LE(pivots.body.length / 12, 84) // every node has a pivot, so this is the next free number
  shape.writeInt32LE(-1, 88) // no parent
  shape.writeUInt32LE(8192, 92) // a collision shape
  shape.writeUInt32LE(0, 96) // a box
  box.forEach((v, n) => shape.writeFloatLE(v, 100 + n * 4))
  pivots.body = Buffer.concat([pivots.body, Buffer.alloc(12)])
  list.push({ tag: 'CLID', body: shape })
  return { box, data: Buffer.concat([Buffer.from('MDLX'), ...list.flatMap(({ tag, body }) => {
    const head = Buffer.alloc(8)
    head.write(tag, 0, 'latin1')
    head.writeUInt32LE(body.length, 4)
    return [head, body]
  })]) }
}

async function main() {
  fs.mkdirSync(out, { recursive: true })
  const models = new Set([units.original, units.custom].flatMap((t) => Object.values(t)).flat().filter((m) => m.id === 'umdl').map((m) => m.value))
  for (const model of [...models].sort()) {
    if (model.startsWith('war3mapImported')) continue
    const url = CDN + model.replace(/\\/g, '/').replace(/\.md[lx]$/i, '').toLowerCase() + '.mdx'
    const answer = await fetch(url)
    if (!answer.ok) { console.log('not found: ' + model); continue }
    const made = addBox(Buffer.from(await answer.arrayBuffer()))
    if (!made) continue
    fs.writeFileSync(path.join(out, modelFile(model)), made.data)
    console.log(modelFile(model), made.data.length, made.box.map(Math.round).join(' '))
  }
}
main()
