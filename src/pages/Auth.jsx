import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { CircleCheck, HandHeart, Info, User } from 'lucide-react'
import { api, IS_DEMO } from '../lib/api'
import { useAuth, useToast } from '../lib/context'
import { COUNTRIES } from '../lib/constants'

export default function Auth() {
  const [params] = useSearchParams()
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [mode, setMode] = useState(params.get('modo') === 'registro' ? 'signup' : 'login')
  const [role, setRole] = useState(params.get('rol') === 'benefactor' ? 'benefactor' : 'debtor')
  const [f, setF] = useState({ email: '', password: '', display_name: '', country: 'España' })
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const back = params.get('volver') || '/panel'
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  if (user) return <Navigate to={back} replace />

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      if (mode === 'login') {
        await api.signIn(f)
      } else {
        const r = await api.signUp({ ...f, role })
        if (r.needsConfirmation) { setSent(true); return }
        toast('Cuenta creada. ¡Bienvenido a Alivia!')
      }
      nav(back, { replace: true })
    } catch (err) { toast(err.message, 'err') } finally { setBusy(false) }
  }

  function demo(email) { setF((s) => ({ ...s, email, password: 'demo1234' })); setMode('login') }

  return (
    <div className="auth-wrap">
      <div className="auth-side">
        <h2>Transparencia que genera confianza</h2>
        <ul className="checklist">
          <li><CircleCheck size={18} /> Publica el detalle exacto de tu deuda.</li>
          <li><CircleCheck size={18} /> Controla quién accede a tus pruebas.</li>
          <li><CircleCheck size={18} /> Los pagos van siempre directos al acreedor.</li>
        </ul>
      </div>
      <div className="auth-form">
        {sent ? (
          <div style={{ maxWidth: 420 }} className="center">
            <CircleCheck size={44} color="var(--brand)" />
            <h2>Revisa tu correo</h2>
            <p className="muted">Te hemos enviado un enlace para confirmar la cuenta <b>{f.email}</b>.</p>
          </div>
        ) : (
          <form className="stack" onSubmit={submit}>
            <div>
              <h1 style={{ fontSize: 32 }}>{mode === 'login' ? 'Entrar en Alivia' : 'Crear una cuenta'}</h1>
              <p className="muted" style={{ margin: 0 }}>
                {mode === 'login' ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
                <a href="#" style={{ color: 'var(--brand-ink)', fontWeight: 600 }} onClick={(e) => { e.preventDefault(); setMode(mode === 'login' ? 'signup' : 'login') }}>
                  {mode === 'login' ? 'Regístrate' : 'Inicia sesión'}
                </a>
              </p>
            </div>

            {mode === 'signup' && (
              <>
                <div className="choice">
                  <button type="button" className={role === 'debtor' ? 'on' : ''} onClick={() => setRole('debtor')}>
                    <User size={20} /><div><b>Tengo una deuda</b><span>Quiero publicar mi caso</span></div>
                  </button>
                  <button type="button" className={role === 'benefactor' ? 'on' : ''} onClick={() => setRole('benefactor')}>
                    <HandHeart size={20} /><div><b>Quiero ayudar</b><span>Soy benefactor</span></div>
                  </button>
                </div>
                <div className="field">
                  <label>{role === 'benefactor' ? 'Nombre o entidad' : 'Nombre y apellido'}</label>
                  <input className="input" required minLength={2} maxLength={80} value={f.display_name} onChange={set('display_name')} />
                </div>
                <div className="field">
                  <label>País</label>
                  <select className="input" value={f.country} onChange={set('country')}>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select>
                </div>
              </>
            )}
            <div className="field">
              <label>Correo electrónico</label>
              <input className="input" type="email" required autoComplete="email" value={f.email} onChange={set('email')} />
            </div>
            <div className="field">
              <label>Contraseña</label>
              <input className="input" type="password" required minLength={mode === 'signup' ? 8 : 1} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={set('password')} />
              {mode === 'signup' && <span className="hint">Mínimo 8 caracteres.</span>}
            </div>
            <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
              {busy ? 'Un momento…' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
            </button>

            {IS_DEMO && (
              <div className="alert warn small">
                <Info size={16} />
                <div>
                  <b>Cuentas de demostración</b> (contraseña <code>demo1234</code>):
                  <div className="row wrap" style={{ gap: 8, marginTop: 8 }}>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => demo('deudor@demo.alivia')}>Deudora · Laura</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => demo('benefactor@demo.alivia')}>Benefactor · Fundación</button>
                  </div>
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
