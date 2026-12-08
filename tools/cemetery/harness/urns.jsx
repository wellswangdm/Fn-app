import React from 'react'
import { createRoot } from 'react-dom/client'
import NicheUrnCatalog from '../../../src/components/cemetery/NicheUrnCatalog.jsx'
import '../../../src/index.css'

// ?standalone=1 shows it as /urns does — its own page, opening on Advisor.
const standalone = new URLSearchParams(location.search).get('standalone') === '1'
createRoot(document.getElementById('root'))
  .render(<NicheUrnCatalog standalone={standalone} onClose={() => console.log('close')} />)
