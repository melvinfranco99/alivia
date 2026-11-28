import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { Providers } from './lib/context'
import Layout from './components/Layout'
import Home from './pages/Home'
import Explore from './pages/Explore'
import DebtDetail from './pages/DebtDetail'
import Publish from './pages/Publish'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import { Download, HowItWorks, Legal } from './pages/Static'
import './styles/app.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Providers>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="explorar" element={<Explore />} />
            <Route path="deuda/:id" element={<DebtDetail />} />
            <Route path="publicar" element={<Publish />} />
            <Route path="acceso" element={<Auth />} />
            <Route path="panel" element={<Dashboard />} />
            <Route path="como-funciona" element={<HowItWorks />} />
            <Route path="descargar" element={<Download />} />
            <Route path="legal" element={<Legal />} />
            <Route path="*" element={<Home />} />
          </Route>
        </Routes>
      </HashRouter>
    </Providers>
  </StrictMode>,
)
