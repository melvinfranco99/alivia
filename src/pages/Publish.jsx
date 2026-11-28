import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, ChevronLeft, FileText, Info, Landmark, Lock, Upload, X } from 'lucide-react'
import { api, IS_DEMO } from '../lib/api'
import { useAuth, useToast } from '../lib/context'
import { CATEGORIES, COUNTRIES, CURRENCIES, DEMO_MAX_PROOF_BYTES, MAX_PROOF_BYTES } from '../lib/constants'
import { bytes, money } from '../lib/format'
import { DebtCard, Spinner } from '../components/ui'

const STEPS = ['La deuda', 'Explicación', 'Pruebas privadas', 'Revisión']
const ACCEPT = 'image/*,application/pdf'

export default function Publish() {
  const { user, loading } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const fileRef = useRef()
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [files, setFiles] = useState([])
  const [agree, setAgree] = useState(false)
  const [f, setF] = useState({
    creditor_type: 'estado', category: 'impuestos', creditor_name: '', country: user?.country || 'España',
    currency: 'EUR', amount: '', reference_full: '', title: '', description: '', story: '',
    payment_instructions: '', contact_info: user?.email || '',
  })
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  if (loading) return <Spinner />
  if (!user) return <Navigate to="/acceso?modo=registro&volver=/publicar" replace />
  if (user.role !== 'debtor') {
    return (
      <div className="container" style={{ maxWidth: 640, padding: '60px 20px' }}>
        <div className="alert info"><Info size={16} /> Tu cuenta es de benefactor. Para publicar una deuda necesitas una cuenta de persona deudora.</div>
        <Link to="/explorar" className="btn btn-primary" style={{ marginTop: 16 }}>Explorar deudas</Link>
      </div>
    )
  }

  const maxSize = IS_DEMO ? DEMO_MAX_PROOF_BYTES : MAX_PROOF_BYTES
  function addFiles(list) {
    const ok = []
    for (const file of list) {
      if (!/^image\/|application\/pdf/.test(file.type)) { toast(`${file.name}: solo imágenes o PDF`, 'err'); continue }
      if (file.size > maxSize) { toast(`${file.name}: supera ${bytes(maxSize)}`, 'err'); continue }
      ok.push(file)
    }
    setFiles((s) => [...s, ...ok].slice(0, 10))
  }

  const cats = Object.entries(CATEGORIES).filter(([, c]) => !c.type || c.type === f.creditor_type)
  const valid = [
    f.creditor_name.trim().length >= 2 && Number(f.amount) > 0 && f.reference_full.trim().length >= 4,
    f.title.trim().length >= 10 && f.description.trim().length >= 80,
    files.length > 0 && f.payment_instructions.trim().length >= 10 && f.contact_info.trim().length >= 4,
    agree,
  ]

  async function submit() {
    setBusy(true)
    try {
      const amount = Math.round(Number(f.amount) * 100) / 100
      const id = await api.createDebt({ ...f, amount, title: f.title.trim(), creditor_name: f.creditor_name.trim() }, files)
      toast('Tu deuda se ha publicado')
      nav(`/deuda/${id}`)
    } catch (e) { toast(e.message, 'err') } finally { setBusy(false) }
  }

  const preview = {
    ...f, id: 'preview', amount: Number(f.amount) || 0, amount_paid: 0, status: 'open', proofs_count: files.length,
    created_at: new Date().toISOString(), owner: user,
  }

  return (
    <div className="container" style={{ maxWidth: 760, paddingBottom: 60 }}>
      <div className="page-head">
        <h1>Publicar una deuda</h1>
        <p className="muted">Paso {step + 1} de {STEPS.length} · {STEPS[step]}</p>
      </div>
      <div className="stepper">{STEPS.map((s, i) => <div key={s} className={i <= step ? 'on' : ''} />)}</div>

      <div className="card pad">
        {step === 0 && (
          <div className="stack">
            <div className="field">
              <label>¿Con quién tienes la deuda?</label>
              <div className="choice">
                <button type="button" className={f.creditor_type === 'estado' ? 'on' : ''} onClick={() => setF((s) => ({ ...s, creditor_type: 'estado', category: 'impuestos' }))}>
                  <Landmark size={22} /><div><b>El Estado</b><span>Hacienda, Seguridad Social, ayuntamientos, organismos públicos</span></div>
                </button>
                <button type="button" className={f.creditor_type === 'banco' ? 'on' : ''} onClick={() => setF((s) => ({ ...s, creditor_type: 'banco', category: 'hipoteca' }))}>
                  <Building2 size={22} /><div><b>Un banco</b><span>Hipotecas, préstamos, tarjetas, descubiertos</span></div>
                </button>
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Categoría</label>
                <select className="input" value={f.category} onChange={set('category')}>
                  {cats.map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Nombre exacto del acreedor</label>
                <input className="input" value={f.creditor_name} onChange={set('creditor_name')} placeholder={f.creditor_type === 'estado' ? 'Agencia Tributaria (AEAT)' : 'Banco Santander'} />
              </div>
              <div className="field">
                <label>Importe exacto pendiente</label>
                <input className="input num" type="number" min="0.01" step="0.01" inputMode="decimal" value={f.amount} onChange={set('amount')} placeholder="4873.42" />
                <span className="hint">Al céntimo, tal como figura en la última notificación o extracto.</span>
              </div>
              <div className="field">
                <label>Moneda</label>
                <select className="input" value={f.currency} onChange={set('currency')}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
              </div>
              <div className="field">
                <label>País</label>
                <select className="input" value={f.country} onChange={set('country')}>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select>
              </div>
              <div className="field">
                <label className="row" style={{ gap: 6 }}>Referencia / nº de expediente <Lock size={13} /></label>
                <input className="input num" value={f.reference_full} onChange={set('reference_full')} placeholder="A2860023456789012" />
                <span className="hint">Privada. Públicamente solo se muestran los 4 últimos caracteres.</span>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="stack">
            <div className="field">
              <label>Título del caso</label>
              <input className="input" maxLength={140} value={f.title} onChange={set('title')} placeholder="Liquidación de IRPF 2022 por error en deducción" />
              <span className="hint">{f.title.length}/140 · Describe la deuda en una frase concreta.</span>
            </div>
            <div className="field">
              <label>¿A qué se refiere exactamente la deuda?</label>
              <textarea className="input" rows={7} value={f.description} onChange={set('description')}
                placeholder="Concepto, periodo, cómo se originó, intereses o recargos aplicados, si existe aplazamiento o embargo…" />
              <span className="hint">{f.description.trim().length}/80 caracteres mínimo. Sé preciso: los benefactores valoran la claridad.</span>
            </div>
            <div className="field">
              <label>Tu situación personal <span className="muted">(opcional)</span></label>
              <textarea className="input" rows={4} value={f.story} onChange={set('story')} placeholder="Por qué no puedes afrontarla y qué supondría para ti saldarla." />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="stack">
            <div className="alert info"><Lock size={16} /> Todo lo de este paso es <b>privado</b>: solo lo verán los benefactores cuya solicitud apruebes.</div>
            <div className="field">
              <label>Pruebas documentales</label>
              <div className="dropzone" onClick={() => fileRef.current.click()}
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files) }}>
                <Upload size={26} color="#64748b" />
                <div style={{ fontWeight: 600, marginTop: 8 }}>Añadir notificaciones, extractos o certificados</div>
                <div className="small muted">Imágenes o PDF · hasta {bytes(maxSize)} por archivo · máximo 10</div>
                <input ref={fileRef} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
              </div>
              <span className="hint">Te recomendamos tapar datos que no sean necesarios (DNI completo, dirección…).</span>
              {files.map((file, i) => (
                <div key={i} className="file-row">
                  <FileText size={18} color="#64748b" /><span className="grow">{file.name}</span>
                  <span className="small muted">{bytes(file.size)}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => setFiles((s) => s.filter((_, j) => j !== i))} aria-label="Quitar"><X size={14} /></button>
                </div>
              ))}
            </div>
            <div className="field">
              <label>Instrucciones de pago al acreedor</label>
              <textarea className="input" rows={3} value={f.payment_instructions} onChange={set('payment_instructions')}
                placeholder="Ej.: pago en sede electrónica de la AEAT con el NRC/justificante 0280…, o transferencia a la cuenta de recobro del banco con concepto…" />
            </div>
            <div className="field">
              <label>Cómo contactarte</label>
              <input className="input" value={f.contact_info} onChange={set('contact_info')} placeholder="correo o teléfono" />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="stack">
            <p className="muted" style={{ margin: 0 }}>Así verán tu caso los benefactores:</p>
            <DebtCard debt={preview} as="div" />
            <div className="kv">
              <div><dt>Importe exacto</dt><dd className="num">{money(f.amount, f.currency)}</dd></div>
              <div><dt>Pruebas privadas</dt><dd>{files.length} archivo(s)</dd></div>
            </div>
            <label className="row" style={{ alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ marginTop: 4 }} />
              <span className="small">
                Declaro que la información es veraz, que la deuda es mía y que los documentos son auténticos. Entiendo que publicar información falsa puede constituir un delito y que Alivia no garantiza que ningún benefactor pague la deuda. Acepto los <Link to="/legal" style={{ textDecoration: 'underline' }}>términos</Link>.
              </span>
            </label>
          </div>
        )}

        <div className="row between" style={{ marginTop: 28 }}>
          {step > 0 ? <button className="btn btn-ghost" onClick={() => setStep(step - 1)}><ChevronLeft size={16} /> Atrás</button> : <span />}
          {step < 3 ? (
            <button className="btn btn-primary" disabled={!valid[step]} onClick={() => setStep(step + 1)}>Continuar <ArrowRight size={16} /></button>
          ) : (
            <button className="btn btn-brand" disabled={!agree || busy} onClick={submit}>{busy ? 'Publicando…' : 'Publicar deuda'}</button>
          )}
        </div>
      </div>
    </div>
  )
}
