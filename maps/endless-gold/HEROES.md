# Heroes

Every hero in Endless Gold, as a starting point for balancing. Numbers are at level 1, with growth per level in brackets. The +10% hero bonus is included.

A self-growing aura is not learned. It is there from the start and gains a rank at hero levels 10, 20, 30, 40 and 50. Auras among a hero's own spells are learned and level as usual.

## Titans

One per race, summoned at the altar. 2500 gold, needs a tier 3 town hall and any normal hero. Chaos damage, 8 base armor, experience counts double. One per player, on top of the three normal heroes. All in `titans.js`. The +10% hero bonus is not added to these numbers.

| Race | Titan | Type | Spells, ultimate last |
|---|---|---|---|
| Human | Lightbringer (Uther) | STR melee | Holy Light, Thunder Clap, Devotion Aura, Avatar |
| Orc | Warsong Titan (Grom Hellscream) | STR melee | Cleave, Critical Strike, Endurance Aura, Bladestorm |
| Night Elf | Archdruid (Malfurion) | INT ranged | Entangling Roots, Chain Lightning, Trueshot Aura, Starfall |
| Undead | Defiler (Archimonde) | INT ranged | Carrion Swarm, Death Coil, Unholy Aura, Death and Decay |
| Blood Orc | Pit Titan (Mannoroth) | STR melee | Cleave, Howl of Terror, Vampiric Aura, Inferno |
| Naga | Betrayer (Illidan) | AGI melee | Immolation, Evasion, Vampiric Aura, Vengeance |
| Murloc | Deep Titan (Old Clacker) | STR melee | Impale, Spiked Carapace, Endurance Aura, Earthquake |
| Draenei | Crystal Colossus (Heart of Argus) | STR melee | Shockwave, Bash, Brilliance Aura, Reincarnation |
| Pandaren | Great White Bear (Shan Bu) | STR melee | War Stomp, Storm Bolt, Devotion Aura, Tranquility |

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
- Spells: Cleave, Howl of Terror, War Stomp. Ultimate: Avatar. Self-growing aura: Vampiric Aura.
- STR hero, melee, speed 243. STR 28 (+3.52), AGI 11 (+1.65), INT 15 (+1.43).

**Blood Warlock (Mazguul the Drinker)**: Caster.
- Spells: Life Drain, Soul Burn, Rain of Fire. Ultimate: Inferno. Self-growing aura: Brilliance Aura.
- INT hero, ranged, speed 288. STR 17 (+2.2), AGI 20 (+1.1), INT 21 (+3.3).

**Wolf Rider (Ruk Redfang)**: Fast hunter.
- Spells: Net, Rending Throw, Critical Strike. Ultimate: Blood Pack. Self-growing aura: Endurance Aura.
- AGI hero, melee, speed 288. STR 20 (+2.2), AGI 25 (+1.93), INT 18 (+2.48).

## Naga

**Sea Witch (Lady Serathis)**: Ranged caster.
- Spells: Forked Lightning, Frost Arrows, Mana Shield. Ultimate: Tornado. Self-growing aura: Trueshot Aura.
- INT hero, ranged, speed 300. STR 17 (+2.2), AGI 20 (+1.1), INT 21 (+3.3).

**Abyssal Champion (Warlord Kazj)**: Melee tank.
- Spells: Shockwave, Spiked Carapace, Devotion Aura. Ultimate: Avatar.
- STR hero, melee, speed 280. STR 28 (+3.52), AGI 11 (+1.65), INT 15 (+1.43).

**Tide Oracle (Oracle Nerissa)**: Support caster.
- Spells: Healing Wave, Water Elemental, Brilliance Aura. Ultimate: Tranquility.
- INT hero, ranged, speed 300. STR 17 (+2.2), AGI 20 (+1.1), INT 21 (+3.3).

## Murloc

**Murloc Chieftain (King Mrgl)**: Melee tank.
- Spells: Storm Bolt, Thunder Clap, Endurance Aura. Ultimate: Reincarnation.
- STR hero, melee, speed 290. STR 28 (+3.52), AGI 11 (+1.65), INT 15 (+1.43).

**Night Stalker (Glrrk the Unseen)**: Assassin.
- Spells: Wind Walk, Mirror Image, Evasion. Ultimate: Locust Swarm. Self-growing aura: Unholy Aura.
- AGI hero, melee, speed 320. STR 20 (+2.2), AGI 25 (+1.93), INT 18 (+2.48).

**Tide Shaman (Old Blrgl)**: Caster.
- Spells: Frost Nova, Hex, Serpent Ward. Ultimate: Earthquake. Self-growing aura: Brilliance Aura.
- INT hero, ranged, speed 300. STR 17 (+2.2), AGI 20 (+1.1), INT 21 (+3.3).

## Draenei

**Elder Sage (Sage Oronaar)**: Fast fighter.
- Spells: Chain Lightning, Blink, Shadow Strike. Ultimate: Big Bad Voodoo. Self-growing aura: Endurance Aura.
- AGI hero, melee, speed 320. STR 20 (+2.2), AGI 25 (+1.93), INT 18 (+2.48).

**Exarch (Exarch Maladaar)**: Holy melee tank.
- Spells: Holy Light, Divine Shield, Bash. Ultimate: Resurrection. Self-growing aura: Devotion Aura.
- STR hero, melee, speed 270. STR 28 (+3.52), AGI 11 (+1.65), INT 15 (+1.43).

**Far Seer of Argus (Seer Nobundis)**: Caster.
- Spells: Entangling Roots, Banish, Thorns Aura. Ultimate: Starfall.
- INT hero, ranged, speed 300. STR 17 (+2.2), AGI 20 (+1.1), INT 21 (+3.3).

## Pandaren

**Brewmaster (Master Tao Goldpaw)**: Melee tank.
- Spells: Breath of Fire, Drunken Haze, Drunken Brawler. Ultimate: Storm, Earth, And Fire. Self-growing aura: Devotion Aura.
- STR hero, melee, speed 290. STR 28 (+3.52), AGI 11 (+1.65), INT 15 (+1.43).

**Ember Monk (Lian of the Embers)**: Fast fighter.
- Spells: Flame Strike, Blink, Critical Strike. Ultimate: Phoenix. Self-growing aura: Thorns Aura.
- AGI hero, melee, speed 320. STR 20 (+2.2), AGI 25 (+1.93), INT 18 (+2.48).

**Mist Sage (Sage Mei Stillwater)**: Support caster.
- Spells: Healing Wave, Banish, Brilliance Aura. Ultimate: Tornado.
- INT hero, ranged, speed 300. STR 17 (+2.2), AGI 20 (+1.1), INT 21 (+3.3).

## Worth deciding

- **Twins:** all 15 custom heroes borrow their stats from three Orc heroes. Tanks copy the Tauren Chieftain, fighters the Blademaster and casters the Far Seer, so the Sea Witch and the Blood Warlock have the same attributes.
- **Borrowed spells:** nearly all custom heroes use the game's own spells. Only the Wolf Rider has changed ones: Net, Rending Throw and Blood Pack.
- **Repeats:** Tide Oracle and Mist Sage both have Healing Wave and Brilliance Aura. Fel Warlord and Abyssal Champion both end in Avatar.
- **Numbers of heroes:** the four original races have four heroes to pick from, the custom races three.
- **Blood Orcs:** their heroes deal chaos damage, but hit about 13% weaker and walk 10% slower.
