// Draws models to a PNG, roughly as the game's camera sees them. Reads our models and the game's own.
// const { scene, png, game } = require('./models/preview')
// scene([{ model: bytes, textures: { path: { size, rgb } }, at: [x, y], yaw: 270, scale: 1 }], { eye, look, width, height })
// It shows the first pose, without shadows. Whether a model works in the game only the game can tell.
const zlib = require('zlib'), fs = require('fs'), os = require('os'), path = require('path')
const { parsers } = require('mdx-m3-viewer-th')
const CDN = 'https://cdn.hiveworkshop.com/assets/wc3/war3.w3mod/'
const CACHE = path.join(os.tmpdir(), 'war3-preview')

// A file of the game, by its path. Needs the internet the first time.
async function game(file) {
  const name = file.replace(/\\/g, '/').toLowerCase(), saved = path.join(CACHE, name.replace(/\//g, '_'))
  if (fs.existsSync(saved)) return fs.readFileSync(saved)
  const answer = await fetch(CDN + name)
  if (!answer.ok) return null
  fs.mkdirSync(CACHE, { recursive: true })
  const bytes = Buffer.from(await answer.arrayBuffer())
  fs.writeFileSync(saved, bytes)
  return bytes
}
async function gameTexture(file) {
  const bytes = await game(file.replace(/\.(blp|tga|dds)$/i, '.dds'))
  if (!bytes) return null
  const image = new parsers.dds.Image()
  image.load(new Uint8Array(bytes))
  const { width, height, data } = image.getMipmap(0)
  return { width, height, data }
}

// Parts of a model: corners, normals, texture places, triangles, and how each is painted. Works for all versions.
function read(b) {
  const parts = [], textures = [], materials = []
  const version = b.readUInt32LE(12)
  for (let i = 4; i + 8 <= b.length;) {
    const tag = b.toString('latin1', i, i + 4), size = b.readUInt32LE(i + 4), from = i + 8, end = from + size
    if (tag === 'TEXS') for (let t = from; t < end; t += 268) textures.push({ team: b.readUInt32LE(t), path: b.toString('latin1', t + 4, t + 264).replace(/\0.*/s, '') })
    if (tag === 'MTLS') {
      for (let m = from; m < end; m += b.readUInt32LE(m)) {
        const layer = b.indexOf('LAYS', m) + 8
        materials.push({ filter: b.readUInt32LE(layer + 4), flags: b.readUInt32LE(layer + 8), texture: b.readInt32LE(layer + 12) })
      }
    }
    if (tag === 'GEOS') {
      for (let g = from; g < end; g += b.readUInt32LE(g)) {
        const stop = g + b.readUInt32LE(g)
        const list = (name, each, reader, width) => {
          const at = b.indexOf(name, g)
          if (at < 0 || at >= stop) return []
          return Array.from({ length: b.readUInt32LE(at + 4) * each }, (_, n) => b[reader](at + 8 + n * width))
        }
        const mats = b.indexOf('MATS', g), count = b.readUInt32LE(mats + 4)
        parts.push({ version, points: list('VRTX', 3, 'readFloatLE', 4), normals: list('NRMS', 3, 'readFloatLE', 4), faces: list('PVTX', 1, 'readUInt16LE', 2),
          uvs: list('UVBS', 2, 'readFloatLE', 4), material: b.readUInt32LE(mats + 8 + count * 4) })
      }
    }
    i = end
  }
  return parts.map((p) => ({ ...p, look: materials[p.material], texture: textures[materials[p.material].texture] }))
}

function png(width, height, rgb) {
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc = (b) => { let c = 0xffffffff; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (tag, body) => { const t = Buffer.concat([Buffer.from(tag), body]), n = Buffer.alloc(4), e = Buffer.alloc(4); n.writeUInt32BE(body.length); e.writeUInt32BE(crc(t)); return Buffer.concat([n, t, e]) }
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2
  const rows = Buffer.alloc(height * (width * 3 + 1))
  for (let y = 0; y < height; y++) rgb.copy(rows, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}

const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

async function scene(things, { eye, look, width = 1200, height = 700, zoom = 1.6, team = [200, 20, 20], ground = [70, 84, 48] }) {
  const S = 2, W = width * S, H = height * S // drawn twice as large, then averaged
  const color = new Float32Array(W * H * 3), depth = new Float32Array(W * H).fill(1e9)
  const front = unit(look.map((v, i) => v - eye[i])), right = unit(cross(front, [0, 0, 1])), up = cross(right, front)
  const project = (p) => { const d = p.map((v, i) => v - eye[i]), z = dot(d, front); return [W / 2 + (dot(d, right) / z) * W * zoom / 2, H / 2 - (dot(d, up) / z) * W * zoom / 2, z] }
  const sun = unit([-0.45, -0.55, 0.75])
  // The ground, with a line every build square and a stronger one every tile.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const ray = front.map((v, i) => v + right[i] * ((x - W / 2) / (W * zoom / 2)) - up[i] * ((y - H / 2) / (W * zoom / 2))), n = (y * W + x) * 3
      const t = -eye[2] / ray[2]
      if (!(t > 0) || t > 6000) { color.set([28, 30, 38], n); continue }
      const gx = eye[0] + ray[0] * t, gy = eye[1] + ray[1] * t, near = (v, s) => Math.abs(v / s - Math.round(v / s)) * s < 1
      const f = near(gx, 128) || near(gy, 128) ? 0.72 : near(gx, 64) || near(gy, 64) ? 0.88 : 1
      color.set(ground.map((v) => v * f), n)
      depth[y * W + x] = t * dot(ray, front) + 0.5
    }
  }
  const later = []
  let backwards = 0, faces = 0
  for (const { model, textures = {}, at, yaw = 270, scale = 1 } of things) {
    const c = Math.cos(yaw * Math.PI / 180) * scale, s = Math.sin(yaw * Math.PI / 180) * scale
    const turn = ([x, y, z]) => [x * c - y * s, x * s + y * c, z * scale]
    for (const part of read(model)) {
      const own = part.texture && textures[part.texture.path]
      const picture = own ? { width: own.size, height: own.size, at: (i) => own.rgb[i], alpha: () => 255 } : part.texture.path ? await gameTexture(part.texture.path).then((t) => t && { ...t, at: (i) => [t.data[i * 4], t.data[i * 4 + 1], t.data[i * 4 + 2]], alpha: (i) => t.data[i * 4 + 3] }) : null
      const draw = (glow) => {
        for (let f = 0; f < part.faces.length; f += 3) {
          const ids = part.faces.slice(f, f + 3), local = ids.map((i) => part.points.slice(i * 3, i * 3 + 3))
          const world = local.map((p) => { const [x, y, z] = turn(p); return [x + at[0], y + at[1], z] })
          const flat = cross(world[1].map((v, i) => v - world[0][i]), world[2].map((v, i) => v - world[0][i]))
          const normals = ids.map((i) => unit(turn(part.normals.slice(i * 3, i * 3 + 3))))
          faces++; if (dot(flat, normals[0]) < 0) backwards++
          if (dot(flat, world[0].map((v, i) => v - eye[i])) >= 0 && !(part.look.flags & 16)) continue // the back
          const [a, b, d] = world.map(project)
          if (a[2] < 10 || b[2] < 10 || d[2] < 10) continue
          const area = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
          if (!area) continue
          const uv = ids.map((i) => part.uvs.slice(i * 2, i * 2 + 2)), light = normals.map((n) => (part.look.flags & 1 ? 1 : 0.5 + 0.75 * Math.max(0, dot(n, sun))))
          for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))); y <= Math.min(H - 1, Math.max(a[1], b[1], d[1])); y++) {
            for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))); x <= Math.min(W - 1, Math.max(a[0], b[0], d[0])); x++) {
              const v = ((x + 0.5 - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y + 0.5 - a[1])) / area, w = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (x + 0.5 - a[0]) * (b[1] - a[1])) / area, u = 1 - v - w
              if (u < 0 || v < 0 || w < 0) continue
              const z = 1 / (u / a[2] + v / b[2] + w / d[2]), n = y * W + x
              if (z >= depth[n]) continue
              const share = [u * z / a[2], v * z / b[2], w * z / d[2]]
              let paint = team
              if (picture) {
                const wrap = (t, size) => ((Math.floor(t * size) % size) + size) % size
                const i = wrap(share.reduce((q, r, k) => q + r * uv[k][1], 0), picture.height) * picture.width + wrap(share.reduce((q, r, k) => q + r * uv[k][0], 0), picture.width)
                if (part.look.filter && !glow && picture.alpha(i) < 128) continue
                paint = picture.at(i)
              }
              const l = share.reduce((q, r, k) => q + r * light[k], 0)
              for (let k = 0; k < 3; k++) color[n * 3 + k] = glow ? color[n * 3 + k] + paint[k] : paint[k] * l
              if (!glow) depth[n] = z
            }
          }
        }
      }
      if (part.look.filter >= 3) later.push(() => draw(true))
      else draw(false)
    }
  }
  later.forEach((draw) => draw())
  const out = Buffer.alloc(width * height * 3)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let k = 0; k < 3; k++) {
    let sum = 0
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) sum += Math.min(255, color[((y * S + j) * W + x * S + i) * 3 + k])
    out[(y * width + x) * 3 + k] = sum / S / S
  }
  return { image: png(width, height, out), backwards, faces }
}

module.exports = { scene, game, png }
