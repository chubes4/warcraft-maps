// Research for single units of the custom races, sold where those units are trained (Chubes: as much depth as the races of
// the normal game, which have 12 to 14 of these each). Names and numbers are proposed; the numbers follow the game's own.
// Three kinds:
//   stats:  the game's own upgrade effects, for the units in `for`
//   spell:  a copy of one of the game's spells that works once the research is done. `free`: costs no mana, for units without any
//   spells: caster training as in the normal game: two levels, each with more mana and health and one new spell
// What the game already has for them (Ensnare, Burning Oil, ...) is in `research` in races.js and bloodBase in objects.js.
const HP = (n) => ['rhpx', n], RANGE = (n) => ['ratr', n], HASTE = (n) => ['rats', n], MOVE = (n) => ['rmvx', n]
// No two unrelated races share a spell here (Chubes). Double damage and dodging belong to the Orcs and Night Elves (racial.js).
const CLEAVE = 'ACce', BASH = 'ACbh', POISON = 'Aven' // stock: 25%, 15% for 2 seconds, 4 a second
const PRICES = { 1: [100, 100], 2: [125, 150], 3: [150, 200] } // gold and lumber, by the town hall tier it takes
const TRAINING = { gold: [100, 0], lumber: [50, 100] } // as Priests and Shamans

const RESEARCH = {
  B: [
    { at: 'oBba', name: 'Fel Strength', icon: 'Berserk', tier: 2, for: ['oB01'], stats: [HP(100), HASTE(0.15)], tip: 'Fel Grunts have 100 more health and attack 15% faster.' },
    { at: 'oBba', name: 'Blood Regeneration', icon: 'Regenerate', tier: 2, for: ['oB02'], stats: [HP(75), MOVE(20)], tip: 'Blood Headhunters have 75 more health and move 20 faster.' },
    { at: 'oBba', name: 'Long Spears', icon: 'SteelRanged', tier: 3, for: ['oB02'], stats: [RANGE(150)], tip: 'Blood Headhunters attack from 150 further away.' },
    { at: 'oBto', name: 'Scarred Hide', icon: 'HardenedSkin', tier: 3, for: ['oB0B'], stats: [HP(250)], tip: 'Blood Tauren have 250 more health.' },
  ],
  N: [
    { at: 'oNba', name: 'Freezing Claws', icon: 'FreezingBreath', tier: 1, for: ['nN01'], spell: 'Afra', tip: 'Attacks of Mur\'gul Reavers chill enemies, who then move and attack slower.' },
    { at: 'oNba', name: 'Launched Spines', icon: 'QuillSpray', tier: 2, for: ['nN02'], stats: [RANGE(150)], tip: 'Snap Dragons attack from 150 further away.' },
    { at: 'oNba', name: 'Barnacled Plates', icon: 'ReinforcedHides', tier: 2, for: ['nN04'], stats: [HP(200)], tip: 'Siege Turtles have 200 more health.' },
    { at: 'oNba', name: 'Myrmidon Fury', icon: 'NagaWeaponUp1', tier: 3, for: ['nN03'], stats: [HASTE(0.25)], tip: 'Naga Myrmidons attack 25% faster.' },
    { at: 'oNsl', name: 'Storm Wings', icon: 'Hippogriff', tier: 2, for: ['nN06'], stats: [HP(100), MOVE(40)], tip: 'Couatls have 100 more health and fly 40 faster.' },
    { at: 'oNsl', name: 'Venom Fangs', icon: 'OrbOfVenom', tier: 3, for: ['nN06'], spell: POISON, tip: 'Attacks of Couatls poison living enemies for 4 damage a second.' },
    { at: 'oNsl', name: 'Abyssal Curse', icon: 'CurseOn', tier: 3, for: ['nN05'], spell: 'ACcs', tip: 'Naga Sirens can curse enemies, who then miss a third of their attacks.' },
    { at: 'oNto', name: 'Royal Cleave', icon: 'OrcMeleeUpOne', tier: 3, for: ['nN07'], spell: CLEAVE, tip: 'Attacks of Royal Guards also deal 25% of their damage to enemies beside the target.' },
    { at: 'oNto', name: 'Royal Scales', icon: 'NagaArmorUp1', tier: 3, for: ['nN07'], stats: [HP(250)], tip: 'Royal Guards have 250 more health.' },
    { at: 'oNto', name: 'Many Heads', icon: 'SerpentWard', tier: 3, for: ['nN08'], stats: [HASTE(0.25)], tip: 'Hydras attack 25% faster.' },
    { at: 'oNto', name: 'Ancient Blood', icon: 'Regenerate', tier: 3, for: ['nN08'], stats: [HP(250)], tip: 'Hydras have 250 more health.' },
  ],
  M: [
    { at: 'oMba', name: 'War Gurgle', icon: 'Command', tier: 1, for: ['nM01'], spell: 'ACac', tip: 'Murloc Tiderunners gurgle so wildly that all friends around them deal 10% more damage.' },
    { at: 'oMba', name: 'Spit Volley', icon: 'CorrosiveBreath', tier: 2, for: ['nM02'], stats: [HASTE(0.3)], tip: 'Blood-Gill Spitters spit 30% faster.' },
    { at: 'oMba', name: 'Longer Flings', icon: 'HumanArtilleryUpOne', tier: 2, for: ['nM04'], stats: [RANGE(150)], tip: 'Snapjaw Turtles attack from 150 further away.' },
    { at: 'oMba', name: 'Frenzied Gills', icon: 'GhoulFrenzy', tier: 3, for: ['nM01', 'nM03'], stats: [HASTE(0.25), MOVE(30)], tip: 'Tiderunners and Huntsmen attack 25% faster and move 30 faster.' },
    { at: 'oMsl', name: 'Snarecaster Training', icon: 'SorceressAdept', for: ['nM07'], unit: 'Snarecasters', spells: [
      { name: 'Swamp Hex', icon: 'Hex', spell: 'AChx', tip: 'can turn an enemy into a harmless critter for 15 seconds' },
      { name: 'Cripple', icon: 'Cripple', spell: 'Acri', tip: 'can cripple enemies: slower, and with half of their damage' }] },
    { at: 'oMsl', name: 'Fin over Mouth', icon: 'Silence', tier: 2, for: ['nM05'], spell: 'ACsi', free: true, tip: 'Nightcrawlers can silence enemies in an area, who then cannot cast spells.' },
    { at: 'oMsl', name: 'Thick Blubber', icon: 'ReinforcedHides', tier: 2, for: ['nM06'], stats: [HP(150)], tip: 'Plaguebearers have 150 more health.' },
    { at: 'oMsl', name: 'Shadow Fins', icon: 'GreaterInvisibility', tier: 3, for: ['nM05'], stats: [HASTE(0.2), MOVE(30)], tip: 'Nightcrawlers attack 20% faster and move 30 faster.' },
    { at: 'oMto', name: 'Still Growing', icon: 'StrengthOfTheWild', tier: 3, for: ['nM08'], stats: [HP(250)], tip: 'Murloc Mutants have 250 more health.' },
    { at: 'oMto', name: 'Belly Flop', icon: 'GolemThunderclap', tier: 3, for: ['nM08'], spell: 'ACtc', free: true, tip: 'Murloc Mutants can drop on their belly: 70 damage to ground enemies around them, and they are slowed.' },
    { at: 'oMto', name: 'Mutant Frenzy', icon: 'Berserk', tier: 3, for: ['nM08'], stats: [HASTE(0.25)], tip: 'Murloc Mutants attack 25% faster.' },
  ],
  D: [
    { at: 'oDba', name: 'Tower Shields', icon: 'Defend', tier: 1, for: ['nD01'], stats: [HP(125)], tip: 'Draenei Guardians have 125 more health.' },
    { at: 'oDba', name: 'Focusing Crystals', icon: 'PendantOfEnergy', tier: 2, for: ['nD02'], stats: [RANGE(150)], tip: 'Draenei Harbingers attack from 150 further away.' },
    { at: 'oDba', name: 'Mana Splitter', icon: 'ManaBurn', tier: 2, for: ['nD02'], spell: 'Afbk', tip: 'Attacks of Draenei Harbingers burn up to 20 mana and hurt the target for as much.' },
    { at: 'oDba', name: 'Guardian Aura', icon: 'Devotion', tier: 3, for: ['nD01'], spell: 'ACav', tip: 'Draenei Guardians give all friends around them 3 armor.' },
    { at: 'oDsl', name: 'Disciple Training', icon: 'PriestAdept', for: ['nD04'], unit: 'Disciples', spells: [
      { name: 'Bond of the Naaru', icon: 'NaturesBlessing', spell: 'Aspl', tip: 'can link four friends, who then share half of the damage they take' },
      { name: 'Shell of Light', icon: 'DivineIntervention', spell: 'Aam2', tip: 'can put a shell around friends that soaks up 300 damage from spells' }] },
    { at: 'oDsl', name: 'Seer Training', icon: 'FarSight', for: ['nD05'], unit: 'Seers', spells: [
      { name: 'Star Mark', icon: 'Marksmanship', spell: 'ACff', tip: 'can mark enemies, who then have 4 less armor' },
      { name: 'Crystal Storm', icon: 'OrbOfLightning', spell: 'Alsh', tip: 'can put a storm around an enemy that hurts everyone beside it for 20 a second' }] },
    { at: 'oDsl', name: 'Shadow Step', icon: 'WindWalkOn', tier: 2, for: ['nD06'], stats: [HASTE(0.2), MOVE(30)], tip: 'Draenei Stalkers attack 20% faster and move 30 faster.' },
    { at: 'oDsl', name: 'Shadow Dagger', icon: 'ShadowStrike', tier: 3, for: ['nD06'], spell: 'ACss', free: true, tip: 'Draenei Stalkers can throw a dagger: 75 damage at once, more over 15 seconds, and the enemy is slowed.' },
    { at: 'oDto', name: "Vindicator's Plate", icon: 'ThoriumArmor', tier: 3, for: ['nD07'], stats: [HP(250)], tip: 'Draenei Vindicators have 250 more health.' },
    { at: 'oDto', name: 'Wave of Light', icon: 'ShockWave', tier: 3, for: ['nD07'], spell: 'ACsh', free: true, tip: 'Draenei Vindicators can send out a wave that deals 75 damage to every ground enemy in a line.' },
    { at: 'oDto', name: 'Dark Edge', icon: 'VorpalBlades', tier: 3, for: ['nD08'], stats: [HASTE(0.25)], tip: 'Draenei Darkslayers attack 25% faster.' },
    { at: 'oDto', name: 'Dark Fire', icon: 'MarkOfFire', tier: 3, for: ['nD08'], spell: 'Apxf', tip: 'Draenei Darkslayers throw dark fire at enemies around them, on their own and while they fight.' },
  ],
  P: [
    { at: 'oPba', name: 'Bamboo Armor', icon: 'LeatherUpgradeOne', tier: 1, for: ['nP01'], stats: [HP(125)], tip: 'Bamboo Guards have 125 more health.' },
    { at: 'oPba', name: 'Long Throw', icon: 'SteelRanged', tier: 2, for: ['nP02'], stats: [RANGE(150)], tip: 'Keg Tossers attack from 150 further away.' },
    { at: 'oPba', name: 'Fiery Brew', icon: 'OrbOfFire', tier: 2, for: ['nP02'], spell: 'Aliq', tip: 'Kegs set buildings on fire: 8 damage a second, and burning towers attack much slower.' },
    { at: 'oPba', name: 'Staff Mastery', icon: 'StrengthOfTheMoon', tier: 3, for: ['nP01'], spell: BASH, tip: 'Attacks of Bamboo Guards have a 15% chance to stun for 2 seconds.' },
    { at: 'oPba', name: 'Black Powder', icon: 'FlakCannons', tier: 3, for: ['nP03'], stats: [HASTE(0.25)], tip: 'Firework Carts attack 25% faster.' },
    { at: 'oPsl', name: 'Mistweaver Training', icon: 'DOTAdeptTraining', for: ['nP04'], unit: 'Mistweavers', spells: [
      { name: 'Renewing Mist', icon: 'HealingWave', spell: 'Arej', tip: 'can heal wounded friends for 400 over 12 seconds' },
      { name: 'Cleansing Mist', icon: 'CloudOfFog', spell: 'Andm', tip: 'can remove magic from friends and enemies' }] },
    { at: 'oPsl', name: 'Adept Training', icon: 'DOCAdeptTraining', for: ['nP05'], unit: 'Brewmaster Adepts', spells: [
      { name: 'Nightcap', icon: 'Sleep', spell: 'ACsl', tip: 'can put an enemy to sleep until something hits it' },
      { name: 'Drunken Haze', icon: 'StrongDrink', spell: 'Acdh', tip: 'can drench enemies in brew, who then move slower and often miss' }] },
    { at: 'oPsl', name: 'Fire Breath', icon: 'LiquidFire', tier: 2, for: ['nP06'], spell: 'ACbc', free: true, data: [['Ucs1', 60, 1], ['Nbf5', 8, 5]], tip: 'Ember Dancers can breathe fire: 60 damage to every enemy in a line, who then burn for 5 seconds.' },
    { at: 'oPsl', name: 'Blazing Feet', icon: 'WallOfFire', tier: 3, for: ['nP06'], stats: [HASTE(0.2), MOVE(30)], tip: 'Ember Dancers attack 20% faster and move 30 faster.' },
    { at: 'oPto', name: 'Mountain Heart', icon: 'StoneForm', tier: 3, for: ['nP07'], stats: [HP(250)], tip: 'Stone Guardians have 250 more health.' },
    { at: 'oPto', name: 'Spell Ward', icon: 'ResistantSkin', tier: 3, for: ['nP07'], spell: 'ACsk', tip: 'Harmful spells last much shorter on Stone Guardians, and some do not work on them at all.' },
    { at: 'oPto', name: 'Jade Scales', icon: 'MoonStone', tier: 3, for: ['nP08'], stats: [HP(200)], tip: 'Jade Dragons have 200 more health.' },
    { at: 'oPto', name: 'Jade Fury', icon: 'GhoulFrenzy', tier: 3, for: ['nP08'], stats: [HASTE(0.25)], tip: 'Jade Dragons attack 25% faster.' },
  ],
  Y: [
    { at: 'oYba', name: 'Sunfire Arrows', icon: 'FireBolt', tier: 1, for: ['nY01'], spell: 'ACsa', free: true, tip: 'Arrows of Farstriders burn, for 10 more damage each.' },
    { at: 'oYba', name: 'Sunforged Shields', icon: 'Defend', tier: 1, for: ['nY02'], stats: [HP(100)], tip: 'Glaive Guards have 100 more health.' },
    { at: 'oYba', name: 'Practiced Draw', icon: 'Marksmanship', tier: 2, for: ['nY01'], stats: [HASTE(0.2)], tip: 'Farstriders shoot 20% faster.' },
    { at: 'oYba', name: 'Returning Glaives', icon: 'UpgradeMoonGlaive', tier: 2, for: ['nY02'], stats: [HASTE(0.2)], tip: 'Glaive Guards throw 20% faster.' },
    { at: 'oYba', name: 'Quick Lenses', icon: 'ScatterRockets', tier: 3, for: ['nY03'], stats: [HASTE(0.25)], tip: 'Sunpiercers shoot 25% faster.' },
    { at: 'oYsl', name: 'Sunpriest Training', icon: 'PriestAdept', for: ['nY04'], unit: 'Sunpriests', spells: [
      { name: 'Blessing of the Sun', icon: 'InnerFireOn', spell: 'ACif', tip: 'can bless a friend, who then has more armor and hits harder' },
      { name: 'Cleansing Light', icon: 'DispelMagic', spell: 'ACdm', tip: 'can wash bad magic off friends and good magic off enemies' }] },
    { at: 'oYsl', name: 'Windcaller Training', icon: 'SorceressAdept', for: ['nY05'], unit: 'Windcallers', spells: [
      { name: 'Updraft', icon: 'Cyclone', spell: 'ACcy', tip: 'can lift an enemy off the ground, where it can do nothing' },
      { name: 'Harmless Shape', icon: 'Polymorph', spell: 'ACpy', tip: 'can turn an enemy into a sheep. Not heroes' }] },
    { at: 'oYsl', name: 'Starlit Minds', icon: 'StarWand', tier: 3, for: ['nY06'], spell: 'ACba', tip: 'Friends around a Stargazer recover mana faster.' },
    { at: 'oYto', name: 'Tailwind', icon: 'WindWalkOn', tier: 3, for: ['nY07'], stats: [HASTE(0.15), MOVE(40)], tip: 'Dragonhawk Lancers attack 15% faster and fly 40 faster.' },
    { at: 'oYto', name: 'Silver Barding', icon: 'AnimalWarTraining', tier: 3, for: ['nY07'], stats: [HP(150)], tip: 'Dragonhawk Lancers have 150 more health.' },
    { at: 'oYto', name: 'Royal Plate', icon: 'ArcaniteArmor', tier: 3, for: ['nY08'], stats: [HP(250)], tip: 'Royal Sunguards have 250 more health.' },
    { at: 'oYto', name: 'Sunlit Ward', icon: 'ControlMagic', tier: 3, for: ['nY08'], spell: 'Assk', data: [['Ssk3', 20, 3]], tip: 'Every attack on a Royal Sunguard deals 20 less damage.' },
  ],
  Z: [
    { at: 'oZba', name: 'Padded Jerkins', icon: 'LeatherUpgradeOne', tier: 1, for: ['nZ01'], stats: [HP(100)], tip: 'Cutpurses have 100 more health.' },
    { at: 'oZba', name: 'Quick Knives', icon: 'SteelMelee', tier: 2, for: ['nZ01'], stats: [HASTE(0.15), MOVE(20)], tip: 'Cutpurses attack 15% faster and move 20 faster.' },
    { at: 'oZba', name: 'Yew Longbows', icon: 'ImprovedBows', tier: 2, for: ['nZ02'], stats: [RANGE(150)], tip: 'Poachers shoot from 150 further away.' },
    { at: 'oZba', name: 'Two at a Time', icon: 'Marksmanship', tier: 3, for: ['nZ02'], stats: [HASTE(0.25)], tip: 'Poachers shoot 25% faster.' },
    { at: 'oZba', name: 'Short Fuses', icon: 'FragmentationBombs', tier: 3, for: ['nZ03'], stats: [HASTE(0.25)], tip: 'Powder Thieves fire 25% faster.' },
    { at: 'oZsl', name: 'Friar Training', icon: 'PriestAdept', for: ['nZ04'], unit: 'Hedge Friars', spells: [
      { name: 'Alms for All', icon: 'HealingSpray', spell: 'AChv', tip: 'can send out a healing wave that jumps from one hurt friend to the next' },
      { name: 'Rousing Sermon', icon: 'BattleRoar', spell: 'Aroa', tip: 'can preach until every friend nearby hits harder' }] },
    { at: 'oZsl', name: 'Charlatan Training', icon: 'SorceressAdept', for: ['nZ05'], unit: 'Charlatans', spells: [
      { name: 'Loaded Dice', icon: 'Hex', spell: 'ACsw', tip: 'can curse an enemy with bad luck, who then moves and attacks slower' },
      { name: 'Now You See Him', icon: 'Banish', spell: 'ACbn', tip: 'can make an enemy half vanish: it cannot attack or be attacked for a while, and spells hurt it more. Not heroes' }] },
    { at: 'oZto', name: 'Stolen Barding', icon: 'AnimalWarTraining', tier: 3, for: ['nZ06'], stats: [HP(200)], tip: 'Highwaymen have 200 more health.' },
    { at: 'oZto', name: 'Your Money or Your Life', icon: 'BootsOfSpeed', tier: 3, for: ['nZ06'], stats: [HASTE(0.2)], tip: 'Highwaymen attack 20% faster.' },
    { at: 'oZto', name: 'Thick Skull', icon: 'HardenedSkin', tier: 3, for: ['nZ07'], stats: [HP(300)], tip: 'Ogre Bouncers have 300 more health.' },
    { at: 'oZto', name: 'Want Some?', icon: 'Taunt', tier: 3, for: ['nZ07'], spell: 'ANta', free: true, tip: 'Ogre Bouncers dare the enemies around them to hit somebody their own size, and they do.' },
    { at: 'oZto', name: 'Clipped Papers', icon: 'WindWalkOn', tier: 3, for: ['nZ08'], stats: [HP(100), MOVE(40)], tip: 'Gryphon Rustlers have 100 more health and fly 40 faster.' },
  ],
  S: [
    { at: 'oSba', name: 'Honed Knives', icon: 'SteelMelee', tier: 1, for: ['nS01'], stats: [HASTE(0.2)], tip: 'Knifehooves attack 20% faster.' },
    { at: 'oSba', name: 'Thick Pelts', icon: 'LeatherUpgradeOne', tier: 2, for: ['nS01'], stats: [HP(100)], tip: 'Knifehooves have 100 more health.' },
    { at: 'oSba', name: 'Nimble Fingers', icon: 'ImprovedBows', tier: 2, for: ['nS02'], stats: [HASTE(0.25)], tip: 'Hexdarts throw 25% faster.' },
    { at: 'oSba', name: 'Light Hooves', icon: 'WindWalkOn', tier: 3, for: ['nS02'], stats: [HP(75), MOVE(20)], tip: 'Hexdarts have 75 more health and move 20 faster.' },
    { at: 'oSba', name: 'Drumming Boughs', icon: 'Drum', tier: 3, for: ['nS03'], stats: [HASTE(0.3)], tip: 'Rotwood Batterers attack 30% faster.' },
    { at: 'oSsl', name: 'Shadowmender Training', icon: 'PriestAdept', for: ['nS04'], unit: 'Shadowmenders', spells: [
      { name: 'Nightmare Seed', icon: 'ParasiteOn', spell: 'ACpa', tip: 'can plant a nightmare in an enemy: 5 damage a second for 30 seconds, and if the enemy dies of it, a voidwalker climbs out' },
      { name: 'Frenzied Whispers', icon: 'UnholyFrenzy', spell: 'ACuf', tip: 'can drive a friend mad, who then attacks 75% faster but slowly loses health' }] },
    { at: 'oSsl', name: 'Snapping Jaws', icon: 'Berserk', tier: 2, for: ['nS05'], stats: [HASTE(0.25)], tip: 'Nightstalkers bite 25% faster.' },
    { at: 'oSsl', name: 'Night Hunters', icon: 'WandOfShadowSight', tier: 3, for: ['nS05'], stats: [HP(100), MOVE(30)], tip: 'Nightstalkers have 100 more health and move 30 faster.' },
    { at: 'oSsl', name: 'Stolen Strength', icon: 'SpellSteal', tier: 3, for: ['nS06'], stats: [HP(125), HASTE(0.15)], tip: 'Soulthieves have 125 more health and attack 15% faster.' },
    { at: 'oSto', name: 'Flurry', icon: 'WhirlWind', tier: 3, for: ['nS07'], stats: [HASTE(0.25)], tip: 'Hellcallers attack 25% faster.' },
    { at: 'oSto', name: 'Hide of the Damned', icon: 'HardenedSkin', tier: 3, for: ['nS07'], stats: [HP(250)], tip: 'Hellcallers have 250 more health.' },
    { at: 'oSto', name: 'Nightmare Roots', icon: 'ResistantSkin', tier: 3, for: ['nS08'], stats: [HP(300)], tip: 'Nightmare Treants have 300 more health.' },
  ],
  Q: [
    { at: 'oQba', name: 'Sharpened Tusks', icon: 'SteelMelee', tier: 1, for: ['nQ01'], stats: [HASTE(0.15), MOVE(20)], tip: 'Thornrunners attack 15% faster and move 20 faster.' },
    { at: 'oQba', name: 'Hollow Quills', icon: 'EnvenomedSpear', tier: 2, for: ['nQ02'], stats: [RANGE(150)], tip: 'Quill Throwers attack from 150 further away.' },
    { at: 'oQba', name: 'Fast Hands', icon: 'GhoulFrenzy', tier: 3, for: ['nQ02'], stats: [HASTE(0.3)], tip: 'Quill Throwers throw 30% faster.' },
    { at: 'oQba', name: 'Loose Spines', icon: 'VorpalBlades', tier: 2, for: ['nQ03'], stats: [HASTE(0.2), MOVE(20)], tip: 'Spinebeasts attack 20% faster and move 20 faster.' },
    { at: 'oQba', name: 'Coat of Thorns', icon: 'SpikedBarricades', tier: 3, for: ['nQ01'], spell: 'ANth', free: true, tip: 'Thornrunners raise their thorns in a fight, which hurt whoever hits them in melee.' },
    { at: 'oQsl', name: 'Thornweaver Training', icon: 'ShamanAdept', for: ['nQ04'], unit: 'Thornweavers', spells: [
      { name: 'Grasping Briars', icon: 'EntanglingRoots', spell: 'Aenr', tip: 'can tie an enemy down with thorns that hurt, but not heroes' },
      { name: "Boar's Blood", icon: 'Devour', spell: 'ACbl', tip: 'can make friends attack 40% and run 25% faster' }] },
    { at: 'oQsl', name: 'Ghost Fire', icon: 'ImmolationOn', tier: 2, for: ['nQ05'], spell: 'ACim', free: true, tip: 'Ancestor Boars burn with a cold flame that deals 10 damage a second to ground enemies beside them.' },
    { at: 'oQsl', name: 'Restless Dead', icon: 'SpiritOfVengeance', tier: 3, for: ['nQ05'], stats: [HP(100), MOVE(40)], tip: 'Ancestor Boars have 100 more health and move 40 faster.' },
    { at: 'oQsl', name: 'Matted Fur', icon: 'LeatherUpgradeOne', tier: 2, for: ['nQ06'], stats: [HP(150)], tip: 'Raging Quilbeasts have 150 more health.' },
    { at: 'oQto', name: 'Scar Tissue', icon: 'HardenedSkin', tier: 3, for: ['nQ07'], stats: [HP(250)], tip: 'Tuskbreakers have 250 more health.' },
    { at: 'oQto', name: 'Skullcracker', icon: 'Berserk', tier: 3, for: ['nQ07'], stats: [HASTE(0.25)], tip: 'Tuskbreakers attack 25% faster.' },
    { at: 'oQto', name: 'Lead the Herd', icon: 'UnholyAura', tier: 3, for: ['nQ08'], spell: 'ACua', tip: 'Friends around a Kraul Warlord move 10% faster and recover health faster.' },
    { at: 'oQto', name: 'Trophy Armor', icon: 'ReinforcedHides', tier: 3, for: ['nQ08'], stats: [HP(250)], tip: 'Kraul Warlords have 250 more health.' },
  ],
}
// Research of the normal races that only helps someone who gives orders (Defend, Burrow, Stone Form, ...). Armies march by
// themselves, so it did nothing for its price. Each now does something for the same unit, for the same price and on the same button.
const REWORKED = {
  Rhde: { name: 'Shield Drill', icon: 'HumanArmorUpOne', for: ['hfoo'], stats: [HP(100)], tip: 'Footmen have 100 more health.' },
  Rhss: { name: 'Runed Shields', icon: 'RunedBracers', for: ['hspt'], stats: [HP(125)], tip: 'Spell Breakers have 125 more health.' },
  Rhfl: { name: 'Powder Drill', icon: 'ClusterRockets', for: ['hmtm'], stats: [HASTE(0.2)], tip: 'Mortar Teams fire 20% faster.' },
  Rhcd: { name: 'Storm Riding', icon: 'WindWalkOn', for: ['hdhw'], stats: [HP(100), MOVE(40)], tip: 'Dragonhawk Riders have 100 more health and fly 40 faster.' },
  Resc: { name: 'Night Patrol', icon: 'MoonArmor', for: ['esen'], stats: [HP(75), MOVE(20)], tip: 'Huntresses have 75 more health and move 20 faster.' },
  Reeb: { name: 'Mark of the Claw', for: ['edoc'], stats: [HP(150)], tip: 'Druids of the Claw have 150 more health.' },
  Reec: { name: 'Mark of the Talon', for: ['edot'], stats: [HP(75), MOVE(20)], tip: 'Druids of the Talon have 75 more health and move 20 faster.' },
  Reht: { name: 'Sharpened Talons', for: ['ehip'], stats: [HASTE(0.2)], tip: 'Hippogryphs attack 20% faster.' },
  Ruac: { name: 'Fresh Meat', icon: 'MurlocFlesheater', for: ['ugho'], stats: [HP(75)], tip: 'Ghouls have 75 more health.' },
  Rubu: { name: 'Thick Chitin', icon: 'NagaArmorUp1', for: ['ucry'], stats: [HP(125)], tip: 'Crypt Fiends have 125 more health.' },
  Rusf: { name: 'Stone Skin', icon: 'ArmorGolem', for: ['ugar'], stats: [HP(125)], tip: 'Gargoyles have 125 more health.' },
  Ruex: { name: 'Reinforced Frame', for: ['umtw'], stats: [HP(150)], tip: 'Meat Wagons have 150 more health.' },
  Rusp: { name: 'Obsidian Plates', icon: 'ThoriumArmor', for: ['uobs'], stats: [HP(200)], tip: 'Obsidian Statues have 200 more health.' },
}
const LETTERS = '123456789ABCDEFGHIJ'
const researchId = (code, n) => `R2${code}${LETTERS[n]}` // R2N1
const spellId = (code, n, level) => `A${level + 1}${code}${LETTERS[n]}` // A2N1, and A3N1 for the second spell of a training
const all = () => Object.entries(RESEARCH).flatMap(([code, list]) => list.map((r, n) => ({ ...r, code, id: researchId(code, n),
  teaches: (r.spells || (r.spell ? [r] : [])).map((s, i) => ({ ...s, id: spellId(code, n, i + 1), level: i + 1 })) })))

// Buttons go on the free places of a building, and the key is the first letter of the name that nothing else there uses.
const PLACES = ['1,1', '2,1', '0,2', '1,2', '2,2', '0,1', '2,0'] // 3,1 is the rally point and 3,2 cancels
const STOCK = require('./stock-research.json') // from scripts/stock-costs.py: price, levels, place, key and halls of the game's own research

function build({ str, int, unreal, data, art, units, abilities, upgrades }) {
  const keyOf = (id) => Object.keys(units.custom).find((k) => k.startsWith(id + ':'))
  const get = (mods, f) => mods.filter((m) => m.id === f).pop()?.value
  const add = (mods, f, id) => { const m = mods.find((x) => x.id === f); if (m) m.value = [...m.value.split(',').filter(Boolean), id].join(','); else throw new Error(`no ${f} for ${id}`) }
  for (const [id, r] of Object.entries(REWORKED)) upgrades.original[id] = [...(upgrades.original[id] || []),
    str('gnam', r.name, 1), str('gtp1', `Research ${r.name} [|cffffcc00${STOCK[id].key}|r]`, 1), str('gub1', r.tip, 1), ...(r.icon ? [str('gar1', art(r.icon), 1)] : []),
    ...[0, 1, 2, 3].flatMap((i) => (r.stats[i] ? [str(`gef${i + 1}`, r.stats[i][0]), unreal(`gba${i + 1}`, r.stats[i][1]), unreal(`gmo${i + 1}`, r.stats[i][1])] : [str(`gef${i + 1}`, '')]))]
  const taken = {} // by building: places and keys
  for (const { at } of all()) if (!taken[at]) {
    const mods = units.custom[keyOf(at)], used = (taken[at] = { places: new Set(), keys: new Set(['Y']) })
    get(mods, 'utra').split(',').forEach((id, i) => {
      const own = units.custom[keyOf(id)], x = get(own, 'ubpx')
      used.places.add(x === undefined ? `${i},0` : `${x},${get(own, 'ubpy')}`)
      used.keys.add(get(own, 'uhot'))
    })
    for (const id of get(mods, 'ures').split(',').filter(Boolean)) { used.places.add(STOCK[id].place); used.keys.add(STOCK[id].key) }
  }
  for (const r of all()) {
    const { places, keys } = taken[r.at], place = PLACES.find((p) => !places.has(p)), key = [...r.name.toUpperCase().replace(/[^A-Z]/g, ''), ...'QWERASDFZXCV'].find((k) => !keys.has(k))
    if (!place || !key) throw new Error(`no room for ${r.name} in ${r.at}`)
    places.add(place); keys.add(key)
    const [x, y] = place.split(',').map(Number)
    const text = r.spells ? r.spells.map((s, i) => [`${r.name} ${i + 1}`, `${r.unit} have more mana and health, and ${s.tip} (${s.name}).`, i ? 'TWN3' : '']) : [[r.name, r.tip, r.tier > 1 ? `TWN${r.tier}` : '']]
    const [gold, more] = r.spells ? TRAINING.gold : [PRICES[r.tier][0], 0], [wood, moreWood] = r.spells ? TRAINING.lumber : [PRICES[r.tier][1], 0]
    const effects = r.spells ? [['rmnx', 100], ['rmnr', 0.325], ['rhpx', 40]] : r.stats || []
    upgrades.custom[`${r.id}:Rhlh`] = [
      int('glvl', text.length), int('gbpx', x), int('gbpy', y), int('gglb', gold), int('gglm', more), int('glmb', wood), int('glmm', moreWood),
      ...(effects.length ? effects.flatMap(([effect, v], i) => [str(`gef${i + 1}`, effect), unreal(`gba${i + 1}`, v), unreal(`gmo${i + 1}`, v)]) : [unreal('gba1', 0), unreal('gmo1', 0)]),
      ...text.flatMap(([name, tip, needs], i) => [str('gnam', name, i + 1), str('gtp1', `Research ${name} [|cffffcc00${key}|r]`, i + 1), str('ghk1', key, i + 1), str('gub1', tip, i + 1), str('greq', needs, i + 1), str('gar1', art(r.icon), i + 1)]),
    ]
    add(units.custom[keyOf(r.at)], 'ures', r.id)
    for (const s of r.teaches) {
      const about = r.spells ? s.tip[0].toUpperCase() + s.tip.slice(1) + '.' : r.tip
      abilities.custom[`${s.id}:${s.spell}`] = [
        str('anam', s.name), str('areq', r.id), str('arqa', String(s.level)), int('achd', 1), str('aart', art(s.icon)), str('atp1', s.name, 1), str('aub1', about, 1),
        ...(s.free ? [int('amcs', 0, 1)] : []), ...(s.data || []).map(([field, v, column]) => data('unreal', field, v, 1, column)),
      ]
    }
    for (const id of r.for) {
      const mods = units.custom[keyOf(id)]
      add(mods, 'upgr', r.id)
      for (const s of r.teaches) add(mods, 'uabi', s.id)
    }
  }
}
// For the script: what each race can research where it trains, so armies learn it, and which new spell it casts like which of SPELLS.
const lua = `UNIT_RESEARCH = { ${Object.keys(RESEARCH).map((code) => `${code} = { ${all().filter((r) => r.code === code).map((r) => `"${r.id}"`).join(', ')} }`).join(', ')} }\n` +
  `UNIT_SPELLS = { ${all().flatMap((r) => r.teaches).map((s) => `{ id = "${s.id}", like = "${s.spell}" }`).join(', ')} }\n`

// Plain numbers (health, range, speed, damage) are not sold (Chubes): units get them for free with the town hall that used to unlock
// them. What gives a unit something new to do stays for sale. These are the game's own ones with nothing but numbers.
const PLAIN = ['Reib', 'Remk', 'Rhan', 'Rhri', 'Rotr', 'Robs', 'Rugf', 'Rusl', 'Rwdm']
const freeTier = Object.fromEntries([...[...PLAIN, ...Object.keys(REWORKED)].map((id) => [id, STOCK[id].tiers[0]]), ...all().filter((r) => r.stats).map((r) => [r.id, r.tier])])

module.exports = { RESEARCH, REWORKED, all, build, lua, STOCK, freeTier }
