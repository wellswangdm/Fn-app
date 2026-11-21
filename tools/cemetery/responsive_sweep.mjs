// Sweeps a page across a continuous range of widths and fails if the layout
// stops holding at ANY of them.
//
// This exists because fixing one phone at a time does not work: every patch
// measured at 390px left some other width broken. The rules a comparison
// sheet must satisfy are the same at 320px and at 2560px:
//
//   1. nothing overflows sideways — scrollWidth never exceeds clientWidth
//   2. no money figure is split across lines — "− $48,964.70" stays whole
//   3. nothing is clipped out of its own box
//
// Run: node tools/cemetery/responsive_sweep.mjs <url> [url...]
import pw from '/opt/node-tools/node_modules/playwright/index.js'
const { chromium } = pw

// Every common width plus the awkward ones in between, so a breakpoint that
// only works on one side of itself cannot hide.
const WIDTHS = [
  320, 344, 360, 375, 390, 412, 414, 430, 480, 540, 600, 640, 668, 700,
  768, 834, 900, 1024, 1180, 1280, 1440, 1600, 1920, 2560,
]

const MONEY = /^[−-]?\s?\$[\d,]+\.\d{2}$/

async function checkWidth(page, width) {
  await page.setViewportSize({ width, height: 900 })
  await page.waitForTimeout(120)
  return page.evaluate(() => {
    const problems = []
    const de = document.documentElement
    if (de.scrollWidth > de.clientWidth + 1) {
      problems.push(`page scrolls sideways (${de.scrollWidth} > ${de.clientWidth})`)
    }
    // any element whose content spills out of itself
    for (const el of document.querySelectorAll('div,section,dl,table')) {
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === 'visible') {
        problems.push(`clipped: ${(el.className || el.tagName).toString().slice(0, 48)}`)
        break
      }
    }
    // A money figure must never wrap. Count the text's own client rects
    // rather than guessing from line-height: a line-height of "normal" is not
    // a number, and treating it as one gave false positives at every width.
    const money = /^[−-]?\s?\$[\d,]+\.\d{2}$/
    for (const el of document.querySelectorAll('dd,span,p')) {
      if (el.children.length) continue
      const t = (el.textContent || '').trim()
      if (!money.test(t)) continue
      const range = document.createRange()
      range.selectNodeContents(el)
      if (range.getClientRects().length > 1) {
        problems.push(`figure split across lines: "${t}"`)
        break
      }
    }
    return problems
  })
}

const urls = process.argv.slice(2)
if (!urls.length) { console.error('usage: responsive_sweep.mjs <url> [url...]'); process.exit(2) }

const browser = await chromium.launch()
let failures = 0
for (const url of urls) {
  const page = await browser.newPage()
  const errs = []
  page.on('pageerror', e => errs.push(String(e.message)))
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  const bad = []
  for (const w of WIDTHS) {
    const problems = await checkWidth(page, w)
    if (problems.length) bad.push(`${w}px — ${problems.join('; ')}`)
  }
  if (errs.length) bad.push(`js errors: ${errs.slice(0, 2).join(' | ')}`)
  const name = url.replace(/^.*\//, '')
  if (bad.length) {
    failures += bad.length
    console.log(`${name} — FAIL at ${bad.length}/${WIDTHS.length} widths:`)
    bad.forEach(b => console.log('    ' + b))
  } else {
    console.log(`${name} — holds at all ${WIDTHS.length} widths (${WIDTHS[0]}–${WIDTHS.at(-1)}px)`)
  }
  await page.close()
}
await browser.close()
process.exit(failures ? 1 : 0)
