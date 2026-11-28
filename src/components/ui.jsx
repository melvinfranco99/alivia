import { Link } from 'react-router-dom'
import { BadgeCheck, Building2, Landmark, Paperclip, X } from 'lucide-react'
import { CATEGORIES, CREDITOR_TYPES, DEBT_STATUS } from '../lib/constants'
import { initials, money, relative } from '../lib/format'

export function Spinner() {
  return <div className="loading"><div className="spinner" /></div>
}

export function StatusBadge({ status }) {
  const s = DEBT_STATUS[status] || DEBT_STATUS.open
  return <span className={`badge ${s.tone}`}>{s.label}</span>
}

export function CreditorIcon({ type, size = 15 }) {
  return type === 'estado' ? <Landmark size={size} /> : <Building2 size={size} />
}

export function Avatar({ user, lg }) {
  return <div className={`avatar ${lg ? 'lg' : ''} ${user?.role === 'benefactor' ? 'bene' : ''}`}>{initials(user?.display_name)}</div>
}

export function UserName({ user }) {
  return (
    <span className="row" style={{ gap: 5, display: 'inline-flex' }}>
      {user?.display_name || 'Usuario'}
      {user?.verified && <span className="chip-verified" title="Identidad verificada"><BadgeCheck size={15} /></span>}
    </span>
  )
}

export function Progress({ value, max }) {
  const pct = Math.min(100, Math.round((Number(value) / Number(max)) * 100)) || 0
  return <div className="progress" aria-label={`${pct}% pagado`}><i style={{ width: pct + '%' }} /></div>
}

export function DebtCard({ debt, as = 'link' }) {
  const inner = (
    <>
      <div className="top">
        <span className="badge gray"><CreditorIcon type={debt.creditor_type} size={13} /> {CREDITOR_TYPES[debt.creditor_type]?.short}</span>
        <span className="badge gray">{CATEGORIES[debt.category]?.label.split(' (')[0]}</span>
        <span style={{ marginLeft: 'auto' }}><StatusBadge status={debt.status} /></span>
      </div>
      <h3>{debt.title}</h3>
      <div className="creditor"><CreditorIcon type={debt.creditor_type} size={14} /> {debt.creditor_name}</div>
      <div className="amount num">{money(debt.amount, debt.currency)}</div>
      {debt.amount_paid > 0 && (
        <>
          <Progress value={debt.amount_paid} max={debt.amount} />
          <div className="small muted" style={{ marginTop: 6 }}>{money(debt.amount_paid, debt.currency)} cubiertos</div>
        </>
      )}
      <div className="foot">
        <span className="row" style={{ gap: 8 }}><Avatar user={debt.owner} /> <UserName user={debt.owner} /></span>
        <span className="row" style={{ gap: 10 }}>
          <span className="row" style={{ gap: 4 }} title="Pruebas privadas"><Paperclip size={13} />{debt.proofs_count}</span>
          {relative(debt.created_at)}
        </span>
      </div>
    </>
  )
  return as === 'link'
    ? <Link to={`/deuda/${debt.id}`} className="debt-card">{inner}</Link>
    : <div className="debt-card">{inner}</div>
}

export function Modal({ title, children, onClose }) {
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="row between" style={{ marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 19 }}>{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Cerrar"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="empty">
      {Icon && <Icon size={42} />}
      <h3 style={{ color: 'var(--ink)', fontSize: 17 }}>{title}</h3>
      <div>{children}</div>
    </div>
  )
}
