import { LucideProvider } from 'lucide-react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo-narrow/wght.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Every icon is the same size and stroke, so none of them sets its own. */}
    <LucideProvider size={18} strokeWidth={1.5}>
      <App />
    </LucideProvider>
  </StrictMode>,
)
