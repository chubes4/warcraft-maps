// Titans (Matt): one end-game hero per race. They cost 2500 gold, need a tier 3 hall and any normal hero, deal
// chaos damage, and the script doubles the experience they earn. Each player can have one, on top of three heroes.
// Every spell is a copy with its own button, because spells from different heroes would cover each other.
const TITAN_GOLD = 2500
const KINDS = { // attributes with growth per level, extra health
  strength: { base: 'Otch', ustr: 45, ustp: 6, uagi: 22, uagp: 2.5, uint: 28, uinp: 2.5, uhpm: 1500, range: 150 },
  agility: { base: 'Obla', ustr: 36, ustp: 4.5, uagi: 45, uagp: 4, uint: 25, uinp: 2.5, uhpm: 1500, range: 150 },
  intelligence: { base: 'Ofar', ustr: 34, ustp: 4.5, uagi: 22, uagp: 2, uint: 45, uinp: 6, uhpm: 1300, range: 600 },
}
const TITANS = [
  { code: 'H', altar: 'halt', kind: 'strength', name: 'Lightbringer', proper: 'Uther', key: 'T', model: 'units\\human\\Uther\\Uther', icon: 'HeroPaladin', scale: 1.8, sound: 'Uther',
    spells: ['AHhb', 'AHtc', 'AHad', 'AHav'], tip: 'Holy Light, Thunder Clap, Devotion Aura and Avatar.' },
  { code: 'O', altar: 'oalt', kind: 'strength', name: 'Warsong Titan', proper: 'Grom Hellscream', key: 'T', model: 'units\\orc\\Hellscream\\Hellscream', icon: 'HellScream', scale: 1.7, sound: 'Grom',
    spells: ['ANca', 'AOcr', 'AOae', 'AOww'], tip: 'Cleave, Critical Strike, Endurance Aura and Bladestorm.' },
  { code: 'E', altar: 'eate', kind: 'intelligence', name: 'Archdruid', proper: 'Malfurion', key: 'T', model: 'units\\nightelf\\MalFurion\\MalFurion', icon: 'Furion', scale: 1.7, sound: 'MalFurion',
    missile: 'FarseerMissile\\FarseerMissile', spells: ['AEer', 'AOcl', 'AEar', 'AEsf'], tip: 'Entangling Roots, Chain Lightning, Trueshot Aura and Starfall.' },
  { code: 'U', altar: 'uaod', kind: 'intelligence', name: 'Defiler', proper: 'Archimonde', key: 'T', model: 'units\\demon\\Warlock\\Warlock', icon: 'Archimonde', scale: 1.9, sound: 'Warlock',
    missile: 'NecromancerMissile\\NecromancerMissile', spells: ['AUcs', 'AUdc', 'AUau', 'AUdd'], tip: 'Carrion Swarm, Death Coil, Unholy Aura and Death and Decay.' },
  { code: 'B', altar: 'oBal', kind: 'strength', name: 'Pit Titan', proper: 'Mannoroth', key: 'T', model: 'units\\demon\\Mannoroth\\Mannoroth', icon: 'Mannoroth', scale: 1.4, sound: 'Pitlord',
    spells: ['ANca', 'ANht', 'AUav', 'AUin'], tip: 'Cleave, Howl of Terror, Vampiric Aura and Inferno.' },
  { code: 'N', altar: 'oNal', kind: 'agility', name: 'Betrayer', proper: 'Illidan', key: 'T', model: 'units\\nightelf\\EvilIllidan\\IllidanEvil', icon: 'EvilIllidan', scale: 1.4, sound: 'EvilIllidan',
    spells: ['AEim', 'AEev', 'AUav', 'AEsv'], tip: 'Immolation, Evasion, Vampiric Aura and Vengeance.' },
  { code: 'M', altar: 'oMal', kind: 'strength', name: 'Deep Titan', proper: 'Old Clacker', key: 'T', model: 'Units\\Creeps\\Lobstrokkgreen\\Lobstrokkgreen', icon: 'LobstrokkBlue', scale: 1.3, sound: 'Lobstrokk',
    spells: ['AUim', 'AUts', 'AOae', 'AOeq'], tip: 'Impale, Spiked Carapace, Endurance Aura and Earthquake.' },
  { code: 'D', altar: 'oDal', kind: 'strength', name: 'Crystal Colossus', proper: 'Heart of Argus', key: 'T', model: 'units\\creeps\\GolemStatue\\GolemStatue', icon: 'ArmorGolem', scale: 1.6, sound: 'RockGolem', tint: [190, 150, 255],
    spells: ['AOsh', 'AHbh', 'AHab', 'AOre'], tip: 'Shockwave, Bash, Brilliance Aura and Reincarnation.' },
  { code: 'P', altar: 'oPal', kind: 'strength', name: 'Great White Bear', proper: 'Shan Bu', key: 'T', model: 'units\\creeps\\PolarBear\\PolarBear', icon: 'FrostBear', scale: 2, sound: 'GrizzlyBear',
    spells: ['AOws', 'AHtb', 'AHad', 'AEtq'], tip: 'War Stomp, Storm Bolt, Devotion Aura and Tranquility.' },
]
const titanId = (t) => `O0T${t.code}`

// Hotkeys Q, W, E and R, because the game's own keys clash within these sets. Later levels do not show a key.
const keys = (spell, key, str) => {
  const texts = spell.filter((m) => m.id === 'atp1'), name = texts[0].value.split(' - ')[0]
  return [str('ahky', key), str('arhk', key), str('aret', `Learn ${name} [|cffffcc00${key}|r] - [|cffffcc00Level %d|r]`),
    ...Array.from({ length: texts[0].level - 1 }, (_, i) => str('atp1', `${name} [|cffffcc00${key}|r] - [|cffffcc00Level ${i + 1}|r]`, i + 1))]
}

function build({ str, int, real, unreal, label, button, spells }) {
  const units = {}, abilities = {}
  for (const t of TITANS) {
    const k = KINDS[t.kind], [r, g, b] = t.tint || [255, 255, 255]
    const own = t.spells.map((base, x) => {
      const id = `A2${t.code}${x + 1}`
      abilities[`${id}:${base}`] = [...spells[base], int('abpx', x), int('abpy', 2), int('arpx', x), int('arpy', 0), ...keys(spells[base], 'QWER'[x], str)]
      return id
    })
    units[`${titanId(t)}:${k.base}`] = [
      ...label('Summon', `${t.name} (Titan)`, t.key, `End-game hero. Chaos damage, and levels twice as fast. ${t.tip} Needs a tier 3 town hall and another hero.`), ...button(0, 1),
      str('unam', t.name), str('upro', t.proper), int('upru', 1),
      str('ureq', 'TWN3,HERO'), int('urqc', 0), str('urq1', ''), str('urq2', ''),
      str('umdl', t.model), str('uico', `ReplaceableTextures\\CommandButtons\\BTN${t.icon}.blp`), real('usca', t.scale), real('ussc', 2), str('usnd', t.sound),
      int('uclr', r), int('uclg', g), int('uclb', b), int('umvs', 300), int('ugol', TITAN_GOLD), int('ulum', 0), str('uhab', own.join(',')),
      ...['ustr', 'uagi', 'uint', 'uhpm'].map((f) => int(f, k[f])), ...['ustp', 'uagp', 'uinp'].map((f) => unreal(f, k[f])),
      unreal('udef', 8), str('ua1t', 'chaos'), int('ua1b', 40), int('ua1r', k.range),
      ...(t.missile ? [str('ua1m', `Abilities\\Weapons\\${t.missile}.mdl`)] : []),
    ].filter((m, i, all) => all.findLastIndex((o) => o.id === m.id) === i)
  }
  return { units, abilities }
}
module.exports = { TITANS, titanId, build }
