// How strong each race's army is (Matt: all races balanced), for units and elites, not for heroes, titans, workers or towers.
// 1.1 is 10% more strength: health and damage both grow by its square root. Found with `node scripts/balance.js tune`.
// Those were H .96, O 1.20, E 1.27, U .87, B 1.28, N 1.22, M .67, D .82, P .86, Q .90, S .90, Y 1.33. These go about 70% of the way, because the
// battles there know no splash, unit spells or flyers out of reach. The Bandits came later: they averaged 34 in `balance.js races`.
const STRENGTH = { H: 0.97, O: 1.14, E: 1.18, U: 0.91, B: 1.19, N: 1.15, M: 0.76, D: 0.87, P: 0.9, Q: 0.93, S: 0.93, Y: 1.22, Z: 0.84 }
const STOCK = require('./stock-units.json') // the game's own numbers, from scripts/stock-units.py
const FORMS = { E: ['edcm', 'edtm', 'ehpr'], H: ['hrtt'], O: ['ospw'], U: ['ubsp', 'ucrm', 'ugrm'] } // what trained units change into
const CODES = ['H', 'O', 'E', 'U', 'B', 'N', 'M', 'D', 'P', 'Q', 'S', 'Y', 'Z'] // in the order of RACES in the script

const last = (mods, id) => (mods || []).filter((m) => m.id === id).pop()?.value
const find = (units, id) => {
  const key = Object.keys(units.custom).find((k) => k.startsWith(id + ':'))
  return { mods: key ? units.custom[key] : (units.original[id] = units.original[id] || []), stock: STOCK[key ? key.split(':')[1] : id] }
}
// A number of a unit as the map has it, or else the game's own.
function read(units, id) {
  const { mods, stock } = find(units, id)
  if (!stock) throw new Error('no stock numbers for ' + id + ', run scripts/stock-units.py')
  return (field) => last(mods, field) ?? stock[field]
}
// armies: for each race, in order, the ids of the units its buildings train.
function apply(units, armies, { int }) {
  armies.forEach((ids, n) => {
    if (!STRENGTH[CODES[n]]) throw new Error(`race ${n + 1} has no strength in race-balance.js`)
    const by = Math.sqrt(STRENGTH[CODES[n]])
    if (by === 1) return
    for (const id of new Set([...ids, ...(FORMS[CODES[n]] || [])])) {
      const get = read(units, id), { mods } = find(units, id), changed = [int('uhpm', Math.round(get('uhpm') * by / 5) * 5)]
      for (const w of ['ua1', 'ua2']) {
        const dice = get(w + 'd') * (get(w + 's') + 1) / 2, average = get(w + 'b') + dice
        if (get(w + 'b') > 0 && get(w + 's') > 0) changed.push(int(w + 'b', Math.max(0, Math.round(average * by - dice))))
      }
      mods.splice(0, mods.length, ...mods.filter((m) => !changed.some((c) => c.id === m.id)), ...changed)
    }
  })
}
module.exports = { STRENGTH, CODES, read, apply }
