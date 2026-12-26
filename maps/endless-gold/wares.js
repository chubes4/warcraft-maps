// What Furthur and Shakedown Street (street: true, Chubes) sell (Matt): strong buffs and some strange stuff. Each is used up at once. script/28-furthur.lua does the work,
// with the numbers from here, and finds the effect by its key.
const WARES = [
  { key: 'koolaid', name: 'Electric Kool-Aid', hot: 'E', icon: 'BTNPotionPurple', gold: 1500, n: { points: 60, seconds: 60 }, tip: (n) => `+${n.points} strength, agility and intelligence for ${n.seconds} seconds. A second cup only starts the time again.` },
  { key: 'miracle', street: true, name: 'Miracle Ticket', hot: 'M', icon: 'BTNSnazzyScroll', gold: 2500, n: { range: 900, seconds: 8 }, tip: (n) => `Everybody needs one. The hero and friends within ${n.range} cannot die for ${n.seconds} seconds.` },
  { key: 'drums', name: 'Drum Circle', hot: 'D', icon: 'BTNOrcBattleStandard', gold: 1500, n: { range: 900, share: 0.6, seconds: 20 }, tip: (n) => `The hero and friends within ${n.range} attack ${Math.round(n.share * 100)}% faster for ${n.seconds} seconds.` },
  { key: 'truckin', name: "Keep On Truckin'", hot: 'K', icon: 'BTNGlyph', gold: 600, n: { range: 900, factor: 2, seconds: 15 }, tip: (n) => `The hero and friends within ${n.range} move twice as fast for ${n.seconds} seconds.` },
  { key: 'cheese', street: true, name: 'Bacon Grilled Cheese', hot: 'G', icon: 'BTNCheese', gold: 800, n: { bites: 10, share: 0.05 }, tip: (n) => `Grilled cheese with bacon on every mother fucking bite. Fills up all health and mana of the hero, then ${n.bites} more bites, one a second, each heal ${Math.round(n.share * 100)}% of full health.` }, // Chubes
  { key: 'brownie', street: true, name: 'Magic Brownie', hot: 'B', icon: 'BTNAcorn', gold: 1000, n: { seconds: 12, slow: 0.5, scale: 1.6 }, tip: (n) => `The hero grows huge and cannot die for ${n.seconds} seconds, but walks at half speed.` },
  { key: 'trip', name: 'Bad Trip', hot: 'T', icon: 'BTNPolymorph', gold: 1500, n: { range: 700, stun: 4, heroStun: 2 }, tip: (n) => `Enemies within ${n.range} stare at their hands for ${n.stun} seconds, heroes for ${n.heroStun}.` },
  { key: 'lava', name: 'Lava Lamp', hot: 'L', icon: 'BTNPotionRed', gold: 1500, n: { range: 500, damage: 2000 }, tip: (n) => `Do not drop it. It deals ${n.damage} damage to enemies within ${n.range}.` },
  // The wook trap (Chubes): cheap and good, but every balloon brings hippie zombies out of the bus.
  { key: 'nitrous', street: true, name: 'Nitrous Balloon', hot: 'N', icon: 'BTNEgBalloon', gold: 300, n: { share: 1, factor: 1.5, seconds: 12, wooks: 2, more: 3 }, tip: (n) => `Wah wah wah. The hero attacks twice as fast and moves 50% faster for ${n.seconds} seconds. Every balloon you buy also brings ${n.wooks} to ${n.wooks + n.more} wooks out of the bus. They turn units against each other.` },
  // The Pink Pony Club (Matt; what it sells is proposed).
  { key: 'dance', club: true, name: 'Dance All Night', hot: 'D', icon: 'BTNDisenchant', gold: 1200, n: { range: 900, share: 0.04, factor: 1.3, seconds: 10 }, tip: (n) => `The hero and friends within ${n.range} dance for ${n.seconds} seconds: they heal ${Math.round(n.share * 100)}% of full health a second and move ${Math.round(n.factor * 100 - 100)}% faster.` },
  { key: 'disco', club: true, name: 'Disco Ball', hot: 'B', icon: 'BTNOrbOfLightning', gold: 1000, n: { range: 700, less: 0.5, factor: 0.5, seconds: 8 }, tip: (n) => `Enemies within ${n.range} cannot help but dance: for ${n.seconds} seconds they deal ${Math.round(n.less * 100)}% less damage and move ${Math.round(100 - n.factor * 100)}% slower.` },
  { key: 'boots', club: true, name: 'Go-Go Boots', hot: 'G', icon: 'BTNSlippersOfAgility', gold: 700, n: { factor: 1.6, share: 0.6, seconds: 20 }, tip: (n) => `The hero moves and attacks ${Math.round(n.share * 100)}% faster for ${n.seconds} seconds.` },
  { key: 'encore', club: true, name: 'Encore', hot: 'E', icon: 'BTNWandOfManaSteal', gold: 2500, n: {}, tip: () => 'One more time! All spells of the hero are ready again, the ultimate too, and his mana is full.' },
  { key: 'mystery', street: true, name: 'Mystery Bag', hot: 'Y', icon: 'BTNHeartOfAszune', gold: 700, n: { gold: 3000, nap: 3 }, tip: (n) => `No refunds. It can hold anything from this bus or the Pink Pony Club, ${n.gold} gold, a ride to the middle of the map, a nap, or something that costs the hero half his health.` },
]
const itemId = (i) => `I0F${(i + 1).toString(36).toUpperCase()}`, spellId = (i) => `A0F${(i + 1).toString(36).toUpperCase()}`
function build({ str, int, unreal, data }) {
  const items = {}, abilities = {}
  WARES.forEach((w, i) => {
    const at = WARES.filter((o) => !o.street === !w.street && !o.club === !w.club).indexOf(w)
    const tip = w.tip(w.n), icon = str('iico', `ReplaceableTextures\\CommandButtons\\${w.icon}.blp`)
    abilities[`${spellId(i)}:ANcl`] = [str('anam', w.name), int('aher', 0), int('aite', 1), int('alev', 1), str('acat', ''), str('aeat', ''), str('atat', ''), str('aani', ''), unreal('acdn', 20, 1), int('amcs', 0, 1),
      data('unreal', 'Ncl1', 0, 1, 1), data('int', 'Ncl2', 0, 1, 2), data('int', 'Ncl3', 1, 1, 3), data('unreal', 'Ncl4', 0, 1, 4), data('int', 'Ncl5', 0, 1, 5), data('string', 'Ncl6', 'channel', 1, 6)]
    items[`${itemId(i)}:phea`] = [str('unam', w.name), str('utip', `Buy ${w.name} [|cffffcc00${w.hot}|r]`), str('utub', tip), str('ides', tip), str('uhot', w.hot), icon, str('iabi', spellId(i)), str('icid', spellId(i)),
      int('igol', w.gold), int('ilum', 0), int('ubpx', at % 4), int('ubpy', Math.floor(at / 4)), int('isto', 2), int('istr', 60), int('isst', 0)]
  })
  return { items, abilities, bus: WARES.flatMap((w, i) => (w.street || w.club ? [] : [itemId(i)])), club: WARES.flatMap((w, i) => (w.club ? [itemId(i)] : [])), street: WARES.flatMap((w, i) => (w.street ? [itemId(i)] : [])) }
}
const lua = () => `WARES = { ${WARES.map((w, i) => `{ id = "${spellId(i)}", item = "${itemId(i)}", key = "${w.key}", name = "${w.name}", ${Object.entries(w.n).map(([k, v]) => `${k} = ${v}`).join(', ')} }`).join(', ')} }`
module.exports = { WARES, build, lua }
