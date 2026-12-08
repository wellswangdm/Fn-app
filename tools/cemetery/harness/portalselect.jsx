import React from 'react'
import { createRoot } from 'react-dom/client'
import PortalSelect from '../../../src/pages/PortalSelect.jsx'
import '../../../src/index.css'
createRoot(document.getElementById('root')).render(
  <PortalSelect user={{ id:'u1', email:'w@x.com', user_metadata:{ full_name:'Wells Wang' } }}
                onSelect={id => console.log('select', id)} onSignOut={() => console.log('sign out')} />
)
