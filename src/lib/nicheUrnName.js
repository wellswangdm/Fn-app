// ─────────────────────────────────────────────────────────────────────────────
// Reading a niche urn's catalogue name
//
// The price list writes one idea four ways — "ARIA - Birds - Single",
// "BRIGHT STRIPE BLUE", "SATORI PINK PEARL - Single", "SIMPLICITY - Single -
// emblem LEFT" — so the split into a family and a variant lives here, on its
// own, with a test beside it (tools/cemetery/niche_urn_name_test.mjs).
//
// Deliberately free of any import: a rule this fiddly should be testable with
// plain node, not only inside a browser.
// ─────────────────────────────────────────────────────────────────────────────

// Families spelled as one phrase rather than "FAMILY - variant". THE UNISON is
// here because its three rows would otherwise read as three separate families.
const PHRASE_FAMILIES = ['VERSATILE SINGLE URN', 'BRIGHT STRIPE', 'THE UNISON', 'SATORI']

/** The product family a row belongs to — ARIA, ESSENCE, BRIGHT STRIPE. */
export function familyOf(name = '') {
  const n = String(name).trim()
  for (const prefix of PHRASE_FAMILIES) {
    if (n.toUpperCase().startsWith(prefix)) return prefix
  }
  return n.split(' - ')[0].trim() || n
}

/**
 * What a row is called within its family — "Birds", "PINK PEARL",
 * "emblem LEFT" — or '' when the family has nothing to distinguish.
 * Single and Double say what size it is, not which one it is, so they go.
 */
export function variantOf(name = '', family = '') {
  const segs = String(name).split(' - ').map(s => s.trim()).filter(Boolean)
  if (!segs.length) return ''

  let first = segs[0]
  if (family && first.toUpperCase().startsWith(family.toUpperCase())) {
    first = first.slice(family.length).trim()
  }

  return [first, ...segs.slice(1)]
    .map(s => s.replace(/^-+\s*/, '').trim())
    .filter(Boolean)
    .filter(s => !/^(single|double)$/i.test(s))
    .join(' · ')
}

/** "1 in a single niche · 2 in a 24″ niche", in plain words, for either audience. */
export function fitSummary({ singleMax, oversizedMax } = {}) {
  const parts = []
  if (singleMax)    parts.push(`${singleMax} in a single niche`)
  if (oversizedMax) parts.push(`${oversizedMax} in a 24″ niche`)
  return parts.join(' · ')
}

export function money(n) {
  return n == null ? '—' : `$${Number(n).toLocaleString('en-CA', { minimumFractionDigits: 2 })}`
}
