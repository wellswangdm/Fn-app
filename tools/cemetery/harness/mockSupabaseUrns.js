// Harness stand-in for src/lib/supabase.js, serving cemetery.niche_urns from
// the real migration's rows (urnRows.js is generated from the .sql file).
import { URN_ROWS } from './urnRows.js'

function table(name) {
  const rows = name === 'niche_urns' ? URN_ROWS : []
  const q = {
    _rows: rows.slice(),
    select() { return q },
    eq(col, val) { q._rows = q._rows.filter(r => r[col] === val); return q },
    order(col) { q._rows.sort((a, b) => (a[col] ?? 0) - (b[col] ?? 0)); return q },
    then(resolve) { return resolve({ data: q._rows, error: null }) },
  }
  return q
}

export const supabase = {
  schema: () => ({ from: table }),
  from: table,
  auth: {
    getSession: async () => ({ data: { session: null } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  },
}
