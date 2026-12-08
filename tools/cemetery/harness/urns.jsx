import React from 'react'
import { createRoot } from 'react-dom/client'
import NicheUrnCatalog from '../../../src/components/cemetery/NicheUrnCatalog.jsx'
import '../../../src/index.css'
createRoot(document.getElementById('root'))
  .render(<NicheUrnCatalog onClose={() => console.log('close')} />)
