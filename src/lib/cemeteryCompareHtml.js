// ─────────────────────────────────────────────────────────────────────────────
// Standalone HTML for the cemetery comparison — print sheet and share link.
//
// Mirrors the funeral portal's ComparisonView builders: the same Apple-style
// typography and greys, the same centred column layout, so a family sees one
// house style whichever portal the quote came from.
// ─────────────────────────────────────────────────────────────────────────────

import { fitType } from './moneyType.js'

// ── One definition of a label-and-figure row ─────────────────────────────────
// Used by every such row in this file. There used to be four separate copies
// of this markup, so fixing one left the others broken — that is why the
// Total line still split after the summary rows were fixed.
//
// It holds at any width with no breakpoint: the figure never wraps, and the
// row does, with the figure pushed right. Label and figure either share a
// line or take one each; they never fragment.
const MONEY_ROW = 'display:flex;flex-wrap:wrap;align-items:baseline;column-gap:10px;row-gap:2px;'
const MONEY_VAL = 'margin-left:auto;flex-shrink:0;white-space:nowrap;font-variant-numeric:tabular-nums;'

const INK    = '#1d1d1f'
const GREY   = '#86868b'
const LIGHT  = '#a1a1aa'
const FAINT  = '#d1d1d6'
const FONT   = "-apple-system,BlinkMacSystemFont,'Helvetica Neue',Helvetica,sans-serif"

function fmt(n) {
  return n == null ? '—' : `$${Number(n).toLocaleString('en-CA', { minimumFractionDigits: 2 })}`
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Tax rate as a label. Never render NaN% on something a family reads. */
function pct(rate, fallback) {
  const n = Number(rate)
  return `${((Number.isFinite(n) && n > 0 ? n : fallback) * 100).toFixed(0)}%`
}

/**
 * The letterhead a single quote carries — park on the left, advisor on the
 * right — above the whole comparison rather than above each column: every
 * option in a family is from the same park and the same advisor.
 *
 * The client's name, phone and email are left out, exactly as they are left
 * out of a single quote.
 */
function letterheadHTML(letterhead, { padding = '20px 16px 16px' } = {}) {
  if (!letterhead) return ''
  const l    = letterhead
  const line = (t, size = 11, color = GREY) =>
    t ? `<p style="margin:2px 0 0;font-size:${size}px;color:${color};line-height:1.35">${esc(t)}</p>` : ''

  return `
  <header style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;
                 column-gap:24px;row-gap:8px;padding:${padding};border-bottom:1px solid ${FAINT};
                 font-family:${FONT}">
    <div style="min-width:0">
      <p style="margin:0;font-size:17px;font-weight:700;color:${INK};letter-spacing:-.01em">${esc(l.parkName)}</p>
      ${line(l.parkAddress)}${line(l.parkPhone)}
    </div>
    <div style="min-width:0;margin-left:auto;text-align:right">
      ${l.advisorName ? `<p style="margin:0;font-size:13px;font-weight:600;color:${INK}">${esc(l.advisorName)}</p>` : ''}
      ${line(l.advisorPhone)}${line(l.advisorEmail)}
    </div>
  </header>`
}

function headerCells({ quotes, showTicker, showAttached, letterhead, zh, cellPadding = 'clamp(10px,2.2vw,24px) clamp(8px,2vw,24px) clamp(14px,2.4vw,28px)' }) {
  // The photograph attached to the quote. Kept in every column once any column
  // has one, so the option names line up across the sheet. The slot's height
  // comes from the column's own width, so it is right on a phone, on paper and
  // on a desktop without being told, whatever shape the photographs are.
  const anyTop = showAttached && quotes.some(q => q.imageUrl)

  return quotes.map((q, i) => {
    const parts = [
      q.totals.waiveAmount    > 0 && `${fmt(q.totals.waiveAmount)} waived`,
      q.totals.percentSavings > 0 && `${fmt(q.totals.percentSavings)} off`,
      q.totals.taxTotal       > 0 && `${fmt(q.totals.taxTotal)} tax incl.`,
    ].filter(Boolean)
    return `
    <div style="text-align:center;padding:${cellPadding};">
      ${anyTop ? `<div style="width:100%;aspect-ratio:4/3;margin-bottom:12px;display:flex;align-items:center;justify-content:center">${
        q.imageUrl
          ? `<img src="${esc(q.imageUrl)}" alt="" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;background:#f5f5f7">`
          : ''
      }</div>` : ''}
      <p style="margin:0;font-size:17px;font-weight:700;color:${INK};font-family:${FONT}">
        ${esc(q.label || `Option ${i + 1}`)}
      </p>
      ${q.parkName && !letterhead ? `<p style="margin:6px 0 0;font-size:13px;color:${GREY}">${esc(q.parkName)}</p>` : ''}
      <p style="margin:12px 0 0;font-size:${fitType({ cols: quotes.length, max: 22 })};font-weight:700;color:${INK};letter-spacing:-.02em">${fmt(q.totals.grandTotal)}</p>
      ${showTicker && parts.length ? `<p style="margin:6px 0 0;font-size:12px;color:${LIGHT}">${esc(parts.join(' · '))}</p>` : ''}
    </div>`
  }).join('')
}

function sectionHTML({ section, quotes, gridCols, showPrices, showImages, zh, band = false, screen = false }) {
  const gridCls = screen ? 'class="cmp-grid"' : ''
  const title = zh && section.nameZh ? section.nameZh : section.name
  // On screen the sections get alternating bands and hairline rules between
  // columns, so a long comparison reads as a structured table rather than
  // floating text. Print keeps the plain white sheet.
  const bandCls = screen && band ? 'class="cmp-band"' : ''
  const cell    = screen ? 'class="cmp-cell"' : ''
  return `
    <div ${bandCls} style="text-align:center;padding:${screen ? '22px 0 8px' : '32px 0 10px'};">
      <span style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:${GREY}">${esc(title)}</span>
    </div>
    <div ${bandCls} ${gridCls} style="display:grid;grid-template-columns:${gridCols};">
      ${quotes.map(q => {
        const entries = section.byQuote[q.id] || []
        const pad = screen ? '4px clamp(8px,2vw,20px) 18px' : '6px clamp(8px,2vw,24px) 24px'
        if (!entries.length) {
          return `<div ${cell} style="text-align:center;padding:${pad};"><span style="font-size:13px;color:${FAINT}">${zh ? '未包含' : 'Not included'}</span></div>`
        }
        return `
        <div ${cell} style="text-align:center;padding:${pad};">
          ${entries.map(e => `
            <div style="margin-bottom:14px">
              ${showImages && e.imageUrl ? `<img src="${esc(e.imageUrl)}" style="max-width:220px;width:100%;height:auto;object-fit:contain;border-radius:10px;background:#f5f5f7;margin-bottom:10px">` : ''}
              <p style="margin:0;font-size:16px;font-weight:600;color:${INK};line-height:1.4">${esc(e.name)}${e.quantity > 1 ? ` × ${e.quantity}` : ''}</p>
              ${zh && e.nameZh && e.nameZh !== e.name ? `<p style="margin:2px 0 0;font-size:12px;color:${LIGHT}">${esc(e.nameZh)}</p>` : ''}
              ${e.description ? `<p style="margin:4px 0 0;font-size:13px;color:${GREY};line-height:1.4">${esc(e.description)}</p>` : ''}
              ${showPrices ? `<p style="margin:3px 0 0;font-size:13px;color:${GREY}">${e.waived ? (zh ? '已減免' : 'Waived') : fmt(e.amount)}</p>` : ''}
            </div>`).join('')}
        </div>`
      }).join('')}
    </div>`
}

const GREEN = '#059669'

function summaryHTML({ quotes, gridCols, zh, screen = false }) {
  const cell    = screen ? 'class="cmp-cell"' : ''
  const gridCls = screen ? 'class="cmp-grid"' : ''
  const BOX = 'background:#f5f5f7;border:1px solid #e5e5e5;border-radius:8px;padding:12px;font-size:13px;'
  const row = (label, value, colour = '#6b6b6b', weight = '600') => `
    <div style="${MONEY_ROW}margin-bottom:6px;color:${colour}">
      <span style="min-width:0;overflow-wrap:anywhere">${esc(label)}</span><span style="${MONEY_VAL}font-weight:${weight}">${esc(value)}</span>
    </div>`
  return `
    <div style="text-align:center;padding:32px 0 10px;">
      <span style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:${GREY}">${zh ? '費用明細' : 'Summary'}</span>
    </div>
    <div ${gridCls} style="display:grid;grid-template-columns:${gridCols};">
      ${quotes.map(q => {
        const t = q.totals
        return `
        <div ${cell} style="padding:4px clamp(8px,2vw,20px) 22px;">
          <div style="${BOX}">
            ${row(zh ? '小計' : 'Subtotal', fmt(t.subtotal))}
            ${t.waiveAmount > 0 ? row(q.manualWaiveName || (zh ? '減免' : 'Waived'), `− ${fmt(t.waiveAmount)}`, GREEN) : ''}
            ${t.percentSavings > 0 ? row(`${zh ? '折扣' : 'Discount'} ${q.discountPercent}%`, `− ${fmt(t.percentSavings)}`, GREEN) : ''}
            ${t.gstTotal > 0 ? row(`GST ${pct(q.gstRate, 0.05)}`, fmt(t.gstTotal), LIGHT) : ''}
            ${t.pstTotal > 0 ? row(`PST ${pct(q.pstRate, 0.07)}`, fmt(t.pstTotal), LIGHT) : ''}
            <div style="${MONEY_ROW}border-top:1px solid #e5e5e5;padding-top:8px;margin-top:8px;">
              <span style="font-weight:600;color:#3a3a3c">${zh ? '總額' : 'Total'}</span>
              <span style="${MONEY_VAL}font-size:${fitType({ cols: quotes.length, max: 16, min: 10, padPx: 64 })};font-weight:700;color:${INK}">${fmt(t.grandTotal)}</span>
            </div>
          </div>
        </div>`
      }).join('')}
    </div>`
}

function paymentHTML({ quotes, gridCols, zh, screen = false }) {
  const cell    = screen ? 'class="cmp-cell"' : ''
  const gridCls = screen ? 'class="cmp-grid"' : ''
  if (!quotes.some(q => q.isMonthlyPaymentEnabled && q.plan?.monthly > 0)) return ''
  const BOX = 'background:#f5f5f7;border:1px solid #e5e5e5;border-radius:8px;padding:10px 12px;font-size:12px;'
  const ROW = MONEY_ROW + 'color:#6b6b6b;'
  const VAL = MONEY_VAL + 'font-weight:600;color:#3a3a3c;'
  return `
    <div style="text-align:center;padding:32px 0 10px;">
      <span style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:${GREY}">${zh ? '付款方式' : 'Payment Options'}</span>
    </div>
    <div ${gridCls} style="display:grid;grid-template-columns:${gridCols};">
      ${quotes.map(q => {
        if (!q.isMonthlyPaymentEnabled || !(q.plan?.monthly > 0)) {
          return `<div ${cell} style="padding:6px 20px 22px;text-align:center;"><span style="font-size:13px;color:${FAINT}">${zh ? '一次付清' : 'Paid in full'}</span></div>`
        }
        return `
        <div ${cell} style="padding:6px 20px 22px;">
          <div style="${BOX}">
            <div style="${ROW}"><span>${zh ? '首期' : 'Deposit'}</span><span style="${VAL}">${fmt(q.plan.deposit)}</span></div>
            <div style="${ROW}border-top:1px solid #e5e5e5;padding-top:6px;margin-top:6px;">
              <span>${zh ? '融資額' : 'Financed balance'}</span><span style="${VAL}">${fmt(q.plan.financed)}</span>
            </div>
          </div>
          <p style="margin:12px 0 0;text-align:center;font-size:${fitType({ cols: quotes.length, chars: 10, max: 16, min: 10, padPx: 64 })};font-weight:600;color:${INK};letter-spacing:-.01em">${fmt(q.plan.monthly)}</p>
          <p style="margin:2px 0 0;text-align:center;font-size:12px;color:${GREY}">
            ${zh ? `每月 · 共 ${q.plan.months} 期` : `per month · ${q.plan.months} months`}${Number(q.interestRate) > 0 ? ` · ${q.interestRate}%` : ''}
          </p>
        </div>`
      }).join('')}
    </div>`
}

function body(props) {
  const { sections, quotes, gridCols, screen = false } = props
  return sections.map((section, i) =>
      sectionHTML({ ...props, section, band: i % 2 === 1, screen })).join('')
    + summaryHTML({ quotes, gridCols, zh: props.zh, screen })
    + paymentHTML({ quotes, gridCols, zh: props.zh, screen })
}

/** Print sheet: fixed 960px, equal columns. */
export function buildCemeteryPrintHTML(props) {
  const gridCols = `repeat(${props.quotes.length},minmax(0,1fr))`
  return `
    <div style="font-family:${FONT};width:100%;max-width:960px;margin:0 auto;color:${INK}">
      ${letterheadHTML(props.letterhead, { padding: '0 0 14px' })}
      <div style="display:grid;grid-template-columns:${gridCols};">
        ${headerCells({ ...props, gridCols })}
      </div>
      ${body({ ...props, gridCols })}
    </div>`
}

/**
 * Shared link / on-screen preview.
 *
 * This is the version shown on a monitor, so unlike the print sheet it is
 * sized for a screen: the whole comparison is a centred card of bounded
 * width. Previously the wrapper was `width:100%`, so on a wide display two
 * columns stretched to the screen edges with their content centred in each,
 * leaving a canyon of empty space down the middle.
 *
 * Columns are capped at COL_MAX and the card never exceeds the room they
 * need, so it stays compact on a large monitor and still scrolls sideways on
 * a phone.
 */
export function buildCemeteryWebHTML(props) {
  const n       = props.quotes.length
  const COL_MAX = 330
  const GUTTER  = 48

  // No pixel floor on a column. A floor is a promise that the screen is at
  // least n × 260px wide; a phone does not keep it, so the page scrolled
  // sideways and the figures inside the columns broke apart. Columns take an
  // equal share of whatever width there is, capped on a wide screen by
  // cardMax so they do not sprawl. A max never causes overflow; a min does.
  const gridCols = `repeat(${n},minmax(0,1fr))`
  const cardMax  = n * COL_MAX + GUTTER

  return `<!DOCTYPE html>
<html lang="${props.zh ? 'zh-Hant' : 'en'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(props.title || 'Cemetery Quote Comparison')}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    html,body{background:#f5f5f7;font-family:${FONT};color:${INK};-webkit-font-smoothing:antialiased}
    /* Padding and type scale with the screen instead of switching at a
       breakpoint, so there is no width at which the layout changes its mind. */
    body{padding:clamp(10px,2.5vw,28px) clamp(8px,2vw,20px) 56px}
    .card{
      max-width:${cardMax}px;margin:0 auto;background:#fff;
      border:1px solid #e8e8ea;border-radius:16px;overflow:hidden;
      box-shadow:0 1px 2px rgba(0,0,0,.04),0 10px 30px rgba(0,0,0,.05);
    }
    /* Up to two columns the sheet always fits the screen, at any width.
       Three or more cannot: four columns in 320px is 80px each, and no type
       size makes $174,379.07 fit in 80px. Rather than clip the figures or
       hide an option the advisor chose to share, those get a contained
       swipe — the page itself never scrolls sideways, the sheet does. */
    .scroll{${n > 2 ? 'overflow-x:auto;-webkit-overflow-scrolling:touch' : ''}}
    .inner{${n > 2 ? `min-width:${n * 210}px` : ''}}
    .sticky{position:sticky;top:0;z-index:100;background:#fff;border-bottom:1px solid #e8e8ea}
    .hgrid{display:grid;grid-template-columns:${gridCols}}
    /* hairline between columns, so a long list stays readable across */
    .cmp-band{background:#fafafa}
    .cmp-cell + .cmp-cell{box-shadow:inset 1px 0 0 #efeff1}
    .foot{max-width:${cardMax}px;margin:14px auto 0;text-align:center;font-size:11px;color:#a1a1aa}
    /* Printing from this page must give the same plain sheet as the Print
       button: no column rules, no shaded bands, no card. Those are screen
       furniture and look like stray lines on paper. */
    @page{size:auto;margin:12mm}
    @media print{
      html,body{background:#fff}
      body{padding:0}
      .card{max-width:none;border:0;border-radius:0;box-shadow:none}
      .sticky{position:static}
      .cmp-band{background:#fff !important}
      .cmp-cell + .cmp-cell{box-shadow:none !important}
      .foot{display:none}
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="scroll"><div class="inner">
      ${letterheadHTML(props.letterhead)}
      <div class="sticky"><div class="hgrid">${headerCells({ ...props, gridCols, cellPadding: '20px 16px 20px' })}</div></div>
      ${body({ ...props, gridCols, screen: true })}
    </div></div>
  </div>
  ${props.title ? `<p class="foot">${esc(props.title)}</p>` : ''}
</body>
</html>`
}
