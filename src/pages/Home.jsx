import { Link } from 'react-router-dom'
import {
  ArrowRight, CircleCheck, Download, FileText, HandHeart, Landmark, Lock, Scale, ShieldCheck, Smartphone,
} from 'lucide-react'
import { api } from '../lib/api'
import { useAsync } from '../lib/context'
import { APK_URL } from '../lib/constants'
import { DebtCard, Spinner } from '../components/ui'
import { IS_NATIVE } from '../components/Layout'

export default function Home() {
  const debts = useAsync(() => api.listDebts({ status: 'open', sort: 'recent' }), [])
  const stats = useAsync(() => api.stats(), [])
  const featured = debts.data?.[0]

  return (
    <>
      <section className="hero">
        <div className="container">
          <div>
            <span className="eyebrow"><ShieldCheck size={15} /> Deudas verificables · Pago directo al acreedor</span>
            <h1>Deudas reales.<br /><em>Ayuda real.</em></h1>
            <p className="lead">
              Publica con total transparencia lo que debes a Hacienda, a la Seguridad Social o a tu banco.
              Benefactores con capacidad económica revisan tu caso y, si lo deciden, saldan la deuda directamente con el acreedor.
            </p>
            <div className="row wrap">
              <Link to="/publicar" className="btn btn-brand btn-lg">Publicar mi deuda <ArrowRight size={18} /></Link>
              <Link to="/explorar" className="btn btn-light btn-lg">Soy benefactor</Link>
            </div>
            <div className="hero-stats">
              <div><b className="num">{stats.data?.total ?? '—'}</b><span>deudas publicadas</span></div>
              <div><b className="num">{stats.data?.paid ?? '—'}</b><span>deudas saldadas</span></div>
              <div><b className="num">{stats.data?.benefactors ?? '—'}</b><span>benefactores</span></div>
            </div>
          </div>
          <div className="hero-card">
            {featured ? <DebtCard debt={featured} /> : <div style={{ height: 260 }} />}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="kicker">Cómo funciona</div>
            <h2>Un proceso claro, pensado para generar confianza</h2>
            <p className="muted">Cada caso se publica con el detalle exacto de la deuda. La documentación sensible solo la ve quien de verdad quiere ayudar.</p>
          </div>
          <div className="steps">
            {[
              [FileText, '1. Explica tu deuda', 'Acreedor, concepto, importe exacto al céntimo y por qué la contrajiste.'],
              [Lock, '2. Sube las pruebas en privado', 'Notificaciones, extractos o providencias. Nadie las ve sin tu permiso.'],
              [HandHeart, '3. Un benefactor se interesa', 'Solicita acceso a tus pruebas y te indica cuánto quiere cubrir.'],
              [CircleCheck, '4. Pago directo al acreedor', 'El benefactor paga a Hacienda o al banco con tu referencia. Sin intermediarios.'],
            ].map(([Icon, t, d]) => (
              <div key={t} className="card step">
                <div className="ico"><Icon size={21} /></div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="row between wrap" style={{ marginBottom: 24 }}>
            <div>
              <div className="kicker">Casos recientes</div>
              <h2 style={{ fontFamily: 'var(--display)', fontSize: 34, margin: 0 }}>Deudas pendientes de ayuda</h2>
            </div>
            <Link to="/explorar" className="btn btn-ghost">Ver todas <ArrowRight size={16} /></Link>
          </div>
          {debts.loading ? <Spinner /> : (
            <div className="grid">{debts.data.slice(0, 6).map((d) => <DebtCard key={d.id} debt={d} />)}</div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }} id="benefactores">
        <div className="container split">
          <div className="feature-dark">
            <div className="kicker" style={{ color: '#6ee7b7' }}>Para benefactores</div>
            <h2 style={{ fontFamily: 'var(--display)', fontSize: 30 }}>Ayuda con la certeza de a dónde va tu dinero</h2>
            <ul className="checklist">
              <li><CircleCheck size={18} /> Importe exacto, acreedor identificado y referencia oficial.</li>
              <li><CircleCheck size={18} /> Acceso a la documentación tras la aprobación del titular.</li>
              <li><CircleCheck size={18} /> Pagas directamente al Estado o al banco: el dinero nunca pasa por el deudor ni por Alivia.</li>
              <li><CircleCheck size={18} /> Filtra por país, tipo de acreedor, categoría e importe.</li>
            </ul>
            <Link to="/acceso?modo=registro&rol=benefactor" className="btn btn-brand">Crear cuenta de benefactor</Link>
          </div>
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div className="kicker">Para personas endeudadas</div>
            <h2 style={{ fontFamily: 'var(--display)', fontSize: 30 }}>Tu caso, contado con dignidad</h2>
            <ul className="checklist">
              <li><Landmark size={18} /> Deudas con Hacienda, Seguridad Social, ayuntamientos y otros organismos.</li>
              <li><Scale size={18} /> Hipotecas, préstamos, tarjetas y descubiertos bancarios.</li>
              <li><Lock size={18} /> Tú decides quién ve tus pruebas y tu referencia completa.</li>
            </ul>
            <div><Link to="/publicar" className="btn btn-primary">Publicar mi deuda</Link></div>
          </div>
        </div>
      </section>

      {!IS_NATIVE && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="download">
              <div className="row" style={{ gap: 20, alignItems: 'flex-start' }}>
                <Smartphone size={40} color="#6ee7b7" style={{ flex: 'none' }} />
                <div>
                  <h2 style={{ fontFamily: 'var(--display)', fontSize: 28 }}>Alivia en tu móvil Android</h2>
                  <p>Recibe solicitudes, aprueba accesos y sigue tus casos desde cualquier lugar.</p>
                </div>
              </div>
              <a href={APK_URL} download className="btn btn-brand btn-lg"><Download size={19} /> Descargar APK</a>
            </div>
          </div>
        </section>
      )}
    </>
  )
}
