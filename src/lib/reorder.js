// ─────────────────────────────────────────────────────────────────────────────
// Moving one item of a list to another position.
//
// Its own module, with no imports, because this is the part of drag-and-drop
// that is easy to get subtly wrong — dropping an item after its own old slot
// is off by one if you insert before removing — and the part worth testing
// without a browser.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A copy of `list` with the item at `from` moved to index `to`.
 * Out-of-range indexes and no-op moves return the list unchanged.
 */
export function moveItem(list = [], from, to) {
  const n = list.length
  if (!Number.isInteger(from) || !Number.isInteger(to)) return list
  if (from < 0 || from >= n || to < 0 || to >= n || from === to) return list

  const next = list.slice()
  // Remove first, then insert: `to` is read as a position in the list the
  // item has already left, which is what a drop indicator shows.
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

/** True when two lists of ids hold the same ids in a different order. */
export function orderChanged(before = [], after = []) {
  if (before.length !== after.length) return true
  return before.some((id, i) => id !== after[i])
}
