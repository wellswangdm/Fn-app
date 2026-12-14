// The letterhead above a comparison.
//
// It is the same one a single quote carries: the park on the left, the advisor
// on the right, and the client deliberately nowhere. Worth pinning down
// because a comparison is handed to a family, and because the park name used
// to be printed under every option — saying it once is the point of a
// letterhead.
// Run: node tools/cemetery/compare_letterhead_test.mjs

import { buildCemeteryPrintHTML, buildCemeteryWebHTML } from '../../src/lib/cemeteryCompareHtml.js'

let failures = 0
function assert(label, cond) {
  if (!cond) { failures++; console.log(`  FAIL  ${label}`) }
}
function check(label, got, want) {
  if (got !== want) {
    failures++
    console.log(`  FAIL  ${label}\n        want ${JSON.stringify(want)}\n        got  ${JSON.stringify(got)}`)
  }
}

const money = { subtotal: 1000, waiveAmount: 0, percentSavings: 0, taxTotal: 50,
                gstTotal: 50, pstTotal: 0, grandTotal: 1050 }

const quotes = [
  { id: 'a', label: 'Royal Plateau', parkName: 'Victory Memorial Park', totals: money,
    clientName: 'Chen Family', clientPhone: '604-000-0000', clientEmail: 'chen@example.com' },
  { id: 'b', label: 'Birch Estate', parkName: 'Victory Memorial Park', totals: money },
]
const sections = [{ id: 'property', name: 'Property', nameZh: '墓地選擇', byQuote: {
  a: [{ name: 'Royal Plateau Phase 2', amount: 1000, imageUrl: null }],
  b: [{ name: 'Birch Estate Niche',    amount: 1000, imageUrl: null }],
} }]

const LH = {
  parkName: 'Victory Memorial Park',
  parkAddress: '14831 28 Ave, Surrey, BC V4P 1P3',
  parkPhone: '604-536-3505',
  advisorName: 'Wells Wang',
  advisorPhone: '778-866-8863',
  advisorEmail: 'wells@example.com',
}

const base = { quotes, sections, showPrices: true, showImages: false, showTicker: true,
               showPayment: false, showAttached: false, zh: false, title: 'Comparison' }

for (const [which, build] of [['print', buildCemeteryPrintHTML], ['share', buildCemeteryWebHTML]]) {
  const on  = build({ ...base, letterhead: LH })
  const off = build({ ...base, letterhead: null })

  assert(`${which}: the park's name, address and phone are there`,
    on.includes(LH.parkName) && on.includes(LH.parkAddress) && on.includes(LH.parkPhone))
  assert(`${which}: the advisor's name, phone and email are there`,
    on.includes(LH.advisorName) && on.includes(LH.advisorPhone) && on.includes(LH.advisorEmail))

  assert(`${which}: one letterhead for the sheet, not one per column`,
    (on.match(/<header/g) || []).length === 1)

  // A single quote prints the park and the advisor and nothing about the
  // client; a comparison of that family's options must not leak more.
  assert(`${which}: the client's name is not printed`, !on.includes('Chen Family'))
  assert(`${which}: the client's phone is not printed`, !on.includes('604-000-0000'))
  assert(`${which}: the client's email is not printed`, !on.includes('chen@example.com'))

  // The park name under each option is what the letterhead replaces.
  const withHead    = (on .match(/Victory Memorial Park/g) || []).length
  const withoutHead = (off.match(/Victory Memorial Park/g) || []).length
  assert(`${which}: the park is said fewer times with a letterhead than without`,
    withHead < withoutHead)

  assert(`${which}: without a letterhead there is no header block`,
    !off.includes('<header'))
  assert(`${which}: without a letterhead the advisor is not shown`,
    !off.includes(LH.advisorEmail))
  assert(`${which}: without a letterhead the sheet is otherwise unchanged`,
    off.includes('Royal Plateau') && off.includes('Birch Estate'))
}

// A park with no address or phone must not print empty lines.
const bare = buildCemeteryPrintHTML({
  ...base,
  letterhead: { parkName: 'Victory Memorial Park', parkAddress: '', parkPhone: '',
                advisorName: '', advisorPhone: '', advisorEmail: '' },
})
check('a bare letterhead still has its one header', (bare.match(/<header/g) || []).length, 1)
assert('a bare letterhead prints no empty paragraphs', !/<p[^>]*><\/p>/.test(bare))

console.log(`comparison letterhead: 20 cases — ${failures ? `${failures} FAILED` : 'PASS'}`)
process.exit(failures ? 1 : 0)
