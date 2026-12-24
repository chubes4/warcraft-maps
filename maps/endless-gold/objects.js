// Object data: equal workers for every race, and shared gathering upgrades.
const int = (id, value, level = 0) => ({ id, type: 'int', level, column: 0, value })
const str = (id, value, level = 0) => ({ id, type: 'string', level, column: 0, value })
const unreal = (id, value, level = 0) => ({ id, type: 'unreal', level, column: 0, value })
const real = (id, value) => ({ id, type: 'real', level: 0, column: 0, value })

const LUMBER = 'Rhlh' // the Human lumber upgrade, opened to every race
const GOLD = 'R00G'

// Same cost, build time, speed and health. Ahar is the Peasant's harvest: 10 gold or 10 lumber a trip.
const worker = (abilities, upgrades) => [
  int('ugol', 90), int('ulum', 0), int('ubld', 15), int('ufoo', 1), int('umvs', 220), int('uhpm', 240),
  str('uabi', abilities), str('upgr', [...upgrades, LUMBER, GOLD].join(',')),
]
const hall = (abilities, researches) => [
  ...(abilities ? [str('uabi', abilities)] : []),
  str('ures', [...researches, GOLD].join(',')),
]
const same = (ids, mods) => Object.fromEntries(ids.map((id) => [id, mods]))

const units = {
  original: {
    hpea: worker('Ahar,Amil,Ahrp', []),
    opeo: worker('Ahar,Arep,Asal', ['Ropg']),
    uaco: [...worker('Ahar,Arst,Alam,Auns', []), str('ubui', 'unpl,uzig,usep,ugrv,uaod,utod,uslh,ubon,usap')],
    ewsp: worker('Ahar,Adtn,Aren,Ault', ['Reuv']),
    ugho: [str('uabi', 'Acan')], // only workers gather
    ...same(['htow', 'hkee', 'hcas'], hall(null, [])),
    ...same(['ogre', 'ostr', 'ofrt'], hall(null, ['Ropg'])),
    // Argl accepts carried gold and lumber. These halls normally take lumber only.
    ...same(['unpl', 'unp1', 'unp2'], hall('Abgl,Argl', [])),
    ...same(['etol', 'etoa', 'etoe'], hall('Aeat,Aro1,Abdl,Atol,Argl', ['Renb'])),
    ofor: [str('ures', `Rome,Roar,Rora,Rosp,${LUMBER}`)],
    ugrv: [str('ures', `Rume,Ruar,Rura,Rucr,${LUMBER}`)],
    edob: [str('ures', `Resm,Rema,Resw,Rerh,Reuv,${LUMBER}`), str('uabi', 'Abds,Arlm')],
  },
  custom: {
    'n00K:nbal': [
      str('unam', 'Enemy King'), int('uhpm', 6000), unreal('udef', 8), int('ua1b', 70),
      real('usca', 1.6), str('uabi', 'ACce'),
    ],
  },
}

const lumberTip = 'Workers carry 5 more lumber per trip.'
const goldTip = 'Workers carry 3 more gold per trip.'
const upgrades = {
  original: {
    [LUMBER]: [
      str('greq', '', 1), str('greq', '', 2), // normally needs a Keep, then a Castle
      str('gub1', lumberTip, 1), str('gub1', lumberTip, 2),
      int('gbpx', 2), int('gbpy', 2),
    ],
  },
  custom: {
    [`${GOLD}:Rhlh`]: [
      int('glvl', 3), int('gglb', 200), int('gglm', 150), int('glmb', 100), int('glmm', 100),
      int('gtib', 45), int('gtim', 15),
      str('gef1', 'rmin'), unreal('gba1', 3), unreal('gmo1', 3),
      int('gbpx', 1), int('gbpy', 0),
      ...[1, 2, 3].flatMap((n) => [
        str('gnam', `Gold Gathering ${n}`, n), str('gtp1', `Research |cffffcc00G|rold Gathering ${n}`, n),
        str('gub1', goldTip, n), str('ghk1', 'G', n), str('greq', '', n),
        str('gar1', 'ReplaceableTextures\\CommandButtons\\BTNPillage.blp', n),
      ]),
    ],
  },
}

module.exports = { units, upgrades }
