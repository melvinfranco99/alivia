import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'
import { Compass, Download, House, LayoutDashboard, Plus, User } from 'lucide-react'
import { useAuth } from '../lib/context'
import { api, IS_DEMO } from '../lib/api'
import { APK_URL } from '../lib/constants'
import { Avatar } from './ui'

export const IS_NATIVE = Capacitor.isNativePlatform()

function DemoBar() {
  if (!IS_DEMO) return null
  return (
    <div className="demo-bar">
      Modo demostración: los datos se guardan solo en este dispositivo.{' '}
      <button onClick={() => { api.resetDemo(); window.location.reload() }}>Restablecer datos de ejemplo</button>
    </div>
  )
}

function Header() {
  const { user } = useAuth()
  return (
    <header className="header">
      <div className="container">
        <Link to="/" className="logo"><img src="./favicon.svg" alt="" /> Alivia</Link>
        <nav className="nav">
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/explorar">Explorar deudas</NavLink>
          <NavLink to="/como-funciona">Cómo funciona</NavLink>
          {!IS_NATIVE && <NavLink to="/descargar">App</NavLink>}
        </nav>
        <div className="actions">
          {user ? (
            <>
              {user.role === 'debtor' && <Link to="/publicar" className="btn btn-brand btn-sm hide-m"><Plus size={16} /> Publicar deuda</Link>}
              <Link to="/panel" className="row" style={{ gap: 8 }} title="Mi panel">
                <Avatar user={user} />
              </Link>
            </>
          ) : (
            <>
              <Link to="/acceso" className="btn btn-ghost btn-sm">Entrar</Link>
              <Link to="/acceso?modo=registro" className="btn btn-primary btn-sm hide-m">Crear cuenta</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function Tabs() {
  const { user } = useAuth()
  return (
    <nav className="tabs">
      <NavLink to="/" end><House size={21} />Inicio</NavLink>
      <NavLink to="/explorar"><Compass size={21} />Explorar</NavLink>
      {(!user || user.role === 'debtor') && (
        <NavLink to="/publicar" className="cta"><span className="ico"><Plus size={19} /></span>Publicar</NavLink>
      )}
      {user
        ? <NavLink to="/panel"><LayoutDashboard size={21} />Panel</NavLink>
        : <NavLink to="/acceso"><User size={21} />Entrar</NavLink>}
      {!IS_NATIVE && <NavLink to="/descargar"><Download size={21} />App</NavLink>}
    </nav>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="cols">
          <div>
            <div className="logo" style={{ marginBottom: 12 }}><img src="./favicon.svg" alt="" /> Alivia</div>
            <p className="muted" style={{ maxWidth: 340 }}>
              Deudas reales, ayuda real. Conectamos a personas endeudadas con el Estado o con bancos con benefactores que deciden pagarlas de forma voluntaria.
            </p>
          </div>
          <div>
            <h4>Plataforma</h4>
            <Link to="/explorar">Explorar deudas</Link>
            <Link to="/publicar">Publicar una deuda</Link>
            <Link to="/como-funciona">Cómo funciona</Link>
          </div>
          <div>
            <h4>Benefactores</h4>
            <Link to="/acceso?modo=registro&rol=benefactor">Crear cuenta</Link>
            <Link to="/como-funciona#benefactores">Pago directo al acreedor</Link>
            {!IS_NATIVE && <a href={APK_URL} download>Descargar APK</a>}
          </div>
          <div>
            <h4>Legal</h4>
            <Link to="/legal">Términos y privacidad</Link>
            <Link to="/legal#riesgos">Aviso de riesgos</Link>
          </div>
        </div>
        <div className="small muted">© {new Date().getFullYear()} Alivia. Alivia no es una entidad financiera ni intermedia en los pagos.</div>
      </div>
    </footer>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <DemoBar />
      <Header />
      <main><Outlet /></main>
      {pathname !== '/acceso' && <Footer />}
      <Tabs />
    </>
  )
}
