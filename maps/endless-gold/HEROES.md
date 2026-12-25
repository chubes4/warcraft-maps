# Heroes

Every hero in Endless Gold, as a starting point for balancing. Numbers are at level 1, with growth per level in brackets. The +10% hero bonus is included.

A self-growing aura is not learned. It is there from the start and gains a rank at hero levels 10, 20, 30, 40 and 50. Auras among a hero's own spells are learned and level as usual.

No two heroes share a spell, titans included. The kits of the custom heroes and titans are in `kits.js`. Only the self-growing auras repeat.

## Rock legends

For every race, sold in the Kush Palace in the middle of the map. 1000 gold, count toward the three heroes, one of each per player. Models and numbers are in `legends.js`.

| Hero | Type | STR | AGI | INT | Extra health | Speed | Spells, ultimate last | Self-growing aura |
|---|---|---|---|---|---|---|---|---|
| Jerry's Ghost (Jerry Garcia) | INT ranged | 31 (+3.3) | 11 (+0.9) | 30 (+4.1) | 500 | 240 | Ripple, Touch of Grey, Smoke Break, Dancing Bears | Brilliance |
| Bobby (Bob Weir) | AGI ranged | 23 (+2.6) | 30 (+3.4) | 19 (+2.3) | 250 | 310 | Hell in a Bucket, Cold Rain and Snow, Me and My Uncle, Mexicali Blues | Trueshot |
| Phil (Phil Lesh) | STR ranged | 32 (+3.7) | 15 (+1.4) | 25 (+3.2) | 350 | 280 | Phil Bomb, Box of Rain, Unbroken Chain, Wall of Sound | Devotion |
| Pigpen (Ron McKernan) | STR melee | 35 (+4) | 18 (+1.9) | 19 (+2.4) | 450 | 290 | Hard to Handle, Easy Wind, Death Don't Have No Mercy, Hog Wild | Vampiric |
| Trey (Trey Anastasio) | INT ranged | 20 (+2.3) | 19 (+2) | 33 (+4) | 200 | 300 | It's Ice, Chalk Dust Torture, Divided Sky, Wolfman's Brother | Brilliance |
| The Professor (Neil Peart) | AGI melee | 24 (+2.7) | 31 (+3.5) | 17 (+2.1) | 300 | 310 | War Drums, Red Barchetta, Cymbal Crash, Drum Line | Endurance |

## Titans

One per race, summoned at the altar. 2500 gold, needs a tier 3 town hall and any normal hero. Chaos damage, 8 base armor, experience counts double. One per player, on top of the three normal heroes. All in `titans.js`. The +10% hero bonus is not added to these numbers.

| Race | Titan | Type | Spells, ultimate last | Self-growing aura |
|---|---|---|---|---|
| Human | Lightbringer (Uther) | STR melee | Hammer of Justice, Light's Grace, Purge, Silver Hand | Devotion |
| Orc | Warsong Titan (Grom Hellscream) | STR melee | Demon Blood, Gorehowl, Summon Quilbeast, Wyvern Raid | Endurance |
| Night Elf | Archdruid (Malfurion) | INT ranged | Summon Hawk, Poison Arrows, Strangling Seed, Waking Mountains | Trueshot |
| Undead | Defiler (Archimonde) | INT ranged | Black Arrow, Curse, Disease Cloud, Frozen Sky | Unholy |
| Blood Orc | Pit Titan (Mannoroth) | STR melee | Pulverize, Cripple, Summon Lava Spawn, Dark Portal | Vampiric |
| Naga | Betrayer (Illidan) | AGI melee | Feedback, Life Steal, Phase Shift, Out of the Void | Vampiric |
| Murloc | Deep Titan (Old Clacker) | STR melee | Ancient Shell, Pincer Grip, Cluster Rockets, Tide Elders | Endurance |
| Draenei | Crystal Colossus (Heart of Argus) | STR melee | Firebolt, Crystal Core, Pocket Factory, Crystal Guard | Brilliance |
| Pandaren | Great White Bear (Shan Bu) | STR melee | Summon Bear, Cold Arrows, Acid Bomb, Mammoth Charge | Devotion |

- STR: 45 (+6), AGI 22 (+2.5), INT 28 (+2.5), 1500 health before strength.
- AGI: STR 36 (+4.5), AGI 45 (+4), INT 25 (+2.5), 1500 health before strength.
- INT: STR 34 (+4.5), AGI 22 (+2), INT 45 (+6), 1300 health before strength.

## Human

**Paladin**: Holy melee tank and healer.
- Spells: Holy Light, Divine Shield, Devotion Aura. Ultimate: Resurrection.
- STR hero, melee, speed 270. STR 24 (+2.97), AGI 14 (+1.65), INT 19 (+1.98).

**Archmage**: Ranged caster and summoner.
- Spells: Blizzard, Water Elemental, Brilliance Aura. Ultimate: Mass Teleport.
- INT hero, ranged, speed 320. STR 15 (+1.98), AGI 19 (+1.1), INT 21 (+3.52).

**Mountain King**: Melee stunner who holds the front.
- Spells: Thunder Clap, Storm Bolt, Bash. Ultimate: Avatar. Self-growing aura: Devotion Aura.
- STR hero, melee, speed 270. STR 26 (+3.3), AGI 12 (+1.65), INT 17 (+1.65).

**Blood Mage**: Ranged fire caster who drains mana.
- Spells: Flame Strike, Banish, Siphon Mana. Ultimate: Phoenix. Self-growing aura: Brilliance Aura.
- INT hero, ranged, speed 300. STR 20 (+2.2), AGI 15 (+1.1), INT 21 (+3.3).

## Orc

**Blademaster**: Fast duelist.
- Spells: Wind Walk, Critical Strike, Mirror Image. Ultimate: Bladestorm. Self-growing aura: Endurance Aura.
- AGI hero, melee, speed 320. STR 20 (+2.2), AGI 25 (+1.93), INT 18 (+2.48).

**Far Seer**: Ranged caster and summoner.
- Spells: Far Sight, Feral Spirit, Chain Lightning. Ultimate: Earthquake. Self-growing aura: Brilliance Aura.
- INT hero, ranged, speed 320. STR 17 (+2.2), AGI 20 (+1.1), INT 21 (+3.3).

**Tauren Chieftain**: Melee tank who can come back from the dead.
- Spells: Shockwave, War Stomp, Endurance Aura. Ultimate: Reincarnation.
- STR hero, melee, speed 270. STR 28 (+3.52), AGI 11 (+1.65), INT 15 (+1.43).

**Shadow Hunter**: Ranged healer and disabler.
- Spells: Healing Wave, Hex, Serpent Ward. Ultimate: Big Bad Voodoo. Self-growing aura: Unholy Aura.
- AGI hero, ranged, speed 320. STR 17 (+2.2), AGI 22 (+1.65), INT 19 (+2.75).

## Night Elf

**Demon Hunter**: Evasive melee fighter, strong against casters.
- Spells: Mana Burn, Immolation, Evasion. Ultimate: Metamorphosis. Self-growing aura: Vampiric Aura.
- AGI hero, melee, speed 320. STR 21 (+2.64), AGI 24 (+1.65), INT 18 (+2.31).

**Keeper of the Grove**: Ranged support with roots, treants and healing.
- Spells: Entangling Roots, Force of Nature, Thorns Aura. Ultimate: Tranquility.
- INT hero, ranged, speed 320. STR 18 (+1.98), AGI 17 (+1.65), INT 20 (+2.97).

**Priestess of the Moon**: Archer who strengthens ranged armies.
- Spells: Scout, Searing Arrows, Trueshot Aura. Ultimate: Starfall.
- AGI hero, ranged, speed 320. STR 20 (+2.09), AGI 21 (+1.65), INT 17 (+2.86).

**Warden**: Mobile assassin.
- Spells: Blink, Fan of Knives, Shadow Strike. Ultimate: Vengeance. Self-growing aura: Trueshot Aura.
- AGI hero, melee, speed 320. STR 20 (+2.64), AGI 22 (+1.76), INT 17 (+2.2).

## Undead

**Death Knight**: Mounted melee support for undead armies.
- Spells: Death Coil, Death Pact, Unholy Aura. Ultimate: Animate Dead.
- STR hero, melee, speed 320. STR 25 (+2.97), AGI 13 (+1.65), INT 19 (+1.98).

**Dreadlord**: Melee fighter with area damage and sleep.
- Spells: Carrion Swarm, Sleep, Vampiric Aura. Ultimate: Inferno.
- STR hero, melee, speed 270. STR 22 (+2.75), AGI 18 (+1.1), INT 20 (+2.75).

**Lich**: Ranged frost caster.
- Spells: Frost Nova, Frost Armor, Dark Ritual. Ultimate: Death and Decay. Self-growing aura: Brilliance Aura.
- INT hero, ranged, speed 270. STR 17 (+2.2), AGI 15 (+1.1), INT 22 (+3.74).

**Crypt Lord**: Melee tank who summons beetles.
- Spells: Impale, Spiked Carapace, Carrion Beetles. Ultimate: Locust Swarm. Self-growing aura: Thorns Aura.
- STR hero, melee, speed 270. STR 29 (+3.52), AGI 15 (+1.32), INT 15 (+1.76).

## Blood Orc

**Fel Warlord (Gorrak Bloodfist)**: Melee tank.
- Spells: Cleaving Attack, Howl of Terror, Berserk. Ultimate: Doom. Self-growing aura: Vampiric Aura.
- STR hero, melee, speed 243. STR 29 (+3.41), AGI 14 (+1.76), INT 15 (+1.43).

**Blood Warlock (Mazguul the Drinker)**: Caster.
- Spells: Life Drain, Soul Burn, Rain of Fire. Ultimate: Rain of Chaos. Self-growing aura: Brilliance Aura.
- INT hero, ranged, speed 288. STR 19 (+2.2), AGI 14 (+0.99), INT 25 (+3.41).

**Wolf Rider (Ruk Redfang)**: Fast hunter.
- Spells: Net, Envenomed Blade, Pillage. Ultimate: Warband. Self-growing aura: Endurance Aura.
- AGI hero, melee, speed 288. STR 22 (+2.42), AGI 25 (+2.42), INT 11 (+1.76).

## Naga

**Sea Witch (Lady Serathis)**: Ranged caster.
- Spells: Forked Lightning, Frost Arrows, Mana Shield. Ultimate: Tornado. Self-growing aura: Trueshot Aura.
- INT hero, ranged, speed 300. STR 17 (+1.87), AGI 20 (+1.54), INT 22 (+3.19).

**Abyssal Champion (Warlord Kazj)**: Melee tank.
- Spells: Hardened Scales, Taunt, Shell Guard. Ultimate: Wake the Hydra. Self-growing aura: Devotion Aura.
- STR hero, melee, speed 280. STR 31 (+3.74), AGI 10 (+1.1), INT 18 (+1.76).

**Tide Oracle (Oracle Nerissa)**: Support caster.
- Spells: Healing Spray, Cyclone, Watery Minion. Ultimate: Monsoon. Self-growing aura: Brilliance Aura.
- INT hero, ranged, speed 300. STR 20 (+2.42), AGI 15 (+1.1), INT 23 (+3.08).

## Murloc

**Murloc Chieftain (King Mrgl)**: Melee tank.
- Spells: Battle Roar, Thick Slime, Big Claws. Ultimate: Stampede. Self-growing aura: Endurance Aura.
- STR hero, melee, speed 290. STR 26 (+2.97), AGI 18 (+2.31), INT 14 (+1.32).

**Night Stalker (Glrrk the Unseen)**: Assassin.
- Spells: Crippling Venom, Vanish, Feeding Frenzy. Ultimate: Brood Call. Self-growing aura: Unholy Aura.
- AGI hero, melee, speed 320. STR 18 (+1.98), AGI 28 (+2.86), INT 13 (+1.76).

**Tide Shaman (Old Blrgl)**: Caster.
- Spells: Mudslow, Stasis Trap, Lightning Shield. Ultimate: Transmute. Self-growing aura: Brilliance Aura.
- INT hero, ranged, speed 300. STR 18 (+2.2), AGI 18 (+1.32), INT 23 (+3.08).

## Draenei

**Elder Sage (Sage Oronaar)**: Fast fighter.
- Spells: Spirit Link, Faerie Fire, Elder Wisdom. Ultimate: Nether Flight. Self-growing aura: Endurance Aura.
- AGI hero, melee, speed 320. STR 19 (+1.98), AGI 21 (+2.42), INT 19 (+2.2).

**Exarch (Exarch Maladaar)**: Holy melee tank.
- Spells: Mending Light, Inner Fire, Anti-magic Shell. Ultimate: Judgment. Self-growing aura: Devotion Aura.
- STR hero, melee, speed 270. STR 25 (+2.97), AGI 11 (+1.21), INT 22 (+2.42).

**Far Seer of Argus (Seer Nobundis)**: Caster.
- Spells: Silence, Mana Flare, Polymorph. Ultimate: Charm. Self-growing aura: Thorns Aura.
- INT hero, ranged, speed 300. STR 15 (+1.76), AGI 17 (+1.1), INT 26 (+3.74).

## Pandaren

**Brewmaster (Master Tao Goldpaw)**: Melee tank.
- Spells: Breath of Fire, Drunken Haze, Drunken Brawler. Ultimate: Storm, Earth, And Fire. Self-growing aura: Devotion Aura.
- STR hero, melee, speed 290. STR 28 (+3.19), AGI 15 (+1.87), INT 15 (+1.54).

**Ember Monk (Lian of the Embers)**: Fast fighter.
- Spells: Incinerate, Bloodlust, Liquid Fire. Ultimate: Volcano. Self-growing aura: Thorns Aura.
- AGI hero, melee, speed 320. STR 21 (+2.53), AGI 24 (+2.31), INT 13 (+1.76).

**Mist Sage (Sage Mei Stillwater)**: Support caster.
- Spells: Rejuvenation, Dispel Magic, Healing Ward. Ultimate: Mist Walkers. Self-growing aura: Brilliance Aura.
- INT hero, ranged, speed 300. STR 21 (+2.53), AGI 17 (+1.21), INT 21 (+2.86).

## Worth deciding

- **Attributes:** the 15 custom heroes each have their own, with the same total as each other (`STATS` in `kits.js`).
- **Numbers of heroes:** the four original races have four heroes to pick from, the custom races three.
- **Blood Orcs:** their heroes deal chaos damage, but hit about 13% weaker and walk 10% slower.
