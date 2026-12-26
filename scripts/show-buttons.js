// Prints the button layout of every forge, first town hall and army building: node scripts/show-buttons.js [race letters]
const o = require('../maps/endless-gold/objects'), STOCK = require('../maps/endless-gold/stock-research.json'), LISTS = require('../maps/endless-gold/stock-upgrades.json')
const { STOCK_COLUMN } = require('../maps/endless-gold/button-layout'), { ELITES } = require('../maps/endless-gold/elites')
const names = Object.assign({}, ...Object.values(require('../maps/endless-gold/stock-icons.json')).map((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v[0]]))))
const find = (t, id) => { const k = Object.keys(t.custom).find((x) => x.startsWith(id + ':')); return [k ? k.split(':')[1] : id, k ? t.custom[k] : t.original[id] || []] }
const get = (mods, f) => mods.filter((m) => m.id === f).pop()?.value, first = (mods, f) => mods.find((m) => m.id === f)?.value
function card(at) {
  const mods = find(o.units, at)[1], grid = [0, 1, 2].map(() => ['', '', '', '']), clashes = []
  const put = (x, y, text) => { if (grid[y][x]) clashes.push(`${text} / ${grid[y][x]}`); grid[y][x] = grid[y][x] ? grid[y][x] + '+' + text : text }
  for (const id of (get(mods, 'utra') || '').split(',').filter(Boolean)) { const [base, m] = find(o.units, id); put(get(m, 'ubpx') ?? STOCK_COLUMN[base] ?? 0, get(m, 'ubpy') ?? 0, get(m, 'unam') || names[id] || id) }
  for (const id of (get(mods, 'ures') ?? LISTS[at].researches).split(',').filter(Boolean)) { const m = find(o.upgrades, id)[1], [x, y] = get(m, 'gbpx') === undefined ? STOCK[id].place.split(',') : [get(m, 'gbpx'), get(m, 'gbpy')]; put(x, y, '*' + (first(m, 'gnam') || names[id] || id)) }
  return { grid, clashes }
}
module.exports = { card }
if (require.main === module) {
  const wanted = process.argv[2] || 'HOEUBNMDPQSY', letter = (id) => (/^o[A-Z]/.test(id) ? id[1] : id[0].toUpperCase())
  for (const at of ['htow', 'ogre', 'etol', 'unpl', 'oBh1', ...o.forges, ...ELITES.map((e) => e.at)].filter((id) => wanted.includes(letter(id)))) {
    const { grid, clashes } = card(at)
    console.log(`\n${at}${clashes.length ? '  CLASH ' + clashes.join('; ') : ''}`)
    for (const row of grid) console.log('  ' + row.map((t) => t.slice(0, 24).padEnd(25)).join('|'))
  }
}
