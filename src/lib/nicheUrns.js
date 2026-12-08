// ─────────────────────────────────────────────────────────────────────────────
// Urns permitted in Ocean View's glass-fronted niches
//
// One table, read-only, in the `cemetery` schema — see
// supabase/migration_cemetery_niche_urns.sql. The list belongs to Ocean View
// Burial Park (0838), which is not in cemetery.parks yet, so the park is named
// here rather than taken from the park selector.
//
// Two audiences read the same rows. A family sees the urn, what it costs and
// how many fit; an advisor also sees the supplier and the HMIS code. That
// split is a presentation decision and lives in the catalogue component — this
// module just fetches.
//
// Reading a name is its own module, nicheUrnName.js, so it can be tested
// without a browser; it is re-exported here so callers need only one import.
// ─────────────────────────────────────────────────────────────────────────────

import { supabase } from './supabase.js'
import { CemeterySchemaError, isSchemaNotExposed } from './cemeterySchemaError.js'
import { familyOf, variantOf, fitSummary, money } from './nicheUrnName.js'

export { familyOf, variantOf, fitSummary, money }

export const OCEAN_VIEW_PARK_ID = '0838'

const COLS = 'id, name, supplier, hmis_code, price, single_max, oversized_max, image_url, sort_order'

/**
 * The permitted-urn list, in the order the price list gives it.
 * Throws CemeterySchemaError if the cemetery schema is not exposed to the API,
 * so the portal can show the same explanation it shows everywhere else.
 */
export async function fetchNicheUrns(parkId = OCEAN_VIEW_PARK_ID) {
  const { data, error } = await supabase
    .schema('cemetery')
    .from('niche_urns')
    .select(COLS)
    .eq('park_id', parkId)
    .eq('active', true)
    .order('sort_order')

  if (error) {
    if (isSchemaNotExposed(error)) {
      throw new CemeterySchemaError(String(error.message || 'schema not exposed'))
    }
    throw new Error(`fetchNicheUrns: ${error.message || error}`)
  }

  return (data || []).map(r => ({
    id:           r.id,
    name:         r.name,
    supplier:     r.supplier || '',
    hmisCode:     r.hmis_code || '',
    price:        r.price == null ? null : Number(r.price),
    singleMax:    r.single_max ?? null,
    oversizedMax: r.oversized_max ?? null,
    imageUrl:     r.image_url || '',
    sortOrder:    r.sort_order ?? 0,
    family:       familyOf(r.name),
  }))
}
