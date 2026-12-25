// Draws the text of maps/<map>/loading.json as the two columns of the loading screen, loading-left.blp and
// loading-right.blp. Run it after changing the text. Needs rsvg-convert, ffmpeg and a font.
// Usage: node scripts/loading-text.js endless-gold
const fs = require('fs'), os = require('os'), path = require('path')
const { execFileSync } = require('child_process')
const blp = require('./blp')
const dir = path.join(__dirname, '..', 'maps', process.argv[2])
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loading-'))
fs.writeFileSync(tmp + '/fonts.conf', `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>/usr/share/fonts-droid-fallback</dir><dir>/usr/share/fonts</dir><cachedir>${tmp}</cachedir></fontconfig>`)
const W = 512, H = 717, COLUMN = 360, HEIGHT = 756, LINE = 24.5 // drawn in pixels of a 1080p screen, then scaled to their place in the picture that build.js makes
const wrap = (text, max) => text.split(' ').reduce((lines, word) => {
  const last = lines[lines.length - 1]
  if (last && (last + ' ' + word).length <= max) lines[lines.length - 1] += ' ' + word
  else lines.push(word)
  return lines
}, [])
const palette = [...Array(128).keys()].map((i) => [i * 2, i * 2, i * 2]).concat([...Array(128).keys()].map((i) => [i * 2, Math.round(i * 1.6), 0]))
for (const [side, texts] of Object.entries(JSON.parse(fs.readFileSync(dir + '/loading.json', 'utf8')))) {
  let y = 22
  const out = []
  for (const text of texts) {
    if (!text) { y += LINE * 0.55; continue }
    const title = text.startsWith('# ')
    for (const line of wrap(title ? text.slice(2) : text, 44)) {
      out.push(`<text x="4" y="${y}" font-size="${title ? 21 : 18.5}" ${title ? 'font-weight="bold" fill="#fc0"' : 'fill="#ddd"'}>${line}</text>`)
      y += LINE
    }
  }
  if (y > HEIGHT) throw new Error(side + ' is too long: ' + y)
  fs.writeFileSync(tmp + '/a.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${COLUMN} ${HEIGHT}" preserveAspectRatio="none"><rect width="100%" height="100%"/><g font-family="Droid Sans Fallback">${out.join('')}</g></svg>`)
  execFileSync('rsvg-convert', [tmp + '/a.svg', '-o', tmp + '/a.png'], { env: { ...process.env, FONTCONFIG_FILE: tmp + '/fonts.conf' } })
  const rgb = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', tmp + '/a.png', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 })
  const pixels = Buffer.alloc(W * H)
  for (let i = 0; i < pixels.length; i++) pixels[i] = (rgb[i * 3] - rgb[i * 3 + 2] > 24 ? 128 : 0) + (rgb[i * 3] >> 1)
  fs.writeFileSync(`${dir}/loading-${side}.blp`, blp(W, H, palette, pixels))
  console.log(side, 'uses', Math.round(y), 'of', HEIGHT)
}
fs.rmSync(tmp, { recursive: true })
