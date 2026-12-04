import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/globals.css'
import './styles/animations.css'
import { LenisProvider } from './components/layout/LenisProvider.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LenisProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </LenisProvider>
  </StrictMode>,
)
