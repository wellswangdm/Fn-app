// The photograph attached to a quote, shown above that option in the comparison.
//
// This is the picture an advisor adds with "Attach image" in the builder — a
// property of the quote, already shown on the review sheet — not a catalogue
// product's photograph. Worth pinning down: that it is the quote's own image,
// and that the slot is reserved in EVERY column once any column has one,
// otherwise the option names step down wherever a photograph is missing and
// the sheet reads crooked.
// Run: node tools/cemetery/compare_attached_photo_test.mjs

import { quotesHaveAttachedPhotos } from '../../src/lib/cemeteryCompare.js'
import { buildCemeteryPrintHTML } from '../../src/lib/cemeteryCompareHtml.js'

let failures = 0
function check(label, got, want) {
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures++
    console.log(`  FAIL  ${label}\n        want ${JSON.stringify(want)}\n        got  ${JSON.stringify(got)}`)
  }
}
function assert(label, cond) {
  if (!cond) { failures++; console.log(`  FAIL  ${label}`) }
}

// ── Is there anything to show ────────────────────────────────────────────────

check('no options, nothing to offer', quotesHaveAttachedPhotos([]), false)
check('no option has a photograph', quotesHaveAttachedPhotos(
  [{ id: 'a' }, { id: 'b', imageUrl: null }]), false)
check('one option has a photograph', quotesHaveAttachedPhotos(
  [{ id: 'a' }, { id: 'b', imageUrl: 'data:image/png;base64,AAA' }]), true)

// ── The slot is reserved in every column ─────────────────────────────────────

const money = { subtotal: 0, waiveAmount: 0, percentSavings: 0, taxTotal: 0,
                gstTotal: 0, pstTotal: 0, grandTotal: 1000 }

// A quote's attached image is stored as a data URL, so the test uses one: it
// is what the quote editor's file reader actually produces.
const PHOTO_A = 'data:image/png;base64,AAAA'
const PHOTO_B = 'data:image/png;base64,BBBB'

const QUOTES = [
  { id: 'a', label: 'Option A', totals: money, imageUrl: PHOTO_A },
  { id: 'b', label: 'Option B', totals: money, imageUrl: PHOTO_B },
  { id: 'c', label: 'Option C', totals: money, imageUrl: null },  // no photograph
]

// A product picture on a line item, to prove the top slot never reaches for it.
const SECTIONS = [{
  id: 'merchandise', name: 'Merchandise & Services', nameZh: '服務及項目',
  byQuote: {
    a: [{ name: 'Flat Marker', amount: 8181, imageUrl: '/m/flat.jpg' }],
    b: [{ name: 'Upright Marker', amount: 11255, imageUrl: null }],
    c: [{ name: 'Processing Fee', amount: 50, imageUrl: null }],
  },
}]

const base = { quotes: QUOTES, sections: SECTIONS, showPrices: true,
               showImages: false, showTicker: true, showPayment: false,
               zh: false, title: 't' }

const on  = buildCemeteryPrintHTML({ ...base, showAttached: true })
const off = buildCemeteryPrintHTML({ ...base, showAttached: false })

check('one slot per column, including the column with no photograph',
  (on.match(/aspect-ratio:4\/3/g) || []).length, 3)

check('two of the three slots carry a photograph',
  (on.match(/aspect-ratio:4\/3[^>]*>\s*<img/g) || []).length, 2)

assert('it is the quote\'s own photograph', on.includes(PHOTO_A) && on.includes(PHOTO_B))

assert('the photograph comes before the option name, not after',
  on.indexOf(PHOTO_A) < on.indexOf('Option A'))

assert('the top slot never reaches for a product picture',
  !on.includes('/m/flat.jpg'))

assert('with the tick off there is no slot at all',
  !off.includes('aspect-ratio:4/3') && !off.includes(PHOTO_A))

assert('with the tick off the sheet is otherwise unchanged',
  off.includes('Option A') && off.includes('Option C'))

console.log(`comparison attached photo: 10 cases — ${failures ? `${failures} FAILED` : 'PASS'}`)
process.exit(failures ? 1 : 0)
