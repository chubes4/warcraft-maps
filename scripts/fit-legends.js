// Nudges the numbers of the heroes from the middle of the map in legends.js until each is 12.5-15% stronger than the average
// race hero of its kind at every level (Matt). Run it after new race heroes or changed attributes: node scripts/fit-legends.js
const fs = require('fs'), path = require('path')
const { LEVELS, hero, against } = require('./hero-power')
const { LEGENDS } = require('../maps/endless-gold/legends')
const GROWTH = 0.95 // HERO_GROWTH in objects.js
const STEP = { ustr: 1, uagi: 1, uint: 1, ustp: 0.05, uagp: 0.05, uinp: 0.05, uhpm: 5 }, KEYS = Object.keys(STEP)
const file = path.join(__dirname, '../maps/endless-gold/legends.js')
let source = fs.readFileSync(file, 'utf8')
const shown = (k, v) => Math.round((k.endsWith('p') ? v / GROWTH : v) * 100) / 100
const real = (h) => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, k in STEP && k.endsWith('p') ? Math.round(shown(k, v) * GROWTH * 100) / 100 : v]))
for (const legend of LEGENDS) {
  const start = hero(legend.id), strength = (h) => LEVELS.map((l) => against(h.id, l, real(h)))
  const main = { STR: 0, AGI: 1, INT: 2 }[start.upra]
  // He is a hero of his main attribute (Matt): it leads by 5 at the start and by a fifth per level. How far off that is:
  const wrong = (h) => KEYS.slice(0, 6).reduce((sum, k, i) => sum + (i % 3 === main ? 0 : i < 3 ? Math.max(0, h[k] + 5 - h[KEYS[main]]) : 5 * Math.max(0, h[k] * 1.2 - h[KEYS[main + 3]])), 0)
  // Far outside the middle of the band costs most, then every step away from the numbers he had.
  const cost = (h) => wrong(h) * 3 + strength(h).reduce((sum, x) => sum + Math.max(0, Math.abs(x - 1.1375) - 0.009) * 200, 0)
    + KEYS.reduce((sum, k) => sum + 0.02 * Math.abs(h[k] - start[k]) / (k === 'uhpm' ? 100 : Math.max(0.5, start[k] * 0.15)), 0)
  let now = start, best = cost(now), better = wrong(now) > 1e-9 || strength(now).some((x) => x < 1.126 || x > 1.149)
  while (better) {
    better = false
    for (const a of KEYS) for (const up of [-4, -2, -1, 1, 2, 4]) for (const b of [null, ...KEYS]) for (const also of b ? [-4, -2, -1, 1, 2, 4] : [0]) {
      const next = { ...now, [a]: now[a] + up * STEP[a] }
      if (b) next[b] += also * STEP[b]
      if (next.uhpm < 50 || KEYS.some((k) => next[k] <= 0)) continue
      const c = cost(next)
      if (c < best - 1e-9) { best = c; now = next; better = true }
    }
  }
  const at = source.indexOf(`{ id: '${legend.id}'`), from = source.indexOf('stats: {', at), to = source.indexOf('}', from) + 1
  if (now !== start) source = source.slice(0, from) + `stats: { ${KEYS.map((k) => `${k}: ${shown(k, now[k])}`).join(', ')} }` + source.slice(to)
  const s = strength(now)
  console.log(legend.name, Math.min(...s).toFixed(3), Math.max(...s).toFixed(3), now === start ? 'unchanged' : 'changed')
}
fs.writeFileSync(file, source)
