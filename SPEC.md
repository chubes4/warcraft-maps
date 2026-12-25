# Endless Gold spec

Status: **built** = in the latest map, **planned** = agreed or requested by Matt, not coded, **open** = needs an answer.
"(proposed)" marks details Peon suggested that nobody has confirmed.

## Built (Matt has loaded and played an earlier build; the newest one still needs a playtest)
### Basics
- 1 to 8 players (Matt). Host picks co-op or Free for all (Chubes: that name, also with two players), where the last player standing wins. Players pick Human, Orc, Night Elf, Undead, Blood Orc, Naga, Murloc, Draenei or Pandaren.
- Start with 2500 gold, 500 lumber, six workers and a free first hero.
- Unlimited gold mines, kept for now (Matt); Chubes raised an income-only model. Trees never fall: huge health, so workers can still harvest.
- Gold and lumber gathering: 10 per trip, +5 per level, 8 levels, max 50 (Matt). (proposed) Levels 3-5 need a tier 2 hall, 6-8 tier 3.
- Repair research: 8 levels (proposed), each +50% repair speed and +25% repair cost, both of the normal value. Same hall tiers.
- Gold, lumber and repair research are all at every race's town hall, at any tier.
- Every building, building upgrade and unit, heroes included, takes 2 seconds (Matt). So does every research, at every level (Chubes).
- Prices (Matt): new buildings and units cost gold only, for every race. Upgrading a building and research still cost lumber. (proposed) Half of the old lumber price moved into the gold price.
- Every race's workers have their own look (Chubes). The High Elf worker was only meant for the old Builder. Workers walk through other units (Chubes).
- One hero at a tier 1 town hall, two at tier 2, three at tier 3, custom races included (Chubes).
- Heroes never share a model with a normal unit (Chubes).
- Random Hero at every altar (Matt), key G: one of the race's own heroes, equal chances, wearing Boots of Speed. There is a 7.5% chance of a Grateful Dead member from the Kush Palace instead, at no extra cost. Never a hero the player already has. (proposed) Costs the same as a normal hero, and can be the free first hero. Each player can pick it once, then it disappears from the altar (Chubes).
- Reviving a hero at the altar takes longer with every level (Chubes): 1.5 seconds a level, 90 at most (numbers proposed). Prices are the game's own.
- Shops upgrade twice, at a tier 2 and a tier 3 town hall (Matt). Upgrades cost 100 gold and 50 lumber, then 250 gold and 150 lumber (proposed).
  - Weapon and armor items grow with the shop level (Matt): claws +25 / +50 / +100, ring +8 / +16 / +30. Everything in the race shops was made much stronger at the same prices, because it was useless (Matt), healing and mana items included, also at the taverns. Everything else with a number grows with the shop too (Matt), at the same price: healing doubles each level, speed scrolls last longer, the Sobi Mask gives more mana, the Rod of Necromancy raises more skeletons, and the level 3 orb has 80 damage and a stronger effect for 1200 gold. Items a hero already carries do not change. (numbers proposed)
  - Level 2 adds potions and one orb per race (Matt): 40 damage and an effect of its own. Human fire splash, Orc purge, Night Elf poison, Undead less armor, Blood Orc life steal, Naga chill, Murloc slow, Draenei stun, Pandaren critical hits. (effects and 600 gold proposed)
  - Level 3 adds a Crown of Kings +25, and Belt +40 strength, Boots +40 agility, Mantle +40 intelligence (Matt). (1500 and 800 gold proposed)
  - Every shop is full at every level, with the same mix for every race (Matt): 11 items and the upgrade at levels 1 and 2, 12 items at level 3. Level 1 adds common items (+12 to one attribute, a Ring of Regeneration) and, for every race, Boots of Speed that give a hero the game's top speed (Matt), for 1000 gold (price proposed). Level 2 has one strong hero item per race, 500 gold each. Levels 1 and 2 have a Sobi Mask instead of clarity potions (Matt). Every level has an item that heals and one that helps the army or the hero, which differs by race at level 3. (items proposed)
- Every race has an item shop its worker can build (Matt): the game's own for Human, Orc, Undead and Night Elf, and one each for the other five races.
- Every hero has 10% more attributes, growth and starting health than in the normal game (Chubes). Spells are unchanged.
- Attacks of players' heroes, rock legends included, do 10% more damage on top of that (Chubes). Not spells, titans or the enemy king. The script adds it when a hit lands, so the damage shown on the hero does not include it.
- Every unit looks 10% smaller (Chubes): heroes, workers, armies, creeps, summons, titans and the kings. Buildings do not. The space a unit takes up, its speed and its range stay the same.
- Every hero, titan and rock legend gains 5% less of each attribute per level than that (Chubes).
- Heroes get 65% more experience for creeps and 120% more for enemy army units (Matt: 50% and 100%, then 10% more), split between heroes within 1200. As in the normal game, tower kills give none.
- Units and heroes near a town hall of their side get health and mana back (Chubes): 3% a second within 1000 (numbers proposed).
- Every town hall, of every race, has a Devotion Aura that gives units and heroes within 1000 extra armor: 3 at tier 1, 5 at tier 2, 7 at tier 3 (Matt). Adds up with hero auras (proposed).
- Every hero and every worker can Blink (Chubes), from the start and without learning it: up to 1000 away, every 10 seconds, no mana, key K (numbers and key proposed). It also crosses walls. The Warden has it as one of her own four spells instead, and titans do not have it because nobody controls them.
- Every hero has an aura (Matt). Heroes that had none get one on top of their own four spells. Nobody learns it: it gains a rank at hero levels 10, 20, 30, 40 and 50 (Matt). Its last rank is as strong as level 11 of the learned aura (proposed). Auras among a hero's own spells are learned and level as normal.
- (numbers proposed) The 15 custom heroes each have their own attributes. All start with the same total and gain the same total per level.
- No two heroes share a spell, titans included (Chubes). The 16 heroes of the normal game keep theirs. The other 24 have spells nobody else has: unused hero spells of the game, unit spells made into hero spells, and thirteen ultimates that each call a different kind of unit for 60 seconds. (spells and numbers proposed) The self-growing auras do repeat, because the game has only eight.
- Titans (Matt): one end-game hero per race, tougher, chaos damage, unlocked at a tier 3 town hall: the altar does not show them without one (Chubes). Players do not control them (Chubes): they march with the army and the script casts their spells. Every titan a player buys costs more than the last (Chubes). A player can have one at a time, and after it dies there is a wait (Chubes) of 2 minutes (proposed). A titan that waits for the next round counts as well. They use no food (Chubes). (numbers proposed) 2500 gold, then 1000 more each time, up to 21500. They start at the level of the round and gain two levels every round they live. A purchase is one titan, not a pair, and adds income like any unit. Who they are, their spells and numbers are proposed too: `maps/endless-gold/HEROES.md`.
- Holy Light on an undead enemy also hurts the enemy undead within 300 of it, for the same damage (Chubes: splash; range and amount proposed). Buildings are left out.
- Hero spells do not destroy trees (Matt). Flame Strike and Earthquake no longer touch them. Force of Nature has to use trees up, and they stand up again at once.
- The loading screen shows the picture of the map in the middle, how the game works on its left and how to play on its right (Chubes; text in `loading.json`). It is laid out for wide screens, with large text.
- Random race (Chubes). Who does not pick within 60 seconds plays Human, and everyone is told (proposed). Everyone starts in a random base of their own, one player per base, in both modes; there is no base menu (Chubes). Only allies are told who is where (proposed).
- Every race's worker costs 50 gold (Matt).
- No upper limit on food, no upkeep (proposed). Farms make the room. Every race's farm gives 10 food and upgrades by 10 up to 50. Each step costs the same gold as a new farm and no lumber (Matt).
### Map
- 18 bases, six of them made extra roomy, each a different flowing shape, that fit together like a puzzle with the roads as the seams (Matt). Every base has one main entrance (Chubes; it was two until v0.47), on the side of the middle of the map: 7 tiles wide in easy bases, 8 in medium, 10 in hard ones (Matt: harder is wider; Chubes: about 15% less than the 8, 10 and 12 before). In front of it the road widens into a cleared square of 24 by 16 tiles (size proposed), where the armies of the base appear. Sizes differ. Enemy base top right, and no entrance right beside it. All 18 can come up in both modes. The shapes come from the board in `puzzle.json`.
- An elevated wall runs all the way around every base (Matt), 6 tiles thick, with ramps on the inside beside the entrance and further along, for towers and repairs. Rows of forest stand between road and wall in places.
- The playable map is 264 by 264 tiles, 10% smaller each way than the 294 it was (Chubes: closer together, but keep the lanes wide). Roads, walls and entrances kept their size, so the bases gave up the ground, and big ones gave some to small ones. Every mine is 6 to 6.5 tiles from its hall, as in the game's own melee maps (Chubes: some were too far; they were 7.8 to 9). The file is 288 by 288, because the game wants a multiple of 32.
- Nine regions with their own ground and trees: grassland, forest, felwood, autumn, winter (snowfall), desert, badlands, ruins, wasteland (enemy base). The regions run into each other at their edges (Matt).
- A giant pot leaf is painted on the ground around the Kush Palace, green with a frosted edge and dark veins, and bright on the minimap (Chubes, Matt).
- The middle of the map is the Grateful Dead spot (Chubes): six dancing bears (Matt) march around the Kush Palace and a giant stealie stands behind it. Cosmetic only. Black Muddy River, once The Quarry, is a large, hard base that keeps its song name.
- The six largest bases are marked "big" in the list. The sign over each base has the same number as the list and the picture.
### Rounds, both modes
- Every player gets the same number of units each round, a mix of types (Matt). Attackers follow a fixed road to their entrance, around all other bases. If a wall closes the entrance, they break it.
- Creeps come out of the enemy base in the top right (proposed), in both modes. First round at 3:30 (Matt), then every minute. Income pays with the rounds: 100 gold, +10 per round, plus army income. It also pays lumber, 20% of the gold (Matt).
- A scoreboard shows the round and, for every player, income, food, attack, defense and agility research, and hero levels. It can be minimized (Matt). In Free for all, everyone sees everyone's (proposed). Not confirmed in the game.
- Units per player 6 / 15 / 20 (max, so late rounds are less crowded: Chubes) and types 2 / 4 / 6 / 8 at rounds 1 / 10 / 20 / 30. Health +6% and damage +4% per round, compounding. From round 16 each creep also counts for more, up to one and a half at round 25, in health, damage, gold and experience (proposed): as strong as the 30 there were before.
- Fortified round at 7, then every 10. Air round at 10, then every 10. A warning one round ahead.
- Creeps pay 3 gold, +1 every three rounds. Army units also pay a tenth of their price.
### Co-op
- With more than two players the fortress has more health: x1.5 with 3, x4 with 8 (proposed). At most 200 creeps at once, shared evenly, never more than 100 per player.
- Endless until the enemy king dies. Lost when all players' buildings are gone; walls and gates do not count.
- King's fortress (Chubes: raised, beefy and threatening): a rampart two tiers high around a terrace one tier up, with the king's keep two tiers up in the middle. Two gatehouses with ramps, south and west. The ramps of the keep are out of line with them, so attackers cross the terrace under fire. Obelisks, torches and dead bodies.
- (numbers proposed) A Black Citadel with 8,000 health that shoots, eight Citadel Towers and six guards from the start. One more tower every fifth round up to sixteen, one more guard every third round up to sixteen, among them Infernals and Frost Wyrms. The king is a real hero (Chubes): he gains at least one level a round, learns Carrion Swarm, Vampiric Aura (10 points weaker than the players', 5% to 40%: Chubes), Bash and Inferno, and casts them at attackers. All gain 5% health and 3% damage per round, compounding, without end.
- The enemy king starts with 12,000 health, 10 armor and about 110 damage (stronger, Matt; numbers proposed).
- His base is a hornet's nest (Chubes): breaking a part of it sends a big wave at once and makes him, his towers and his guards stronger for good. It should be really hard to win. (triggers and numbers proposed) Five things do it, once each: two towers down at the gates, on the terrace or on the keep, the Black Citadel destroyed, and the king below half health. Each gives 25% health, 20% damage and 3 armor, five levels for the king, and 10% health and damage for all later creeps. The wave is half again as many units as a normal round, up to 120 in all, with 50% more health and 25% more damage.
- With players' units or armies inside his base, up to the ramps outside, new creeps appear in front of the king and fight them before they march, as the players' armies do at home (Chubes). Otherwise they appear at the enemy spawn mark.
- Against flyers (Chubes: his base was weak there): six Citadel Spires from the start, two beside the king and four around the terrace, which hit only flyers. (numbers proposed: 120 splash damage, 1200 range, they grow like his other towers, and losing them does not anger him). All Crypt Fiends of the enemy throw webs that pull flyers down (Chubes). The king himself hits flyers too (Chubes), with 250 range instead of 100 (proposed).
### Free for all (`versus` in the code)
- Every player for themselves, one per base. The last one standing wins. Armies attack the next living player in line.
- Single bases, one mine each. Won when the opponent's base falls.
### Armies
- Flyers follow the same roads and entrances as ground units (Chubes). Walls still do not stop them.
- Every unit a player trains, apart from workers and heroes, marches on the enemy by itself and cannot be controlled (Chubes). There is no Summoning House.
- Units that heroes summon cannot be controlled either (Chubes). (proposed) They stay with their hero, fight and cast by themselves, and go back when ordered elsewhere. If their hero dies they join the player's closest living hero.
- They appear in rows on the square outside the main entrance (Chubes). Every trained unit comes twice, a titan once. With enemies inside the base, they appear at the town hall instead and fight those first (Chubes).
- Units nobody controls, armies and creeps, cast their spells by themselves (Matt). Left out: Invisibility, Dispel Magic, shape changes, scouting spells and Defend.
- Every spawn point has a circle and a name (Chubes): player color for armies, red text for creeps.
- The goal of co-op (Matt): the king can be beaten when allies coordinate.
- Co-op has one central lane (Matt): creeps and armies all pass one waypoint between the king and the bases, from which the lanes spread out like a starburst, and one road leads from there to a single gate of the fortress. It is about halfway from the middle to the fortress, beside a tavern (spot proposed). Armies walk straight on: the meeting ground, where they waited for allies, is gone (Chubes).
- Six taverns stand beside the lanes (Matt) with potions of healing, greater healing, mana and invulnerability, and scrolls of healing, speed, protection and town portal. (places and the list proposed) Two are between the middle and the fortress.
- In co-op they march on the king, in Free for all on the next living player in line, through the middle of the map.
- Tug of war (Chubes): creeps and armies share the same roads and checkpoints, marked with small rings of flat stones with a little flame on each (Chubes), at most 24 tiles apart. In Free for all the creeps go through the middle of the map too.
- Elite units (Matt): every building that trains an army has one extra unit, unlocked by a tier 3 town hall. There are 32, each different, in `maps/endless-gold/elites.js`. They use their race's weapon and armor research and march with the army like any other unit. Most deal chaos damage. 550 to 1000 gold (Matt: about 500 to 1000; units, numbers and abilities proposed).
- Trained units wait and march together with the next round. While an enemy is inside the base, they appear at the town hall at once and fight (Chubes). Up to 40 of them come out even when the army is at its limit (number proposed).
- (proposed) Each trained unit adds 5% of its price to the income per minute, so 5 for a unit of 100 gold (Chubes; shown in the unit's tooltip (Matt), above the building and in the round timer), and pays its killer a tenth of its price on top of the creep gold. They get their player's research. They cost food until they die (Matt); a pair from one training counts once. At most 240 march at once, shared by everyone, and never more than 80 each. An army above half of that comes out as fewer, stronger units: each stands for several of its type, with their health, damage, gold and food, so nobody waits and the map stays readable (Chubes; how proposed). At least 10 come out each round until the limit is full.
### Legendary Shop
- The Kush Palace in the middle of the map (Chubes) sells everyone who was ever in the Grateful Dead: Jerry, Bobby, Phil, Pigpen, Billy, Mickey, TC, Keith, Donna Jean, Brent and Vince. The Legendary Shop beside it sells the legendary items and two guests: Trey and Abe Lincoln (Chubes). It is a giant lit bud on a palace base, and its smoke trails off toward the enemy fortress.
- Rosa's Cantina (Chubes), a tavern to the right of the Kush Palace, sells Neil Peart (Matt) and José (Chubes, Matt): an enormous, cute, very black cat without a collar, a somewhat slow agility hero with a lot of health, whose agility grows rapidly after level 50 (Matt): 5 more per level (number proposed). His ultimate is Cheese Stick (Chubes): he munches a mozzarella stick, a cheese explosion hurts the enemies around him, pure joy heals him, and he mud butts all over them, which hurts and slows. He costs and counts like a rock legend. (spells and numbers proposed) It has room for more heroes.
- Rock legends (Matt, Chubes): heroes for every race, sold in the Kush Palace. Stronger than a normal hero, weaker than a titan. (numbers proposed) 1000 gold each, also as a first hero. They count toward the three heroes, one of each per player.
  - Jerry's Ghost (Jerry Garcia): large, slow, takes a beating, high intelligence, low agility. His ultimate summons dancing bears, each in its own color.
  - Bobby (Bob Weir): quick, agility, cowboy with a guitar. Phil (Phil Lesh): sturdy, strength, drops bass bombs. Pigpen (Ron McKernan): tough strength melee with a microphone stand. Trey (Trey Anastasio): intelligence caster, no glasses (Chubes). Billy and Mickey: melee drummers. TC, Keith, Brent and Vince: keyboard casters. Donna Jean: singer who helps her friends. Abe Lincoln: strength melee with an axe. (roles and spells proposed)
  - The Professor (Neil Peart): fast agility melee with drumsticks. His ultimate calls Kodo Beasts.
- Legendary items (Chubes): eight very expensive, very powerful items for heroes, from 5,000 to 25,000 gold. (items and numbers proposed)
### Towers, walls, gates
- Every race has its own walls, stubs, gates and towers in the Build Defenses menu (Matt), with our own models from `defense-skins.js`: Human white stone and blue roofs, Orc logs and tusks, Night Elf living wood, Undead black stone and bones, Blood Orc black iron and fel fire, Naga coral and shells, Murloc driftwood, thatch and fish, Draenei pale stone and violet crystals, Pandaren red wood and green tiles. Every level looks richer. Walls have a post at both ends (Matt). Not confirmed in the game.
- Every wall, stub and gate has its own build menu icon per race and level, drawn from its model and showing which way it runs (Matt). Gates are drawn open. Not confirmed in the game.
- Every race's five towers have weapons of their own and a different build per kind (Chubes: they have to look different to earn their place), 45 in all, in `tower-weapons.js`. Siege towers are low and wide, anti-air ones tall and thin. Prices, damage and health did not change with the models.
- Icons show what they stand for (Chubes): each tower and tier has its own, drawn from its model, and no two different units or buildings of a race share one. Levels of the same building do, and so do a race's titans. Not confirmed in the game.
- No separate Builder (Chubes). Every worker has two build menus: Build with the race's own buildings, and Build Defenses (`T`) with the race's tower, walls and gates. Matt asked to keep it on the worker, not on a second one. `T` opens it and `T` again goes back. Defenses are normal buildings (Chubes, Matt): the game's own placement preview, price and construction. Not confirmed in the game.
- Towers (`maps/endless-gold/towers.js`, numbers proposed): workers build their race's guard tower (Guard Tower, Watch Tower, Ancient Protector, Spirit Tower and so on), which attacks from the start; there is no tower that cannot attack (Chubes). It upgrades into siege, splash, slowing or anti-air, or into the next tier of its own (five kinds, Matt: fewer towers). For Humans it costs 175 gold and no lumber (proposed). Tiers 2 and 3 need that hall tier, cost 3 and 7 times as much in total and deal 2.4 and 5 times the damage. Anti-air hits only flyers, with 90 splash damage, 1200 range and a 300 blast (Matt: buffed).
  - From tier 2, single shot, siege and splash towers gain the race's trait: Human critical hits, Orc stuns, Night Elf poison, Undead chill, Blood Orc fire (and chaos damage), Naga venom, Murloc rot, Draenei crystal bolts, Pandaren fire that grows with every hit in a row.
  - Slowing towers also slow everything around them from tier 2.
  - Research at every town hall: Building Health (+10% a level) and Building Armor (+1, shown on the armor icon) work for all of a player's buildings, walls and gates included (Chubes). Tower Damage (about +10%, lowest and highest alike) and Tower Range (Chubes; +50, 10 levels, proposed) are for towers only. All but range have 100 levels.
  - Murloc towers are cheap and weak, Naga ones strong and expensive, Draenei ones have the most health, Night Elf ones reach further.
- Horizontal (4x1) and Vertical (1x4) Walls and Gates, and 1x1 Wall Stubs, in build squares, named that way in the game (Matt). Same prices and health for every race. Three levels tied to the hall tier. Health: walls 800 / 1800 / 3500, stubs 400 / 900 / 1750, gates 1000 / 2200 / 4200.
- The script blocks the ground under a closed gate. Friends cannot pass a closed gate either.
- Gates stay open until a ground enemy is within 700, open again when none is within 900, and can be locked. A closing gate waits up to 2 seconds for friends in the doorway. Attackers stuck at a wall break it. Gates have doors that swing open.
### No caps
- Every race's forge sells the same three upgrades for units (Matt): Unit Attack (100 levels, each adding an average roll of the unit's damage die plus 1, to the lowest and the highest damage alike: Chubes; number proposed), Unit Defense (100 levels, each a normal armor level and 8% health) and Unit Agility (20 levels, each 5% attack speed and 5 move speed). (numbers and prices proposed) One of each covers every unit a race trains, melee, ranged and casters, and the units heroes summon (Chubes); not heroes or workers. They replace the separate melee, ranged, armor, leather, health and attack speed research. Upgrades that unlock a unit's ability stay where they were.
- Two upgrades that only one race has (Chubes; two instead of three, Matt), in its forge, to push what the race is good at. Three levels each, for a tier 1, 2 and 3 town hall. They work for trained units and for units heroes summon, not for heroes, workers or towers. (upgrades, values and prices proposed) 500 gold and 200 lumber, then 1250 and 400, then 2000 and 600. All values are in `maps/endless-gold/racial.js`.
  - Human: Shield Wall (less damage from ranged attackers), Field Medics (healing everywhere).
  - Orc: Brutal Strikes (double damage hits), Berserker Rage (more damage when hurt).
  - Night Elf: Blessing of Elune (more damage, twice as much at night), Elusive Grace (dodging).
  - Undead: Vampiric Hunger (life steal), Endless Legion (the fallen rise as skeletons).
  - Blood Orc: Fel Frenzy (more damage dealt, a little more taken), Bloodbath (kills heal).
  - Naga: Crushing Depths (enemies hit take more damage), Numbing Cold (enemies hit deal less).
  - Murloc: Overflowing Eggs (a second unit for free), Strength in Numbers (more damage the bigger the army).
  - Draenei: Crystal Barrier (stops an attack every few seconds), Light of the Naaru (attacks heal friends).
  - Pandaren: Flowing Strikes (every fourth attack hits harder), Iron Brew (less damage above half health).
- Heroes reach level 100. Normal spells have 30 levels and ultimates 10, which uses all 100 skill points. Heroes level slightly slower the higher they are (Matt): each level takes 300 experience plus 2 for each level reached (number proposed). Numbers grow by the normal step. Auras and passives grow slowly (Matt) and every level adds the same (Chubes), from the normal game's level 1 to a set value at level 30: `EVEN` in `scripts/hero-spells.py` and `even` in `kits.js` (numbers proposed). Passives that add a plain amount, such as damage or health, keep their steps.
- (proposed) Stuns, slows and holds stop getting longer. Dodge chance and most percentages stop at 75%. Spells with nothing left to grow get shorter cooldowns. Summoning spells call one more unit every five levels.
### Blood Orcs
- Own halls, farm, barracks, forge, altar and tech buildings, separate from Orc, with demonic and wild models from the game (Demon Gate as town hall).
- Chaos damage, 15% less damage (heroes about 13%), 10% slower. Same costs and health as Orc.
- Heroes: Fel Warlord, Blood Warlock, Wolf Rider. Spells are in `maps/endless-gold/HEROES.md`.
- Spiked Barricades and the upgrades that unlock unit abilities are still the Orc ones.
### Naga, Murloc, Draenei, Pandaren
- All in `maps/endless-gold/races.js`. Each has eight units, three heroes, own halls, farm, barracks, forge, altar and tech buildings, and the game's own models. (numbers proposed)
- Naga: few, strong and expensive. Couatl flyers, Hydras, Royal Guards. Heroes: Sea Witch, Abyssal Champion, Tide Oracle.
- Murloc: cheap, weak and fast to train, most cost 1 food. No flyers; Spitters hit air. Heroes: Murloc Chieftain, Night Stalker, Tide Shaman.
- Draenei: slow, tough and heavily armored, with healers. No flyers; Harbingers hit air. Heroes: Elder Sage, Exarch, Far Seer of Argus.
- Pandaren: balanced and sturdy, strong with buffs. Bamboo Guard, Keg Tosser, Firework Cart, Mistweaver, Brewmaster Adept, Ember Dancer, Stone Guardian and the Jade Dragon flyer. Heroes: Brewmaster (the game's own spells), Ember Monk, Mist Sage. The game has no Pandaren buildings, so they use neutral ones, such as the Tavern as town hall.
- The game has only two Murloc building models, so some buildings share one, told apart by size and tint. Its Draenei huts look like troll huts, so Draenei use seven different arcane stone and crystal buildings instead (Chubes).

## Planned
- Matt will say more about walls.
- Imported building models, with the creator's permission.

## Open
- Are the three Blood Orc heroes right?
- Hero balance and customization, race by race (Matt), in its own Discord thread. The roster is in `maps/endless-gold/HEROES.md`; keep it current when heroes change.
- Does "solo has 1 gold mine" mean Free for all with two players? (assumed)
