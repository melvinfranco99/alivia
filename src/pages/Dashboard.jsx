import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Check, Compass, FileText, HandHeart, Inbox, LogOut, Plus, Send, X } from 'lucide-react'
import { api } from '../lib/api'
import { useAsync, useAuth, useToast } from '../lib/context'
import { COUNTRIES, REQUEST_STATUS } from '../lib/constants'
import { money, relative } from '../lib/format'
import { Avatar, DebtCard, Empty, Spinner, UserName } from '../components/ui'

function Incoming() {
  const toast = useToast()
  const list = useAsync(() => api.incomingRequests(), [])
  async function respond(id, status) {
    try { await api.respondRequest(id, status); toast(status === 'approved' ? 'Acceso concedido' : 'Solicitud rechazada'); list.reload() } catch (e) { toast(e.message, 'err') }
  }
  if (list.loading) return <Spinner />
  if (!list.data.length) return <div className="card"><Empty icon={Inbox} title="Aún no tienes solicitudes">Cuando un benefactor quiera ver tus pruebas, aparecerá aquí.</Empty></div>
  return (
    <div className="card">
      {list.data.map((r) => (
        <div key={r.id} className="list-item">
          <Avatar user={r.benefactor} lg />
          <div className="grow">
            <div className="row wrap" style={{ gap: 8 }}>
              <b><UserName user={r.benefactor} /></b>
              <span className={`badge ${REQUEST_STATUS[r.status].tone}`}>{REQUEST_STATUS[r.status].label}</span>
              <span className="small muted">{relative(r.created_at)}</span>
            </div>
            <div className="small muted" style={{ margin: '2px 0 6px' }}>
              Sobre <Link to={`/deuda/${r.debt_id}`} style={{ textDecoration: 'underline' }}>{r.debt?.title}</Link>
              {r.pledge_amount ? <> · ofrece cubrir <b className="num">{money(r.pledge_amount, r.debt?.currency)}</b></> : null}
            </div>
            <div className="prose small">{r.message}</div>
          </div>
          {r.status === 'pending' && (
            <div className="row">
              <button className="btn btn-ghost btn-sm" onClick={() => respond(r.id, 'rejected')}><X size={15} /> Rechazar</button>
              <button className="btn btn-brand btn-sm" onClick={() => respond(r.id, 'approved')}><Check size={15} /> Aprobar acceso</button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function Outgoing() {
  const list = useAsync(() => api.outgoingRequests(), [])
  if (list.loading) return <Spinner />
  if (!list.data.length) {
    return <div className="card"><Empty icon={Send} title="Todavía no has solicitado acceso a ninguna deuda">
      <Link to="/explorar" className="btn btn-primary" style={{ marginTop: 12 }}><Compass size={16} /> Explorar deudas</Link>
    </Empty></div>
  }
  return (
    <div className="grid">
      {list.data.filter((r) => r.debt).map((r) => (
        <div key={r.id} className="stack">
          <DebtCard debt={r.debt} />
          <div className="row small" style={{ gap: 8, marginTop: 8 }}>
            Tu solicitud: <span className={`badge ${REQUEST_STATUS[r.status].tone}`}>{REQUEST_STATUS[r.status].label}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function MyDebts() {
  const list = useAsync(() => api.myDebts(), [])
  if (list.loading) return <Spinner />
  if (!list.data.length) {
    return <div className="card"><Empty icon={FileText} title="No has publicado ninguna deuda">
      <Link to="/publicar" className="btn btn-brand" style={{ marginTop: 12 }}><Plus size={16} /> Publicar mi primera deuda</Link>
    </Empty></div>
  }
  const byCur = list.data.reduce((a, d) => { a[d.currency] = (a[d.currency] || 0) + (d.amount - d.amount_paid); return a }, {})
  return (
    <>
      <div className="stat-tiles">
        <div className="card"><span className="small muted">Deudas publicadas</span><b className="num">{list.data.length}</b></div>
        <div className="card"><span className="small muted">Pendiente</span><b className="num">{Object.entries(byCur).map(([c, v]) => money(v, c)).join(' · ')}</b></div>
        <div className="card"><span className="small muted">Saldadas</span><b className="num">{list.data.filter((d) => d.status === 'paid').length}</b></div>
      </div>
      <div className="grid">{list.data.map((d) => <DebtCard key={d.id} debt={d} />)}</div>
    </>
  )
}

function Profile() {
  const { user, refresh } = useAuth()
  const toast = useToast()
  const [f, setF] = useState({ display_name: user.display_name, country: user.country || '', bio: user.bio || '' })
  async function save(e) {
    e.preventDefault()
    try { await api.updateProfile(f); await refresh(); toast('Perfil actualizado') } catch (err) { toast(err.message, 'err') }
  }
  return (
    <form className="card pad stack" style={{ maxWidth: 560 }} onSubmit={save}>
      <div className="field"><label>Nombre visible</label><input className="input" required minLength={2} value={f.display_name} onChange={(e) => setF({ ...f, display_name: e.target.value })} /></div>
      <div className="field"><label>País</label>
        <select className="input" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })}>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <div className="field"><label>Presentación</label><textarea className="input" rows={3} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></div>
      <div className="field"><label>Correo</label><input className="input" value={user.email} disabled /></div>
      <div className="row"><button className="btn btn-primary">Guardar cambios</button></div>
    </form>
  )
}

export default function Dashboard() {
  const { user, loading } = useAuth()
  const isDebtor = user?.role === 'debtor'
  const [tab, setTab] = useState(null)
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/acceso?volver=/panel" replace />

  const tabs = isDebtor
    ? [['debts', 'Mis deudas', FileText], ['incoming', 'Solicitudes recibidas', Inbox], ['profile', 'Perfil', null]]
    : [['outgoing', 'Mis solicitudes', HandHeart], ['profile', 'Perfil', null]]
  const current = tab || tabs[0][0]

  return (
    <div className="container" style={{ paddingBottom: 60 }}>
      <div className="page-head row between wrap">
        <div className="row" style={{ gap: 14 }}>
          <Avatar user={user} lg />
          <div>
            <h1 style={{ fontSize: 28, margin: 0 }}><UserName user={user} /></h1>
            <span className="muted small">{isDebtor ? 'Cuenta de persona deudora' : 'Cuenta de benefactor'} · {user.email}</span>
          </div>
        </div>
        <div className="row">
          {isDebtor && <Link to="/publicar" className="btn btn-brand"><Plus size={16} /> Publicar deuda</Link>}
          <button className="btn btn-ghost" onClick={() => api.signOut()}><LogOut size={16} /> Salir</button>
        </div>
      </div>
      <div className="dash-tabs">
        {tabs.map(([k, l]) => <button key={k} className={current === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {current === 'debts' && <MyDebts />}
      {current === 'incoming' && <Incoming />}
      {current === 'outgoing' && <Outgoing />}
      {current === 'profile' && <Profile />}
    </div>
  )
}
