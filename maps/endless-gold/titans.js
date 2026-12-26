// Titans (Matt): one end-game hero per race, with chaos damage, at a tier 3 hall. They march with the army and nobody
// controls them, and every one a player buys costs more than the last (Chubes). Their spells are in kits.js.
// A unit has one price, so the altar sells a stand-in for every price, and the script shows only the next one.
// The stand-in is a normal unit that the script swaps for the titan, so titans take no hero place.
const TITAN_GOLD = 2500, TITAN_MORE = 1000, TITAN_PRICES = 20
const KINDS = { // attributes with growth per level, extra health
  strength: { base: 'Otch', ustr: 45, ustp: 6, uagi: 22, uagp: 2.5, uint: 28, uinp: 2.5, uhpm: 1500, range: 150 },
  agility: { base: 'Obla', ustr: 36, ustp: 4.5, uagi: 45, uagp: 4, uint: 25, uinp: 2.5, uhpm: 1500, range: 150 },
  intelligence: { base: 'Ofar', ustr: 34, ustp: 4.5, uagi: 22, uagp: 2, uint: 45, uinp: 6, uhpm: 1300, range: 600 },
}
// In the order of RACES in the script: a computer player finds its titan by the number of its race.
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
  { code: 'Q', altar: 'oQal', kind: 'strength', name: 'Great Boar', proper: 'Gorrhak the First', key: 'T', model: 'units\\critters\\Felboar\\Felboar', icon: 'FelBoar', scale: 4, sound: 'QuillBeast', speed: 340 },
  { code: 'S', altar: 'oSal', kind: 'agility', name: 'Nightmare Satyr', proper: 'Zhar the Thousandfold', key: 'T', model: 'Units\\Creeps\\satyrhellcaller\\satyrhellcaller', icon: 'Satyr', scale: 3, tint: [190, 130, 255], sound: 'Satyr', speed: 320 },
  { code: 'Y', altar: 'oYal', kind: 'intelligence', name: 'Sun Phoenix', proper: 'Belanor the First Dawn', key: 'T', model: 'units\\human\\phoenix\\phoenix', icon: 'MarkOfFire', scale: 1.7, sound: 'Phoenix', range: 1000,
    missile: 'PhoenixMissile\\Phoenix_Missile' },
  { code: 'Z', altar: 'oZal', kind: 'agility', name: 'King of Thieves', proper: 'Old Jack Gallows', key: 'T', model: 'Units\\Creeps\\BanditLord\\BanditLord', icon: 'BanditLord', scale: 2.3, sound: 'Bandit', speed: 320 },
]
const { SPELLS } = require('./race-spells') // scripted spells: aim 0 self, 1 enemy, 3 spot
const titanId = (t) => `O0T${t.code}`
const saleId = (t, n) => `n${t.code}${n.toString(36)}T`
const sales = (t) => Array.from({ length: TITAN_PRICES }, (_, n) => saleId(t, n))

// How the script casts each spell. Spells left out are passive or cast themselves. Same fields as SPELLS in script/.
const CASTS = {
  Aprg: ['purge', 'foe', 15], Acri: ['cripple', 'foe', 30], Amls: ['magicleash', 'foe', 30], ANfb: ['firebolt', 'foe', 8], ANab: ['acidbomb', 'foe', 12],
  Auhf: ['unholyfrenzy', 'friend', 45], ANsq: ['summonquillbeast', 'self', 25], ANsw: ['summonwareagle', 'self', 70], ANlm: ['slimemonster', 'self', 32],
  ANsg: ['summongrizzly', 'self', 40], ANdp: ['darkportal', 'spot', 100], ANcs: ['clusterrockets', 'spot', 6], ANsy: ['summonfactory', 'spot', 35],
}
const PASSIVE = ['ANde', 'Arpl', 'AIcb', 'AEpa', 'ANpa', 'ANba', 'Acrs', 'Aap3', 'Awar', 'Afbk', 'AIva', 'Apsh', 'AId1', 'AIrm', 'AHca']
function lua(kits, lists) {
  const casts = [], known = []
  for (const t of TITANS) {
    const ids = kits[titanId(t)].ids.split(',')
    known.push(`${titanId(t)} = { ${ids.map((id) => `"${id}"`).join(', ')} }`)
    lists[titanId(t)].forEach((spell, i) => {
      const own = spell.startsWith('script:') && SPELLS[spell.slice(7)]
      const cast = own ? [own.order, ['self', 'foe', 'friend', 'spot'][own.aim], Math.ceil(own.cool(1))] : spell.startsWith('army:') ? ['spiritwolf', 'self', 150] : CASTS[spell]
      if (!cast && !PASSIVE.includes(spell)) throw new Error('nobody casts ' + spell)
      if (cast) casts.push(`{ id = "${ids[i]}", order = "${cast[0]}", at = "${cast[1]}", wait = ${cast[2]} }`)
    })
  }
  return [`TITAN_KITS = { ${known.join(', ')} }`, `TITAN_SPELLS = { ${casts.join(', ')} }`,
    `TITAN_SALES = { ${TITANS.map((t) => `${titanId(t)} = { ${sales(t).map((id) => `"${id}"`).join(', ')} }`).join(', ')} }`].join('\n')
}

function build({ str, int, real, unreal, label, button, kits }) {
  const units = {}
  for (const t of TITANS) {
    const k = KINDS[t.kind], [r, g, b] = t.tint || [255, 255, 255]
    const kit = kits[titanId(t)]
    units[`${titanId(t)}:${k.base}`] = [
      str('unam', t.name), str('upro', t.proper), int('upru', 1),
      str('ureq', ''), int('urqc', 0), str('urq1', ''), str('urq2', ''),
      str('umdl', t.model), str('uico', `ReplaceableTextures\\CommandButtons\\BTN${t.icon}.blp`), real('usca', t.scale), real('ussc', 2), str('usnd', t.sound),
      int('uclr', r), int('uclg', g), int('uclb', b), int('umvs', t.speed || 300), int('ugol', TITAN_GOLD), int('ulum', 0), str('uhab', kit.ids),
      ...['ustr', 'uagi', 'uint', 'uhpm'].map((f) => int(f, k[f])), ...['ustp', 'uagp', 'uinp'].map((f) => unreal(f, k[f])),
      unreal('udef', 8), str('ua1t', 'chaos'), int('ua1b', 40), int('ua1r', t.range || k.range), ...(t.range ? [unreal('uacq', t.range)] : []),
      ...(t.missile ? [str('ua1m', `Abilities\\Weapons\\${t.missile}.mdl`)] : []),
    ].filter((m, i, all) => all.findLastIndex((o) => o.id === m.id) === i)
    sales(t).forEach((id, n) => {
      units[`${id}:hfoo`] = [
        ...label('Summon', `${t.name} (Titan)`, t.key, `Marches with your army and fights on its own. Chaos damage. It starts at the level of the round and gains two levels every round. ${kit.tip} At level 100 you can summon a second one. Each costs more than the last. When one dies, wait 2 minutes for the next.`), ...button(0, 1),
        str('unam', t.name), str('uico', `ReplaceableTextures\\CommandButtons\\BTN${t.icon}.blp`), str('ureq', 'TWN3'), int('ugol', TITAN_GOLD + TITAN_MORE * n), int('ulum', 0), int('ufoo', 0), // no food (Chubes)
      ]
    })
  }
  return { units }
}
module.exports = { CASTS, TITANS, titanId, sales, lua, build }
