import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './auth'
import { PreferenciasProvider } from './preferencias'
import { ProgresoProvider } from './progreso'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PreferenciasProvider>
          <ProgresoProvider>
            <App />
          </ProgresoProvider>
        </PreferenciasProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
