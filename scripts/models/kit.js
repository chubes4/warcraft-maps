// Builds Warcraft III models from code, in the classic format (version 800), which every patch reads.
// const m = new Model('Name'); m.material('iron', { texture: 'war3mapImported\\iron.blp' })
// m.box('iron', [x0, y0, z0], [x1, y1, z1]); m.save() gives the bytes of the .mdx file.
// Units: 128 is one map tile, 64 one build square. z is up. A building faces 270 degrees, so its long side in
// the game's x direction is y in the model.
const { parsers, utils } = require('mdx-m3-viewer-th')
const D = 'mdx-m3-viewer-th/dist/cjs/parsers/mdlx/'
const [Geoset, Material, Layer, Texture, Sequence, Bone, CollisionShape, GeosetAnimation, Attachment, ParticleEmitter2] =
  ['geoset', 'material', 'layer', 'texture', 'sequence', 'bone', 'collisionshape', 'geosetanimation', 'attachment', 'particleemitter2'].map((f) => require(D + f).default)
const { FloatAnimation, Vector3Animation, Vector4Animation } = require(D + 'animations')

const sub = (a, b) => a.map((v, i) => v - b[i])
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }
const FILTER = { solid: 0, cutout: 1, blend: 2, glow: 3 } // glow adds light to what is behind it
const STAND = [0, 3000], DEATH = [3500, 5500], OPEN = [6000, 6700], BIRTH = [7000, 9000]

class Model {
  constructor(name) {
    this.name = name
    this.materials = new Map() // name to { texture, team, filter, unlit, twoSided, tile, pulse }
    this.meshes = new Map() // one per material
    this.move = (p) => p
    this.doors = [] // { pivot, turn } for a door, or { pivot, parent, turns, moves, loop } for a joint
    this.clouds = []
    this.birth = false // true for a building, which rises out of the ground while it is built
    this.clips = [] // more animations: { name, range: [first, last], once, sunk }, in order of time, after OPEN
    this.door = 0 // 0 for parts that stand still, else the number of a door
  }

  // Everything added inside make() is a door leaf that turns around the upright line through pivot, by turn degrees,
  // in the animation "Death Alternate". That is the one the game plays to open a gate.
  leaf(pivot, turn, make) {
    this.doors.push({ pivot, turn })
    this.door = this.doors.length
    make()
    this.door = 0
    return this
  }

  // Everything added inside make() moves around pivot, on top of what it is part of. Joints can hold joints.
  // turns: [time, axis, degrees], moves: [time, [x, y, z]]. Times are within STAND, or within loop (in ms) for a
  // movement with a length of its own.
  joint(pivot, { turns = [], moves = [], loop }, make) {
    const parent = this.door, from = this.move(pivot), along = (v) => sub(this.move(pivot.map((p, i) => p + v[i])), from)
    this.doors.push({ pivot: from, parent, loop, turns: turns.map(([t, axis, angle]) => [t, unit(along(axis)), angle]), moves: moves.map(([t, v]) => [t, along(v)]) })
    this.door = this.doors.length
    make()
    this.door = parent
    return this
  }

  // Puffs that rise from a square around a point and fade out. Texture black at the edge, because it only adds light.
  // wind: [angle, rise] in degrees, the way they fly: 0 is along x, rise 90 is straight up. spread: how far they stray from it.
  // colors: three of them, from start to end, instead of color. Flames are smoke too.
  smoke(texture, at, { width, speed, life, rate, sizes, color, colors = [color, color, color], alpha, alphas = [0, alpha, 0], wind = [0, 90], spread = 25 }) {
    this.clouds.push({ texture, at: this.move(at), width, speed, life, rate, sizes, colors, alphas, wind, spread })
    return this
  }

  // tile: how many units one repeat of the texture covers. pulse: [low, high] brightness while standing.
  // team: true for the player's color instead of a texture.
  material(name, options) {
    this.materials.set(name, { filter: 'solid', tile: 64, ...options })
    this.meshes.set(name, { points: [], normals: [], uvs: [], faces: [], doors: [] })
    return this
  }

  // Everything added inside make() is placed by move, a function from point to point. Mirrors work too.
  place(move, make) {
    const before = this.move
    this.move = (p) => before(move(p))
    make()
    this.move = before
    return this
  }

  // A flat face, corners counterclockwise seen from outside. inner is a point behind it, which decides
  // the front, so mirrored parts come out right.
  face(material, corners, inner, uv) {
    const mesh = this.meshes.get(material), { tile } = this.materials.get(material)
    let pts = corners.filter((p, i) => Math.hypot(...sub(p, corners[(i + 1) % corners.length])) > 0.01)
    if (pts.length < 3) return this
    const flat = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))).map(Math.abs)
    // The texture is laid on from the side the face looks at most.
    const axis = flat.indexOf(Math.max(...flat))
    let uvs = uv || pts.map((p) => (axis === 2 ? [p[0] / tile, p[1] / tile] : [p[axis === 0 ? 1 : 0] / tile, -p[2] / tile]))
    let real = pts.map(this.move)
    let normal = unit(cross(sub(real[1], real[0]), sub(real[2], real[0])))
    const out = sub(real[0], this.move(inner))
    if (normal.reduce((s, v, i) => s + v * out[i], 0) < 0) { real = real.reverse(); uvs = [...uvs].reverse(); normal = normal.map((v) => -v) }
    const first = mesh.points.length
    mesh.points.push(...real); mesh.uvs.push(...uvs); real.forEach(() => { mesh.normals.push(normal); mesh.doors.push(this.door) })
    for (let i = 1; i + 1 < real.length; i++) mesh.faces.push(first, first + i, first + i + 1)
    return this
  }

  // A solid between two outlines with the same number of points. Give one point as top for a spike.
  solid(material, bottom, top, caps = [true, true]) {
    const upper = top.length === 1 ? bottom.map(() => top[0]) : top
    const all = [...bottom, ...upper], inner = [0, 1, 2].map((c) => all.reduce((s, p) => s + p[c], 0) / all.length)
    bottom.forEach((p, i) => { const j = (i + 1) % bottom.length; this.face(material, [p, bottom[j], upper[j], upper[i]], inner) })
    if (caps[0]) this.face(material, bottom, inner)
    if (caps[1] && top.length > 1) this.face(material, upper, inner)
    return this
  }

  // taper: how much of the bottom's size is left at the top, in x and y.
  box(material, [x0, y0, z0], [x1, y1, z1], taper = [1, 1]) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
    const ring = (z, [a, b]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [cx + (x - cx) * a, cy + (y - cy) * b, z])
    return this.solid(material, ring(z0, [1, 1]), ring(z1, taper), [z0 > 0, true])
  }

  // A round thing along a path of [point, radius]. The last radius may be 0 for a tip. Bends make horns.
  tube(material, path, sides = 6) {
    // The side is measured from one line for the whole path, or a ring would twist where it runs along that line.
    const ways = path.map((_, i) => unit(sub(path[Math.min(path.length - 1, i + 1)][0], path[Math.max(0, i - 1)][0])))
    const line = [[0, 1, 0], [1, 0, 0], [0, 0, 1]].find((l) => ways.every((w) => Math.abs(w.reduce((q, v, c) => q + v * l[c], 0)) < 0.9))
    const rings = path.map(([p, r], i) => {
      const a = path[Math.max(0, i - 1)][0], b = path[Math.min(path.length - 1, i + 1)][0], along = unit(sub(b, a))
      const side = unit(cross(along, line || (Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]))), up = cross(along, side)
      return r ? Array.from({ length: sides }, (_, n) => { const t = (n / sides) * 2 * Math.PI; return p.map((v, c) => v + (side[c] * Math.cos(t) + up[c] * Math.sin(t)) * r) }) : [p]
    })
    for (let i = 0; i + 1 < rings.length; i++) this.solid(material, rings[i], rings[i + 1], [i === 0, i + 2 === rings.length])
    return this
  }

  // A round body: center, sizes in x, y and z. Fewer sides look more like stone, more like fruit.
  ball(material, [x, y, z], [a, b, c], sides = 7, rows = 4) {
    const rings = Array.from({ length: rows + 1 }, (_, i) => {
      const t = (i / rows) * Math.PI, s = Math.sin(t), h = z - Math.cos(t) * c
      return i === 0 || i === rows ? [[x, y, h]] : Array.from({ length: sides }, (_, n) => { const u = ((n + i / 2) / sides) * 2 * Math.PI; return [x + Math.cos(u) * s * a, y + Math.sin(u) * s * b, h] })
    })
    const inner = [x, y, z]
    for (let i = 0; i < rows; i++) {
      const low = rings[i], up = rings[i + 1]
      for (let n = 0; n < sides; n++) {
        const at = (ring, k) => ring[k % ring.length]
        if (low.length > 1) this.face(material, [at(low, n), at(low, n + 1), at(up, n)], inner)
        if (up.length > 1) this.face(material, [at(low, n + 1), at(up, n + 1), at(up, n)], inner)
      }
    }
    return this
  }

  // A crystal: pointed at both ends, widest at a third of its height. foot is its lower tip.
  crystal(material, [x, y, z], radius, height, lean = [0, 0], sides = 5) {
    const ring = Array.from({ length: sides }, (_, n) => { const t = (n / sides) * 2 * Math.PI; return [x + Math.cos(t) * radius + lean[0] * 0.35, y + Math.sin(t) * radius + lean[1] * 0.35, z + height * 0.35] })
    return this.solid(material, ring, [[x + lean[0], y + lean[1], z + height]], [false, false]).solid(material, ring, [[x, y, z]], [false, false])
  }

  // A flat picture seen from both sides, for halos: two crossed squares. The whole texture fits once.
  halo(material, [x, y, z], w, h = w) {
    const uv = [[0, 1], [1, 1], [1, 0], [0, 0]]
    for (const [a, b] of [[w, 0], [0, w]]) this.face(material, [[x - a, y - b, z - h], [x + a, y + b, z - h], [x + a, y + b, z + h], [x - a, y - b, z + h]], [x - b, y - a, z], uv)
    return this
  }

  bounds() {
    const box = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]
    for (const { points } of this.meshes.values()) for (const p of points) p.forEach((v, c) => { box[0][c] = Math.min(box[0][c], v); box[1][c] = Math.max(box[1][c], v) })
    return box
  }

  // click: corners of the box that takes clicks, if it is not the whole model.
  // reach: how far particles fly, so the game keeps drawing the model while they are on the screen.
  build({ click: area, reach = 0 } = {}) {
    const model = new parsers.mdlx.Model(), [min, max] = area || this.bounds()
    const extent = (e) => { e.min.set(min.map((v) => v - reach)); e.max.set(max.map((v) => v + reach)); e.boundsRadius = Math.hypot(...max.map((v, i) => Math.max(v, -min[i]))) + reach; return e }
    Object.assign(model, { version: 800, name: this.name, blendTime: 150 })
    extent(model.extent)
    for (const [name, interval, once] of [['Stand', STAND, 0], ['Death', DEATH, 1], ...(this.doors.some((d) => !d.turns) ? [['Death Alternate', OPEN, 1]] : []), ...(this.birth ? [['Birth', BIRTH, 1]] : []), ...this.clips.map((c) => [c.name, c.range, c.once ? 1 : 0])]) {
      const s = new Sequence()
      Object.assign(s, { name, nonLooping: once })
      s.interval.set(interval)
      extent(s.extent)
      model.sequences.push(s)
    }
    // One bone. When the building dies, everything sinks into the ground.
    const bone = new Bone(), sink = new Vector3Animation()
    Object.assign(bone, { name: 'Bone_Root', objectId: 0, parentId: -1, geosetId: -1, geosetAnimationId: -1 })
    if (this.birth && this.clips.length) throw new Error(this.name + ': clips use the time of the birth animation')
    Object.assign(sink, { name: 'KGTR', interpolationType: 1, frames: [STAND[0], STAND[1], DEATH[0], DEATH[1], OPEN[0], OPEN[1], ...(this.birth ? BIRTH : []), ...this.clips.flatMap((c) => c.range)],
      values: [0, 0, 0, -max[2] - 20, 0, 0, ...(this.birth ? [-max[2] - 20, 0] : []), ...this.clips.flatMap((c) => (c.sunk ? [-max[2] - 20, -max[2] - 20] : [0, 0]))].map((z) => new Float32Array([0, 0, z])) })
    bone.animations.push(sink)
    model.bones.push(bone)
    model.pivotPoints.push(new Float32Array(3))
    this.doors.forEach(({ pivot, turn, parent, turns, moves, loop }, i) => {
      if (turns) {
        const limb = new Bone(), clock = loop ? model.globalSequences.push(loop) - 1 : -1
        Object.assign(limb, { name: 'Bone_Joint' + (i + 1), objectId: i + 1, parentId: parent, geosetId: -1, geosetAnimationId: -1 })
        const track = (Kind, name, keys, value) => keys.length && limb.animations.push(Object.assign(new Kind(), { name, interpolationType: 1, globalSequenceId: clock, frames: keys.map((k) => k[0]), values: keys.map(value) }))
        track(Vector3Animation, 'KGTR', moves, ([, v]) => Float32Array.from(v))
        track(Vector4Animation, 'KGRT', turns, ([, axis, angle]) => { const a = (angle * Math.PI) / 360; return Float32Array.from([...axis.map((v) => v * Math.sin(a)), Math.cos(a)]) })
        model.bones.push(limb)
        model.pivotPoints.push(new Float32Array(pivot))
        return
      }
      const hinge = new Bone(), swing = new Vector4Animation(), half = (turn * Math.PI) / 360
      Object.assign(hinge, { name: 'Bone_Door' + (i + 1), objectId: i + 1, parentId: 0, geosetId: -1, geosetAnimationId: -1 })
      Object.assign(swing, { name: 'KGRT', interpolationType: 1, frames: [STAND[0], DEATH[0], OPEN[0], OPEN[0] + 500, OPEN[1]],
        values: [0, 0, 0, half, half].map((a) => new Float32Array([0, 0, Math.sin(a), Math.cos(a)])) })
      hinge.animations.push(swing)
      model.bones.push(hinge)
      model.pivotPoints.push(new Float32Array(pivot))
    })
    const used = [...this.meshes].filter(([, mesh]) => mesh.points.length)
    used.forEach(([name, mesh], id) => {
      const look = this.materials.get(name), bones = [...new Set(mesh.doors)], texture = new Texture(), layer = new Layer(), material = new Material(), g = new Geoset()
      Object.assign(texture, look.team ? { replaceableId: 1 } : { path: look.texture }, { wrapMode: 3 })
      model.textures.push(texture)
      layer.filterMode = FILTER[look.filter]
      layer.flags = (look.unlit || look.filter === 'glow' ? 1 : 0) | (look.twoSided ? 16 : 0)
      layer.textureId = id
      material.layers.push(layer)
      model.materials.push(material)
      Object.assign(g, {
        vertices: Float32Array.from(mesh.points.flat()), normals: Float32Array.from(mesh.normals.flat()), uvSets: [Float32Array.from(mesh.uvs.flat())],
        faceTypeGroups: Uint32Array.of(4), faceGroups: Uint32Array.of(mesh.faces.length), faces: Uint16Array.from(mesh.faces),
        vertexGroups: Uint8Array.from(mesh.doors.map((d) => bones.indexOf(d))), matrixGroups: Uint32Array.from(bones.map(() => 1)), matrixIndices: Uint32Array.from(bones), materialId: id,
        sequenceExtents: model.sequences.map((s) => s.extent),
      })
      extent(g.extent)
      model.geosets.push(g)
      if (!look.pulse) return
      const fade = new GeosetAnimation(), alpha = new FloatAnimation(), [low, high] = look.pulse
      fade.geosetId = id
      Object.assign(alpha, { name: 'KGAO', interpolationType: 1, frames: [STAND[0], (STAND[0] + STAND[1]) / 2, STAND[1], DEATH[0], DEATH[0] + 600, DEATH[1], OPEN[0], OPEN[1], BIRTH[0], BIRTH[1]],
        values: [low, high, low, low, 0, 0, high, high, high, high].map((v) => Float32Array.of(v)) })
      fade.animations.push(alpha)
      model.geosetAnimations.push(fade)
    })
    const node = (o, name) => { o.name = name; o.objectId = model.pivotPoints.length; o.parentId = -1; model.pivotPoints.push(new Float32Array(3)); return o }
    const click = node(new CollisionShape(), 'ClickArea') // without one a unit cannot be clicked
    click.vertices = [Float32Array.from([min[0], min[1], 0]), Float32Array.from(max)]
    const middle = node(new Attachment(), 'Origin Ref')
    middle.attachmentId = 0
    model.attachments.push(middle)
    model.collisionShapes.push(click)
    this.clouds.forEach((c, i) => {
      const puff = node(new ParticleEmitter2(), 'Smoke' + (i + 1)), texture = new Texture()
      model.pivotPoints[puff.objectId].set(c.at)
      Object.assign(texture, { path: c.texture, wrapMode: 0 })
      Object.assign(puff, { flags: 0x9000, speed: c.speed, variation: 0.3, latitude: c.spread, gravity: 0, lifeSpan: c.life, emissionRate: c.rate, width: c.width, length: c.width, filterMode: 1, rows: 1, columns: 1,
        headOrTail: 0, tailLength: 1, timeMiddle: 0.4, textureId: model.textures.push(texture) - 1 })
      puff.segmentColors.forEach((s, n) => s.set(c.colors[n]))
      puff.segmentAlphas.set(c.alphas)
      puff.segmentScaling.set(c.sizes)
      for (const interval of [...puff.headIntervals, ...puff.tailIntervals]) interval.set([0, 0, 1])
      if (c.wind[1] !== 90) { // they fly along the emitter's own z, so it is tipped over
        const [angle, half] = [(c.wind[0] * Math.PI) / 180, ((90 - c.wind[1]) * Math.PI) / 360], times = model.sequences.flatMap((s) => [...s.interval])
        puff.animations.push(Object.assign(new Vector4Animation(), { name: 'KGRT', interpolationType: 1, frames: times,
          values: times.map(() => Float32Array.of(-Math.sin(angle) * Math.sin(half), Math.cos(angle) * Math.sin(half), 0, Math.cos(half))) }))
      }
      model.particleEmitters2.push(puff)
    })
    return model
  }

  save(options) {
    const bytes = Buffer.from(this.build(options).saveMdx())
    const problems = check(bytes)
    if (problems.length) throw new Error(this.name + ' is not a sound model:\n' + problems.join('\n'))
    return bytes
  }
}

// Reads a model back and lists what is wrong with it.
function check(bytes) {
  const model = new parsers.mdlx.Model(), found = []
  model.load(new Uint8Array(bytes))
  const walk = (nodes, path) => nodes.forEach((n) => (n.type === 'node' ? walk(n.nodes, path + '/' + n.name) : ['error', 'severe'].includes(n.type) && found.push(n.type + path + ': ' + n.message)))
  walk(utils.mdlx.sanityTest(model).nodes, '')
  model.geosets.forEach((g, i) => {
    const count = g.vertices.length / 3
    if (count > 65535 || g.faces.some((f) => f >= count)) found.push('part ' + i + ' points past its corners')
    if (![...g.vertices, ...g.normals, ...g.uvSets[0]].every(Number.isFinite)) found.push('part ' + i + ' has a broken number')
  })
  return found
}

module.exports = { Model, check, OPEN, BIRTH }
