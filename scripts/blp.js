// A BLP picture with a palette of up to 256 [r, g, b] colors and one byte per pixel.
module.exports = (width, height, palette, pixels) => {
  const head = Buffer.alloc(156 + 1024)
  head.write('BLP1', 0, 'latin1')
  ;[1, 0, width, height, 5, 0].forEach((v, i) => head.writeUInt32LE(v, 4 + i * 4)) // palette, no alpha, size, no alpha list, one size only
  head.writeUInt32LE(head.length, 28)
  head.writeUInt32LE(pixels.length, 92)
  palette.forEach(([r, g, b], i) => head.set([b, g, r, 255], 156 + i * 4))
  return Buffer.concat([head, pixels])
}
