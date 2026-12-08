// How a niche urn's catalogue name splits into a family and a variant.
//
// The price list writes the same idea four ways — "ARIA - Birds - Single",
// "BRIGHT STRIPE BLUE", "SATORI PINK PEARL - Single", "SIMPLICITY - Single -
// emblem LEFT" — so this is the one piece of the catalogue worth pinning down.
// Run: node tools/cemetery/niche_urn_name_test.mjs

import { familyOf, variantOf } from '../../src/lib/nicheUrnName.js'

const CASES = [
  // name                                            family                  variant
  ['ARIA - Birds - Single',                          'ARIA',                 'Birds'],
  ['ARIA - Tree of Life - Single',                   'ARIA',                 'Tree of Life'],
  ['ESSENCE - Opal',                                 'ESSENCE',              'Opal'],
  ['ANTIQUE WHITE',                                  'ANTIQUE WHITE',        ''],
  ['BRIGHT STRIPE PURPLE',                           'BRIGHT STRIPE',        'PURPLE'],
  ['DOVE VASE - Single',                             'DOVE VASE',            ''],
  ['FIDELITY COUPLE - Left & Right',                 'FIDELITY COUPLE',      'Left & Right'],
  ['JADE LARGE GREEN (COMPOSITE)',                   'JADE LARGE GREEN (COMPOSITE)', ''],
  ['MOTHER OF PEARL - Single',                       'MOTHER OF PEARL',      ''],
  ['PERSONALIZED - Single - emblem # & position',    'PERSONALIZED',         'emblem # & position'],
  ['PEWTER HEART - Companion - left and right',      'PEWTER HEART',         'Companion · left and right'],
  ['SATORI OCEAN PEARL - Single',                    'SATORI',               'OCEAN PEARL'],
  ['SIMPLICITY - Single - emblem LEFT',              'SIMPLICITY',           'emblem LEFT'],
  ['SIMPLICITY - Single - emblem RIGHT',             'SIMPLICITY',           'emblem RIGHT'],
  ['THE FLIGHT OF DOVES - Left and Right',           'THE FLIGHT OF DOVES',  'Left and Right'],
  ['THE FLIGHT OF DOVES - Right',                    'THE FLIGHT OF DOVES',  'Right'],
  ['THE UNISON BIG/SMALL HEART - Double',            'THE UNISON',           'BIG/SMALL HEART'],
  ['THE UNISON SMALL HEART - Single',                'THE UNISON',           'SMALL HEART'],
  ['THE VINE - Double',                              'THE VINE',             ''],
  ['VERSATILE SINGLE URN CHARCOAL',                  'VERSATILE SINGLE URN', 'CHARCOAL'],
  ['IVY BOOK - ENGRAVING - ATNEED ONLY',             'IVY BOOK',             'ENGRAVING · ATNEED ONLY'],
]

let failures = 0
for (const [name, wantFamily, wantVariant] of CASES) {
  const gotFamily  = familyOf(name)
  const gotVariant = variantOf(name, gotFamily)
  if (gotFamily !== wantFamily || gotVariant !== wantVariant) {
    failures++
    console.log(`  FAIL  ${name}`)
    console.log(`        family  want ${JSON.stringify(wantFamily)}  got ${JSON.stringify(gotFamily)}`)
    console.log(`        variant want ${JSON.stringify(wantVariant)} got ${JSON.stringify(gotVariant)}`)
  }
}

// Every row of a family must land on the same family string, or the chips
// split one urn into two.
const ARIA = CASES.filter(c => c[0].startsWith('ARIA')).map(c => familyOf(c[0]))
if (new Set(ARIA).size !== 1) { failures++; console.log('  FAIL  ARIA rows disagree on their family') }

console.log(`niche urn names: ${CASES.length} cases — ${failures ? `${failures} FAILED` : 'PASS'}`)
process.exit(failures ? 1 : 0)
