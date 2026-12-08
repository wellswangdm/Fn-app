import { useState } from 'react'
import { supabase } from '../lib/supabase.js'

// ─────────────────────────────────────────────────────────────────────────────
// The advisor's own name, phone and contact email
//
// One component for all three headers — the portal chooser, the funeral quote
// list and the cemetery portal. It used to live inline in the funeral list
// only, which meant an advisor working in the cemetery portal had to go back
// to the other portal to fix a phone number that was already printing on their
// cemetery quotes.
//
// These three fields are not decoration: they are the letterhead. Every quote
// a family is handed carries the name, the phone and the contact email from
// public.profiles, so the place to correct them belongs wherever the advisor
// notices they are wrong.
//
// public.profiles is shared by both portals; the cemetery side reads it
// through fetchAdvisor(). A save therefore changes both portals' letterheads
// at once, and `onSaved` lets a page that holds its own copy re-read it.
// ─────────────────────────────────────────────────────────────────────────────

export default function ProfileButton({ user, userId, onSaved, className = '' }) {
  const [open,    setOpen]    = useState(false)
  const [profile, setProfile] = useState({ name: '', phone: '', advisorEmail: '' })
  const [saving,  setSaving]  = useState(false)
  const [msg,     setMsg]     = useState(null)

  const id      = userId || user?.id || null
  const name    = user?.user_metadata?.full_name || user?.user_metadata?.name || ''
  const email   = user?.email || ''
  const initial = (name || email).charAt(0).toUpperCase()

  if (!user && !id) return null

  async function openDialog() {
    // Read on open rather than on mount: three headers mounting this must not
    // mean three profile queries on every page load, and the dialog is rare.
    let phone = '', advisorEmail = ''
    if (id) {
      const { data } = await supabase
        .from('profiles').select('phone, advisor_email').eq('id', id).single()
      phone        = data?.phone         || ''
      advisorEmail = data?.advisor_email || ''
    }
    setProfile({ name, phone, advisorEmail })
    setMsg(null)
    setOpen(true)
  }

  async function save() {
    setSaving(true)
    setMsg(null)
    const [profResult, authResult] = await Promise.all([
      supabase.from('profiles').upsert({
        id, full_name: profile.name, phone: profile.phone,
        advisor_email: profile.advisorEmail, updated_at: new Date().toISOString(),
      }),
      // The header shows the name from the auth session, the quote letterhead
      // reads it from profiles. Both are written, or the two disagree.
      supabase.auth.updateUser({ data: { full_name: profile.name } }),
    ])
    setSaving(false)

    const err = profResult.error || authResult.error
    if (err) { setMsg({ ok: false, text: err.message }); return }
    setMsg({ ok: true, text: 'Profile updated.' })
    onSaved?.({ name: profile.name, phone: profile.phone, email: profile.advisorEmail })
  }

  return (
    <>
      <button onClick={openDialog} title="Edit your name, phone and contact email"
              className={`flex items-center gap-2.5 hover:opacity-70 transition-opacity ${className}`}>
        <div className="w-8 h-8 rounded-full bg-stone-100 border border-stone-200 text-stone-600
                        flex items-center justify-center text-sm font-semibold shrink-0">
          {initial}
        </div>
        <div className="hidden lg:block text-right">
          {name && <p className="text-sm font-medium leading-tight text-stone-700">{name}</p>}
          <p className="text-xs text-stone-400 leading-tight">{email}</p>
        </div>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
            <h3 className="text-sm font-bold text-stone-800">Edit Profile</h3>
            <p className="text-xs text-stone-400 mt-1 mb-4">
              Shown on the letterhead of every quote, in both portals.
            </p>

            <label className="text-xs font-medium text-stone-600 block mb-1">Full name</label>
            <input className="input w-full text-sm mb-3" value={profile.name} autoFocus
                   onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />

            <label className="text-xs font-medium text-stone-600 block mb-1">Phone</label>
            <input className="input w-full text-sm mb-3" value={profile.phone}
                   placeholder="e.g. 778-866-8863"
                   onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />

            <label className="text-xs font-medium text-stone-600 block mb-1">Advisor email</label>
            <input className="input w-full text-sm mb-3" type="email" value={profile.advisorEmail}
                   placeholder="shown on quotes"
                   onChange={e => setProfile(p => ({ ...p, advisorEmail: e.target.value }))} />

            <label className="text-xs font-medium text-stone-500 block mb-1">Login email</label>
            <p className="text-sm text-stone-400 bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 mb-4">
              {user?.email}
            </p>

            {msg && (
              <p className={`text-xs mb-3 ${msg.ok ? 'text-green-600' : 'text-red-500'}`}>{msg.text}</p>
            )}

            <div className="flex gap-2 justify-end">
              <button onClick={() => setOpen(false)}
                      className="btn-secondary text-xs py-1.5 px-4">Close</button>
              <button onClick={save} disabled={saving}
                      className="btn-primary text-xs py-1.5 px-4">
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
