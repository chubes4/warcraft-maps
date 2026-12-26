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
//   (slow: enemies hit move that much slower for `slowFor`, or else `seconds`)
//   quicken  for `seconds` the hero (army: also friends in the area) attacks `quick` percent faster
//   step     the hero appears behind the target and hits it
//   snipe    hits the target, for up to twice the damage from the end of `range`
//   away     the hero leaps `away` back from the nearest enemy
//   (push: enemies hit are thrown that far away from the hero, heroes half as far)
//   rally    for `seconds` the hero (army: also friends in the area) moves `haste` faster and hits `more` harder
// slow (a share) and bleed (a share of the damage) work with every step that does damage. fx and at are what it looks like.
const NORMAL = 30, ULTIMATE = 10
const last = (n) => 125 - 5 * n
const ability = (s) => ({ count: NORMAL, range: 0, area: () => 0, damage: () => 0, ...s })
const FX = {
  stomp: 'Abilities\\Spells\\Orc\\WarStomp\\WarStompCaster.mdl', blood: 'Objects\\Spawnmodels\\Orc\\OrcLargeDeathExplode\\OrcLargeDeathExplode.mdl', quill: 'Abilities\\Weapons\\BristleBackMissile\\BristleBackMissile.mdl',
  roots: 'Abilities\\Spells\\NightElf\\EntanglingRoots\\EntanglingRootsTarget.mdl', roar: 'Abilities\\Spells\\NightElf\\BattleRoar\\RoarCaster.mdl', heal: 'Abilities\\Spells\\Human\\Heal\\HealTarget.mdl',
  dust: 'Abilities\\Spells\\Orc\\MirrorImage\\MirrorImageDeathCaster.mdl', spirit: 'Abilities\\Spells\\Orc\\FeralSpirit\\feralspirittarget.mdl', arrow: 'Abilities\\Weapons\\SearingArrow\\SearingArrowMissile.mdl', gust: 'Abilities\\Spells\\NightElf\\Cyclone\\CycloneTarget.mdl', flame: 'Abilities\\Spells\\Human\\FlameStrike\\FlameStrike1.mdl',
  arcane: 'Abilities\\Spells\\Human\\Feedback\\ArcaneTowerAttack.mdl', star: 'Abilities\\Spells\\NightElf\\Starfall\\StarfallTarget.mdl', light: 'Abilities\\Spells\\Human\\HolyBolt\\HolyBoltSpecialArt.mdl', shadow: 'Abilities\\Spells\\NightElf\\Blink\\BlinkCaster.mdl', dream: 'Abilities\\Spells\\Undead\\Sleep\\SleepSpecialArt.mdl', knife: 'Abilities\\Spells\\NightElf\\FanOfKnives\\FanOfKnivesMissile.mdl', hex: 'Abilities\\Spells\\Undead\\Curse\\CurseTarget.mdl',
  rot: 'Abilities\\Spells\\Undead\\PlagueCloud\\PlagueCloudCaster.mdl', spikes: 'Abilities\\Spells\\Undead\\Impale\\ImpaleMissTarget.mdl',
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
const SATYR = {
  // Shadowdancer
  flurry: ability({ name: 'Flurry', icon: 'BTNSpiritOfVengeance', aim: 0, order: 'roar', cool: () => 16, cost: 70, does: ['quicken'], quick: (n) => 60 + 4 * n, seconds: 6, fx: 'shadow',
    text: (n) => `Attacks ${60 + 4 * n}% faster for 6 seconds.` }),
  shadowstep: ability({ name: 'Shadowstep', icon: 'BTNShadowPact', aim: 1, order: 'thunderbolt', cool: () => 9, cost: 75, range: 800, damage: (n) => 80 + 50 * n, does: ['step'], stun: 0.8, heroStun: 0.4, fx: 'shadow',
    text: (n) => `Steps out of the shadow of an enemy up to 800 away: ${80 + 50 * n} damage, and the enemy cannot do anything for 0.8 seconds, heroes for 0.4.` }),
  hamstring: ability({ name: 'Hamstring', icon: 'BTNShadowStrike', aim: 0, order: 'stomp', cool: () => 9, cost: 70, area: () => 260, damage: (n) => 40 + 30 * n, does: ['hit'], slow: 0.5, seconds: 3, bleed: 0.6, fx: 'blood',
    text: (n) => `Cuts at the legs of every enemy within 260: ${40 + 30 * n} damage, 60% more as they bleed, and half speed for 3 seconds.` }),
  thousandknives: ability({ name: 'Dance of a Thousand Knives', icon: 'BTNFanOfKnives', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 450, damage: (n) => 60 + 40 * n, does: ['quicken', 'volley'], quick: (n) => 100 + 10 * n, seconds: 10, waves: 40, each: 0.25, fx: 'knife',
    text: (n) => `For 10 seconds he attacks ${100 + 10 * n}% faster, and four times a second a knife finds a random enemy within 450 for ${60 + 40 * n} damage.` }),
  // Nightmare Lord
  packfrenzy: ability({ name: 'Frenzy of the Pack', icon: 'BTNGhoulFrenzy', aim: 0, order: 'roar', cool: () => 24, cost: 95, area: () => 600, does: ['quicken'], army: true, quick: (n) => 25 + 2 * n, seconds: 10, fx: 'roar',
    text: (n) => `He and all friends within 600 attack ${25 + 2 * n}% faster for 10 seconds.` }),
  nightmare: ability({ name: 'Waking Nightmare', icon: 'BTNSleep', aim: 3, order: 'flamestrike', cool: () => 13, cost: 100, range: 700, area: () => 280, damage: (n) => 60 + 40 * n, does: ['hit'], stun: 1.8, heroStun: 0.8, fx: 'dream', ring: 6,
    text: (n) => `Enemies within 280 dream with open eyes: ${60 + 40 * n} damage, and they cannot do anything for 1.8 seconds, heroes for 0.8.` }),
  feast: ability({ name: 'Feast on Fear', icon: 'BTNCannibalize', aim: 0, order: 'stomp', cool: () => 14, cost: 85, area: () => 400, damage: (n) => 45 + 30 * n, does: ['hit', 'mend'], heal: (n) => 120 + 75 * n, seconds: 4, fx: 'dream', ring: 5,
    text: (n) => `${45 + 30 * n} damage to every enemy within 400, and he heals ${120 + 75 * n} health over 4 seconds.` }),
  longnight: ability({ name: 'The Long Night', icon: 'BTNDizzy', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 600, damage: (n) => 40 + 28 * n, does: ['zone', 'quicken'], follow: true, army: true, waves: 10, each: 1, quick: (n) => 40 + 4 * n, slow: 0.4, slowFor: 1.2, seconds: 10, fx: 'dream', ring: 8,
    text: (n) => `Night falls around him for 10 seconds: ${40 + 28 * n} damage a second to every enemy within 600, who move 40% slower. Friends near him at the start attack ${40 + 4 * n}% faster.` }),
  // Hexweaver
  hexbolt: ability({ name: 'Leaping Hex', icon: 'BTNHex', aim: 1, order: 'chainlightning', cool: () => 9, cost: 95, range: 800, area: () => 500, damage: (n) => 65 + 45 * n, does: ['chain'], jumps: 6, keep: 0.88, slow: 0.3, seconds: 3, fx: 'hex',
    text: (n) => `A hex hits an enemy for ${65 + 45 * n} damage and leaps to up to 6 more, 12% less each time. Everyone it touches moves 30% slower for 3 seconds.` }),
  mirebog: ability({ name: 'Rotting Ground', icon: 'BTNPlagueCloud', aim: 3, order: 'blizzard', cool: () => 13, cost: 105, range: 800, area: () => 300, damage: (n) => 9 + 7 * n, does: ['zone'], waves: 16, each: 0.5, fx: 'rot', ring: 5,
    text: (n) => `The ground rots over an area of 300 for 8 seconds: ${9 + 7 * n} damage twice a second.` }),
  madden: ability({ name: 'Madden', icon: 'BTNSoulGem', aim: 3, order: 'healingwave', cool: () => 18, cost: 90, range: 700, area: () => 350, does: ['quicken'], army: true, quick: (n) => 35 + 3 * n, seconds: 8, fx: 'hex',
    text: (n) => `Whispers to her side: she and all friends within 350 of the spot attack ${35 + 3 * n}% faster for 8 seconds.` }),
  unravel: ability({ name: 'Unravel', icon: 'BTNSoulBurn', aim: 3, order: 'rainoffire', count: ULTIMATE, cool: last, cost: 150, range: 800, area: () => 500, damage: (n) => 45 + 32 * n, does: ['pull', 'zone'], waves: 12, each: 0.5, seconds: 6, fx: 'dream', ring: 8,
    text: (n) => `A knot of nightmares drags in enemy units within 500 for 6 seconds, but not heroes, and tears at every enemy there twice a second for ${45 + 32 * n} damage.` }),
  // Titan
  thousandfold: ability({ name: 'Thousandfold', icon: 'BTNMirrorImage', aim: 0, order: 'roar', cool: () => 18, cost: 90, does: ['quicken'], quick: (n) => 80 + 4 * n, seconds: 8, fx: 'shadow',
    text: (n) => `Attacks ${80 + 4 * n}% faster for 8 seconds.` }),
  rakingclaws: ability({ name: 'Raking Claws', icon: 'BTNImpale', aim: 3, order: 'shockwave', cool: () => 11, cost: 100, range: 900, area: () => 200, damage: (n) => 75 + 45 * n, does: ['herd'], bleed: 0.5, fx: 'blood',
    text: (n) => `Claws rake the ground 900 far: ${75 + 45 * n} damage to every enemy in the way, and half as much again as they bleed.` }),
  terror: ability({ name: 'Night Terror', icon: 'BTNHowlOfTerror', aim: 0, order: 'stomp', cool: () => 14, cost: 100, area: () => 500, damage: (n) => 50 + 35 * n, does: ['hit'], slow: 0.5, seconds: 4, fx: 'dream', ring: 6,
    text: (n) => `${50 + 35 * n} damage to every enemy within 500, who move at half speed for 4 seconds.` }),
  nevertowake: ability({ name: 'Never to Wake', icon: 'BTNDevourMagic', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 800, damage: (n) => 60 + 45 * n, does: ['quicken', 'volley'], army: true, quick: (n) => 40 + 5 * n, seconds: 12, waves: 48, each: 0.25, fx: 'dream',
    text: (n) => `Friends within 800 attack ${40 + 5 * n}% faster for 12 seconds. All that time a nightmare strikes a random enemy within 800 four times a second for ${60 + 45 * n} damage.` }),
}
const HIGHELF = {
  // Farstrider Captain
  farshot: ability({ name: 'Farshot', icon: 'BTNTheBlackArrow', aim: 1, order: 'thunderbolt', cool: () => 9, cost: 85, range: 1400, damage: (n) => 80 + 55 * n, does: ['snipe'], fx: 'arrow',
    text: (n) => `One perfect arrow, up to 1400 far: ${80 + 55 * n} damage, and up to twice that the further away the enemy is.` }),
  vault: ability({ name: 'Vault', icon: 'BTNEvasion', aim: 0, order: 'stomp', cool: () => 11, cost: 60, area: () => 300, damage: (n) => 40 + 28 * n, does: ['hit', 'away'], push: 150, away: 450, slow: 0.4, seconds: 3, fx: 'gust',
    text: (n) => `Leaps 450 back from the nearest enemy. Everyone within 300 takes ${40 + 28 * n} damage, is thrown 150 back and moves 40% slower for 3 seconds.` }),
  volleyline: ability({ name: 'Volley Line', icon: 'BTNSearingArrowsOn', aim: 3, order: 'shockwave', cool: () => 11, cost: 95, range: 1200, area: () => 180, damage: (n) => 65 + 45 * n, does: ['herd'], bleed: 0.3, fx: 'arrow',
    text: (n) => `Burning arrows comb the ground 1200 far: ${65 + 45 * n} damage to every enemy in the way, and 30% more as they burn.` }),
  arrowsky: ability({ name: 'A Sky Full of Arrows', icon: 'BTNStarfall', aim: 3, order: 'blizzard', count: ULTIMATE, cool: last, cost: 150, range: 1400, area: () => 550, damage: (n) => 30 + 22 * n, does: ['zone'], waves: 20, each: 0.4, slow: 0.3, slowFor: 0.6, fx: 'arrow', ring: 8,
    text: (n) => `For 8 seconds arrows rain on an area of 550, up to 1400 away: ${30 + 22 * n} damage 20 times, and enemies there move 30% slower.` }),
  // Magister
  sunlance: ability({ name: 'Sunlance', icon: 'BTNOrbOfFire', aim: 3, order: 'flamestrike', cool: () => 9, cost: 100, range: 1300, area: () => 150, damage: (n) => 80 + 55 * n, does: ['herd'], bleed: 0.4, fx: 'flame',
    text: (n) => `A lance of sunlight runs 1300 far: ${80 + 55 * n} damage to every enemy it touches, and 40% more as they burn.` }),
  repulse: ability({ name: 'Arcane Repulsion', icon: 'BTNManaFlare', aim: 0, order: 'stomp', cool: () => 12, cost: 90, area: () => 400, damage: (n) => 50 + 35 * n, does: ['hit'], push: 350, fx: 'arcane', ring: 8,
    text: (n) => `Throws every enemy within 400 far away from him, 350 for units and half as far for heroes, and deals ${50 + 35 * n} damage.` }),
  fallingstars: ability({ name: 'Falling Stars', icon: 'BTNMoonStone', aim: 0, order: 'roar', cool: () => 14, cost: 110, area: () => 1000, damage: (n) => 40 + 24 * n, does: ['volley'], waves: 12, each: 0.25, fx: 'star',
    text: (n) => `12 stars fall on random enemies within 1000, ${40 + 24 * n} damage each.` }),
  secondsun: ability({ name: 'Second Sunrise', icon: 'BTNSunKey', aim: 3, order: 'rainoffire', count: ULTIMATE, cool: last, cost: 150, range: 1200, area: () => 500, damage: (n) => 50 + 38 * n, does: ['heal', 'zone'], heal: (n) => 250 + 100 * n, waves: 10, each: 0.8, fx: 'flame', ring: 8,
    text: (n) => `A small sun rises up to 1200 away. Friends within 500 of it heal ${250 + 100 * n} health at once, and every enemy there takes ${50 + 38 * n} damage 10 times over 8 seconds.` }),
  // Dawn Warden
  dawnward: ability({ name: 'Ward of Dawn', icon: 'BTNHolyBolt', aim: 0, order: 'roar', cool: () => 15, cost: 100, area: () => 400, does: ['heal'], heal: (n) => 75 + 42 * n, fx: 'light', ring: 6,
    text: (n) => `He and every friend within 400 heal ${75 + 42 * n} health.` }),
  galewall: ability({ name: 'Gale Wall', icon: 'BTNTornado', aim: 3, order: 'shockwave', cool: () => 12, cost: 90, range: 800, area: () => 250, damage: (n) => 45 + 35 * n, does: ['herd'], push: 300, slow: 0.3, seconds: 3, fx: 'gust',
    text: (n) => `A wall of wind 500 wide rolls 800 far: ${45 + 35 * n} damage, and enemies are thrown 300 back, heroes half as far, and move 30% slower for 3 seconds.` }),
  sunbreak: ability({ name: 'Sunbreak', icon: 'BTNResurrection', aim: 0, order: 'stomp', cool: () => 11, cost: 90, area: () => 350, damage: (n) => 55 + 38 * n, does: ['hit'], stun: 1.2, heroStun: 0.6, fx: 'light', ring: 7,
    text: (n) => `A flash of light: ${55 + 38 * n} damage to every enemy within 350, who cannot do anything for 1.2 seconds, heroes for 0.6.` }),
  untouchable: ability({ name: 'None Shall Come Near', icon: 'BTNDivineIntervention', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 450, damage: (n) => 45 + 32 * n, does: ['zone', 'mend'], follow: true, push: 200, heal: (n) => 400 + 200 * n, waves: 10, each: 1, seconds: 10, fx: 'light', ring: 8,
    text: (n) => `For 10 seconds light bursts out of him every second: ${45 + 32 * n} damage to every enemy within 450, who are thrown 200 back, heroes half as far. He heals ${400 + 200 * n} health meanwhile.` }),
  // Titan
  solarflare: ability({ name: 'Solar Flare', icon: 'BTNVolcano', aim: 0, order: 'stomp', cool: () => 12, cost: 100, area: () => 600, damage: (n) => 60 + 42 * n, does: ['hit'], push: 250, fx: 'flame', ring: 9,
    text: (n) => `${60 + 42 * n} damage to every enemy within 600, who are thrown 250 back, heroes half as far.` }),
  burningtrail: ability({ name: 'Trail of Fire', icon: 'BTNWallOfFire', aim: 3, order: 'shockwave', cool: () => 11, cost: 100, range: 1400, area: () => 220, damage: (n) => 75 + 48 * n, does: ['herd'], bleed: 0.5, fx: 'flame',
    text: (n) => `Fire runs 1400 far: ${75 + 48 * n} damage to every enemy in the way, and half as much again as they burn.` }),
  rekindle: ability({ name: 'Rekindle', icon: 'BTNPhoenixEgg', aim: 0, order: 'roar', cool: () => 20, cost: 110, area: () => 600, does: ['heal', 'rally'], army: true, heal: (n) => 100 + 45 * n, haste: 0.1, more: (n) => 14 + n, seconds: 8, fx: 'light', ring: 6,
    text: (n) => `Friends within 600 heal ${100 + 45 * n} health, and for 8 seconds move 10% faster and deal ${14 + n}% more damage with attacks.` }),
  firstdawn: ability({ name: 'The First Dawn', icon: 'BTNFireForTheCannon', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 1000, damage: (n) => 55 + 42 * n, does: ['volley', 'zone'], follow: true, slow: 0.3, slowFor: 1.2, waves: 12, each: 1, fx: 'flame', ring: 10,
    text: (n) => `The sun comes down for 12 seconds. Every second all enemies within 1000 of the phoenix take ${55 + 42 * n} damage and move 30% slower, and one of them is hit twice.` }),
}
// The Draenei heroes only had buffs and curses of normal units, and hardly any damage (Matt: they suck). cast: how computer players use a spell, as in ultimates.js.
const DRAENEI = {
  // Elder Sage
  ancestorstep: ability({ name: 'Step of the Ancestors', icon: 'BTNSpiritLink', aim: 1, order: 'thunderbolt', cool: () => 9, cost: 75, range: 800, damage: (n) => 90 + 55 * n, does: ['step'], stun: 1, heroStun: 0.5, fx: 'spirit', cast: ['thunderbolt', 'foe', 0],
    text: (n) => `The ancestors carry him behind an enemy up to 800 away: ${90 + 55 * n} damage, and the enemy cannot do anything for 1 second, heroes for half a second.` }),
  spiritwave: ability({ name: 'March of the Ancestors', icon: 'BTNSpiritWolf', aim: 3, order: 'shockwave', cool: () => 10, cost: 90, range: 900, area: () => 200, damage: (n) => 75 + 45 * n, does: ['herd'], slow: 0.4, seconds: 3, fx: 'spirit', cast: ['shockwave', 'spot', 0],
    text: (n) => `Ancestors march 900 far: ${75 + 45 * n} damage to every enemy in the way and 40% slower for 3 seconds.` }),
  vengeance: ability({ name: 'Vengeance of Karabor', icon: 'BTNStatUp', aim: 0, order: 'roar', cool: () => 18, cost: 80, does: ['quicken', 'mend'], quick: (n) => 55 + 4 * n, heal: (n) => 100 + 60 * n, seconds: 8, fx: 'light', cast: ['roar', 'self', 0, 400],
    text: (n) => `Attacks ${55 + 4 * n}% faster for 8 seconds and heals ${100 + 60 * n} health in that time.` }),
  // Exarch
  naaruhammer: ability({ name: 'Hammer of the Naaru', icon: 'BTNStormBolt', aim: 3, order: 'flamestrike', cool: () => 10, cost: 90, range: 600, area: () => 275, damage: (n) => 70 + 45 * n, does: ['hit'], stun: 1.5, heroStun: 0.75, fx: 'light', ring: 5, cast: ['flamestrike', 'spot', 0],
    text: (n) => `A hammer of light falls: ${70 + 45 * n} damage to every enemy within 275, who cannot do anything for 1.5 seconds, heroes for 0.75.` }),
  mendinglight: ability({ name: 'Mending Light', icon: 'BTNHealingWave', aim: 0, order: 'roar', cool: () => 14, cost: 100, area: () => 600, does: ['heal'], heal: (n) => 80 + 40 * n, fx: 'heal', cast: ['roar', 'self', 0, 500],
    text: (n) => `Heals ${80 + 40 * n} health for him and every friend within 600.` }),
  holyground: ability({ name: 'Holy Ground', icon: 'BTNThunderClap', aim: 0, order: 'stomp', cool: () => 13, cost: 90, area: () => 350, damage: (n) => 14 + 10 * n, does: ['zone'], follow: true, waves: 8, each: 1, fx: 'light', ring: 6, cast: ['stomp', 'self', 0, 350],
    text: (n) => `The ground burns with light around him for 8 seconds: ${14 + 10 * n} damage a second to every enemy within 350.` }),
  judgment: ability({ name: 'Judgment of the Light', icon: 'BTNAvatar', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 700, damage: (n) => 220 + 170 * n, does: ['hit', 'heal'], heal: (n) => 300 + 120 * n, stun: 2, heroStun: 1, fx: 'light', ring: 10, cast: ['whirlwind', 'self', 0, 450],
    text: (n) => `${220 + 170 * n} damage to every enemy within 700, heroes too, who cannot do anything for 2 seconds, heroes for 1. Friends there heal ${300 + 120 * n} health.` }),
  // Far Seer of Argus
  stormcall: ability({ name: 'Storm of Argus', icon: 'BTNChainLightning', aim: 1, order: 'chainlightning', cool: () => 9, cost: 95, range: 800, area: () => 500, damage: (n) => 75 + 50 * n, does: ['chain'], jumps: 6, keep: 0.88, fx: 'arcane', cast: ['chainlightning', 'foe', 0],
    text: (n) => `Lightning strikes an enemy for ${75 + 50 * n} damage and jumps to up to 6 more, 12% less each time.` }),
  crystalprison: ability({ name: 'Crystal Prison', icon: 'BTNManaFlare', aim: 3, order: 'flamestrike', cool: () => 13, cost: 100, range: 750, area: () => 300, damage: (n) => 60 + 40 * n, does: ['hit'], stun: 2, heroStun: 1, fx: 'arcane', ring: 6, cast: ['flamestrike', 'spot', 0],
    text: (n) => `Crystal closes around enemies within 300: ${60 + 40 * n} damage, and they cannot do anything for 2 seconds, heroes for 1.` }),
  shardrain: ability({ name: 'Rain of Shards', icon: 'BTNCharm', aim: 3, order: 'rainoffire', cool: () => 12, cost: 110, range: 800, area: () => 325, damage: (n) => 18 + 13 * n, does: ['zone'], waves: 6, each: 1, slow: 0.3, seconds: 1.2, fx: 'star', ring: 5, cast: ['rainoffire', 'spot', 0],
    text: (n) => `Shards rain on an area of 325 for 6 seconds: ${18 + 13 * n} damage a second, and enemies there move 30% slower.` }),
  fallofargus: ability({ name: 'The Fall of Argus', icon: 'BTNMonsoon', aim: 3, order: 'blizzard', count: ULTIMATE, cool: last, cost: 150, range: 900, area: () => 550, damage: (n) => 60 + 42 * n, does: ['zone'], waves: 10, each: 0.6, slow: 0.4, slowFor: 1, fx: 'star', ring: 10, cast: ['blizzard', 'spot', 0],
    text: (n) => `His lost world comes down in pieces for 6 seconds: 10 waves of ${60 + 42 * n} damage to every enemy within 550, heroes too, who move 40% slower.` }),
}
const BANDIT = {
  // Prince of Thieves
  ricochet: ability({ name: 'Trick Shot', icon: 'BTNSearingArrowsOn', aim: 1, order: 'chainlightning', cool: () => 9, cost: 85, range: 900, area: () => 450, damage: (n) => 60 + 42 * n, does: ['chain'], jumps: 4, keep: 0.9, fx: 'arrow',
    text: (n) => `Off a helmet, off a shield, off a bell: an arrow deals ${60 + 42 * n} damage and bounces to up to 4 more enemies, each for 10% less.` }),
  robtherich: ability({ name: 'Rob the Rich', icon: 'BTNTransmute', aim: 1, order: 'thunderbolt', cool: () => 12, cost: 90, range: 700, damage: (n) => 80 + 55 * n, does: ['chain', 'mend'], jumps: 0, keep: 1, heal: (n) => 80 + 55 * n, slow: 0.3, seconds: 4, fx: 'light',
    text: (n) => `Takes ${80 + 55 * n} health from one enemy and keeps it, over 4 seconds. The victim walks 30% slower, looking for its purse.` }),
  ropeswing: ability({ name: 'Rope Swing', icon: 'BTNEvasion', aim: 3, order: 'flamestrike', cool: () => 14, cost: 70, range: 800, area: () => 160, damage: (n) => 40 + 30 * n, does: ['dash', 'quicken'], quick: (n) => 30 + 1.5 * n, seconds: 6, fx: 'gust',
    text: (n) => `Swings up to 800 far: ${40 + 30 * n} damage to every enemy he kicks on the way. Then he shoots ${Math.round(30 + 1.5 * n)}% faster for 6 seconds.` }),
  fairshares: ability({ name: 'Everybody Gets a Share', icon: 'BTNGoldMine', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 800, damage: (n) => 70 + 50 * n, does: ['volley', 'heal', 'quicken'], army: true, heal: (n) => 200 + 120 * n, quick: (n) => 30 + 3 * n, waves: 20, each: 0.4, seconds: 8, fx: 'arrow', ring: 8,
    text: (n) => `He and every friend within 800 heal ${200 + 120 * n} health and attack ${30 + 3 * n}% faster for 8 seconds, while his men in the trees put 20 arrows in random enemies, ${70 + 50 * n} damage each.` }),
  // Hedge Wizard
  poisonedapple: ability({ name: 'Poisoned Apple', icon: 'BTNAcidBomb', aim: 1, order: 'thunderbolt', cool: () => 9, cost: 95, range: 800, damage: (n) => 60 + 40 * n, does: ['chain'], jumps: 0, keep: 1, bleed: 1.5, slow: 0.4, seconds: 5, fx: 'rot',
    text: (n) => `So shiny. ${60 + 40 * n} damage to one enemy, one and a half times as much again as the poison works, and 40% slower for 5 seconds.` }),
  smokepowder: ability({ name: 'Smoke Powder', icon: 'BTNCloudOfFog', aim: 3, order: 'blizzard', cool: () => 13, cost: 105, range: 800, area: () => 320, damage: (n) => 18 + 13 * n, does: ['zone'], waves: 5, each: 1, slow: 0.6, seconds: 1.2, fx: 'dust', ring: 6,
    text: (n) => `Stinging smoke hangs over an area of 320 for 5 seconds. Enemies in it crawl, 60% slower, and take ${18 + 13 * n} damage a second.` }),
  blackcats: ability({ name: 'Black Cats', icon: 'BTNDoom', aim: 0, order: 'roar', cool: () => 14, cost: 110, area: () => 900, damage: (n) => 45 + 28 * n, does: ['volley'], waves: 9, each: 0.4, stun: 0.6, heroStun: 0.3, fx: 'shadow',
    text: (n) => `9 black cats cross the path of random enemies within 900: ${45 + 28 * n} damage each, and the enemy trips over for 0.6 seconds, heroes for 0.3.` }),
  witchinghour: ability({ name: 'Midnight in the Greenwood', icon: 'BTNSleep', aim: 3, order: 'rainoffire', count: ULTIMATE, cool: last, cost: 150, range: 1000, area: () => 550, damage: (n) => 50 + 36 * n, does: ['zone', 'volley'], waves: 9, each: 0.9, bleed: 0.3, slow: 0.4, slowFor: 1.2, fx: 'hex', ring: 9,
    text: (n) => `The trees remember who cut them. 9 times over 8 seconds every enemy within 550 takes ${50 + 36 * n} damage and 30% more as it bleeds, and moves 40% slower. A random enemy around her is struck each time too.` }),
  // Turncoat Captain
  arrest: ability({ name: "In the Sheriff's Name", icon: 'BTNDefend', aim: 1, order: 'thunderbolt', cool: () => 11, cost: 85, range: 500, damage: (n) => 60 + 42 * n, does: ['chain'], jumps: 0, keep: 1, stun: 2, heroStun: 1, fx: 'stomp',
    text: (n) => `Arrests an enemy, out of habit: ${60 + 42 * n} damage, and it cannot do anything for 2 seconds, heroes for 1.` }),
  dirtyfighting: ability({ name: 'Sand in the Eyes', icon: 'BTNDisenchant', aim: 0, order: 'stomp', cool: () => 10, cost: 80, area: () => 320, damage: (n) => 45 + 32 * n, does: ['hit'], slow: 0.6, seconds: 3, bleed: 0.3, fx: 'dust', ring: 6,
    text: (n) => `Fights like they taught him in the woods: ${45 + 32 * n} damage to every enemy within 320, 30% more as they bleed, and 60% slower for 3 seconds.` }),
  pardon: ability({ name: "King's Pardon", icon: 'BTNScrollOfTownPortal', aim: 0, order: 'roar', cool: () => 18, cost: 95, area: () => 500, does: ['heal', 'mend'], heal: (n) => 55 + 32 * n, seconds: 5, fx: 'light', ring: 6,
    text: (n) => `Forged, but it looks real. He and every friend within 500 heal ${55 + 32 * n} health, and he heals as much again over 5 seconds.` }),
  laststand: ability({ name: 'Hold the Bridge', icon: 'BTNSpikedBarricades', aim: 0, order: 'whirlwind', count: ULTIMATE, cool: last, cost: 150, area: () => 600, damage: (n) => 90 + 70 * n, does: ['hit', 'rally', 'mend'], push: 250, army: true, haste: 0.2, more: (n) => 20 + 3 * n, heal: (n) => 500 + 250 * n, seconds: 10, fx: 'roar', ring: 6,
    text: (n) => `This far and no further. Enemies within 600 take ${90 + 70 * n} damage and are thrown 250 back, heroes half as far. For 10 seconds he and all friends there move 20% faster and deal ${20 + 3 * n}% more damage with attacks, and he heals ${500 + 250 * n} health.` }),
  // Titan
  grandheist: ability({ name: 'The Big Job', icon: 'BTNSpy', aim: 3, order: 'flamestrike', cool: () => 13, cost: 100, range: 800, area: () => 450, damage: (n) => 25 + 17 * n, does: ['pull', 'zone'], waves: 4, each: 1, seconds: 4, fx: 'dust', ring: 7,
    text: (n) => `A trapdoor opens. Enemy units within 450 are dragged in for 4 seconds, but not heroes, and every enemy there takes ${25 + 17 * n} damage a second.` }),
  shortdrop: ability({ name: 'Short Drop', icon: 'BTNShadowStrike', aim: 1, order: 'thunderbolt', cool: () => 10, cost: 90, range: 700, damage: (n) => 90 + 65 * n, does: ['step'], stun: 1.5, heroStun: 0.75, fx: 'shadow',
    text: (n) => `Drops out of a tree behind an enemy up to 700 away: ${90 + 65 * n} damage, and it cannot do anything for 1.5 seconds, heroes for 0.75.` }),
  cutandrun: ability({ name: 'Cut and Run', icon: 'BTNFanOfKnives', aim: 3, order: 'shockwave', cool: () => 12, cost: 90, range: 900, area: () => 220, damage: (n) => 60 + 42 * n, does: ['dash', 'mend'], heal: (n) => 120 + 80 * n, bleed: 0.4, seconds: 5, fx: 'knife',
    text: (n) => `Runs up to 900 far through the enemy: ${60 + 42 * n} damage to all on the way and 40% more as they bleed. He heals ${120 + 80 * n} health over 5 seconds.` }),
  everythief: ability({ name: 'Every Thief in the Land', icon: 'BTNFlare', aim: 3, order: 'blizzard', count: ULTIMATE, cool: last, cost: 150, range: 1300, area: () => 320, damage: (n) => 170 + 130 * n, does: ['herd', 'rally'], army: true, haste: 0.3, more: (n) => 15 + 3 * n, seconds: 10, slow: 0.5, fx: 'knife',
    text: (n) => `He whistles, and they all come. A mob 640 wide runs 1300 far: ${170 + 130 * n} damage to every enemy it meets, at half speed for 10 seconds. Friends within 320 of him move 30% faster and deal ${15 + 3 * n}% more damage with attacks meanwhile.` }),
}
const KITS = { O0DE: ['ancestorstep', 'spiritwave', 'vengeance', 'naaru'], O0DX: ['naaruhammer', 'mendinglight', 'holyground', 'judgment'], O0DF: ['stormcall', 'crystalprison', 'shardrain', 'fallofargus'], // naaru is in ultimates.js
  O0QC: ['gore', 'warsqueal', 'wallow', 'kraulcharge'], O0QB: ['quillburst', 'hitandrun', 'pincushion', 'needles'], O0QS: ['bramblepatch', 'boarspirits', 'mudbath', 'thornheart'], O0TQ: ['trample', 'bonequake', 'spinestorm', 'lastboar'],
  O0SK: ['flurry', 'shadowstep', 'hamstring', 'thousandknives'], O0SH: ['packfrenzy', 'nightmare', 'feast', 'longnight'], O0SW: ['hexbolt', 'mirebog', 'madden', 'unravel'], O0TS: ['thousandfold', 'rakingclaws', 'terror', 'nevertowake'],
  O0ZP: ['ricochet', 'robtherich', 'ropeswing', 'fairshares'], O0ZW: ['poisonedapple', 'smokepowder', 'blackcats', 'witchinghour'], O0ZC: ['arrest', 'dirtyfighting', 'pardon', 'laststand'], O0TZ: ['grandheist', 'shortdrop', 'cutandrun', 'everythief'],
  O0YF: ['farshot', 'vault', 'volleyline', 'arrowsky'], O0YM: ['sunlance', 'repulse', 'fallingstars', 'secondsun'], O0YW: ['dawnward', 'galewall', 'sunbreak', 'untouchable'], O0TY: ['solarflare', 'burningtrail', 'rekindle', 'firstdawn'] }
// The Blood Orc Wolf Rider had Pillage, which only paid gold (Chubes: useless).
const WOLFRIDER = {
  ridedown: ability({ name: 'Ride Them Down', icon: 'BTNDireWolf', aim: 3, order: 'flamestrike', cool: () => 12, cost: 100, range: 800, area: () => 200, damage: (n) => 50 + 30 * n, does: ['dash'], bleed: 0.5, slow: 0.4, seconds: 4, fx: 'blood', cast: ['flamestrike', 'spot', 0],
    text: (n) => `Charges up to 800 far on his wolf: ${50 + 30 * n} damage to every enemy on the way, and half as much again as they bleed. They move 40% slower for 4 seconds.` }),
}
const SPELLS = { ...WOLFRIDER, ...QUILBOAR, ...SATYR, ...HIGHELF, ...BANDIT, ...DRAENEI }

// The same numbers for the script. idOf gives the id that a spell got in kits.js.
const STEPS = ['dash', 'hit', 'zone', 'volley', 'chain', 'herd', 'pull', 'heal', 'mend', 'rally', 'quicken', 'step', 'snipe', 'away']
const lua = (idOf) => `RACE_SPELLS = {\n${Object.entries(SPELLS).map(([key, s]) => {
  if (!s.does.length || s.does.some((d) => !STEPS.includes(d)) || !FX[s.fx]) throw new Error(key + ' has a step or effect that does not exist')
  const list = (f) => `${f} = { ${Array.from({ length: s.count }, (_, i) => s[f](i + 1).toFixed(1)).join(', ')} }`
  return `  { id = "${idOf(key)}", key = "${key}", does = { ${s.does.map((d) => `"${d}"`).join(', ')} }, ${['area', 'damage', 'heal', 'more', 'quick'].filter((f) => s[f]).map(list).join(', ')}, range = ${s.range}.0, fx = "${FX[s.fx].replace(/\\/g, '\\\\')}"${
    ['ring', 'stun', 'heroStun', 'slow', 'slowFor', 'bleed', 'seconds', 'waves', 'each', 'jumps', 'keep', 'haste', 'push', 'away'].filter((f) => s[f] !== undefined).map((f) => `, ${f} = ${s[f]}`).join('')}${['army', 'follow'].filter((f) => s[f]).map((f) => `, ${f} = true`).join('')} },`
}).join('\n')}\n}\n`
module.exports = { SPELLS, KITS, lua }
