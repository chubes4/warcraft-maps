// Draws the text of maps/<map>/loading.json as the two columns of the loading screen, loading-left.blp and
// loading-right.blp. Run it after changing the text. Needs rsvg-convert, ffmpeg and a font.
// Usage: node scripts/loading-text.js endless-gold
const fs = require('fs'), os = require('os'), path = require('path')
const { execFileSync } = require('child_process')
const blp = require('./blp')
const dir = path.join(__dirname, '..', 'maps', process.argv[2])
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loading-'))
fs.writeFileSync(tmp + '/fonts.conf', `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>/usr/share/fonts</dir><cachedir>${tmp}</cachedir></fontconfig>`)
// Drawn in pixels of a 1728 x 1080 (16:10) screen, then scaled to their place in the picture that build.js makes. The game
// stretches the picture over the whole window, so on 16:9 it gets a little wider and on narrower screens a little slimmer.
const { width: W, height: H } = require('./loading-layout').TEXT
const COLUMN = W * 1728 / 2048, HEIGHT = H * 1080 / 1024, LINE = 34, FONT = 28, TITLE = 31, CHARS = 41
const wrap = (text, max) => text.split(' ').reduce((lines, word) => {
  const last = lines[lines.length - 1]
  if (last && (last + ' ' + word).length <= max) lines[lines.length - 1] += ' ' + word
  else lines.push(word)
  return lines
}, [])
const palette = [...Array(128).keys()].map((i) => [i * 2, i * 2, i * 2]).concat([...Array(128).keys()].map((i) => [i * 2, Math.round(i * 1.6), 0]))
for (const [side, texts] of Object.entries(JSON.parse(fs.readFileSync(dir + '/loading.json', 'utf8')))) {
  let y = 30
  const out = []
  for (const text of texts) {
    if (!text) { y += LINE * 0.4; continue }
    const title = text.startsWith('# ')
    for (const line of wrap(title ? text.slice(2) : text, CHARS)) {
      out.push(`<text x="4" y="${y}" font-size="${title ? TITLE : FONT}" ${title ? 'font-weight="bold" fill="#fc0"' : 'fill="#fff"'}>${line}</text>`)
      y += LINE
    }
  }
  if (y - LINE + 8 > HEIGHT) throw new Error(side + ' is too long: ' + y)
  fs.writeFileSync(tmp + '/a.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${COLUMN} ${HEIGHT}" preserveAspectRatio="none"><rect width="100%" height="100%"/><g font-family="Liberation Sans">${out.join('')}</g></svg>`)
  execFileSync('rsvg-convert', [tmp + '/a.svg', '-o', tmp + '/a.png'], { env: { ...process.env, FONTCONFIG_FILE: tmp + '/fonts.conf' } })
  const rgb = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', tmp + '/a.png', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 })
  for (let y = 0; y < H; y++) if (rgb[(y * W + W - 1) * 3] > 24) throw new Error(side + ' has a line that is too wide')
  const pixels = Buffer.alloc(W * H)
  for (let i = 0; i < pixels.length; i++) pixels[i] = (rgb[i * 3] - rgb[i * 3 + 2] > 24 ? 128 : 0) + (rgb[i * 3] >> 1)
  fs.writeFileSync(`${dir}/loading-${side}.blp`, blp(W, H, palette, pixels))
  console.log(side, 'uses', Math.round(y), 'of', HEIGHT)
}
fs.rmSync(tmp, { recursive: true })
