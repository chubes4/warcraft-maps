// Spells of the heroes and titans of the Quilboar and the races after them. The game has no unused spells left, so these are
// empty ones (see `scripted` in kits.js) and script/26-race-spells.lua does the work. A spell is a list of steps under `does`:
//   dash     the hero runs to the spot and hits everyone on the way
//   hit      damage to all enemies in the area (stun and heroStun in seconds)
//   zone     `waves` hits, one every `each` seconds, on the spot, or around the hero with follow
//   volley   `waves` strikes on random enemies in the area, one every `each` seconds
//   chain    jumps from the target to `jumps` more enemies, each time for `keep` of the damage before
//   herd     a front that runs `range` far from the hero toward the spot and hits everyone once
//   pull     drags enemy units, but not heroes, to the middle for `seconds`
//   heal     heals the hero's side in the area for `heal`
//   mend     heals the hero for `heal`, spread over `seconds`
//   rally    for `seconds` the hero (army: also friends in the area) moves `haste` faster and hits `more` harder
// slow (a share) and bleed (a share of the damage) work with every step that does damage. fx and at are what it looks like.
const NORMAL = 30, ULTIMATE = 10
const last = (n) => 125 - 5 * n
const ability = (s) => ({ count: NORMAL, range: 0, area: () => 0, damage: () => 0, ...s })
const FX = {
  stomp: 'Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl', blood: 'Objects\\Spawnmodels\\Orc\\OrcLargeDeathExplode\\OrcLargeDeathExplode.mdl', quill: 'Abilities\\Weapons\\BristleBackMissile\\BristleBackMissile.mdl',
  roots: 'Abilities\\Spells\\NightElf\\EntanglingRoots\\EntanglingRootsTarget.mdl', roar: 'Abilities\\Spells\\NightElf\\BattleRoar\\RoarCaster.mdl', heal: 'Abilities\\Spells\\Human\\Heal\\HealTarget.mdl',
  dust: 'Abilities\\Spells\\Orc\\MirrorImage\\MirrorImageDeathCaster.mdl', spirit: 'Abilities\\Spells\\Orc\\FeralSpirit\\feralspirittarget.mdl', spikes: 'Abilities\\Spells\\Undead\\Impale\\ImpaleMissTarget.mdl',
}

const QUILBOAR = {
  // Razormane Chieftain
  gore: ability({ name: 'Gore', icon: 'BTNBash', aim: 3, order: 'flamestrike', cool: () => 9, cost: 80, range: 700, area: () => 180, damage: (n) => 70 + 45 * n, does: ['dash'], fx: 'dust', stun: 1, heroStun: 0.5,
    text: (n) => `Charges up to 700 far, tusks first: ${70 + 45 * n} damage to every enemy on the way, who cannot do anything for 1 second, heroes for half a second.` }),
  warsqueal: ability({ name: 'War Squeal', icon: 'BTNHowlOfTerror', aim: 0, order: 'roar', cool: () => 25, cost: 90, area: () => 600, does: ['rally'], army: true, haste: 0.3, more: (n) => 10 + n, seconds: 10, fx: 'roar',
    text: (n) => `He and all friends within 600 move 30% faster and deal ${10 + n}% more damage with attacks for 10 seconds.` }),
  wallow: ability({ name: 'Mud Wallow', icon: 'BTNHealingSpray', aim: 0, order: 'stomp', cool: () => 20, cost: 80, does: ['mend'], heal: (n) => 150 + 90 * n, seconds: 6, fx: 'heal',
    text: (n) => `Rolls in the mud, which closes his wounds: ${150 + 90 * n} health over 6 seconds. He keeps fighting.` }),
  kraulcharge: ability({ name: 'Charge of the Kraul', icon: 'BTNAnimalWarTraining', aim: 3, order: 'blizzard', count: ULTIMATE, cool: last, cost: 150, range: 1200, area: () => 300, damage: (n) => 250 + 200 * n, does: ['herd'], stun: 1.5, heroStun: 0.75, fx: 'dust',
    text: (n) => `Everyone he ever fought beside runs one more time. A herd 600 wide thunders 1200 far: ${250 + 200 * n} damage and 1.5 seconds on the ground for every enemy it meets, heroes 0.75.` }),
  // Bristleback
  quillburst: ability({ name: 'Quill Burst', icon: 'BTNFragmentationBombs', aim: 0, order: 'stomp', cool: () => 8, cost: 75, area: () => 350, damage: (n) => 50 + 35 * n, does: ['hit'], bleed: 0.5, fx: 'quill', ring: 10,
    text: (n) => `Shakes quills in all directions: ${50 + 35 * n} damage to every enemy within 350, and half as much again as they bleed.` }),
  hitandrun: ability({ name: 'Hit and Run', icon: 'BTNEvasion', aim: 0, order: 'roar', cool: () => 18, cost: 60, does: ['rally'], haste: 0.6, more: (n) => 25 + 2 * n, seconds: 6, fx: 'dust',
    text: (n) => `Moves 60% faster and deals ${25 + 2 * n}% more damage with attacks for 6 seconds.` }),
  pincushion: ability({ name: 'Pincushion', icon: 'BTNMarksmanship', aim: 1, order: 'thunderbolt', cool: () => 11, cost: 90, range: 700, damage: (n) => 90 + 65 * n, does: ['chain'], jumps: 0, keep: 1, slow: 0.5, seconds: 4, bleed: 0.6, fx: 'quill',
    text: (n) => `Puts a dozen quills in one enemy: ${90 + 65 * n} damage, 60% more as it bleeds, and half speed for 4 seconds.` }),
  needles: ability({ name: 'Thousand Needles', icon: 'BTNFanOfKnives', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 500, damage: (n) => 30 + 20 * n, does: ['zone'], follow: true, waves: 16, each: 0.5, fx: 'quill', ring: 8,
    text: (n) => `Quills fly from his back for 8 seconds while he runs and fights: ${30 + 20 * n} damage twice a second to every enemy within 500.` }),
  // Bramble Seer
  bramblepatch: ability({ name: 'Bramble Patch', icon: 'BTNEnt', aim: 3, order: 'flamestrike', cool: () => 12, cost: 100, range: 800, area: () => 300, damage: (n) => 15 + 11 * n, does: ['zone'], waves: 6, each: 1, slow: 0.5, seconds: 1.2, fx: 'roots', ring: 5,
    text: (n) => `Brambles grow over an area of 300 for 6 seconds. Enemies in them move at half speed and take ${15 + 11 * n} damage a second.` }),
  boarspirits: ability({ name: 'Boar Spirits', icon: 'BTNSpiritWolf', aim: 1, order: 'chainlightning', cool: () => 10, cost: 100, range: 800, area: () => 500, damage: (n) => 70 + 50 * n, does: ['chain'], jumps: 5, keep: 0.85, fx: 'spirit',
    text: (n) => `The spirit of a boar rams an enemy for ${70 + 50 * n} damage and runs on through up to 5 more, each for 15% less.` }),
  mudbath: ability({ name: 'Healing Mud', icon: 'BTNHealingWave', aim: 3, order: 'healingwave', cool: () => 14, cost: 110, range: 700, area: () => 350, does: ['heal'], heal: (n) => 60 + 35 * n, fx: 'heal',
    text: (n) => `Splashes warm mud over your side: heals ${60 + 35 * n} health for her and every friend within 350.` }),
  thornheart: ability({ name: 'Heart of the Thicket', icon: 'BTNTreant', aim: 3, order: 'blizzard', count: ULTIMATE, cool: last, cost: 150, range: 800, area: () => 550, damage: (n) => 45 + 30 * n, does: ['pull', 'zone'], waves: 6, each: 1, seconds: 6, fx: 'roots', ring: 9,
    text: (n) => `A living thicket drags in enemy units within 550 for 6 seconds, but not heroes, and tears at every enemy there for ${45 + 30 * n} damage a second.` }),
  // Titan
  trample: ability({ name: 'Ground to Dust', icon: 'BTNWarStomp', aim: 0, order: 'stomp', cool: () => 10, cost: 90, area: () => 450, damage: (n) => 60 + 40 * n, does: ['hit'], stun: 1.5, heroStun: 0.75, fx: 'stomp',
    text: (n) => `Stamps: ${60 + 40 * n} damage to every enemy within 450, who cannot do anything for 1.5 seconds, heroes for 0.75.` }),
  bonequake: ability({ name: 'Tusk Furrow', icon: 'BTNImpale', aim: 3, order: 'shockwave', cool: () => 12, cost: 100, range: 900, area: () => 200, damage: (n) => 80 + 50 * n, does: ['herd'], slow: 0.6, seconds: 3, fx: 'spikes',
    text: (n) => `Plows the earth 900 far: ${80 + 50 * n} damage to every enemy in the way and 60% slower for 3 seconds.` }),
  spinestorm: ability({ name: 'Rain of Spines', icon: 'BTNClusterRockets', aim: 0, order: 'roar', cool: () => 16, cost: 110, area: () => 700, damage: (n) => 40 + 25 * n, does: ['volley'], waves: 12, each: 0.25, fx: 'quill',
    text: (n) => `12 spines the size of spears fall on random enemies within 700, ${40 + 25 * n} damage each.` }),
  lastboar: ability({ name: 'The Old Boar Remembers', icon: 'BTNHornOfDoom', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 800, damage: (n) => 150 + 120 * n, does: ['hit', 'rally', 'heal'], army: true, haste: 0.4, more: (n) => 20 + 3 * n, heal: (n) => 200 + 80 * n, seconds: 12, fx: 'stomp', ring: 6,
    text: (n) => `${150 + 120 * n} damage to every enemy within 800. Friends there heal ${200 + 80 * n} health, run 40% faster and deal ${20 + 3 * n}% more damage with attacks for 12 seconds.` }),
}
const KITS = { O0QC: ['gore', 'warsqueal', 'wallow', 'kraulcharge'], O0QB: ['quillburst', 'hitandrun', 'pincushion', 'needles'], O0QS: ['bramblepatch', 'boarspirits', 'mudbath', 'thornheart'], O0TQ: ['trample', 'bonequake', 'spinestorm', 'lastboar'] }
const SPELLS = { ...QUILBOAR }

// The same numbers for the script. idOf gives the id that a spell got in kits.js.
const STEPS = ['dash', 'hit', 'zone', 'volley', 'chain', 'herd', 'pull', 'heal', 'mend', 'rally']
const lua = (idOf) => `RACE_SPELLS = {\n${Object.entries(SPELLS).map(([key, s]) => {
  if (!s.does.length || s.does.some((d) => !STEPS.includes(d)) || !FX[s.fx]) throw new Error(key + ' has a step or effect that does not exist')
  const list = (f) => `${f} = { ${Array.from({ length: s.count }, (_, i) => s[f](i + 1).toFixed(1)).join(', ')} }`
  return `  { id = "${idOf(key)}", key = "${key}", does = { ${s.does.map((d) => `"${d}"`).join(', ')} }, ${['area', 'damage', 'heal', 'more'].filter((f) => s[f]).map(list).join(', ')}, range = ${s.range}.0, fx = "${FX[s.fx].replace(/\\/g, '\\\\')}"${
    ['ring', 'stun', 'heroStun', 'slow', 'bleed', 'seconds', 'waves', 'each', 'jumps', 'keep', 'haste'].filter((f) => s[f] !== undefined).map((f) => `, ${f} = ${s[f]}`).join('')}${['army', 'follow'].filter((f) => s[f]).map((f) => `, ${f} = true`).join('')} },`
}).join('\n')}\n}\n`
module.exports = { SPELLS, KITS, lua }
