// Spells that the script does (script/27-ultimates.lua): Alex Lifeson's four, and the ultimates that took the place of summons
// (Matt: more creative ultimates, not only summons). Each one does something no other hero's does.
// aim: 1 a unit, 3 a spot with a circle, 0 at once. order: every empty spell of one hero needs its own.
// cast: how computer players use it, like CASTS in computers.js. Every other number or function of the level goes to the script.
const NORMAL = 30, ULTIMATE = 10
const ult = (hero, name, icon, aim, more) => ({ hero, name, icon, aim, order: aim ? 'blizzard' : 'starfall', count: ULTIMATE, cool: (n) => 125 - 5 * n, cost: 150, range: 0, cast: [aim ? 'blizzard' : 'starfall', aim ? 'spot' : 'self', 0, ...(aim ? [] : [450])], ...more })
const own = (name, icon, aim, order, more) => ({ hero: 'O0LX', name, icon, aim, order, count: NORMAL, range: 0, area: () => 0, ...more })
const tenth = (v) => String(Math.round(v * 10) / 10)

const SPELLS = {
  // Alex Lifeson (Matt: to round out Rush). Rush songs.
  bytor: own('By-Tor and the Snow Dog', 'BTNWolf', 1, 'thunderbolt', { cool: () => 9, cost: 90, range: 700, damage: (n) => 90 + 70 * n, stun: 1.5, heroStun: 0.75, cast: ['thunderbolt', 'foe', 0],
    text: (n) => `Sets the Snow Dog on one enemy: ${90 + 70 * n} damage, and it cannot do anything for 1.5 seconds, heroes for 0.75.` }),
  heart: own('Closer to the Heart', 'BTNHealingWave', 0, 'roar', { cool: () => 14, cost: 100, area: () => 600, heal: (n) => 60 + 30 * n, cast: ['roar', 'self', 0, 500],
    text: (n) => `Heals him and all friends within 600 for ${60 + 30 * n}.` }),
  working: own('Working Man', 'BTNSteelMelee', 0, 'stomp', { cool: () => 22, cost: 80, soak: (n) => 19 + n, seconds: 10, cast: ['stomp', 'self', 0, 500],
    text: (n) => `Takes ${19 + n}% less damage from everything for 10 seconds.` }),
  suite: ult('O0LX', '2112', 'BTNStarFall', 0, { area: () => 600, damage: (n) => 40 + 30 * n, heal: (n) => 200 + 100 * n, stun: 1, heroStun: 0.5,
    text: (n) => `Plays all seven parts of 2112, one a second, wherever he walks. Every part but Discovery deals ${40 + 30 * n} damage to enemies within 600. The Temples of Syrinx stuns them, Discovery heals friends for ${200 + 100 * n}, and the Grand Finale deals three times the damage and stuns.` }),
  // Jerry (Chubes): a spellbinding guitar solo, stronger with every Deadhead around him.
  dew: ult('O0JG', 'Morning Dew', 'BTNWellSpring', 0, { area: () => 700, damage: (n) => 25 + 20 * n, more: 4, seconds: 8, stun: 4, heroStun: 1.5,
    text: (n) => `A guitar solo of 8 seconds. Enemies within 700 are spellbound: they stand still for 4 seconds, heroes for 1.5. The solo deals ${25 + 20 * n} damage a second to them, and 4% more for every Deadhead: every friendly unit around him, without a limit.` }),
  bites: ult('O0MN', 'Feeding Time', 'BTNCannibalize', 0, { area: () => 700, damage: (n) => 90 + 35 * n, waves: (n) => 8 + Math.floor(n / 2),
    text: (n) => `Darts from enemy to enemy within 700 and bites ${8 + Math.floor(n / 2)} times for ${90 + 35 * n} damage. Nothing can hurt him meanwhile.` }),
  naaru: ult('O0DE', 'Embrace of the Naaru', 'BTNResurrection', 0, { area: () => 700, seconds: (n) => 4 + 0.4 * n,
    text: (n) => `For ${tenth(4 + 0.4 * n)} seconds, no friend who was within 700 can die, heroes too. Their health stops at 1.` }),
  serpent: ult('O0PM', 'Dance of the Jade Serpent', 'BTNWindSerpent', 0, { area: () => 600, damage: (n) => 40 + 25 * n, heal: (n) => 40 + 20 * n, waves: 8,
    text: (n) => `A jade serpent circles the hero for 8 seconds. Every second it heals friends within 600 for ${40 + 20 * n} and burns enemies for ${40 + 25 * n}.` }),
  // Like a Spirit Walker's link, but Phil's own, and it strengthens the whole army (Chubes).
  chain: own('Unbroken Chain', 'BTNEgUnbrokenChain', 0, 'spiritlink', { hero: 'O0PL', cool: () => 20, cost: 100, area: () => 1200, more: (n) => 10 + n, half: 0.5, swallow: (n) => 20 + 2 * n, note: (n) => 100 + 60 * n, around: 400, bolts: 12, seconds: 10, cast: ['spiritlink', 'self', 0, 700],
    text: (n) => `Chains the whole army within 1200 together for 10 seconds, heroes too. Every link deals ${10 + n}% more damage. Half of the damage to one link is spread over the whole chain, which swallows ${20 + 2 * n}% of it. Friends who come close join in. At the end it all comes back as one deep bass note: the swallowed damage, up to ${100 + 60 * n}, to every enemy within 400 of the chain.` }),
  // Phil's ultimate (Chubes): "a gentle missile that melts everything poorly and roughly". So every drop rolls its own damage.
  rainbox: ult('O0PL', 'Box of Rain', 'BTNEgBoxOfRain', 3, { range: 900, area: () => 350, damage: (n) => 120 + 60 * n, seconds: 12, speed: 130, slow: 0.3, king: 4,
    text: (n) => `Lets go of a box of rain, which drifts gently ahead for 12 seconds, over walls and all. Its rain melts everything within 350, buildings too, but does it poorly and roughly: every half second, each enemy takes anything from 0 to ${120 + 60 * n} damage. Enemies in the rain move 30% slower.` }),
  // Bobby's cowboy songs (Matt: he should feel better than a race hero). They deal damage, where he had a small chill and Spell Steal.
  direwolf: own('Dire Wolf', 'BTNDireWolf', 0, 'spiritwolf', { hero: 'O0BB', cool: () => 45, cost: 110, health: (n) => 900 + 200 * n, bite: (n) => 40 + 12 * n, seconds: 45, cast: ['spiritwolf', 'self', 0, 900],
    text: (n) => `Six hundred pounds of sin come to his window: a huge Dire Wolf with ${900 + 200 * n} health and ${40 + 12 * n} attack damage, whose bites are sometimes critical. It fights for 45 seconds.` }), // Chubes
  rain: own('Cold Rain and Snow', 'BTNFrost', 3, 'flamestrike', { hero: 'O0BB', cool: () => 12, cost: 95, range: 800, area: () => 325, damage: (n) => 20 + 16 * n, slow: 0.4, waves: 6, stun: 1.5, heroStun: 0.75, cast: ['flamestrike', 'spot', 0],
    text: (n) => `A storm over a spot for 6 seconds: ${20 + 16 * n} damage a second to enemies within 325, who move 40% slower. Whoever is still in it at the end freezes solid for 1.5 seconds, heroes for 0.75.` }),
  uncle: own('Me and My Uncle', 'BTNEgSixShooter', 0, 'stomp', { hero: 'O0BB', cool: () => 9, cost: 85, area: () => 750, damage: (n) => 35 + 22 * n, gold: 25, waves: 6, cast: ['stomp', 'self', 0, 700],
    text: (n) => `Empties his six-shooter while he walks and fights: 6 shots at the closest enemies within 750, ${35 + 22 * n} damage each. One enemy alone takes all six. Grabs 25 gold for every kill.` }),
  // Bobby's ultimate (Chubes): a real freight train, like Earthquake but in a line. It wrecks buildings too. The king takes a quarter.
  terrapin: ult('O0BB', 'Terrapin Station Suite', 'BTNEgTerrapin', 3, { range: 900, area: () => 200, damage: (n) => 400 + 200 * n, car: (n) => 80 + 40 * n, cars: 7, push: 420, stun: 2, heroStun: 1, king: 4,
    text: (n) => `The train is coming into Terrapin Station. A freight train starts behind him and rolls through the spot in a straight line. The locomotive deals ${400 + 200 * n} damage, throws enemies off the track and stuns them for 2 seconds, heroes for 1. Then 7 boxcars deal ${80 + 40 * n} damage each to whatever is still on the track. Buildings take all of it.` }),
  lovelight: ult('O0PP', 'Turn On Your Lovelight', 'BTNInnerFireOn', 0, { area: () => 800, more: (n) => 20 + 3 * n, heal: (n) => 10 + n, seconds: 12,
    text: (n) => `Gets everybody dancing: for 12 seconds friends who were within 800 deal ${20 + 3 * n}% more damage and are healed for ${10 + n}% of what they deal.` }),
  // Trey (Chubes): the opposite of the Dreadlord titan's Disease Cloud, in tie-dye. Always on. Same strength: 2 health a second for each level.
  disease: own('Down With Disease', 'BTNEgTieDye', 0, '', { hero: 'O0TR', passive: true, cool: () => 0, cost: 0, area: () => 400, heal: (n) => 2 * n,
    text: (n) => `A tie-dye cloud hangs around him. He and friends within 400 regain ${2 * n} health a second, and disease and poison wear off at once. Not for buildings and machines.` }),
  bouncing: ult('O0TR', 'You Enjoy Myself', 'BTNBoots', 3, { range: 800, area: () => 400, damage: (n) => 100 + 60 * n, waves: 4,
    text: (n) => `Boy! Man! God! Shit! Then Trey jumps on a trampoline, where nothing can hurt him, and so do all enemies within 400 of a spot. Units bounce 4 times, heroes twice, and take ${100 + 60 * n} damage every time they land. Nobody can act in the air.` }),
  // Jimmy Buffett (Chubes): a self heal, his own kind of wind walk, a constant buzz, and lunch.
  chalice: own('Tin Cup Chalice', 'BTNEgTinCup', 0, 'roar', { hero: 'O0JB', cool: () => 14, cost: 80, heal: (n) => 150 + 90 * n, cast: ['roar', 'hurtself', 0],
    text: (n) => `Fills his tin cup with red wine and drinks up: heals himself for ${150 + 90 * n}.` }),
  latitudes: own('Changes in Latitudes', 'BTNEgSail', 0, 'windwalk', { hero: 'O0JB', cool: () => 14, cost: 75, area: () => 300, damage: (n) => 60 + 40 * n, haste: (n) => Math.min(70, 28 + 2 * n), seconds: (n) => Math.min(40, 10 + n), cast: ['windwalk', 'self', 0, 700],
    text: (n) => `Sails off: invisible and ${Math.min(70, 28 + 2 * n)}% faster for up to ${Math.min(40, 10 + n)} seconds, until he attacks or casts. If he attacks in that time, his first hit brings a wave: ${60 + 40 * n} damage to every enemy within 300 of the target.` }),
  buzz: own('Constant Buzz', 'BTNEgBuzz', 0, '', { hero: 'O0JB', passive: true, cool: () => 0, cost: 0, heal: (n) => 5 * n,
    text: (n) => `Feels no pain. Regains ${5 * n} health a second, always.` }),
  burger: ult('O0JB', 'Cheeseburger in Paradise', 'BTNEgBurger', 3, { range: 800, area: () => 400, damage: (n) => 200 + 120 * n, share: (n) => 3 + 0.4 * n, waves: 8, stun: 1.5, heroStun: 0.75,
    text: (n) => `Drops a giant cheeseburger from the sky: ${200 + 120 * n} damage to every enemy within 400, who cannot do anything for 1.5 seconds, heroes for 0.75. Then it is lunch for 8 seconds: friends within 400 eat back ${tenth(3 + 0.4 * n)}% of their health a second.` }),
  // Slim Shady (Chubes): the ultimate is his idea, the other three are proposed.
  oneshot: own('One Shot', 'BTNEgOneShot', 1, 'thunderbolt', { hero: 'O0SS', cool: () => 9, cost: 90, range: 700, damage: (n) => 90 + 60 * n, weak: 0.35, more: 2, cast: ['thunderbolt', 'foe', 0],
    text: (n) => `One opportunity: ${90 + 60 * n} damage to one enemy. Twice as much if it has less than 35% of its health left.` }),
  standup: own('Please Stand Up', 'BTNEgStandUp', 3, 'flamestrike', { hero: 'O0SS', cool: () => 15, cost: 100, range: 700, area: () => 300, damage: (n) => 16 + 10 * n, less: 0.25, seconds: 5, cast: ['flamestrike', 'spot', 0],
    text: (n) => `Six Slim Shadys stand up around a spot for 5 seconds, and nobody knows who is real. Every second enemies within 300 take ${16 + 10 * n} damage, and they deal 25% less damage while they stay.` }),
  punchline: own('Punchline', 'BTNEgPunchline', 0, '', { hero: 'O0SS', passive: true, cool: () => 0, cost: 0, every: 4, area: () => 225, damage: (n) => 14 + 11 * n,
    text: (n) => `Every fourth attack ends in a punchline: ${14 + 11 * n} more damage to the target and all enemies within 225 of it.` }),
  spaghetti: ult('O0SS', "Mom's Spaghetti", 'BTNEgSpaghetti', 0, { area: () => 600, damage: (n) => 200 + 120 * n, burn: (n) => 25 + 15 * n, waves: 5, less: 0.4, slow: 0.5, stun: 1, heroStun: 0.5, calm: 0.5, seconds: 8,
    text: (n) => `He is nervous, but looks calm and ready: he takes 50% less damage for 8 seconds. Enemies within 600 get sweaty palms and deal 40% less damage, a second later weak knees slow them by 50%, then heavy arms stop them for 1 second, heroes for 0.5. Then it all comes up: ${200 + 120 * n} damage, and ${25 + 15 * n} a second for 5 seconds to everyone in the spaghetti.` }),
  // Salem & Rosie (Chubes): two kittens who commit domestic terrorism.
  shelf: own('Off the Shelf', 'BTNEgVase', 3, 'flamestrike', { hero: 'O0SR', cool: () => 9, cost: 85, range: 700, area: () => 250, damage: (n) => 70 + 45 * n, stun: 1, heroStun: 0.5, cast: ['flamestrike', 'spot', 0],
    text: (n) => `Looks you in the eye and pushes a vase off the shelf. It breaks on a spot: ${70 + 45 * n} damage to enemies within 250, who cannot do anything for 1 second, heroes for 0.5.` }),
  fouram: own('Four in the Morning', 'BTNEgFourAm', 0, 'stomp', { hero: 'O0SR', cool: () => 18, cost: 80, area: () => 300, damage: (n) => 14 + 9 * n, speed: 1.5, seconds: 6, cast: ['stomp', 'self', 0, 400],
    text: (n) => `Both kittens tear through the house for 6 seconds: they run 50% faster, and every second enemies within 300 are scratched for ${14 + 9 * n} damage.` }),
  partners: own('Partners in Crime', 'BTNEgPaws', 0, '', { hero: 'O0SR', passive: true, cool: () => 0, cost: 0, every: 3, damage: (n) => 15 + 12 * n,
    text: (n) => `There are two of them. On every third attack the other kitten jumps in too, for ${15 + 12 * n} more damage.` }),
  terrorism: ult('O0SR', 'Domestic Terrorism', 'BTNEgCouch', 0, { area: () => 600, damage: (n) => 45 + 30 * n, waves: 8, buildings: 3, stun: 0.75, heroStun: 0.4, slow: 0.4, slowFor: 2, less: 0.3, lessFor: 2,
    text: (n) => `No house is safe. For 8 seconds, wherever they go, they commit one crime a second against enemies within 600, buildings too: ${45 + 30 * n} damage each. Knocking over the plant stuns, shredding the couch deals three times the damage to buildings, the litter box slows by 40%, and yowling makes enemies deal 30% less damage.` }),
  // Neil Peart (Matt): like Death and Decay, with his drums, and very powerful. Takes a part of all health, so nothing is too big for it.
  solo: ult('O0NP', 'O Baterista', 'BTNEgSolo', 3, { range: 900, area: () => 500, share: (n) => 4 + 0.6 * n, damage: (n) => 40 + 30 * n, waves: 20, king: 10, buildings: 4,
    text: (n) => `The drum solo. For 10 seconds the ground within 500 of a spot shakes with his drums, while he fights on. Every second enemies there lose ${tenth(4 + 0.6 * n)}% of their full health and ${40 + 30 * n} more. Heroes lose a third of the percentage, buildings a quarter, the enemy king a tenth. Ends if he dies.` }),
  eleven: ult('O0BK', 'The Eleven', 'BTNThunderClap', 0, { area: () => 400, damage: (n) => 8 + 4 * n, waves: 11,
    text: (n) => `Eleven beats, faster and faster, wherever he walks. The first deals ${8 + 4 * n} damage to enemies within 400, the second twice that, and the eleventh eleven times that: ${11 * (8 + 4 * n)}.` }),
  devils: ult('O0MH', 'Rhythm Devils', 'BTNSpiritLink', 0, { area: () => 700, share: (n) => 15 + 2 * n, most: 8, seconds: 10,
    text: (n) => `Puts up to 8 enemies within 700 in one rhythm for 10 seconds: each also takes ${15 + 2 * n}% of the damage that all the others take.` }),
  darkstar: ult('O0TC', 'Dark Star', 'BTNStarWand', 3, { range: 800, area: () => 600, damage: (n) => 200 + 130 * n, seconds: (n) => 2.5 + 0.25 * n,
    text: (n) => `Time stops within 600 of a spot. Enemies cannot do anything for ${tenth(2.5 + 0.25 * n)} seconds, heroes for half of that, and take ${200 + 130 * n} damage when it starts again.` }),
  flood: ult('O0KG', 'Wake of the Flood', 'BTNCrushingWave', 3, { range: 800, area: () => 600, share: (n) => 2 + 0.3 * n, waves: 8,
    text: (n) => `The river rises within 600 of a spot for 8 seconds. Enemies in it move at half speed and lose ${tenth(2 + 0.3 * n)}% of their full health every second, heroes a third of that. The biggest suffer most.` }),
  // Donna Jean (Chubes): shoutin' Donna, half siren and half banshee.
  siren: own('Siren Song', 'BTNEgSiren', 3, 'silence', { hero: 'O0DJ', cool: () => 14, cost: 90, range: 700, area: () => 300, damage: (n) => 40 + 35 * n, seconds: 3, cast: ['silence', 'spot', 0],
    text: (n) => `Sings to enemies within 300 of a spot. They take ${40 + 35 * n} damage and come walking to her for 3 seconds, heroes too.` }),
  wail: own('Banshee Wail', 'BTNPossession', 0, 'stomp', { hero: 'O0DJ', cool: () => 9, cost: 95, area: () => 500, near: 200, damage: (n) => 50 + 40 * n, cast: ['stomp', 'self', 0, 400],
    text: (n) => `Screams: ${50 + 40 * n} damage to enemies within 500, and double to those within 200.` }),
  dancin: own("Dancin' in the Streets", 'BTNEgDisco', 3, 'flamestrike', { hero: 'O0DJ', cool: () => 16, cost: 100, range: 700, area: () => 300, damage: (n) => 20 + 14 * n, stun: 4, heroStun: 2, cast: ['flamestrike', 'spot', 0],
    text: (n) => `Barton Hall, 1977. Enemies within 300 of a spot can only dance for 4 seconds, heroes for 2, and take ${20 + 14 * n} damage every second of it.` }),
  band: ult('O0DJ', 'Playing in the Band', 'BTNEgShout', 0, { area: () => 800, damage: (n) => 50 + 35 * n, waves: 6, flee: 600,
    text: (n) => `Shoutin' Donna! For 6 seconds everyone within 800 runs away from her, heroes too, and takes ${50 + 35 * n} damage a second.` }),
  engines: ult('O0BM', 'Gentlemen, Start Your Engines', 'BTNJunkGolem', 3, { range: 1200, area: () => 200, damage: (n) => 150 + 80 * n, burn: (n) => 25 + 15 * n, seconds: 6,
    text: (n) => `Races to a spot up to 1200 away: ${150 + 80 * n} damage to every enemy he runs over. His track burns for 6 seconds, ${25 + 15 * n} damage a second.` }),
  roses: ult('O0VW', 'Infrared Roses', 'BTNNatureTouchGrow', 3, { range: 800, area: () => 350, damage: (n) => 100 + 55 * n, splash: 250, waves: 8, seconds: 30,
    text: (n) => `Plants 8 roses that glow in the dark. For 30 seconds each one bursts when an enemy comes close: ${100 + 55 * n} damage to enemies within 250.` }),
  // Ken Kesey (Chubes): his two novels, and the Acid Tests.
  paint: own('Day-Glo Paint', 'BTNUnstableConcoction', 3, 'flamestrike', { hero: 'O0KK', cool: () => 9, cost: 90, range: 700, area: () => 300, damage: (n) => 60 + 45 * n, slow: 0.4, seconds: 4, cast: ['flamestrike', 'spot', 0],
    text: (n) => `Empties the bucket over a spot: ${60 + 45 * n} damage to enemies within 300, who move 40% slower for 4 seconds.` }),
  medication: own('Medication Time', 'BTNSleep', 3, 'silence', { hero: 'O0KK', cool: () => 16, cost: 100, range: 700, area: () => 350, less: (n) => 24 + n, seconds: 8, cast: ['silence', 'spot', 0],
    text: (n) => `The nurse comes by with little paper cups. Enemies within 350 of a spot deal ${24 + n}% less damage for 8 seconds.` }),
  inch: own('Never Give an Inch', 'BTNResistantSkin', 0, 'roar', { hero: 'O0KK', cool: () => 20, cost: 80, area: () => 500, heal: (n) => 4 + 3 * n, most: 10, seconds: 8, cast: ['roar', 'self', 0, 400],
    text: (n) => `The worse the odds, the better he feels: for 8 seconds, heals ${4 + 3 * n} a second for every enemy within 500, up to 10 of them.` }),
  acid: ult('O0KK', 'The Acid Test', 'BTNDizzy', 3, { range: 800, area: () => 600, damage: (n) => 40 + 30 * n, slow: 0.5, waves: 8,
    text: (n) => `Can you pass it? For 8 seconds, enemies within 600 of a spot take ${40 + 30 * n} damage a second. Units forget the fight and wander about, heroes move at half speed.` }),
  // Neal Cassady (Chubes): the hammer, the talking and the driving.
  hammer: own('Hammer Flip', 'BTNStormHammer', 1, 'thunderbolt', { hero: 'O0CY', cool: () => 8, cost: 85, range: 650, area: () => 450, damage: (n) => 70 + 50 * n, most: 4, cast: ['thunderbolt', 'foe', 0],
    text: (n) => `Flips his hammer at an enemy for ${70 + 50 * n} damage. It bounces to 3 more within 450.` }),
  fastest: own('Fastest Man Alive', 'BTNWhirlwind', 0, 'roar', { hero: 'O0CY', cool: () => 22, cost: 80, haste: (n) => 30 + 2 * n, speed: 1.4, seconds: 10, cast: ['roar', 'self', 0, 500],
    text: (n) => `Attacks ${30 + 2 * n}% faster and moves 40% faster for 10 seconds.` }),
  talk: own('Nonstop Rap', 'BTNSpellSteal', 0, 'stomp', { hero: 'O0CY', cool: () => 18, cost: 90, area: () => 500, damage: (n) => 6 + 4 * n, slow: (n) => 19 + n, seconds: 8, cast: ['stomp', 'self', 0, 400],
    text: (n) => `Talks for 8 seconds without a breath, wherever he goes. Enemies within 500 take ${6 + 4 * n} damage a second and attack ${19 + n}% slower.` }),
  wheel: ult('O0CY', 'Cowboy Neal at the Wheel', 'BTNStaffOfTeleportation', 3, { range: 900, area: () => 250, damage: (n) => 250 + 130 * n, heal: (n) => 150 + 75 * n, stun: 1.5, heroStun: 0.75, speed: 1.5, seconds: 8,
    text: (n) => `Furthur comes through, 1600 far. Enemies are off the bus: ${250 + 130 * n} damage and stunned for 1.5 seconds, heroes for 0.75. Friends are on the bus: healed for ${150 + 75 * n} and 50% faster for 8 seconds.` }),
}

// HERO_SPELLS for the script, by the id each spell got.
const NOT_FOR_SCRIPT = ['passive', 'hero', 'name', 'icon', 'aim', 'order', 'count', 'cool', 'cost', 'range', 'cast', 'text']
const lua = (kits, lists) => {
  const real = (v) => { const s = String(Math.round(v * 10000) / 10000); return s.includes('.') ? s : s + '.0' }
  return `HERO_SPELLS = {\n${Object.entries(SPELLS).map(([key, s]) => {
    const at = lists[s.hero].indexOf('script:' + key)
    if (at < 0) throw new Error(`${s.hero} does not learn ${key}`)
    const fields = Object.entries(s).filter(([f]) => !NOT_FOR_SCRIPT.includes(f)).map(([f, v]) => (typeof v === 'function' ? `${f} = { ${Array.from({ length: s.count }, (_, i) => real(v(i + 1))).join(', ')} }` : `${f} = ${v}`))
    return `  ${key} = { id = "${kits[s.hero].ids.split(',')[at]}", ${fields.join(', ')} },`
  }).join('\n')}\n}`
}
module.exports = { SPELLS, lua }
