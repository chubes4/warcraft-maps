// Where upgrades sit (Chubes: organized, with the race's own upgrades up front).
//   forge:         the four race upgrades on the top row (racial.js), attack, defense and agility on the second, the rest of the race below
//   town hall:     worker and economy on the top row, towers and buildings on the second
//   unit building: units on the top row, and under each unit its own upgrades. This file works those out.
// An upgrade has one place in the whole game, so buildings that sell the same one are solved together.
const STOCK_COLUMN = { hmpr: 1, hsor: 0, hspt: 2, hgry: 1, hdhw: 0, hrif: 1, hkni: 2, hmtm: 1, hmtt: 2, hrtt: 2, ohun: 1, otbk: 1, ocat: 2, okod: 2, owyv: 1, otbr: 3, odoc: 1, ospm: 2, ospw: 2,
  esen: 1, ebal: 2, edot: 1, efdr: 2, edoc: 1, emtg: 2, ucry: 1, ugar: 2, uban: 1, uabo: 1, uobs: 2 } // the others are in column 0
// Research that a unit's own list does not name, because it works on a spell or on what the unit calls.
const HELPS = { Rusl: ['unec'], Rusm: ['unec'], Rolf: ['otbr'], Rnen: ['nN03'], Roen: ['nM03'], Rupc: ['nM06'] }
const SPOTS = [[0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]] // 3,1 is the rally point, 3,2 cancels or uproots

// buildings: [{ at, units: [{ id, base, x, upgrades }], elite: { id, x, y }, sold }]. Returns the place of every upgrade, and of
// the elites of buildings with four other units, whose top row is full.
function solve(buildings) {
  const items = new Map() // id -> [{ at, column }]
  for (const b of buildings) {
    for (const up of b.sold) {
      const users = b.units.filter((u) => u.upgrades.includes(up) || HELPS[up]?.includes(u.id) || HELPS[up]?.includes(u.base))
      if (!users.length) throw new Error(`${b.at} sells ${up}, which helps none of its units`)
      if (!items.has(up)) items.set(up, [])
      items.get(up).push({ at: b.at, column: users[0].x ?? STOCK_COLUMN[users[0].base] ?? 0 })
    }
    if (b.elite.y !== 0) items.set(b.elite.id, [{ at: b.at, column: null }])
  }
  const places = {}, left = new Set(items.keys())
  while (left.size) { // one group of buildings that share upgrades at a time
    const group = [left.values().next().value], ats = new Set()
    for (const id of group) { for (const { at } of items.get(id)) ats.add(at); for (const o of left) if (!group.includes(o) && items.get(o).some((s) => ats.has(s.at))) group.push(o) }
    group.forEach((id) => left.delete(id))
    group.sort((a, b) => items.get(b).length - items.get(a).length)
    let best = null, least = Infinity
    const used = new Set(), now = {}
    const cost = (id, x, y) => items.get(id).reduce((sum, s) => sum + (s.column === null ? 2 - y : 4 * Math.abs(s.column - x) + (y - 1) / 2), 0)
    const next = (i, sum) => {
      if (sum >= least) return
      if (i === group.length) { least = sum; best = { ...now }; return }
      const id = group[i]
      for (const [x, y] of [...SPOTS].sort((a, b) => cost(id, ...a) - cost(id, ...b))) {
        const keys = items.get(id).map((s) => `${s.at} ${x},${y}`)
        if (keys.some((k) => used.has(k))) continue
        keys.forEach((k) => used.add(k)); now[id] = [x, y]
        next(i + 1, sum + cost(id, x, y))
        keys.forEach((k) => used.delete(k)); delete now[id]
      }
    }
    next(0, 0)
    if (!best) throw new Error(`no room for the upgrades of ${[...ats]}`)
    Object.assign(places, best)
  }
  return places
}
module.exports = { solve, STOCK_COLUMN }
