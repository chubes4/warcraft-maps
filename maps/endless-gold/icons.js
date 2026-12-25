// No icon stands for two things within a race (Chubes). These get another of the game's own icons, one that nothing else
// here uses. Keys are ids, or the names of our own spells. scripts/shared-icons.js finds what is shared, and the check runs it.
const BY_ID = {
  // Every race.
  A0LK: 'BTNMoonKey', // lock or unlock a gate
  A0DW: 'BTNHumanBuild', // the menu of defenses
  O0RH: 'BTNCrystalBall', // Random Hero
  R0US: 'BTNRiderlessHorse', // Unit Agility
  R0TH: 'BTNTinyCastle', R0TA: 'BTNSupportBeam', R0TR: 'BTNTelescope', // Building Health and Armor, Tower Range
  R00G: 'BTNChestOfGold', R00R: 'BTNHammer', // Gold Gathering, Repair
  // The upgrades only one race has.
  R1H1: 'BTNSpellBreakerMagicDefend', R1O2: 'BTNChemicalRage', R1N1: 'BTNSeaGiantWarStomp', R1M2: 'BTNNightElfFishingVillage', R1P2: 'BTNSnazzyPotion',
  // Pairs that the game itself gives one icon.
  Robk: 'BTNForestTroll', Acpf: 'BTNGhost', Aco3: 'BTNHighElvenArcher',
  // The shops in the middle.
  n0LS: 'BTNShimmerWeed', n0RC: 'BTNPotionOfRestoration', n0SL: 'BTNTavern', n0LI: 'BTNMedalionOfCourage', I0L3: 'BTNCirclet',
}
const BY_NAME = {
  'Silver Hand': 'BTNHumanCaptureFlag', 'Wyvern Raid': 'BTNSpiritWyvern', 'Crippling Spears': 'BTNForestTrollTrapper',
  'Waking Mountains': 'BTNHornOfCenarius', 'Poison Arrows': 'BTNTheBlackArrow', 'Entangling Sap': 'BTNNatureTouchGrow',
  'Frozen Sky': 'BTNIceShard', 'Numbing Cold': 'BTNFrostBolt',
  'Fel Shackles': 'BTNShadowPact', Net: 'BTNCage', 'Envenomed Blade': 'PASBTNPoisonSting',
  'Shell Guard': 'BTNCreatureCarapace', 'Wake the Hydra': 'BTNHydraWarStomp', 'Forked Lightning': 'BTNGolemStormBolt', 'Watery Minion': 'BTNWellSpring',
  'Ancient Shell': 'BTNHermitCrab', 'Big Claws': 'BTNSpinyCrab', 'Fish Rot': 'BTNVialFull', 'Thick Slime': 'BTNHeartOfSearinox', 'Crippling Venom': 'PASBTNPoisonSting', Mudslow: 'BTNStone',
  'Crystal Guard': 'BTNGem', 'Crystal Core': 'BTNEnchantedGemstone', 'Mending Light': 'BTNPotionOfDivinity',
  'Strong Drink': 'BTNBarrel',
  'Here Comes Sunshine': 'BTNSunKey', 'The Spirit of Radio': 'BTNCommand', Zoomies: 'BTNCritterRabbit', Hairball: 'BTNRacoon', 'Easy Answers': 'BTNBookOfSummoning',
  'Shaken, Not Stirred': 'BTNVialFull', 'Way to Go Home': 'BTNInfernalStone', 'For Your Eyes Only': 'BTNFlare',
  'The Music Never Stopped': 'BTNAlleriaFlute',
}
function apply({ units, abilities, upgrades, items, str }) {
  const path = (icon) => `ReplaceableTextures\\${icon.startsWith('PAS') ? 'PassiveButtons' : 'CommandButtons'}\\${icon}.blp`
  const FIELDS = [[units, ['uico']], [abilities, ['aart', 'arar']], [upgrades, ['gar1']], [items, ['iico']]]
  const swap = (mods, fields, icon) => [...mods.filter((m) => !fields.includes(m.id)), ...fields.flatMap((f) => {
    const levels = f === 'gar1' ? [...new Set(mods.filter((m) => m.id === 'gar1').map((m) => m.level))] : []
    return levels.length ? levels.map((n) => str(f, path(icon), n)) : [f === 'gar1' ? str(f, path(icon), 1) : str(f, path(icon))]
  })]
  for (const [id, icon] of Object.entries(BY_ID)) {
    const [table, fields] = FIELDS.find(([t]) => id in t.original || Object.keys(t.custom).some((k) => k.startsWith(id + ':'))) || FIELDS[id[0] === 'A' ? 1 : 2]
    const key = Object.keys(table.custom).find((k) => k.startsWith(id + ':'))
    if (key) table.custom[key] = swap(table.custom[key], fields, icon)
    else if (/^[AR][0-9]/.test(id)) throw new Error('an icon for ' + id + ', which is not in the map')
    else table.original[id] = swap(table.original[id] || [], fields, icon)
  }
  for (const [name, icon] of Object.entries(BY_NAME)) {
    const keys = Object.keys(abilities.custom).filter((k) => abilities.custom[k].some((m) => m.id === 'anam' && String(m.value).replace(/ \d+$/, '') === name))
    if (!keys.length) throw new Error('an icon for ' + name + ', which is not in the map')
    for (const k of keys) abilities.custom[k] = swap(abilities.custom[k], ['aart', 'arar'], icon)
  }
}
module.exports = { apply }
