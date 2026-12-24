// A BLP picture with a palette of up to 256 [r, g, b] colors and one byte per pixel.
// pixels is one buffer, or a list of them, each half the size of the one before (mipmaps, for textures).
module.exports = (width, height, palette, pixels) => {
  const levels = [pixels].flat()
  const head = Buffer.alloc(156 + 1024)
  head.write('BLP1', 0, 'latin1')
  ;[1, 0, width, height, 5, levels.length > 1 ? 1 : 0].forEach((v, i) => head.writeUInt32LE(v, 4 + i * 4)) // palette, no alpha, size, no alpha list, mipmaps
  let at = head.length
  levels.forEach((level, i) => {
    head.writeUInt32LE(at, 28 + i * 4)
    head.writeUInt32LE(level.length, 92 + i * 4)
    at += level.length
  })
  palette.forEach(([r, g, b], i) => head.set([b, g, r, 255], 156 + i * 4))
  return Buffer.concat([head, ...levels])
}
