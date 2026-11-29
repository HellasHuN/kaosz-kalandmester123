import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
const MagicWorkshop = lazy(() => import('./magic/MagicWorkshop.jsx'))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {new URLSearchParams(location.search).has('magia') ? <Suspense><MagicWorkshop /></Suspense> : <App />}
  </StrictMode>,
)
