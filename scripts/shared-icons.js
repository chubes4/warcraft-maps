// Lists icons that stand for more than one thing within a race. Usage: node scripts/shared-icons.js [all]
// It starts at a race's worker and follows everything that it builds and that those train, research, sell and cast.
// One thing: objects with the same name (levels of an upgrade, a spell that two units have), a building and what it upgrades
// into, and the abilities for carrying items, which have no button.
const o = require('../maps/endless-gold/objects.js'), stock = require('../maps/endless-gold/stock-icons.json')
const TABLE = { unit: o.units, ability: o.abilities, upgrade: o.upgrades, item: o.items }
const ART = { unit: 'uico', ability: 'aart', upgrade: 'gar1', item: 'iico' }, NAME = { unit: 'unam', ability: 'anam', upgrade: 'gnam', item: 'unam' }
const LINKS = { unit: ['uabi', 'uhab', 'utra', 'ures', 'ubui', 'useu', 'usei', 'umki', 'uupt'], ability: [], upgrade: [], item: [] }
const roots = Object.fromEntries(Object.entries(TABLE).map(([kind, t]) => [kind, Object.fromEntries(Object.keys(t.custom).map((k) => k.split(':')))]))
const file = (v) => String(v).split('\\').pop().replace(/\.(blp|tga)$/i, '')
const plain = (s) => String(s).replace(/\|c\w{8}|\|r/g, '').replace(/( \+?\d+| \(Titan\))+$/, '').trim()

function read(kind, id) {
  const root = roots[kind][id], from = stock[kind][root || id]
  const mods = root ? TABLE[kind].custom[`${id}:${root}`] : TABLE[kind].original[id]
  if (!from && !mods) return null
  const all = (f) => (mods || []).filter((m) => m.id === f).map((m) => m.value)
  const icons = [...new Set(all(ART[kind]).map(file))]
  return { kind, id, root, name: plain(all(NAME[kind])[0] ?? from[0]), icons: icons.length ? icons : [from[1]], hidden: all('abpx').concat(all('abpy')).some((v) => v < 0),
    next: (all('uupt')[0] ?? ((from && from[2].uupt) || '')).split(','),
    links: LINKS[kind].flatMap((f) => (all(f).length ? all(f)[0] : (from && from[2][f]) || '').split(',')).filter(Boolean) }
}
const find = (id) => ['unit', 'ability', 'upgrade', 'item'].map((k) => read(k, id)).find(Boolean)

// Per race: both forms of its worker (town buildings and defenses) and its titan. The shops in the middle of the map are for all.
const START = Object.fromEntries(Object.entries({ Human: 'H', Orc: 'O', 'Night Elf': 'E', Undead: 'U', 'Blood Orc': 'B', Naga: 'N', Murloc: 'M', Draenei: 'D', Pandaren: 'P', Quilboar: 'Q', Satyr: 'S', 'High Elf': 'Y', Bandit: 'Z' })
  .map(([race, c]) => [race, [{ H: 'hpea', O: 'opeo', E: 'ewsp', U: 'uaco' }[c] || `o${c}00`, `w${c}00`, `O0T${c}`]]))
const STANDIN = /^n\w\wT$/ // what the altar sells for a titan is swapped for him at once
const CENTER = ['n0LS', 'n0RC', 'n0SL', 'n0PC', 'n0FB', 'n0SD', 'n0LI', 'n0TV', 'n0FR'] // the shops in the middle
function everything(start) {
  const seen = new Map(), queue = [...start]
  while (queue.length) {
    const id = queue.pop()
    if (seen.has(id) || o.RETIRED.includes(id)) continue
    const x = find(id)
    seen.set(id, x)
    if (x && !STANDIN.test(id)) queue.push(...x.links)
  }
  return [...seen.values()].filter(Boolean)
}
const CARRY = ['Aihn', 'Aion', 'Apak']
function shared(start) {
  const by = {}, all = everything(start), first = new Map(all.map((x) => [x.id, x.name.toLowerCase()]))
  for (const x of all) if (x.kind === 'unit') for (const id of x.links) { // a building's next tier
    const next = first.has(id) && find(id)
    if (next && next.kind === 'unit' && x.next.includes(id)) first.set(id, first.get(x.id))
  }
  for (const x of all) if (!x.hidden && !CARRY.includes(x.id)) for (const i of x.icons) if (i) ((by[i.toLowerCase()] ||= {})[first.get(x.id)] ||= []).push(x)
  return Object.entries(by).filter(([, names]) => Object.keys(names).length > 1)
}
module.exports = { CENTER, find, everything, shared, START }
if (require.main === module) for (const [race, start] of Object.entries({ ...START, 'Center shops': CENTER })) {
  console.log(`== ${race}, ${everything(start).length} things`)
  for (const [icon, names] of shared(start)) console.log(`${icon}: ${Object.entries(names).map(([n, l]) => `${n} (${l[0].kind} ${l.map((x) => x.id).join(' ')})`).join(' | ')}`)
}
