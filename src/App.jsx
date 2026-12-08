import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase.js'
import QuoteList from './pages/QuoteList.jsx'
import QuoteEditor from './pages/QuoteEditor.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SetPasswordPage from './pages/SetPasswordPage.jsx'
import ShareView from './pages/ShareView.jsx'
import PortalSelect from './pages/PortalSelect.jsx'
import CemeteryPortal from './pages/CemeteryPortal.jsx'
import NicheUrnCatalog from './components/cemetery/NicheUrnCatalog.jsx'

// Capture invite/recovery flag before Supabase strips the URL hash
const hashParams    = new URLSearchParams(window.location.hash.replace('#', ''))
const NEEDS_PW_FLAG = ['invite', 'recovery'].includes(hashParams.get('type'))

const SHARE_ID = window.location.pathname.match(/^\/share\/([a-f0-9-]{36})$/)?.[1] ?? null

// The urn catalogue a family can open on their own phone. A fixed path, not a
// secret token — the link is meant to be sent, printed on a card and reopened
// later, so it has to stay the same. It reads cemetery.niche_urns signed out,
// which is granted in supabase/migration_cemetery_niche_urns_public_read.sql
// and can be taken away there; nothing else in the cemetery schema opens up.
const SHOW_URNS = /^\/urns\/?$/.test(window.location.pathname)

export default function App() {
  if (SHARE_ID)  return <ShareView id={SHARE_ID} />
  if (SHOW_URNS) return <NicheUrnCatalog shared />
  const [session,        setSession]       = useState(undefined) // undefined = still loading
  const [needsPassword,  setNeedsPassword] = useState(NEEDS_PW_FLAG)
  const [portal,         setPortal]        = useState(null)      // null = portal chooser
  const [view,           setView]          = useState('list')
  const [editingQuoteId, setEditingQuoteId] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, s) => setSession(s ?? null))
    return () => subscription.unsubscribe()
  }, [])

  function openNew()    { setEditingQuoteId(null); setView('new') }
  function openEdit(id) { setEditingQuoteId(id);   setView('edit') }
  function backToList() { setView('list'); setEditingQuoteId(null) }
  function signOut()    { setPortal(null); supabase.auth.signOut() }

  function selectPortal(id) { setView('list'); setEditingQuoteId(null); setPortal(id) }
  function switchPortal()   { setView('list'); setEditingQuoteId(null); setPortal(null) }

  if (session === undefined) return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center">
      <p className="text-stone-400 text-sm">Loading…</p>
    </div>
  )

  if (!session)       return <LoginPage />
  if (needsPassword)  return <SetPasswordPage onDone={() => setNeedsPassword(false)} />

  // After sign-in, pick a portal before entering an app
  if (!portal) return (
    <PortalSelect user={session.user} onSelect={selectPortal} onSignOut={signOut} />
  )

  if (portal === 'cemetery') return (
    <CemeteryPortal user={session.user} userId={session.user.id}
                    onSwitchPortal={switchPortal} onSignOut={signOut} />
  )

  if (view === 'list') {
    return <QuoteList onNew={openNew} onEdit={openEdit} onSignOut={signOut} onSwitchPortal={switchPortal} userId={session.user.id} user={session.user} />
  }

  return (
    <QuoteEditor
      key={editingQuoteId ?? 'new'}
      quoteId={editingQuoteId}
      onDone={backToList}
      onEdit={openEdit}
      userId={session.user.id}
      user={session.user}
    />
  )
}
