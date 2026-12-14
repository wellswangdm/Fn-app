// ─────────────────────────────────────────────────────────────────────────────
// Cemetery comparison — the customer-facing presentation.
//
// Deliberately the same shape as the funeral portal's ComparisonView: one
// column per option, a large total at the top of each, then centred sections
// with the item name, its Chinese name beneath, and the price in light grey.
//
// This is what a family looks at. It is not a diff table.
// ─────────────────────────────────────────────────────────────────────────────

import { fitType } from '../../lib/moneyType.js'

function fmt(n) {
  return n == null ? '—' : `$${Number(n).toLocaleString('en-CA', { minimumFractionDigits: 2 })}`
}

/** Tax rate as a label. Never render NaN% on something a family reads. */
function pct(rate, fallback) {
  const n = Number(rate)
  return `${((Number.isFinite(n) && n > 0 ? n : fallback) * 100).toFixed(0)}%`
}

export default function CemeteryCompareSheet({
  quotes = [], sections = [],
  showPrices = true, showImages = true, showTicker = true, showPayment = true,
  showAttached = false,
  letterhead = null,
  zh = false,
}) {
  if (quotes.length === 0) return null

  // The photograph attached to the quote, above that option's name. The slot
  // is kept in every column once any column has one, so the names stay level
  // across the sheet rather than stepping down wherever a photograph is
  // missing. Its height comes from the column's own width through the aspect
  // ratio — nothing measures the screen, so it is right at every size, and
  // every column gets the same height whatever shape the photographs are.
  const anyTop = showAttached && quotes.some(q => q.imageUrl)

  const cols      = quotes.length
  // Columns are always an equal share of whatever width there is. No pixel
  // floor and no media query: the layout is correct because of how it is
  // built, not because something measured the screen and picked a branch.
  const gridStyle = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }
  const hasPlans  = quotes.some(q => q.isMonthlyPaymentEnabled && q.plan?.monthly > 0)

  // A max width keeps columns from sprawling on a wide screen; a max can
  // never cause overflow. Up to two columns the sheet fits any screen. Three
  // or more cannot — four columns in 320px is 80px each — so only those get a
  // contained swipe, and even then nothing is clipped.
  const COL_MAX = 330
  const frame   = { maxWidth: cols * COL_MAX, margin: '0 auto',
                    ...(cols > 2 ? { minWidth: cols * 210 } : {}) }

  // Hairline between columns so a long list stays readable across. Both this
  // and the section bands below are screen furniture — on paper they come out
  // as stray lines and grey slabs, so print drops them.
  const cell = i => (i === 0 ? '' : 'shadow-[inset_1px_0_0_#efeff1] print:shadow-none')

  return (
    <div className={cols > 2 ? 'overflow-x-auto' : ''}>
      <div style={cols > 2 ? { minWidth: cols * 210 } : undefined}>

        {/* Letterhead — the same one a single quote carries: the park on the
            left, the advisor on the right. One for the whole sheet, not one
            per column: every option in a family is from the same park and the
            same advisor, so repeating it would be noise.

            The client's name, phone and email are left out here exactly as
            they are left out of a single quote. */}
        {letterhead && (
          <header className="flex flex-wrap justify-between items-start gap-x-6 gap-y-2
                             px-2 sm:px-6 pt-5 sm:pt-7 pb-4 border-b border-stone-300"
                  style={frame}>
            <div className="min-w-0">
              <p className="text-base sm:text-lg font-bold tracking-tight text-stone-900 leading-snug">
                {letterhead.parkName}
              </p>
              {letterhead.parkAddress && (
                <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">{letterhead.parkAddress}</p>
              )}
              {letterhead.parkPhone && (
                <p className="text-[11px] text-stone-500 leading-snug">{letterhead.parkPhone}</p>
              )}
            </div>
            <div className="text-right min-w-0 ml-auto">
              {letterhead.advisorName && (
                <p className="text-sm font-semibold text-stone-800 leading-snug">{letterhead.advisorName}</p>
              )}
              {letterhead.advisorPhone && (
                <p className="text-[11px] text-stone-500 leading-snug">{letterhead.advisorPhone}</p>
              )}
              {letterhead.advisorEmail && (
                <p className="text-[11px] text-stone-500 leading-snug break-all">{letterhead.advisorEmail}</p>
              )}
            </div>
          </header>
        )}

        {/* Column headers */}
        <div className="grid" style={{ ...gridStyle, ...frame }}>
          {quotes.map((q, i) => {
            const parts = [
              q.totals.waiveAmount    > 0 && `${fmt(q.totals.waiveAmount)} waived`,
              q.totals.percentSavings > 0 && `${fmt(q.totals.percentSavings)} off`,
              q.totals.taxTotal       > 0 && `${fmt(q.totals.taxTotal)} tax incl.`,
            ].filter(Boolean)
            return (
              <div key={q.id} className={`px-2 sm:px-6 pt-5 sm:pt-7 pb-5 sm:pb-6 text-center ${cell(i)}`}>
                {anyTop && (
                  <div className="w-full aspect-[4/3] mb-3 flex items-center justify-center">
                    {q.imageUrl && (
                      <img src={q.imageUrl} alt=""
                           className="max-h-full max-w-full object-contain rounded-xl bg-stone-50" />
                    )}
                  </div>
                )}
                <p className="text-base sm:text-lg font-bold text-stone-900 leading-snug">
                  {q.label || `Option ${i + 1}`}
                </p>
                {/* The park is in the letterhead when there is one; printing
                    it again under every option says it four times. */}
                {q.parkName && !letterhead && (
                  <p className="text-[11px] sm:text-sm text-stone-400 mt-1 sm:mt-1.5 leading-snug">{q.parkName}</p>
                )}
                {/* The total is the figure that matters, not a billboard. */}
                <p className="font-bold text-stone-900 mt-3 tracking-tight"
                   style={{ fontSize: fitType({ cols, max: 24 }) }}>
                  {fmt(q.totals.grandTotal)}
                </p>
                {showTicker && parts.length > 0 && (
                  <p className="text-xs text-stone-400 mt-1.5">{parts.join(' · ')}</p>
                )}
              </div>
            )
          })}
        </div>

        {/* Sections */}
        {sections.map((section, si) => (
          <div key={section.id} className={si % 2 === 1 ? 'bg-stone-50/70 print:bg-transparent' : ''}>
            <div style={frame}>
            <div className="pt-6 pb-2 text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-stone-400">
                {zh && section.nameZh ? section.nameZh : section.name}
              </span>
            </div>
            <div className="grid" style={gridStyle}>
              {quotes.map((q, i) => {
                const entries = section.byQuote[q.id] || []
                return (
                  <div key={q.id} className={`px-2 sm:px-6 pb-6 sm:pb-7 text-center ${cell(i)}`}>
                    {entries.length === 0 ? (
                      <p className="text-sm text-stone-300 mt-4">
                        {zh ? '未包含' : 'Not included'}
                      </p>
                    ) : entries.map((e, i) => (
                      <div key={i} className="mt-4 flex flex-col items-center gap-1.5">
                        {showImages && e.imageUrl && (
                          <img src={e.imageUrl} alt={e.name}
                               className="max-w-[220px] w-full object-contain rounded-xl bg-stone-50 max-h-48" />
                        )}
                        {/* English stays primary with Chinese beneath, as in the
                            funeral portal. Swapping them loses meaning here: every
                            vase in the price list shares the CHI value 花瓶. */}
                        <p className="text-[13px] sm:text-base font-semibold text-stone-800 leading-snug">
                          {e.name}
                          {e.quantity > 1 && <span className="text-stone-400"> × {e.quantity}</span>}
                        </p>
                        {zh && e.nameZh && e.nameZh !== e.name && (
                          <p className="text-xs text-stone-400 leading-tight">{e.nameZh}</p>
                        )}
                        {e.description && (
                          <p className="hidden sm:block text-xs text-stone-400 leading-tight max-w-[220px]">{e.description}</p>
                        )}
                        {showPrices && (
                          <p className="text-sm text-stone-400">
                            {e.waived ? (zh ? '已減免' : 'Waived') : fmt(e.amount)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
            </div>
          </div>
        ))}

        {/* Summary — the breakdown behind each column's headline figure */}
        <div>
          <div className="pt-6 pb-2 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-stone-400">
              {zh ? '費用明細' : 'Summary'}
            </span>
          </div>
          <div className="grid" style={{ ...gridStyle, ...frame }}>
            {quotes.map((q, i) => {
              const t = q.totals
              return (
                <div key={q.id} className={`px-2 sm:px-5 pb-6 sm:pb-7 pt-1 ${cell(i)}`}>
                  <dl className="bg-stone-50 rounded-lg p-1.5 sm:p-3 border border-stone-100 text-[11px] sm:text-[13px] space-y-1 sm:space-y-1.5">
                    <Row label={zh ? '小計' : 'Subtotal'} value={fmt(t.subtotal)} />
                    {t.waiveAmount > 0 && (
                      <Row label={q.manualWaiveName || (zh ? '減免' : 'Waived')}
                           value={`− ${fmt(t.waiveAmount)}`} green />
                    )}
                    {t.percentSavings > 0 && (
                      <Row label={`${zh ? '折扣' : 'Discount'} ${q.discountPercent}%`}
                           value={`− ${fmt(t.percentSavings)}`} green />
                    )}
                    {t.gstTotal > 0 && (
                      <Row label={`GST ${pct(q.gstRate, 0.05)}`} value={fmt(t.gstTotal)} muted />
                    )}
                    {t.pstTotal > 0 && (
                      <Row label={`PST ${pct(q.pstRate, 0.07)}`} value={fmt(t.pstTotal)} muted />
                    )}
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-2 mt-1 border-t border-stone-200">
                      <dt className="font-semibold text-stone-700">{zh ? '總額' : 'Total'}</dt>
                      <dd className="ml-auto shrink-0 whitespace-nowrap tabular-nums font-bold text-stone-900"
                          style={{ fontSize: fitType({ cols, max: 16, min: 10, padPx: 64 }) }}>{fmt(t.grandTotal)}</dd>
                    </div>
                  </dl>
                </div>
              )
            })}
          </div>
        </div>

        {/* Payment options */}
        {showPayment && hasPlans && (
          <div>
            <div className="pt-6 pb-2 text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-stone-400">
                {zh ? '付款方式' : 'Payment Options'}
              </span>
            </div>
            <div className="grid" style={{ ...gridStyle, ...frame }}>
              {quotes.map((q, i) => (
                <div key={q.id} className={`px-2 sm:px-5 pb-6 sm:pb-7 pt-3 ${cell(i)}`}>
                  {q.isMonthlyPaymentEnabled && q.plan?.monthly > 0 ? (
                    <>
                      <div className="bg-stone-50 rounded-lg p-2 sm:p-2.5 border border-stone-100 text-[10px] sm:text-[11px] space-y-1">
                        <div className="flex items-baseline justify-between gap-2 text-stone-500">
                          <span className="min-w-0">{zh ? '首期' : 'Deposit'}</span>
                          <span className="shrink-0 whitespace-nowrap tabular-nums font-semibold text-stone-700">{fmt(q.plan.deposit)}</span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2 text-stone-500 border-t border-stone-200 pt-1">
                          <span className="min-w-0">{zh ? '融資額' : 'Financed balance'}</span>
                          <span className="shrink-0 whitespace-nowrap tabular-nums font-semibold text-stone-700">{fmt(q.plan.financed)}</span>
                        </div>
                      </div>
                      {/* A monthly instalment is supporting detail under the
                          total, so it is sized like one. */}
                      <p className="text-center font-semibold text-stone-800 mt-3 tracking-tight"
                        style={{ fontSize: fitType({ cols, chars: 10, max: 16, min: 10, padPx: 64 }) }}>
                        {fmt(q.plan.monthly)}
                      </p>
                      <p className="text-center text-xs text-stone-400 mt-0.5">
                        {zh ? `每月 · 共 ${q.plan.months} 期` : `per month · ${q.plan.months} months`}
                        {Number(q.interestRate) > 0 && ` · ${q.interestRate}%`}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-stone-300 text-center mt-4">
                      {zh ? '一次付清' : 'Paid in full'}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="pb-8" />
      </div>
    </div>
  )
}

/**
 * One line of the summary.
 *
 * Holds at any width, with no breakpoint:
 *   · the figure is nowrap, so "− $48,964.70" can never split in two
 *   · the row may wrap, and the figure is pushed right with ml-auto, so when
 *     label and figure cannot share a line the figure drops to its own line,
 *     still right-aligned — two clean lines, never four fragments
 *   · items-baseline keeps the figure level with the label's first line
 * Nothing here asks the screen to be a particular size.
 */
function Row({ label, value, green, muted }) {
  const LBL = green ? 'text-emerald-600' : muted ? 'text-stone-400' : 'text-stone-500'
  const VAL = green ? 'text-emerald-600 font-semibold'
                    : muted ? 'text-stone-400' : 'font-semibold text-stone-700'
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <dt className={`min-w-0 ${LBL}`}>{label}</dt>
      <dd className={`ml-auto shrink-0 whitespace-nowrap tabular-nums ${VAL}`}>{value}</dd>
    </div>
  )
}
