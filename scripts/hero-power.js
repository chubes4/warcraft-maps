// How strong a hero is without spells, auras and items: the square root of toughness times damage per second.
// Usage: node scripts/hero-power.js   lists the heroes from the middle of the map and the titans against the race heroes.
const objects = require('../maps/endless-gold/objects')
const { LEGENDS, LEGEND_DAMAGE, LEGEND_LATE } = require('../maps/endless-gold/legends')
const ATTACKS = require('../maps/endless-gold/hero-attacks.json') // from scripts/hero-attacks.py
const LEVELS = [1, 2, 3, 5, 7, 10, 15, 20, 30, 50, 75, 100]
const list = (name) => objects.lua.match(new RegExp(`^${name} = .*`, 'm'))[0].match(/"\w{4}"/g).map((s) => s.slice(1, -1))

function hero(id) {
  const key = Object.keys(objects.units.custom).find((k) => k.startsWith(id + ':'))
  const h = { id, ...ATTACKS[key ? key.split(':')[1] : id] }
  for (const m of key ? objects.units.custom[key] : objects.units.original[id]) if (/^(ustr|uagi|uint|ustp|uagp|uinp|uhpm|udef|upra|ua1[cbds])$/.test(m.id)) h[m.id] = m.value
  h.shot = LEGENDS.find((l) => l.id === id)?.shot || 1 // what the script leaves of each attack
  return h
}
function power(h, level) {
  const [str, agi, int] = [['ustr', 'ustp'], ['uagi', 'uagp'], ['uint', 'uinp']].map(([start, each]) => h[start] + h[each] * (level - 1))
  const armor = h.udef - 2 + 0.3 * agi, health = (h.uhpm + 25 * str) * (armor < 0 ? 1 / (2 - 0.94 ** -armor) : 1 + 0.06 * armor)
  const damage = (h.ua1b + { STR: str, AGI: agi, INT: int }[h.upra] + h.ua1d * (h.ua1s + 1) / 2) * h.shot * (1 + 0.02 * agi) / h.ua1c
  const bonus = LEGENDS.some((l) => l.id === h.id) ? 1 + Math.min(LEGEND_DAMAGE.most, LEGEND_DAMAGE.each * level) : 1
  return Math.sqrt(health * damage * bonus)
}
const RACE = list('RACE_HEROES').map(hero)
// Against the average race hero with the same main attribute, at the same level.
// The same with the extra growth after level 50, for the heroes that have it.
function late(id, level) {
  const h = hero(id), main = { STR: 'ustr', AGI: 'uagi', INT: 'uint' }[h.upra]
  return against(id, level, { ...h, [main]: h[main] + Math.max(0, level - LEGEND_LATE.after) * LEGEND_LATE[h.upra] })
}
function against(id, level, h = hero(id)) {
  const same = RACE.filter((r) => r.upra === h.upra)
  return power(h, level) / (same.reduce((sum, r) => sum + power(r, level), 0) / same.length)
}
module.exports = { LEVELS, hero, against, late, titans: Object.keys(objects.units.custom).map((k) => k.slice(0, 4)).filter((id) => /^O0T/.test(id) && !LEGENDS.some((h) => h.id === id) && objects.units.custom[Object.keys(objects.units.custom).find((k) => k.startsWith(id + ':'))].some((m) => m.id === 'ustp')) }
if (require.main === module) for (const [id, name] of [...LEGENDS.map((h) => [h.id, h.name]), ...module.exports.titans.map((t) => [t, 'titan'])]) console.log(id, name, LEVELS.map((l) => against(id, l).toFixed(3)).join(' '), name === 'titan' ? '' : `with late growth ${[60, 75, 100].map((l) => late(id, l).toFixed(2)).join(' ')}`)
