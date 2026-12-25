// Saves the loading screen of the built map as a PNG, as a 1728 x 1080 window shows it. Usage: node scripts/preview-loading.js <folder>
const fs = require('fs'), path = require('path')
const { parsers } = require('mdx-m3-viewer-th'), { png } = require('./models/preview')
const map = new parsers.mpq.Archive()
map.load(new Uint8Array(fs.readFileSync(path.join(__dirname, '../dist/endless-gold.w3x'))))
const b = Buffer.from(map.get('LoadingScreen.blp').bytes()), [w, h] = [b.readUInt32LE(12), b.readUInt32LE(16)], from = b.readUInt32LE(28)
const W = 1728, H = 1080, out = Buffer.alloc(W * H * 3), N = 3
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) {
  let sum = 0
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) sum += b[156 + b[from + Math.floor((y + (j + 0.5) / N) * h / H) * w + Math.floor((x + (i + 0.5) / N) * w / W)] * 4 + 2 - k]
  out[(y * W + x) * 3 + k] = sum / N / N
}
fs.writeFileSync(path.join(process.argv[2], 'loading.png'), png(W, H, out))
