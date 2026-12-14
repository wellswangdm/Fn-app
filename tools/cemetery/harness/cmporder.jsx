// Does the comparison follow the order set by dragging in the list?
// The list and the comparison are rendered side by side against the same
// mock rows, so a drag on the left must move a column on the right.
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import CemeteryQuoteList from '../../../src/pages/CemeteryQuoteList.jsx'
import CemeteryCompare from '../../../src/components/cemetery/CemeteryCompare.jsx'
import '../../../src/index.css'

const park = { id: '6800', name: 'Victory Memorial Park',
               address: '14831 28 Ave, Surrey, BC V4P 1P3', phone: '604-536-3505' }

function App() {
  const [cid, setCid] = useState(null)
  return (
    <div className="min-h-screen bg-stone-50">
      <CemeteryQuoteList park={park} advisor={{ userId: 'u1' }}
                         onOpen={() => {}} onNew={() => {}} onCompare={setCid} />
      {cid && <CemeteryCompare park={park} contactId={cid} onClose={() => setCid(null)} />}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
