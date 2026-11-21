// ─────────────────────────────────────────────────────────────────────────────
// How large a money figure may be so that it still fits its own column.
//
// A comparison column is 1/n of the screen. A figure like $174,379.07 must
// never wrap or spill, so its type cannot be a fixed size: at 22px it needs
// about 125px, which a phone showing two columns does not have.
//
// Rather than pick sizes per breakpoint — which is what kept breaking, because
// every screen that fell between two breakpoints was a screen nobody checked —
// the size follows the column, and the column follows the screen. One
// expression, continuous from 320px to 2560px, no width where it changes its
// mind.
//
// A tabular digit is about 0.56em wide, so k characters need ~0.56k em; invert
// that for the font size that fits.
// ─────────────────────────────────────────────────────────────────────────────

const EM_PER_CHAR = 0.56

/**
 * @param cols     how many columns share the width
 * @param chars    characters in the longest figure this slot shows
 * @param max      the size to use when there is room (the design size)
 * @param min      never go below this, even if it then overflows a freak width
 * @param outerPx  chrome outside the grid: page padding, card border
 * @param padPx    padding inside one column, both sides — subtracted AFTER
 *                 dividing by cols, because each column pays it separately.
 *                 Forgetting this is why the first attempt still overflowed:
 *                 a 480px screen over three columns looks like 160px each,
 *                 but 48px of cell padding leaves only 112px for the figure.
 */
export function fitType({ cols = 1, chars = 11, max = 22, min = 11,
                          outerPx = 56, padPx = 48 } = {}) {
  const perChar = (chars * EM_PER_CHAR).toFixed(2)
  return `clamp(${min}px, calc(((100vw - ${outerPx}px) / ${cols} - ${padPx}px) / ${perChar}), ${max}px)`
}
