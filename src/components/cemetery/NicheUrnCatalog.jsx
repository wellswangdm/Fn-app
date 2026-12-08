import { useEffect, useMemo, useState } from 'react'
import {
  fetchNicheUrns, familyOf, variantOf, fitSummary, money,
} from '../../lib/nicheUrns.js'
import { CemeterySchemaError } from '../../lib/cemeterySchemaError.js'

// ─────────────────────────────────────────────────────────────────────────────
// Ocean View — glass-fronted niche urn catalogue
//
// One screen, two audiences. The advisor opens it from the portal header and
// turns it round; what the family sees is the urn, its name and its price.
// Switching to Advisor adds the trade detail — supplier, HMIS code, and how
// many fit a single and an oversized niche.
//
// The audience is deliberately NOT remembered between openings. A preference
// that survives a restart is a preference that will one day be left on Advisor
// while a family is looking at the screen, so this always opens on Family.
//
// The same component serves /urns, with `standalone`: a page of its own that
// opens WITHOUT a sign-in, for advisors who have no account. Whoever followed
// that link is an advisor, so it starts on Advisor; the switch stays, because
// the screen still gets turned round to a family.
//
// Layout holds at any width without being measured: the grid is a column
// count, the cards have no pixel floors, and the whole screen is one scroll
// container rather than a scroller inside a scroller.
// ─────────────────────────────────────────────────────────────────────────────

const SORTS = {
  list:      { label: 'List order',  cmp: (a, b) => a.sortOrder - b.sortOrder },
  priceUp:   { label: 'Price, low',  cmp: (a, b) => (a.price ?? 0) - (b.price ?? 0) },
  priceDown: { label: 'Price, high', cmp: (a, b) => (b.price ?? 0) - (a.price ?? 0) },
  name:      { label: 'Name',        cmp: (a, b) => a.name.localeCompare(b.name) },
}

function Picture({ urn, missing, onMissing, className = '' }) {
  if (!urn.imageUrl || missing) {
    return (
      <div className={`flex items-center justify-center bg-stone-50 ${className}`}>
        <span className="text-[11px] text-stone-300 px-3 text-center leading-snug">
          No picture yet
        </span>
      </div>
    )
  }
  return (
    <img
      src={urn.imageUrl}
      alt={urn.name}
      loading="lazy"
      onError={() => onMissing(urn.imageUrl)}
      className={`object-contain ${className}`}
    />
  )
}

export default function NicheUrnCatalog({ onClose, standalone = false }) {
  const [urns,    setUrns]    = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [schemaMissing, setSchemaMissing] = useState(false)

  // Opened from the portal it starts on Family, so turning the screen round is
  // never one forgotten toggle away from the trade detail. Opened at /urns it
  // starts on Advisor: that link is sent to advisors, and the trade detail is
  // the reason it is sent.
  const [advisor, setAdvisor] = useState(standalone)
  const [search,  setSearch]  = useState('')
  const [family,  setFamily]  = useState('')      // '' = every family
  const [sortKey, setSortKey] = useState('list')
  const [openId,  setOpenId]  = useState(null)    // the urn shown large
  const [broken,  setBroken]  = useState(() => new Set())

  function markMissing(url) {
    setBroken(prev => (prev.has(url) ? prev : new Set(prev).add(url)))
  }

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const rows = await fetchNicheUrns()
        if (alive) setUrns(rows)
      } catch (e) {
        if (!alive) return
        if (e instanceof CemeterySchemaError) setSchemaMissing(true)
        setError(e.message || String(e))
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => { alive = false }
  }, [])

  // Esc steps back one level: out of the large picture, then out of the
  // catalogue. Closing the whole screen from the picture would lose the
  // advisor's place in a list they are part way through.
  useEffect(() => {
    function onKey(e) {
      if (e.key !== 'Escape') return
      if (openId) setOpenId(null)
      else if (!standalone) onClose?.()   // its own page has nothing to close back to
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openId, onClose, standalone])

  // Only families that actually come in more than one version earn a chip.
  // Chipping all 25 names filled a phone screen before a single urn appeared,
  // and a chip that narrows 41 rows to 1 is a worse search box.
  const families = useMemo(() => {
    const seen = new Map()
    for (const u of urns) seen.set(u.family, (seen.get(u.family) || 0) + 1)
    return [...seen.entries()]
      .filter(([, count]) => count > 1)
      .map(([name, count]) => ({ name, count }))
  }, [urns])

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    const hit = u => !q || [
      u.name, u.family,
      // Supplier and code are searchable only when they are on screen —
      // otherwise a family view would silently filter on something invisible.
      ...(advisor ? [u.supplier, u.hmisCode] : []),
    ].some(s => String(s || '').toLowerCase().includes(q))

    return urns
      .filter(u => (!family || u.family === family) && hit(u))
      .sort(SORTS[sortKey].cmp)
  }, [urns, search, family, sortKey, advisor])

  const open      = shown.find(u => u.id === openId) || null
  const openIndex = open ? shown.indexOf(open) : -1

  function step(by) {
    if (openIndex < 0 || !shown.length) return
    const next = (openIndex + by + shown.length) % shown.length
    setOpenId(shown[next].id)
  }

  return (
    <div className="fixed inset-0 z-50 bg-white overflow-y-auto overscroll-contain">

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h1 className="text-base font-semibold tracking-tight text-stone-900">
              Glass-Fronted Niche Urns
            </h1>
            <p className="text-stone-400 text-xs mt-0.5 truncate">
              Ocean View Burial Park · permitted urns
            </p>
          </div>

          <div className="flex items-center gap-2 ml-auto shrink-0">
            {/* Which audience is looking. Quiet at rest, obvious once on. */}
            <div className="inline-flex rounded-lg border border-stone-200 p-0.5 bg-stone-50">
              {[['Family', false], ['Advisor', true]].map(([label, val]) => (
                <button
                  key={label}
                  onClick={() => setAdvisor(val)}
                  aria-pressed={advisor === val}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    advisor === val
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-500 hover:text-stone-700'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <ShareLink />

            {standalone ? (
              // Signed out this leads to the sign-in; with a session it lands
              // on the portal chooser. "Sign in" is the honest label for the
              // page's own audience, and harmless for anyone already in.
              <a href="/"
                 className="text-xs text-stone-400 hover:text-stone-700 transition-colors px-3 py-2">
                Sign in
              </a>
            ) : (
              <button onClick={onClose}
                      className="text-xs text-stone-400 hover:text-stone-700 transition-colors px-3 py-2">
                Close
              </button>
            )}
          </div>
        </div>

        {/* ── Search, families, sort ─────────────────────────────────────── */}
        {!loading && !schemaMissing && urns.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={advisor ? 'Search name, supplier or HMIS…' : 'Search urns…'}
              className="input text-xs py-1.5 flex-1 min-w-0"
              aria-label="Search urns"
            />

            <select
              value={sortKey}
              onChange={e => setSortKey(e.target.value)}
              className="input text-xs py-1.5 w-auto shrink-0"
              aria-label="Sort"
            >
              {Object.entries(SORTS).map(([k, s]) => (
                <option key={k} value={k}>{s.label}</option>
              ))}
            </select>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5">

        {loading && <p className="text-sm text-stone-400 text-center py-20">Loading urns…</p>}

        {!loading && schemaMissing && (
          <div className="max-w-xl mx-auto">
            <div className="card p-6">
              <h2 className="text-base font-bold text-stone-800">Can’t reach the cemetery data</h2>
              <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                The API isn’t serving the <code className="bg-stone-100 px-1 py-0.5 rounded text-[13px]">cemetery</code>
                {' '}schema yet. Once that’s switched on this page will load normally.
              </p>
              {error && <p className="text-[11px] text-stone-400 mt-4 font-mono break-all">{error}</p>}
            </div>
          </div>
        )}

        {!loading && !schemaMissing && urns.length === 0 && (
          <div className="max-w-xl mx-auto">
            <div className="card p-6">
              <h2 className="text-base font-bold text-stone-800">No urns loaded</h2>
              <p className="text-sm text-stone-600 mt-2">
                Run <code className="bg-stone-100 px-1.5 py-0.5 rounded">supabase/migration_cemetery_niche_urns.sql</code>
                {' '}to load the permitted list.
              </p>
              {error && <p className="text-xs text-red-600 mt-3 font-mono break-all">{error}</p>}
            </div>
          </div>
        )}

        {!loading && !schemaMissing && urns.length > 0 && (
          <>
            {/* Family chips. A plain wrapping row — no sideways scroller to
                lose things in on a phone. */}
            {families.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-5">
                <Chip on={!family} onClick={() => setFamily('')}>
                  All <span className={family ? 'text-stone-400 ml-1' : 'text-white/50 ml-1'}>{urns.length}</span>
                </Chip>
                {families.map(f => (
                  <Chip key={f.name} on={family === f.name} onClick={() => setFamily(f.name)}>
                    {f.name}
                    <span className={family === f.name ? 'text-white/50 ml-1' : 'text-stone-400 ml-1'}>
                      {f.count}
                    </span>
                  </Chip>
                ))}
              </div>
            )}

            {shown.length === 0 ? (
              <p className="text-sm text-stone-400 text-center py-16">
                Nothing matches “{search}”.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4">
                {shown.map(u => (
                  <Card key={u.id} urn={u} advisor={advisor}
                        missing={broken.has(u.imageUrl)} onMissing={markMissing}
                        onOpen={() => setOpenId(u.id)} />
                ))}
              </div>
            )}

            <p className="text-[11px] text-stone-300 text-center mt-8">
              {shown.length === urns.length
                ? `${urns.length} urns permitted in a glass-fronted niche`
                : `${shown.length} of ${urns.length} urns`}
            </p>
          </>
        )}
      </main>

      {/* ── One urn, large ───────────────────────────────────────────────── */}
      {open && (
        <Detail urn={open} advisor={advisor}
                missing={broken.has(open.imageUrl)} onMissing={markMissing}
                position={`${openIndex + 1} of ${shown.length}`}
                onPrev={() => step(-1)} onNext={() => step(1)}
                onClose={() => setOpenId(null)} />
      )}
    </div>
  )
}

/**
 * The link that opens this catalogue on its own, for sending to another
 * advisor. Copying is attempted first and the address is shown either way:
 * clipboard access is refused often enough — an insecure origin, an older
 * browser, a locked-down device — that a button which only ever says "Copied"
 * would sometimes be lying.
 */
function ShareLink() {
  const url = `${window.location.origin}/urns`
  const [state, setState] = useState('idle')   // idle | copied | shown

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
      setTimeout(() => setState('idle'), 2500)
    } catch {
      setState('shown')
    }
  }

  if (state === 'shown') {
    return (
      <span className="text-[11px] text-stone-500 font-mono px-2 py-1 bg-stone-50
                       border border-stone-200 rounded-lg select-all break-all max-w-[220px]">
        {url}
      </span>
    )
  }

  return (
    <button onClick={copy}
            title="Copy the link a family can open on their own phone"
            className="text-xs text-stone-400 hover:text-stone-700 transition-colors px-3 py-2">
      {state === 'copied' ? 'Link copied' : 'Share link'}
    </button>
  )
}

function Chip({ on, onClick, children }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
        on ? 'bg-stone-900 text-white border-stone-900'
           : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'}`}
    >
      {children}
    </button>
  )
}

function Card({ urn, advisor, missing, onMissing, onOpen }) {
  const variant = variantOf(urn.name, urn.family)
  return (
    <button
      onClick={onOpen}
      className="card overflow-hidden text-left hover:border-stone-300 transition-colors
                 flex flex-col focus:outline-none focus:ring-2 focus:ring-primary-500/30"
    >
      <Picture urn={urn} missing={missing} onMissing={onMissing}
               className="w-full aspect-square p-3" />

      <div className="px-3 pb-3 pt-2 border-t border-stone-100 flex-1 flex flex-col">
        <p className="text-[13px] font-medium text-stone-800 leading-snug">
          {urn.family}
        </p>
        {variant && (
          <p className="text-[11px] text-stone-500 leading-snug mt-0.5">{variant}</p>
        )}

        <p className="text-[13px] font-semibold text-stone-900 mt-1.5">{money(urn.price)}</p>

        {advisor && (
          <p className="text-[10px] text-stone-400 leading-relaxed mt-1.5 break-words">
            {[urn.supplier, urn.hmisCode].filter(Boolean).join(' · ')}
            {fitSummary(urn) && <><br />{fitSummary(urn)}</>}
          </p>
        )}
      </div>
    </button>
  )
}

function Detail({ urn, advisor, missing, onMissing, position, onPrev, onNext, onClose }) {
  const variant = variantOf(urn.name, urn.family)
  return (
    <div className="fixed inset-0 z-[60] bg-white flex flex-col">
      <header className="border-b border-stone-200 shrink-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
          <button onClick={onClose}
                  className="text-xs text-stone-400 hover:text-stone-700 transition-colors">
            ← Back
          </button>
          <span className="text-[11px] text-stone-300 ml-auto">{position}</span>
          <div className="flex items-center gap-1">
            <button onClick={onPrev} aria-label="Previous urn"
                    className="w-8 h-8 rounded-lg border border-stone-200 text-stone-500
                               hover:border-stone-300 hover:text-stone-700 transition-colors">‹</button>
            <button onClick={onNext} aria-label="Next urn"
                    className="w-8 h-8 rounded-lg border border-stone-200 text-stone-500
                               hover:border-stone-300 hover:text-stone-700 transition-colors">›</button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6
                        grid gap-6 sm:gap-8 grid-cols-1 sm:grid-cols-2 items-start">

          <Picture urn={urn} missing={missing} onMissing={onMissing}
                   className="w-full aspect-square rounded-xl border border-stone-200/80 bg-white p-4" />

          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight text-stone-900 leading-tight">
              {urn.family}
            </h2>
            {variant && <p className="text-sm text-stone-500 mt-1">{variant}</p>}

            <p className="text-lg font-semibold text-stone-900 mt-4">{money(urn.price)}</p>

            {advisor && (
              <dl className="mt-6 border-t border-stone-100 divide-y divide-stone-100 text-sm">
                <Row label="Supplier">{urn.supplier || '—'}</Row>
                <Row label="HMIS code">
                  <span className="font-mono text-[13px]">{urn.hmisCode || '—'}</span>
                </Row>
                <Row label="Single niche">
                  {urn.singleMax ? `Up to ${urn.singleMax}` : '—'}
                </Row>
                <Row label="Oversized 24″ niche">
                  {urn.oversizedMax ? `Up to ${urn.oversizedMax}` : '—'}
                </Row>
                <Row label="Catalogue name">
                  <span className="text-stone-500">{urn.name}</span>
                </Row>
              </dl>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, children }) {
  return (
    <div className="py-2.5 flex flex-wrap items-baseline gap-x-4 gap-y-0.5">
      <dt className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">{label}</dt>
      <dd className="text-stone-700 ml-auto text-right break-words min-w-0">{children}</dd>
    </div>
  )
}
