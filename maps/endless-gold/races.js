// Naga, Murloc, Draenei and Pandaren. Units keep their own game model, sound and missile through `base`.
// Every number that matters is set here, because the originals are creeps and campaign units.
// Buildings are copies of Orc ones (so halls, altars and footprints work) wearing each race's own models.
const icon = (name) => `ReplaceableTextures\\CommandButtons\\BTN${name}.blp`
const NAGA = 'buildings\\naga\\', OTHER = 'buildings\\other\\'
const UNITS = 'units\\'
const CREEP = 'Units\\Creeps\\'

const RACES = [
  {
    name: 'Naga', code: 'N', sound: 'murloc',
    worker: { name: "Mur'gul Slave", model: CREEP + 'MurgulSlave\\MurgulSlave', icon: 'MurgalSlave', scale: 1 },
    shop: ['Sunken Bazaar', OTHER + 'FountainOfMana\\FountainOfMana', 'Merchant', 0.65, [150, 190, 255]],
    farm: { name: 'Coral Bed', gold: 150, lumber: 40, health: 550 },
    weapons: ['Coral Blades', 'NagaWeaponUp'], armor: ['Coral Scales', 'NagaArmorUp'],
    buildings: {
      hall: [['Temple of Tides', 'High Temple of Tides', 'Grand Temple of Tides'], NAGA + 'TempleofTides\\TempleofTides', 'TempleOfTides', 1],
      barracks: ['Spawning Grounds', NAGA + 'SpawningGrounds\\SpawningGrounds', 'SpawningGrounds', 1],
      forge: ['Coral Forge', NAGA + 'CoralBed\\CoralBed', 'CoralBed', 1.2, [255, 170, 120]],
      altar: ['Altar of the Depths', NAGA + 'AltarOfDepths\\AltarOfDepths', 'AltarOfDepths', 1],
      farm: ['Coral Bed', NAGA + 'CoralBed\\CoralBed', 'CoralBed', 1],
      lodge: ['Shrine of Azshara', NAGA + 'ShrineOfAshjara\\ShrineOfAshjara', 'ShrineOfAszhara', 0.9],
      elite: ['Royal Depths', NAGA + 'SpawningGrounds\\SpawningGrounds', 'SpawningGrounds', 1.1, [150, 170, 255]],
    },
    research: { barracks: ['Rnen'], lodge: ['Rnsw', 'Rnsi'], elite: [] },
    // plus and sides are the damage roll: plus + 1 to sides.
    units: [
      { at: 'barracks', base: 'nnmg', name: "Mur'gul Reaver", key: 'R', gold: 175, lumber: 0, food: 2, time: 20, hp: 500, armor: 1, plus: 14, sides: 4, tip: 'Basic melee fighter.' },
      { at: 'barracks', base: 'nsnp', name: 'Snap Dragon', key: 'D', gold: 230, lumber: 30, food: 3, time: 26, hp: 500, armor: 0, plus: 18, sides: 5, abilities: 'Aspo', tip: 'Ranged. Slowing poison. Hits ground and air.' },
      { at: 'barracks', base: 'nmyr', name: 'Naga Myrmidon', key: 'M', gold: 300, lumber: 60, food: 4, time: 35, hp: 950, armor: 3, plus: 28, sides: 7, abilities: 'ANen', needs: 'TWN2', tip: 'Heavy melee fighter that can ensnare.' },
      { at: 'barracks', base: 'ntrt', name: 'Siege Turtle', key: 'T', gold: 240, lumber: 80, food: 4, time: 40, hp: 600, armor: 3, plus: 58, sides: 14, attack: 'siege', range: 700, cooldown: 3.5, abilities: 'ANth', needs: 'TWN2', tip: 'Long range siege. Strong against buildings.' },
      { at: 'lodge', base: 'nnsw', name: 'Naga Siren', key: 'S', gold: 155, lumber: 25, food: 2, time: 28, hp: 350, armor: 0, plus: 8, sides: 4, attack: 'magic', abilities: 'Acny,ACfu,ANpa', extraUpgrades: 'Rnsw', tip: 'Caster. Parasite, Frost Armor and Cyclone.' },
      { at: 'lodge', base: 'nwgs', name: 'Couatl', key: 'C', gold: 220, lumber: 40, food: 2, time: 28, hp: 450, armor: 1, plus: 19, sides: 6, abilities: 'Andm', extraUpgrades: 'Rnsi', tip: 'Flyer. Abolishes magic. Hits ground and air.' },
      { at: 'elite', base: 'nnrg', name: 'Naga Royal Guard', key: 'G', gold: 450, lumber: 120, food: 6, time: 50, hp: 1350, armor: 5, plus: 42, sides: 8, abilities: 'ACcv,ACsk', tip: 'Elite melee fighter. Crushing Wave and Resistant Skin.' },
      { at: 'elite', base: 'nhyd', name: 'Hydra', key: 'H', gold: 380, lumber: 90, food: 5, time: 45, hp: 1100, armor: 2, plus: 30, sides: 8, abilities: 'Aspo', tip: 'Heavy ranged beast. Slowing poison. Hits ground and air.' },
    ],
    heroes: [
      { id: 'O0NS', base: 'Ofar', name: 'Sea Witch', proper: 'Lady Serathis', key: 'S', model: UNITS + 'naga\\HeroNagaSeawitch\\HeroNagaSeawitch', icon: 'NagaSeaWitch', scale: 1, sound: 'SeaWitch',
        missile: 'NagaArrowMissile\\NagaArrowMissile', speed: 300, abilities: 'ANfl,ANfa,ANms,ANto', tip: 'Ranged caster. Forked Lightning, Frost Arrows, Mana Shield and Tornado.' },
      { id: 'O0NC', base: 'Otch', name: 'Abyssal Champion', proper: 'Warlord Kazj', key: 'C', model: CREEP + 'SeaGiant\\SeaGiant', icon: 'SeaGiant', scale: 1.1, sound: 'SeaGiant',
        speed: 280, abilities: 'AOsh,AUts,AHad,AHav', tip: 'Melee tank. Shockwave, Spiked Carapace, Devotion Aura and Avatar.' },
      { id: 'O0NO', base: 'Ofar', name: 'Tide Oracle', proper: 'Oracle Nerissa', key: 'O', model: UNITS + 'Naga\\NagaSummoner\\NagaSummoner', icon: 'NagaSummoner', scale: 1.3, sound: 'NagaSiren',
        missile: 'NecromancerMissile\\NecromancerMissile', speed: 300, abilities: 'AOhw,AHwe,AHab,AEtq', tip: 'Support caster. Healing Wave, Water Elemental, Brilliance Aura and Tranquility.' },
    ],
  },
  {
    name: 'Murloc', code: 'M', sound: 'Murloc',
    worker: { name: 'Murloc Gatherer', model: CREEP + 'Murloc\\Murloc', icon: 'Murloc', scale: 0.8 },
    shop: ['Shiny Things', OTHER + 'ElvenFishVillageBuilding2\\ElvenFishVillageBuilding2', 'Merchant', 1],
    farm: { name: 'Fishing Hut', gold: 80, lumber: 20, health: 350 },
    weapons: ['Sharpened Fins', 'MurlocWeaponUp'], armor: ['Thick Slime', 'MurlocArmorUp'],
    buildings: {
      hall: [['Murloc Village', 'Murloc Town', 'Murloc Kingdom'], OTHER + 'MurlocHut1\\MurlocHut1', 'GenericCreepBuilding', 2.3],
      barracks: ['Spawning Hut', OTHER + 'MurlocHut0\\MurlocHut0', 'GenericCreepBuilding', 1.8],
      forge: ['Fin Sharpener', OTHER + 'MurlocHut1\\MurlocHut1', 'GenericCreepBuilding', 1.1, [255, 160, 120]],
      altar: ['Tide Altar', NAGA + 'AltarOfDepths\\AltarOfDepths', 'AltarOfDepths', 0.9, [150, 255, 170]],
      farm: ['Fishing Hut', OTHER + 'MurlocHut0\\MurlocHut0', 'GenericCreepBuilding', 1],
      lodge: ['Slime Pool', OTHER + 'MurlocHut1\\MurlocHut1', 'GenericCreepBuilding', 1.7, [150, 255, 130]],
      elite: ['Mutation Den', OTHER + 'MurlocHut0\\MurlocHut0', 'GenericCreepBuilding', 1.9, [210, 140, 255]],
    },
    research: { barracks: ['Roen'], lodge: ['Rupc'], elite: [] },
    units: [
      { at: 'barracks', base: 'nmrl', name: 'Murloc Tiderunner', key: 'T', gold: 70, lumber: 0, food: 1, time: 9, hp: 260, armor: 0, plus: 7, sides: 3, speed: 290, tip: 'Cheap, fast melee fighter. Bring many.' },
      { at: 'barracks', base: 'nmbg', name: 'Blood-Gill Spitter', key: 'S', gold: 95, lumber: 10, food: 1, time: 11, hp: 220, armor: 0, plus: 10, sides: 4, abilities: '', tip: 'Cheap ranged fighter. Hits ground and air.' },
      { at: 'barracks', base: 'nmrr', name: 'Murloc Huntsman', key: 'H', gold: 110, lumber: 10, food: 1, time: 12, hp: 330, armor: 1, plus: 9, sides: 4, speed: 290, abilities: 'ACen', tip: 'Melee fighter that can ensnare, flyers included.' },
      { at: 'barracks', base: 'ntrh', name: 'Snapjaw Turtle', key: 'J', gold: 150, lumber: 50, food: 2, time: 22, hp: 320, armor: 2, plus: 34, sides: 8, attack: 'siege', range: 650, cooldown: 3.5, scale: 0.6, abilities: '', needs: 'TWN2', tip: 'Cheap siege. Strong against buildings.' },
      { at: 'lodge', base: 'nmrm', name: 'Murloc Nightcrawler', key: 'N', gold: 140, lumber: 20, food: 1, time: 14, hp: 350, armor: 1, plus: 12, sides: 4, speed: 290, abilities: 'ACvs,Ashm', tip: 'Poisoned melee attacks. Hides at night.' },
      { at: 'lodge', base: 'nmpg', name: 'Plaguebearer', key: 'P', gold: 130, lumber: 25, food: 1, time: 14, hp: 400, armor: 1, plus: 10, sides: 3, abilities: 'Aap3', tip: 'Melee fighter. Spreads disease once researched.' },
      { at: 'lodge', base: 'nmsn', name: "Mur'gul Snarecaster", model: CREEP + 'MurgulSlave\\MurgulSlave', icon: 'MurgalSlave', key: 'C', gold: 130, lumber: 25, food: 1, time: 16, hp: 280, armor: 0, plus: 10, sides: 4, attack: 'magic', abilities: 'ACsw,ACuf', tip: 'Caster. Slow and Unholy Frenzy.' },
      { at: 'elite', base: 'nmmu', name: 'Murloc Mutant', key: 'M', gold: 280, lumber: 70, food: 4, time: 32, hp: 1000, armor: 3, plus: 28, sides: 7, abilities: 'ACcr', tip: 'The one big murloc. Cripples enemies.' },
    ],
    heroes: [
      { id: 'O0MC', base: 'Otch', name: 'Murloc Chieftain', proper: 'King Mrgl', key: 'C', model: CREEP + 'MurgulTideWarrior\\MurgulTideWarrior', icon: 'MurgulTideWarrior', scale: 1.8,
        speed: 290, abilities: 'AHtb,AHtc,AOae,AOre', tip: 'Melee tank. Storm Bolt, Thunder Clap, Endurance Aura and Reincarnation.' },
      { id: 'O0MN', base: 'Obla', name: 'Night Stalker', proper: 'Glrrk the Unseen', key: 'N', model: CREEP + 'MurlocFlesheater\\MurlocFlesheater', icon: 'MurlocFlesheater', scale: 2.1,
        speed: 320, abilities: 'AOwk,AOmi,AEev,AUls', tip: 'Assassin. Wind Walk, Mirror Image, Evasion and Locust Swarm.' },
      { id: 'O0MS', base: 'Ofar', name: 'Tide Shaman', proper: 'Old Blrgl', key: 'S', model: CREEP + 'MurgulShadowCaster\\MurgulShadowCaster', icon: 'MurgulShadowCaster', scale: 1.5,
        missile: 'MurgulMagicMissile\\MurgulMagicMissile', speed: 300, abilities: 'AUfn,AOhx,AOsw,AOeq', tip: 'Caster. Frost Nova, Hex, Serpent Ward and Earthquake.' },
    ],
  },
  {
    name: 'Draenei', code: 'D', sound: 'Draenei',
    worker: { name: 'Draenei Laborer', model: UNITS + 'other\\Dranai\\Dranai', icon: 'Dranai', scale: 0.8 },
    shop: ['Crystal Vault', OTHER + 'MagicVault\\MagicVault', 'MagicVault', 0.85],
    farm: { name: 'Crystal Shrine', gold: 100, lumber: 30, health: 700 },
    weapons: ['Crystal Weapons', 'DraeneiWeaponUp'], armor: ['Crystal Plating', 'DraeneiArmorUp'],
    buildings: {
      hall: [['Draenei Haven', 'Draenei Refuge', 'Draenei Citadel'], OTHER + 'ArcaneObservatory\\ArcaneObservatory', 'ArcaneObservatory', 0.8],
      barracks: ['Draenei Barracks', OTHER + 'MageTower\\MageTower', 'MageTower', 0.9],
      forge: ['Crystal Forge', OTHER + 'PowerGenerator\\PowerGenerator', 'PowerGenerator', 1.2],
      altar: ['Altar of Light', OTHER + 'Waygate\\Waygate', 'Waygate', 0.75],
      farm: ['Crystal Shrine', 'buildings\\human\\ArcaneVault\\ArcaneVault', 'ArcaneVault', 0.6],
      lodge: ["Seer's Den", 'buildings\\human\\ArcaneSanctum\\ArcaneSanctum', 'ArcaneSanctum', 1, [170, 200, 255]],
      elite: ['Hall of Vindicators', 'buildings\\nightelf\\AltarOfElders\\AltarOfElders', 'AltarOfElders', 0.95, [210, 170, 255]],
    },
    research: { barracks: ['Robf'], lodge: [], elite: [] },
    units: [
      { at: 'barracks', base: 'ndrf', name: 'Draenei Guardian', key: 'G', gold: 165, lumber: 0, food: 2, time: 22, hp: 560, armor: 3, plus: 12, sides: 3, speed: 260, tip: 'Tough melee fighter.' },
      { at: 'barracks', base: 'ndrh', name: 'Draenei Harbinger', key: 'H', gold: 185, lumber: 20, food: 2, time: 24, hp: 380, armor: 1, plus: 16, sides: 5, speed: 260, abilities: '', tip: 'Ranged. Hits ground and air.' },
      { at: 'barracks', base: 'ncat', name: 'Draenei Demolisher', key: 'D', gold: 220, lumber: 50, food: 4, time: 40, hp: 450, armor: 2, plus: 71, sides: 18, attack: 'siege', speed: 220, abilities: 'Abof', extraUpgrades: 'Robf', needs: 'FORGE,TWN2', tip: 'Long range siege weapon.' },
      { at: 'lodge', base: 'ndrm', name: 'Draenei Disciple', tint: [255, 235, 150], key: 'C', gold: 145, lumber: 20, food: 2, time: 26, hp: 340, armor: 0, plus: 9, sides: 3, attack: 'magic', speed: 260, abilities: 'Anh1', tip: 'Healer.' },
      { at: 'lodge', base: 'ndrs', name: 'Draenei Seer', tint: [130, 170, 255], key: 'S', gold: 190, lumber: 40, food: 3, time: 30, hp: 450, armor: 1, plus: 14, sides: 5, attack: 'magic', speed: 260, abilities: 'Aslo,ACba', tip: 'Caster. Slow and Brilliance Aura.' },
      { at: 'lodge', base: 'ndrt', name: 'Draenei Stalker', tint: [150, 200, 160], key: 'T', gold: 230, lumber: 40, food: 3, time: 28, hp: 520, armor: 1, plus: 23, sides: 6, speed: 300, abilities: 'ACev,Ashm', tip: 'Quick melee fighter. Dodges attacks and hides at night.' },
      { at: 'elite', base: 'ndrn', name: 'Draenei Vindicator', model: UNITS + 'other\\Dranai\\Dranai', tint: [255, 215, 130], key: 'V', gold: 330, lumber: 90, food: 4, time: 42, hp: 1200, armor: 6, plus: 27, sides: 6, speed: 260, tip: 'Very heavily armored melee fighter.' },
      { at: 'elite', base: 'ndrd', name: 'Draenei Darkslayer', model: UNITS + 'other\\Dranai\\Dranai', tint: [150, 110, 190], key: 'K', gold: 360, lumber: 100, food: 5, time: 42, hp: 950, armor: 3, plus: 36, sides: 6, speed: 300, abilities: 'ACim', tip: 'Elite melee fighter. Burns enemies around it.' },
    ],
    heroes: [
      { id: 'O0DE', base: 'Obla', name: 'Elder Sage', proper: 'Sage Oronaar', key: 'E', model: UNITS + 'other\\DranaiAkama\\DranaiAkama', icon: 'DranaiAkama', scale: 1.5, sound: 'Akama',
        speed: 320, abilities: 'AOcl,AEbl,AEsh,AOvd', tip: 'Fast fighter. Chain Lightning, Blink, Shadow Strike and Big Bad Voodoo.' },
      { id: 'O0DX', base: 'Otch', name: 'Exarch', proper: 'Exarch Maladaar', key: 'X', model: UNITS + 'other\\DranaiWhite\\DranaiWhite', icon: 'Dranai', scale: 1.5,
        speed: 270, abilities: 'AHhb,AHds,AHbh,AHre', tip: 'Holy melee tank. Holy Light, Divine Shield, Bash and Resurrection.' },
      { id: 'O0DF', base: 'Ofar', name: 'Far Seer of Argus', proper: 'Seer Nobundis', key: 'F', model: UNITS + 'demon\\EredarWarlockPurple\\EredarWarlockPurple', icon: 'EredarWarlockPurple', scale: 1.35,
        missile: 'FarseerMissile\\FarseerMissile', speed: 300, abilities: 'AEer,AHbn,AEah,AEsf', tip: 'Caster. Entangling Roots, Banish, Thorns Aura and Starfall.' },
    ],
  },
  {
    name: 'Pandaren', code: 'P', sound: 'Furbolg',
    worker: { name: 'Red Panda Farmhand', model: CREEP + 'FurbolgPanda\\FurbolgPanda', icon: 'FurbolgPanda', scale: 0.7 },
    shop: ['Wandering Market', OTHER + 'Marketplace\\Marketplace', 'Marketplace', 0.85],
    farm: { name: 'Rice Granary', gold: 110, lumber: 25, health: 600 },
    weapons: ['Tempered Staves', 'PandarenWeaponUp'], armor: ['Padded Robes', 'PandarenArmorUp'],
    buildings: {
      hall: [['Brewhouse', 'Great Brewhouse', 'Grand Brewhouse'], OTHER + 'Tavern\\Tavern', 'Tavern', 1.15],
      barracks: ['Training Hall', OTHER + 'Mercenary\\Mercenary', 'MercenaryCamp', 0.75],
      forge: ['Cooperage', OTHER + 'Merchant\\Merchant', 'Merchant', 0.8, [255, 200, 150]],
      altar: ['Fountain of Ancestors', OTHER + 'FountainOfLife\\FountainOfHealth', 'FountainOfLife', 0.7, [170, 255, 200]],
      farm: ['Rice Granary', OTHER + 'GrainWarehouse\\GrainWarehouse', 'GenericHumanBuilding', 0.6],
      lodge: ['Mist Temple', OTHER + 'ArcaneObservatory\\ArcaneObservatory', 'ArcaneObservatory', 0.6, [170, 255, 210]],
      elite: ['Jade Roost', OTHER + 'DragonBuildingGreen\\DragonBuildingGreen', 'GreenDragonRoost', 1.2],
    },
    research: { barracks: [], lodge: [], elite: [] },
    units: [
      { at: 'barracks', base: 'nfrp', name: 'Bamboo Guard', key: 'G', gold: 165, lumber: 0, food: 2, time: 21, hp: 540, armor: 2, plus: 13, sides: 3, scale: 0.95, tip: 'Sturdy melee fighter.' },
      { at: 'barracks', base: 'npn2', name: 'Keg Tosser', key: 'K', gold: 195, lumber: 25, food: 2, time: 24, hp: 400, armor: 0, plus: 16, sides: 5, attack: 'pierce', range: 500, cooldown: 1.6, speed: 270,
        model: CREEP + 'FurbolgPanda\\FurbolgPanda', icon: 'FurbolgPanda', missile: 'BrewmasterMissile\\BrewmasterMissile', sound: 'Furbolg', scale: 0.8, tint: [255, 195, 130], defense: 'medium', abilities: '', tip: 'Throws kegs. Hits ground and air.' },
      { at: 'barracks', base: 'ebal', name: 'Firework Cart', key: 'F', gold: 225, lumber: 60, food: 3, time: 40, hp: 340, armor: 1, plus: 46, sides: 12, missile: 'RocketMissile\\RocketMissile', abilities: '', needs: 'FORGE,TWN2', tip: 'Very long range siege weapon. Strong against buildings.' },
      { at: 'lodge', base: 'npn2', name: 'Mistweaver', key: 'M', gold: 150, lumber: 25, food: 2, time: 26, hp: 360, armor: 0, plus: 9, sides: 3, attack: 'magic', speed: 270, model: CREEP + 'FurbolgShaman\\FurbolgShaman', icon: 'FurbolgShaman', sound: 'Furbolg', scale: 0.8, defense: 'none', abilities: 'Anh1', tip: 'Healer. Hits ground and air.' },
      { at: 'lodge', base: 'npn2', name: 'Brewmaster Adept', key: 'B', gold: 190, lumber: 40, food: 3, time: 30, hp: 450, armor: 1, plus: 13, sides: 4, attack: 'magic', speed: 270,
        model: CREEP + 'FurbolgPanda\\FurbolgPanda', icon: 'StrongDrink', missile: 'BrewmasterMissile\\BrewmasterMissile', sound: 'Furbolg', scale: 0.85, tint: [150, 255, 180], defense: 'none', abilities: 'ACbl,ACif', tip: 'Caster. Strong brews: Bloodlust and Inner Fire.' },
      { at: 'lodge', base: 'npn1', name: 'Ember Dancer', key: 'E', gold: 240, lumber: 45, food: 3, time: 30, hp: 620, armor: 1, plus: 21, sides: 6, model: CREEP + 'FurbolgElder\\FurbolgElder', icon: 'FurbolgElder', sound: 'Furbolg', scale: 0.9, abilities: 'Apig', tip: 'Melee fighter. Burns enemies around it.' },
      { at: 'elite', base: 'npn3', name: 'Stone Guardian', key: 'S', gold: 370, lumber: 100, food: 5, time: 45, hp: 1350, armor: 5, plus: 29, sides: 7, scale: 0.9, abilities: 'ANta,ACpv', tip: 'Heavy tank. Taunts enemies and pounds the ground.' },
      { at: 'elite', base: 'ngdk', name: 'Jade Dragon', key: 'J', gold: 430, lumber: 130, food: 5, time: 48, hp: 900, armor: 2, plus: 36, sides: 8, speed: 320, scale: 0.9, targets: 'ground,structure,debris,air,item,ward', tip: 'Heavy flyer. Hits ground and air.' },
    ],
    heroes: [
      { id: 'O0PB', base: 'Otch', name: 'Brewmaster', proper: 'Master Tao Goldpaw', key: 'B', model: CREEP + 'PandarenBrewmaster\\PandarenBrewmaster', icon: 'PandarenBrewmaster', scale: 1, sound: 'PandarenBrewmaster',
        speed: 290, abilities: 'ANbf,ANdh,ANdb,ANef', tip: 'Melee tank. Breath of Fire, Drunken Haze, Drunken Brawler and Storm, Earth, And Fire.' },
      { id: 'O0PE', base: 'Obla', name: 'Ember Monk', proper: 'Lian of the Embers', key: 'E', model: CREEP + 'FirePandarenBrewmaster\\FirePandarenBrewmaster', icon: 'FireBrewmaster', scale: 1.05, sound: 'FirePandarenBrewmaster',
        speed: 320, abilities: 'AHfs,AEbl,AOcr,AHpx', tip: 'Fast fighter. Flame Strike, Blink, Critical Strike and Phoenix.' },
      { id: 'O0PM', base: 'Ofar', name: 'Mist Sage', proper: 'Sage Mei Stillwater', key: 'M', model: CREEP + 'StormPandarenBrewmaster\\StormPandarenBrewmaster', icon: 'StormBrewmaster', scale: 1, sound: 'StormPandarenBrewmaster',
        missile: 'FarseerMissile\\FarseerMissile', speed: 300, abilities: 'AOhw,AHbn,AHab,ANto', tip: 'Support caster. Healing Wave, Banish, Brilliance Aura and Tornado.' },
    ],
  },
]

const buildingId = (r, part) => `o${r.code}${part}`
const unitId = (r, i) => `n${r.code}0${i + 1}`
const hallIds = (r) => [1, 2, 3].map((n) => buildingId(r, `h${n}`))
const workerId = (r) => `o${r.code}00`
const weaponsId = (r) => `R0${r.code}W`, armorId = (r) => `R0${r.code}A`
const PARTS = {
  barracks: ['obar', 'ba', 'B', 1, 0, ''], forge: ['ofor', 'fo', 'F', 2, 0, ''], altar: ['oalt', 'al', 'A', 3, 0, ''],
  lodge: ['osld', 'sl', 'S', 1, 1, 'TWN2'], elite: ['otto', 'to', 'T', 2, 1, 'TWN3,FORGE'],
}

function build({ str, int, real, unreal, label, button, hall, worker, farm, endless, HERO_TIERS, workerLook }) {
  const units = {}, upgrades = {}, farms = []
  const skin = ([, model, art, scale, tint = [255, 255, 255]]) => [
    str('umdl', model), str('uico', icon(art)), real('usca', scale), str('uani', ''), str('ushb', ''),
    int('uclr', tint[0]), int('uclg', tint[1]), int('uclb', tint[2]),
  ]
  for (const r of RACES) {
    const b = r.buildings, halls = hallIds(r), forge = buildingId(r, 'fo'), altar = buildingId(r, 'al')
    const needs = (text = '') => text.replace('FORGE', forge)
    ;['ogre', 'ostr', 'ofrt'].forEach((base, n) => {
      const [names, model, art, scale] = b.hall
      units[`${halls[n]}:${base}`] = [
        ...hall('Abdl,Argl', [], workerId(r)), ...label(n ? 'Upgrade to' : 'Build', names[n], n ? 'U' : 'G',
          ['Main building. Trains workers, and takes gold and lumber.', 'Unlocks tier 2.', `Unlocks tier 3. Needs the ${b.altar[0]}.`][n]),
        ...(n ? [] : button(0, 0)), ...skin([, model, art, scale * (1 + n * 0.06)]), str('upgr', ''),
        str('uupt', halls[n + 1] || ''), str('udep', halls.slice(n + 1).join(',')), str('ureq', n === 2 ? altar : ''),
      ]
    })
    for (const [part, [base, code, key, x, y, need]] of Object.entries(PARTS)) {
      const trained = r.units.map((u, i) => [u, unitId(r, i)]).filter(([u]) => u.at === part)
      const trains = part === 'altar' ? r.heroes.map((h) => h.id) : trained.map(([, id]) => id)
      const researches = part === 'forge' ? [weaponsId(r), armorId(r)] : r.research[part] || []
      const about = part === 'forge' ? 'Upgrades weapons and armor.' : part === 'altar' ? 'Summons and revives heroes.'
        : `Trains: ${trained.map(([u]) => u.name).join(', ')}.`
      units[`${buildingId(r, code)}:${base}`] = [
        ...label('Build', b[part][0], key, about), ...button(x, y), ...skin(b[part]), str('uabi', part === 'forge' ? 'Abds,Arlm' : 'Abds'), str('upgr', ''),
        str('ureq', needs(need)), str('utra', trains.join(',')), str('ures', researches.join(',')),
      ]
      trained.forEach(([u, id], x) => {
        units[`${id}:${u.base}`] = [
          ...label('Train', u.name, u.key, u.tip), ...button(x, 0), str('ureq', needs(u.needs)),
          int('ugol', u.gold), int('ulum', u.lumber), int('ufoo', u.food), int('ubld', u.time),
          int('uhpm', u.hp), unreal('udef', u.armor), unreal('udup', 2), ...(u.speed ? [int('umvs', u.speed)] : []),
          int('ua1b', u.plus), int('ua1d', 1), int('ua1s', u.sides), ...(u.attack ? [str('ua1t', u.attack)] : u.base === 'nnrg' ? [str('ua1t', 'normal')] : []),
          ...(u.range ? [int('ua1r', u.range), unreal('uacq', u.range)] : []), ...(u.cooldown ? [unreal('ua1c', u.cooldown)] : []),
          ...(u.scale ? [real('usca', u.scale)] : []), ...(u.abilities === undefined ? [str('uabi', '')] : [str('uabi', u.abilities)]),
          ...(u.model ? [str('umdl', u.model)] : []), ...(u.icon ? [str('uico', icon(u.icon))] : []), ...(u.sound ? [str('usnd', u.sound)] : []),
          ...(u.missile ? [str('ua1m', `Abilities\\Weapons\\${u.missile}.mdl`)] : []), ...(u.defense ? [str('udty', u.defense)] : []),
          ...(u.tint ? [int('uclr', u.tint[0]), int('uclg', u.tint[1]), int('uclb', u.tint[2])] : []),
          ...(u.targets ? [int('uaen', 1), str('ua1g', u.targets)] : []), // one attack for both ground and air
          str('upgr', [weaponsId(r), armorId(r), u.extraUpgrades].filter(Boolean).join(',')),
        ]
      })
    }
    // Level 1 is a copy of the Orc Burrow, without room for peons to shoot from.
    const farmBase = { base: buildingId(r, 'tb'), from: 'otrb', code: `o${r.code}`, ...r.farm,
      look: [...skin(b.farm), str('uabi', 'Abds'), str('upgr', ''), int('uaen', 0)] }
    farms.push(farmBase)
    units[`${farmBase.base}:otrb`] = [
      ...farm(farmBase, 1), ...label('Build', r.farm.name, 'O', 'Provides 10 food. Can be upgraded to 50.'), ...button(0, 1), str('ureq', ''),
      int('ugol', r.farm.gold), int('ulum', r.farm.lumber), int('uhpm', r.farm.health),
    ]
    units[`${workerId(r)}:opeo`] = [
      ...worker('Ahar,Arep', []), ...workerLook(r.code),
      str('ubui', [halls[0], ...['ba', 'fo', 'al', 'tb', 'sl', 'to', 'sh'].map((c) => buildingId(r, c))].join(',')),
    ]
    units[`${buildingId(r, 'sh')}:ovln`] = [
      ...label('Build', r.shop[0], 'V', 'Sells items to heroes.'), ...button(3, 1), ...skin(r.shop), str('uabi', 'Abds,Aall,Apit'), str('upgr', ''),
      str('ureq', ''), // items and upgrades are in SHOPS in objects.js
    ]
    r.heroes.forEach((h, x) => {
      units[`${h.id}:${h.base}`] = [
        ...label('Summon', h.name, h.key, h.tip), ...button(x, 0), str('umdl', h.model), str('uico', icon(h.icon)), real('usca', h.scale),
        str('upro', h.proper), int('upru', 1), ...HERO_TIERS, str('uhab', h.abilities), int('umvs', h.speed), str('usnd', h.sound || r.sound),
        ...(h.missile ? [str('ua1m', `Abilities\\Weapons\\${h.missile}.mdl`)] : []),
      ]
    })
    // One weapon research covers melee and ranged, so it costs more than an Orc one.
    upgrades[`${weaponsId(r)}:Rome`] = [...endless([r.weapons[0], 'W'], icon('OrcMeleeUpOne'), 1),
      int('gglb', 150), int('gglm', 75), int('glmb', 100), int('glmm', 125), int('gbpx', 0), int('gbpy', 0)]
    upgrades[`${armorId(r)}:Roar`] = [...endless([r.armor[0], 'A'], icon('HumanArmorUpOne'), 1), int('gbpx', 1), int('gbpy', 0)]
  }
  return { units, upgrades, farms }
}

module.exports = { RACES, build, hallIds, workerId }
