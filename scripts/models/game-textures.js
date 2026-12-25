// Pieces of the game's own painted textures, for models that should look like the game's (Matt). A model only names the file:
// the picture itself comes from everyone's copy of the game, so nothing of it is in the map.
// rect: the piece, as [left, top, right, bottom] from 0 to 1. tile: how many units it covers. grain: which way wood runs in it.
// over: true if its holes show the player's color.
const B = 'Buildings\\', O = B + 'Orc\\', T = 'Textures\\'
const piece = (texture, rect, tile = 64, more = {}) => ({ texture: texture + '.blp', rect, tile, ...more })
const V = { grain: 'v' }, U = { grain: 'u' }
module.exports = {
  bark: piece('ReplaceableTextures\\AshenvaleTree\\AshenTree', [0.52, 0.02, 0.66, 0.48], 60, V),
  cliff: piece(T + 'BarrensDoodads2', [0.64, 0.02, 0.97, 0.19], 90),
  rock: piece(O + 'GreatHall\\GreatHall', [0.68, 0.02, 0.98, 0.47], 100),
  masonry: piece(O + 'WarMill\\Forge', [0.02, 0.45, 0.48, 0.71], 100),
  cobble: piece(T + 'Doodads0', [0.51, 0.51, 0.74, 0.74], 80),
  pale: piece(T + 'Doodads0', [0.53, 0.79, 0.72, 0.96], 80),
  boulder: piece(O + 'TaurenTotem\\TaurenTotem', [0.52, 0.53, 0.97, 0.97], 90),
  bone: piece(O + 'VoodooLounge\\VoodooLounge', [0.845, 0.11, 0.94, 0.27], 60, V),
  hide: piece(O + 'Beastiary\\Beastiary', [0.03, 0.6, 0.38, 0.76], 90),
  leather: piece(O + 'Beastiary\\Beastiary', [0.52, 0.52, 0.85, 0.76], 80),
  planks: piece(T + 'OrcBarraks', [0.22, 0.02, 0.44, 0.22], 64, V),
  beam: piece(T + 'OrcBarraks', [0.01, 0.67, 0.48, 0.8], 90, U),
  log: piece(O + 'WarMill\\LumberHut', [0.54, 0.02, 0.69, 0.32], 60, V),
  bamboo: piece(O + 'Beastiary\\Beastiary', [0.9, 0.02, 0.98, 0.6], 60, V),
  thatch: piece(B + 'Human\\Farm\\House', [0.52, 0.51, 0.98, 0.65], 80, V),
  reed: piece(T + 'Goblinmerchant', [0.06, 0.55, 0.48, 0.9], 90, V),
  driftwood: piece(T + 'Goblinmerchant1', [0.53, 0.17, 0.74, 0.32], 64, U),
  steel: piece(T + 'Bunker', [0.25, 0.49, 0.34, 0.69], 50),
  iron: piece(O + 'Beastiary\\Beastiary', [0.01, 0.8, 0.11, 0.97], 50),
  gold: piece(T + 'BarrensDoodads', [0.04, 0.02, 0.18, 0.11], 60),
  cloth: piece(O + 'VoodooLounge\\VoodooLounge', [0.55, 0.75, 0.97, 0.97], 60, { over: true, twoSided: true }),
  shingles: piece(O + 'Beastiary\\Beastiary', [0.09, 0.09, 0.2, 0.27], 60, { over: true }),
  shell: piece(B + 'Naga\\CoralBed\\CoralBed', [0.87, 0.28, 0.98, 0.8], 90),
  redshell: piece(B + 'Naga\\SpawningGrounds\\SpawningGrounds', [0.02, 0.53, 0.23, 0.96], 70),
  scales: piece(B + 'Naga\\SpawningGrounds\\SpawningGrounds', [0.27, 0.53, 0.48, 0.96], 70),
  tide: piece(B + 'Naga\\SpawningGrounds\\SpawningGrounds', [0.52, 0.53, 0.98, 0.72], 90),
  serpent: piece(B + 'Naga\\TempleofTides\\TempleOfTheTides', [0.77, 0.52, 0.98, 0.95], 80),
  eel: piece(B + 'Naga\\TempleofTides\\TempleOfTheTides', [0.52, 0.52, 0.73, 0.95], 80),
  panel: piece(B + 'Naga\\TempleofTides\\TempleOfTheTides', [0.51, 0.02, 0.98, 0.23], 90),
  marble: piece(B + 'Naga\\AltarOfDepths\\AltarOfDepths', [0.23, 0.86, 0.82, 0.97], 110),
  orb: piece(B + 'Naga\\AltarOfDepths\\AltarOfDepths', [0.8, 0.05, 0.94, 0.19], 60),
  slime: piece(T + 'CreepyNecropolis', [0.49, 0.02, 0.58, 0.32], 60),
  moss: piece(T + 'rootbase', [0.24, 0.03, 0.42, 0.5], 80),
  crag: piece(T + 'DraneiHut', [0.67, 0.02, 0.98, 0.44], 90),
  post: piece(T + 'DraneiHut', [0.02, 0.67, 0.16, 0.95], 60, V),
  gem: piece(B + 'Other\\PowerGenerator\\PowerGenerator', [0.48, 0.47, 0.69, 0.63], 60),
  bronze: piece(B + 'Other\\PowerGenerator\\PowerGenerator', [0.23, 0.03, 0.34, 0.48], 60, V),
  redwood: piece(O + 'SpiritLodge\\SpiritLodge', [0.33, 0.52, 0.43, 0.97], 60, V),
  plaster: piece(O + 'WarMill\\Forge', [0.63, 0.27, 0.84, 0.47], 80),
  jade: piece(T + 'ElvenFarm', [0.52, 0.33, 0.97, 0.46], 80, V),
}
