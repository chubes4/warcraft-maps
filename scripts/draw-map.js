// Draws a labeled overview of Endless Gold as an SVG. Usage: node scripts/draw-map.js > map.svg
const fs = require('fs'), path = require('path')
const l = require('../maps/endless-gold/layout.js')
const source = fs.readFileSync(path.join(__dirname, 'build.js'), 'utf8')
const COLORS = eval('(' + source.match(/const GROUND_COLORS = (\{[\s\S]*?\n\})/)[1] + ')')
const S = 7, H = l.SIZE / 2, W = l.SIZE * S, out = []
const X = (x) => (x + H) * S, Y = (y) => (H - y) * S
const rect = (x, y, w, c) => out.push('<rect x="' + X(x) + '" y="' + Y(y + 1) + '" width="' + (w * S + 0.4) + '" height="' + (S + 0.4) + '" fill="' + c + '"/>')
const text = (x, y, size, c, t) => out.push('<text x="' + X(x) + '" y="' + Y(y) + '" font-size="' + size + '" fill="' + c + '" text-anchor="middle" stroke="#000" stroke-width="5" paint-order="stroke">' + t + '</text>')
const dot = (x, y, r, c) => out.push('<circle cx="' + X(x) + '" cy="' + Y(y) + '" r="' + r + '" fill="' + c + '" stroke="#000" stroke-width="2"/>')
const colorAt = (x, y) => {
  const cell = l.grid.get(x + ',' + y)
  return cell === 'T' ? '#182c18' : cell === '#' || cell === 'x' ? (l.height(x, y) > 1 ? '#2a2624' : '#5c5650') : cell === '^' ? (l.height(x, y) > 1 ? '#a33' : l.regionAt(x, y).tree === 'ITtw' && l.height(x, y) && x > 70 && y > 70 ? '#754' : '#d9b777') : cell === 'R' || cell === 'r' ? '#fff1c9' : 'rgb(' + COLORS[l.GROUND[l.groundAt(x, y)]].join() + ')'
}
for (let y = -H; y < H; y++) for (let x = -H; x < H;) {
  const c = colorAt(x, y), from = x
  while (x < H && colorAt(x, y) === c) x++
  rect(from, y, x - from, c)
}
for (const b of l.BASES) {
  const [mx, my] = l.middle(b)
  b.halls.forEach(([x, y], i) => {
    dot(mx + x, my + y, 13, '#3d8bff')
    dot(mx + b.mines[i][0][0], my + b.mines[i][0][1], 9, '#ffd21f')
  })
  text(mx, my + 4, 24, b.big ? '#8fe3ff' : '#fff', (l.BASES.indexOf(b) + 1) + '. ' + b.name.replace(/&/g, '&amp;'))
}
const [kx, ky] = l.middle(l.KING)
dot(kx, ky, 18, '#ff2b2b'); text(kx, ky + 4, 28, '#ff7a7a', 'Enemy King')
dot(l.CENTER_TILE[0], l.CENTER_TILE[1], 16, '#c44dff'); text(l.CENTER_TILE[0], l.CENTER_TILE[1] + 3, 26, '#e3b3ff', 'Legendary Shop')
const legend = [['#3d8bff', 'Town hall'], ['#ffd21f', 'Gold mine'], ['#ff2b2b', 'King'], ['#c44dff', 'Legendary Shop'], ['#182c18', 'Trees'], ['#5c5650', 'Ledges'], ['#d9b777', 'Platforms']]
out.push('<rect y="' + W + '" width="' + W + '" height="60" fill="#111"/>')
legend.forEach(([c, t], i) => out.push('<circle cx="' + (40 + i * 180) + '" cy="' + (W + 30) + '" r="11" fill="' + c + '" stroke="#888"/><text x="' + (58 + i * 180) + '" y="' + (W + 38) + '" font-size="22" fill="#fff">' + t + '</text>'))
out.push('<text x="' + (W - 20) + '" y="' + (W + 38) + '" font-size="22" fill="#fff" text-anchor="end">Blue name: one of the six biggest bases. Any base fits 2 in co-op.</text>')
console.log('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + (W + 60) + '" font-family="DejaVu Sans" font-weight="bold">' + out.join('') + '</svg>')
