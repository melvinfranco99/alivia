import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Inbox, Search } from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/context'
import { CATEGORIES, COUNTRIES, CURRENCIES, DEBT_STATUS } from '../lib/constants'
import { DebtCard, Empty, Spinner } from '../components/ui'
import { money } from '../lib/format'

export default function Explore() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const f = Object.fromEntries(params.entries())

  useEffect(() => {
    const t = setTimeout(() => set('q', q), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  function set(k, v) {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v); else next.delete(k)
    if (k === 'creditor_type') next.delete('category')
    setParams(next, { replace: true })
  }

  const list = useAsync(() => api.listDebts(f), [params.toString()])
  const totals = (list.data || []).reduce((acc, d) => {
    acc[d.currency] = (acc[d.currency] || 0) + Number(d.amount) - Number(d.amount_paid || 0)
    return acc
  }, {})

  const cats = Object.entries(CATEGORIES).filter(([, c]) => !f.creditor_type || !c.type || c.type === f.creditor_type)

  return (
    <div className="container">
      <div className="page-head">
        <h1>Explorar deudas</h1>
        <p className="muted" style={{ maxWidth: 620 }}>
          Todos los casos muestran el acreedor, el concepto y el importe exacto. Las pruebas documentales están protegidas y se desbloquean cuando el titular aprueba tu solicitud.
        </p>
      </div>

      <div className="row wrap between" style={{ marginBottom: 16 }}>
        <div className="segmented">
          {[['', 'Todas'], ['estado', 'Estado'], ['banco', 'Bancos']].map(([v, l]) => (
            <button key={v} className={(f.creditor_type || '') === v ? 'on' : ''} onClick={() => set('creditor_type', v)}>{l}</button>
          ))}
        </div>
        <div className="segmented">
          {[['', 'Todos'], ...Object.entries(DEBT_STATUS).map(([k, s]) => [k, s.label])].map(([v, l]) => (
            <button key={v} className={(f.status || '') === v ? 'on' : ''} onClick={() => set('status', v)}>{l}</button>
          ))}
        </div>
      </div>

      <div className="filters">
        <div className="search">
          <Search size={17} />
          <input className="input" placeholder="Buscar por concepto o acreedor…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input" value={f.category || ''} onChange={(e) => set('category', e.target.value)}>
          <option value="">Todas las categorías</option>
          {cats.map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
        <select className="input" value={f.country || ''} onChange={(e) => set('country', e.target.value)}>
          <option value="">Todos los países</option>
          {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="input" value={f.currency || ''} onChange={(e) => set('currency', e.target.value)}>
          <option value="">Todas las monedas</option>
          {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="input" value={f.sort || 'recent'} onChange={(e) => set('sort', e.target.value)}>
          <option value="recent">Más recientes</option>
          <option value="amount_desc">Mayor importe</option>
          <option value="amount_asc">Menor importe</option>
        </select>
      </div>

      {list.loading ? <Spinner /> : list.error ? (
        <div className="alert err">{list.error.message}</div>
      ) : list.data.length === 0 ? (
        <Empty icon={Inbox} title="No hay deudas con estos filtros">Prueba a ampliar la búsqueda.</Empty>
      ) : (
        <>
          <p className="small muted">
            {list.data.length} {list.data.length === 1 ? 'caso' : 'casos'} · Pendiente total:{' '}
            {Object.entries(totals).map(([c, v]) => money(v, c)).join(' · ')}
          </p>
          <div className="grid" style={{ paddingBottom: 40 }}>{list.data.map((d) => <DebtCard key={d.id} debt={d} />)}</div>
        </>
      )}
    </div>
  )
}
