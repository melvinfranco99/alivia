import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ChevronLeft, Clock, FileText, HandHeart, Info, KeyRound, Lock, MapPin, ShieldCheck, Trash2, Unlock,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync, useAuth, useToast } from '../lib/context'
import { CATEGORIES, CREDITOR_TYPES } from '../lib/constants'
import { bytes, date, maskReference, money } from '../lib/format'
import { Avatar, CreditorIcon, Modal, Progress, Spinner, StatusBadge, UserName } from '../components/ui'

function RequestModal({ debt, onClose, onDone }) {
  const toast = useToast()
  const [message, setMessage] = useState('')
  const [pledge, setPledge] = useState(String(Number(debt.amount) - Number(debt.amount_paid || 0)))
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await api.requestAccess(debt.id, { message, pledge_amount: pledge })
      toast('Solicitud enviada al titular de la deuda')
      onDone()
    } catch (err) { toast(err.message, 'err') } finally { setBusy(false) }
  }
  return (
    <Modal title="Solicitar acceso a las pruebas" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <p className="muted small" style={{ margin: 0 }}>
          El titular revisará tu solicitud. Si la aprueba, verás la documentación, la referencia completa y las instrucciones para pagar directamente a <b>{debt.creditor_name}</b>.
        </p>
        <div className="field">
          <label>Importe que te planteas cubrir ({debt.currency})</label>
          <input className="input num" type="number" min="0" step="0.01" value={pledge} onChange={(e) => setPledge(e.target.value)} />
          <span className="hint">Orientativo. Puedes cubrir la totalidad o una parte.</span>
        </div>
        <div className="field">
          <label>Mensaje para el titular</label>
          <textarea className="input" required minLength={10} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)}
            placeholder="Preséntate e indica cómo prefieres que os pongáis en contacto (correo, teléfono…)" />
        </div>
        <button className="btn btn-brand btn-block" disabled={busy}>{busy ? 'Enviando…' : 'Enviar solicitud'}</button>
      </form>
    </Modal>
  )
}

function OwnerPanel({ debt, onChange }) {
  const toast = useToast()
  const nav = useNavigate()
  const [paid, setPaid] = useState(String(debt.amount_paid || 0))
  async function save(patch, msg) {
    try { await api.updateDebt(debt.id, patch); toast(msg); onChange() } catch (e) { toast(e.message, 'err') }
  }
  async function remove() {
    if (!window.confirm('¿Retirar esta deuda de forma permanente? Se borrarán también las pruebas.')) return
    try { await api.deleteDebt(debt.id); toast('Deuda retirada'); nav('/panel') } catch (e) { toast(e.message, 'err') }
  }
  return (
    <div className="card pad stack" style={{ marginTop: 16 }}>
      <h3 style={{ fontSize: 16, margin: 0 }}>Gestionar mi deuda</h3>
      <div className="field">
        <label>Importe ya cubierto ({debt.currency})</label>
        <div className="row">
          <input className="input num" type="number" min="0" max={debt.amount} step="0.01" value={paid} onChange={(e) => setPaid(e.target.value)} />
          <button className="btn btn-ghost" onClick={() => {
            const v = Math.min(Number(paid) || 0, Number(debt.amount))
            save({ amount_paid: v, status: v >= Number(debt.amount) ? 'paid' : v > 0 ? 'in_progress' : debt.status }, 'Importe actualizado')
          }}>Guardar</button>
        </div>
      </div>
      {debt.status !== 'paid' && (
        <button className="btn btn-brand btn-block" onClick={() => save({ status: 'paid', amount_paid: debt.amount }, '¡Enhorabuena! Deuda marcada como pagada')}>
          Marcar como pagada
        </button>
      )}
      <button className="btn btn-danger btn-block" onClick={remove}><Trash2 size={16} /> Retirar publicación</button>
    </div>
  )
}

export default function DebtDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [modal, setModal] = useState(false)
  const debt = useAsync(() => api.getDebt(id), [id])
  const priv = useAsync(() => api.getPrivate(id), [id, user?.id])
  const myReq = useAsync(() => api.myRequestFor(id), [id, user?.id])

  if (debt.loading) return <Spinner />
  if (debt.error) return <div className="container" style={{ padding: '60px 20px' }}><div className="alert err">{debt.error.message}</div></div>

  const d = debt.data
  const isOwner = user?.id === d.user_id
  const remaining = Math.max(0, Number(d.amount) - Number(d.amount_paid || 0))
  const unlocked = !!priv.data

  let cta
  if (isOwner) cta = null
  else if (!user) cta = <Link to={`/acceso?modo=registro&rol=benefactor&volver=/deuda/${d.id}`} className="btn btn-brand btn-block btn-lg"><HandHeart size={18} /> Quiero pagar esta deuda</Link>
  else if (user.role !== 'benefactor') cta = <div className="alert info"><Info size={16} /> Solo las cuentas de benefactor pueden solicitar acceso y ofrecer pagar deudas.</div>
  else if (myReq.data?.status === 'pending') cta = <div className="alert warn"><Clock size={16} /> Tu solicitud está pendiente de aprobación por el titular.</div>
  else if (myReq.data?.status === 'rejected') cta = <div className="alert err"><Info size={16} /> El titular ha rechazado tu solicitud.</div>
  else if (myReq.data?.status === 'approved') cta = <div className="alert ok"><Unlock size={16} /> Acceso concedido. Consulta las instrucciones de pago.</div>
  else if (d.status !== 'paid') cta = <button className="btn btn-brand btn-block btn-lg" onClick={() => setModal(true)}><HandHeart size={18} /> Quiero pagar esta deuda</button>

  return (
    <div className="container">
      <div style={{ padding: '22px 0 18px' }}>
        <Link to="/explorar" className="row small muted" style={{ gap: 4 }}><ChevronLeft size={16} /> Volver a explorar</Link>
      </div>
      <div className="detail">
        <div className="stack">
          <div className="card pad">
            <div className="row wrap" style={{ gap: 8, marginBottom: 14 }}>
              <span className="badge gray"><CreditorIcon type={d.creditor_type} size={13} /> {CREDITOR_TYPES[d.creditor_type]?.label}</span>
              <span className="badge gray">{CATEGORIES[d.category]?.label}</span>
              <StatusBadge status={d.status} />
            </div>
            <h1 style={{ fontSize: 'clamp(26px, 3.4vw, 34px)' }}>{d.title}</h1>
            <div className="row wrap" style={{ gap: 18, margin: '14px 0 4px' }}>
              <span className="row" style={{ gap: 8 }}><Avatar user={d.owner} /> <UserName user={d.owner} /></span>
              {d.country && <span className="row small muted" style={{ gap: 5 }}><MapPin size={14} /> {d.country}</span>}
              <span className="small muted">Publicada el {date(d.created_at)}</span>
            </div>
          </div>

          <div className="card pad">
            <h2 style={{ fontSize: 18 }}>A qué se refiere la deuda</h2>
            <p className="prose">{d.description}</p>
            {d.story && (<><h2 style={{ fontSize: 18, marginTop: 24 }}>Situación personal</h2><p className="prose">{d.story}</p></>)}
            <dl className="kv" style={{ marginTop: 20 }}>
              <div><dt>Acreedor</dt><dd>{d.creditor_name}</dd></div>
              <div><dt>Tipo</dt><dd>{CREDITOR_TYPES[d.creditor_type]?.short}</dd></div>
              <div><dt>Importe exacto</dt><dd className="num">{money(d.amount, d.currency)}</dd></div>
              <div><dt>Referencia del expediente</dt><dd className="num">{unlocked ? priv.data.reference_full : maskReference('xxxxxxxx' + (d.reference_hint || ''))}</dd></div>
            </dl>
          </div>

          <div className="card pad">
            <div className="row between" style={{ marginBottom: 14 }}>
              <h2 style={{ fontSize: 18, margin: 0 }} className="row">{unlocked ? <Unlock size={18} /> : <Lock size={18} />} Pruebas documentales</h2>
              <span className="badge gray">{d.proofs_count} {d.proofs_count === 1 ? 'archivo' : 'archivos'}</span>
            </div>
            {priv.loading ? <Spinner /> : unlocked ? (
              <div className="stack">
                {isOwner && <div className="alert info"><ShieldCheck size={16} /> Solo tú y los benefactores que apruebes podéis ver esta sección.</div>}
                {priv.data.proofs.length ? (
                  <div className="proof-grid">
                    {priv.data.proofs.map((p) => (
                      <a key={p.id} className="proof" href={p.url} target="_blank" rel="noreferrer" download={p.file_name}>
                        <div className="thumb">{p.mime?.startsWith('image/') ? <img src={p.url} alt={p.file_name} /> : <FileText size={36} color="#94a3b8" />}</div>
                        <div className="name">{p.file_name}<div className="muted">{p.size ? bytes(p.size) : ''}</div></div>
                      </a>
                    ))}
                  </div>
                ) : <p className="muted">No se han subido archivos.</p>}
                <div className="card" style={{ padding: 18, background: '#f8fafc' }}>
                  <h3 style={{ fontSize: 15 }} className="row"><KeyRound size={16} /> Instrucciones de pago al acreedor</h3>
                  <p className="prose small" style={{ marginBottom: 10 }}>{priv.data.payment_instructions || '—'}</p>
                  <h3 style={{ fontSize: 15 }}>Contacto del titular</h3>
                  <p className="prose small" style={{ margin: 0 }}>{priv.data.contact_info || '—'}</p>
                </div>
              </div>
            ) : (
              <div className="locked">
                <div className="blur">{Array.from({ length: Math.max(3, Math.min(6, d.proofs_count)) }).map((_, i) => <div key={i} />)}</div>
                <div className="over">
                  <div style={{ maxWidth: 360 }}>
                    <Lock size={28} />
                    <h3 style={{ fontSize: 17, margin: '10px 0 6px' }}>Documentación protegida</h3>
                    <p className="small muted">Las pruebas, la referencia completa y las instrucciones de pago solo son visibles para benefactores aprobados por el titular.</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <aside>
          <div className="card pad">
            <div className="small muted">Importe pendiente</div>
            <div className="big-amount num">{money(remaining, d.currency)}</div>
            <Progress value={d.amount_paid} max={d.amount} />
            <div className="row between small muted" style={{ marginTop: 8, marginBottom: 20 }}>
              <span>{money(d.amount_paid, d.currency)} cubiertos</span>
              <span>Total {money(d.amount, d.currency)}</span>
            </div>
            {cta}
            <div className="alert info small" style={{ marginTop: 16 }}>
              <ShieldCheck size={16} />
              <span>Recomendamos pagar siempre <b>directamente al acreedor</b> con la referencia oficial. Alivia no recibe ni gestiona dinero.</span>
            </div>
          </div>
          {isOwner && <OwnerPanel debt={d} onChange={debt.reload} />}
        </aside>
      </div>
      {modal && <RequestModal debt={d} onClose={() => setModal(false)} onDone={() => { setModal(false); myReq.reload() }} />}
    </div>
  )
}
