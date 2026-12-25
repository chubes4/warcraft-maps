// What Furthur sells (Matt): strong buffs and some strange stuff. Each is used up at once. script/28-furthur.lua does the work,
// with the numbers from here, and finds the effect by its key.
const WARES = [
  { key: 'koolaid', name: 'Electric Kool-Aid', hot: 'E', icon: 'BTNPotionPurple', gold: 1500, n: { points: 60, seconds: 60 }, tip: (n) => `+${n.points} strength, agility and intelligence for ${n.seconds} seconds. A second cup only starts the time again.` },
  { key: 'miracle', name: 'Miracle Ticket', hot: 'M', icon: 'BTNSnazzyScroll', gold: 2500, n: { range: 900, seconds: 8 }, tip: (n) => `Everybody needs one. The hero and friends within ${n.range} cannot die for ${n.seconds} seconds.` },
  { key: 'drums', name: 'Drum Circle', hot: 'D', icon: 'BTNOrcBattleStandard', gold: 1500, n: { range: 900, share: 0.6, seconds: 20 }, tip: (n) => `The hero and friends within ${n.range} attack ${Math.round(n.share * 100)}% faster for ${n.seconds} seconds.` },
  { key: 'truckin', name: "Keep On Truckin'", hot: 'K', icon: 'BTNGlyph', gold: 600, n: { range: 900, factor: 2, seconds: 15 }, tip: (n) => `The hero and friends within ${n.range} move twice as fast for ${n.seconds} seconds.` },
  { key: 'cheese', name: 'Bacon Grilled Cheese', hot: 'G', icon: 'BTNCheese', gold: 800, n: { bites: 10, share: 0.05 }, tip: (n) => `Grilled cheese with bacon on every mother fucking bite. Fills up all health and mana of the hero, then ${n.bites} more bites, one a second, each heal ${Math.round(n.share * 100)}% of full health.` }, // Chubes
  { key: 'brownie', name: 'Magic Brownie', hot: 'B', icon: 'BTNAcorn', gold: 1000, n: { seconds: 12, slow: 0.5, scale: 1.6 }, tip: (n) => `The hero grows huge and cannot die for ${n.seconds} seconds, but walks at half speed.` },
  { key: 'trip', name: 'Bad Trip', hot: 'T', icon: 'BTNPolymorph', gold: 1500, n: { range: 700, stun: 4, heroStun: 2 }, tip: (n) => `Enemies within ${n.range} stare at their hands for ${n.stun} seconds, heroes for ${n.heroStun}.` },
  { key: 'lava', name: 'Lava Lamp', hot: 'L', icon: 'BTNPotionRed', gold: 1500, n: { range: 500, damage: 2000 }, tip: (n) => `Do not drop it. It deals ${n.damage} damage to enemies within ${n.range}.` },
  { key: 'mystery', name: 'Mystery Bag', hot: 'Y', icon: 'BTNHeartOfAszune', gold: 700, n: { gold: 3000, nap: 3 }, tip: (n) => `No refunds. It can hold anything on this bus, ${n.gold} gold, a ride to the middle of the map, a nap, or something that costs the hero half his health.` },
]
const itemId = (i) => `I0F${i + 1}`, spellId = (i) => `A0F${i + 1}`
function build({ str, int, unreal, data }) {
  const items = {}, abilities = {}
  WARES.forEach((w, i) => {
    const tip = w.tip(w.n), icon = str('iico', `ReplaceableTextures\\CommandButtons\\${w.icon}.blp`)
    abilities[`${spellId(i)}:ANcl`] = [str('anam', w.name), int('aher', 0), int('aite', 1), int('alev', 1), str('acat', ''), str('aeat', ''), str('atat', ''), str('aani', ''), unreal('acdn', 20, 1), int('amcs', 0, 1),
      data('unreal', 'Ncl1', 0, 1, 1), data('int', 'Ncl2', 0, 1, 2), data('int', 'Ncl3', 1, 1, 3), data('unreal', 'Ncl4', 0, 1, 4), data('int', 'Ncl5', 0, 1, 5), data('string', 'Ncl6', 'channel', 1, 6)]
    items[`${itemId(i)}:phea`] = [str('unam', w.name), str('utip', `Buy ${w.name} [|cffffcc00${w.hot}|r]`), str('utub', tip), str('ides', tip), str('uhot', w.hot), icon, str('iabi', spellId(i)), str('icid', spellId(i)),
      int('igol', w.gold), int('ilum', 0), int('ubpx', i % 4), int('ubpy', Math.floor(i / 4)), int('isto', 2), int('istr', 60), int('isst', 0)]
  })
  return { items, abilities, ids: WARES.map((_, i) => itemId(i)) }
}
const lua = () => `WARES = { ${WARES.map((w, i) => `{ id = "${spellId(i)}", key = "${w.key}", name = "${w.name}", ${Object.entries(w.n).map(([k, v]) => `${k} = ${v}`).join(', ')} }`).join(', ')} }`
module.exports = { WARES, build, lua }
