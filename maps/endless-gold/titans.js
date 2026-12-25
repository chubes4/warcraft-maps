// Titans (Matt): one end-game hero per race. They cost 2500 gold, need a tier 3 hall and any normal hero, deal
// chaos damage, and the script doubles the experience they earn. Each player can have one, on top of three heroes.
// Their spells are in kits.js.
const TITAN_GOLD = 2500
const KINDS = { // attributes with growth per level, extra health
  strength: { base: 'Otch', ustr: 45, ustp: 6, uagi: 22, uagp: 2.5, uint: 28, uinp: 2.5, uhpm: 1500, range: 150 },
  agility: { base: 'Obla', ustr: 36, ustp: 4.5, uagi: 45, uagp: 4, uint: 25, uinp: 2.5, uhpm: 1500, range: 150 },
  intelligence: { base: 'Ofar', ustr: 34, ustp: 4.5, uagi: 22, uagp: 2, uint: 45, uinp: 6, uhpm: 1300, range: 600 },
}
const TITANS = [
  { code: 'H', altar: 'halt', kind: 'strength', name: 'Lightbringer', proper: 'Uther', key: 'T', model: 'units\\human\\Uther\\Uther', icon: 'HeroPaladin', scale: 1.8, sound: 'Uther' },
  { code: 'O', altar: 'oalt', kind: 'strength', name: 'Warsong Titan', proper: 'Grom Hellscream', key: 'T', model: 'units\\orc\\Hellscream\\Hellscream', icon: 'HellScream', scale: 1.7, sound: 'Grom' },
  { code: 'E', altar: 'eate', kind: 'intelligence', name: 'Archdruid', proper: 'Malfurion', key: 'T', model: 'units\\nightelf\\MalFurion\\MalFurion', icon: 'Furion', scale: 1.7, sound: 'MalFurion',
    missile: 'FarseerMissile\\FarseerMissile' },
  { code: 'U', altar: 'uaod', kind: 'intelligence', name: 'Defiler', proper: 'Archimonde', key: 'T', model: 'units\\demon\\Warlock\\Warlock', icon: 'Archimonde', scale: 1.9, sound: 'Warlock',
    missile: 'NecromancerMissile\\NecromancerMissile' },
  { code: 'B', altar: 'oBal', kind: 'strength', name: 'Pit Titan', proper: 'Mannoroth', key: 'T', model: 'units\\demon\\Mannoroth\\Mannoroth', icon: 'Mannoroth', scale: 1.4, sound: 'Pitlord' },
  { code: 'N', altar: 'oNal', kind: 'agility', name: 'Betrayer', proper: 'Illidan', key: 'T', model: 'units\\nightelf\\EvilIllidan\\IllidanEvil', icon: 'EvilIllidan', scale: 1.4, sound: 'EvilIllidan' },
  { code: 'M', altar: 'oMal', kind: 'strength', name: 'Deep Titan', proper: 'Old Clacker', key: 'T', model: 'Units\\Creeps\\Lobstrokkgreen\\Lobstrokkgreen', icon: 'LobstrokkBlue', scale: 1.3, sound: 'Lobstrokk' },
  { code: 'D', altar: 'oDal', kind: 'strength', name: 'Crystal Colossus', proper: 'Heart of Argus', key: 'T', model: 'units\\creeps\\GolemStatue\\GolemStatue', icon: 'ArmorGolem', scale: 1.6, sound: 'RockGolem', tint: [190, 150, 255] },
  { code: 'P', altar: 'oPal', kind: 'strength', name: 'Great White Bear', proper: 'Shan Bu', key: 'T', model: 'units\\creeps\\PolarBear\\PolarBear', icon: 'FrostBear', scale: 2, sound: 'GrizzlyBear' },
]
const titanId = (t) => `O0T${t.code}`

function build({ str, int, real, unreal, label, button, kits }) {
  const units = {}
  for (const t of TITANS) {
    const k = KINDS[t.kind], [r, g, b] = t.tint || [255, 255, 255]
    const kit = kits[titanId(t)]
    units[`${titanId(t)}:${k.base}`] = [
      ...label('Summon', `${t.name} (Titan)`, t.key, `End-game hero. Chaos damage, and levels twice as fast. ${kit.tip} Needs a tier 3 town hall and another hero.`), ...button(0, 1),
      str('unam', t.name), str('upro', t.proper), int('upru', 1),
      str('ureq', 'TWN3,HERO'), int('urqc', 0), str('urq1', ''), str('urq2', ''),
      str('umdl', t.model), str('uico', `ReplaceableTextures\\CommandButtons\\BTN${t.icon}.blp`), real('usca', t.scale), real('ussc', 2), str('usnd', t.sound),
      int('uclr', r), int('uclg', g), int('uclb', b), int('umvs', 300), int('ugol', TITAN_GOLD), int('ulum', 0), str('uhab', kit.ids),
      ...['ustr', 'uagi', 'uint', 'uhpm'].map((f) => int(f, k[f])), ...['ustp', 'uagp', 'uinp'].map((f) => unreal(f, k[f])),
      unreal('udef', 8), str('ua1t', 'chaos'), int('ua1b', 40), int('ua1r', k.range),
      ...(t.missile ? [str('ua1m', `Abilities\\Weapons\\${t.missile}.mdl`)] : []),
    ].filter((m, i, all) => all.findLastIndex((o) => o.id === m.id) === i)
  }
  return { units }
}
module.exports = { TITANS, titanId, build }
