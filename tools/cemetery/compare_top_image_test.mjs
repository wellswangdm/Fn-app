// The picture above each option in the comparison.
//
// Two things worth pinning down: which picture is chosen, and that the slot is
// reserved in EVERY column once any column has one — otherwise the option
// names step down wherever a picture is missing and the sheet reads crooked.
// Run: node tools/cemetery/compare_top_image_test.mjs

import { leadImageByQuote } from '../../src/lib/cemeteryCompare.js'
import { buildCemeteryPrintHTML } from '../../src/lib/cemeteryCompareHtml.js'

let failures = 0
function check(label, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (!ok) {
    failures++
    console.log(`  FAIL  ${label}\n        want ${JSON.stringify(want)}\n        got  ${JSON.stringify(got)}`)
  }
}
function assert(label, cond) {
  if (!cond) { failures++; console.log(`  FAIL  ${label}`) }
}

// ── Which picture ────────────────────────────────────────────────────────────

const SECTIONS = [
  {
    id: 'property', name: 'Property', nameZh: '墓地選擇',
    byQuote: {
      // No picture here, so the merchandise section below decides.
      a: [{ name: 'Royal Heights', amount: 36045, imageUrl: null }],
      b: [{ name: 'Birch Mausoleum', amount: 27995, imageUrl: '/p/birch.jpg' }],
      c: [{ name: 'Lawn Crypt', amount: 19995, imageUrl: null }],
    },
  },
  {
    id: 'merchandise', name: 'Merchandise & Services', nameZh: '服務及項目',
    byQuote: {
      a: [
        { name: 'Processing Fee', amount: 50,   imageUrl: null },
        { name: 'Flat Marker',    amount: 8181, imageUrl: '/m/flat.jpg' },
        { name: 'Vase',           amount: 295,  imageUrl: '/m/vase.jpg' },
      ],
      b: [{ name: 'Upright Marker', amount: 11255, imageUrl: '/m/upright.jpg' }],
      c: [{ name: 'Processing Fee', amount: 50, imageUrl: null }],
    },
  },
]

check('first entry WITH a picture wins, not the first entry',
  leadImageByQuote(SECTIONS).a, { imageUrl: '/m/flat.jpg', name: 'Flat Marker' })

check('an earlier section beats a later one',
  leadImageByQuote(SECTIONS).b, { imageUrl: '/p/birch.jpg', name: 'Birch Mausoleum' })

assert('an option with no picture anywhere is omitted, not given an empty entry',
  !('c' in leadImageByQuote(SECTIONS)))

check('quoteIds narrows it to the options on screen',
  Object.keys(leadImageByQuote(SECTIONS, ['b'])).sort(), ['b'])

check('no sections, no crash', leadImageByQuote([], ['a']), {})

// ── The slot is reserved in every column ─────────────────────────────────────

const money = { subtotal: 0, waiveAmount: 0, percentSavings: 0, taxTotal: 0,
                gstTotal: 0, pstTotal: 0, grandTotal: 1000 }
const QUOTES = [
  { id: 'a', label: 'Option A', totals: money },
  { id: 'b', label: 'Option B', totals: money },
  { id: 'c', label: 'Option C', totals: money },   // the one with no picture
]

const topImages = leadImageByQuote(SECTIONS)
const withTop = buildCemeteryPrintHTML({
  quotes: QUOTES, sections: SECTIONS, showPrices: true, showImages: false,
  showTicker: true, showPayment: false, topImages, zh: false, title: 't',
})
const withoutTop = buildCemeteryPrintHTML({
  quotes: QUOTES, sections: SECTIONS, showPrices: true, showImages: false,
  showTicker: true, showPayment: false, topImages: null, zh: false, title: 't',
})

const slots = (withTop.match(/aspect-ratio:4\/3/g) || []).length
check('one slot per column, including the column with no picture', slots, 3)

const headerImgs = (withTop.match(/aspect-ratio:4\/3[^>]*>\s*<img/g) || []).length
check('two of the three slots carry a picture', headerImgs, 2)

assert('the picture comes before the option name, not after',
  withTop.indexOf('/m/flat.jpg') < withTop.indexOf('Option A'))

assert('showImages is off, so no picture leaks into the line items',
  !withTop.includes('/m/vase.jpg'))

assert('without topImages there is no slot at all',
  !withoutTop.includes('aspect-ratio:4/3'))

assert('without topImages the sheet is otherwise unchanged',
  withoutTop.includes('Option A') && withoutTop.includes('Option C'))

console.log(`comparison top image: 11 cases — ${failures ? `${failures} FAILED` : 'PASS'}`)
process.exit(failures ? 1 : 0)
