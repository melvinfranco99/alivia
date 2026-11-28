import { Link } from 'react-router-dom'
import { CircleCheck, Download as DownloadIcon, ExternalLink, ShieldCheck, Smartphone, TriangleAlert } from 'lucide-react'
import { APK_RELEASE_URL, APK_URL } from '../lib/constants'

export function HowItWorks() {
  return (
    <div className="container legal" style={{ maxWidth: 820, paddingBottom: 60 }}>
      <div className="page-head">
        <div className="kicker">Cómo funciona</div>
        <h1>Transparencia total, privacidad donde importa</h1>
        <p className="muted">Alivia es un punto de encuentro. No presta dinero, no cobra comisiones sobre las deudas y no recibe pagos.</p>
      </div>

      <div className="card pad">
        <h2 style={{ marginTop: 0 }}>Si tienes una deuda</h2>
        <ol>
          <li>Crea una cuenta de <b>persona deudora</b>.</li>
          <li>Publica la deuda indicando el acreedor (Estado o banco), el concepto y el <b>importe exacto</b>.</li>
          <li>Explica a qué se refiere con detalle: periodo, origen, recargos, embargos o aplazamientos.</li>
          <li>Sube las pruebas (notificaciones, extractos, providencias). Quedan <b>ocultas</b>.</li>
          <li>Cuando un benefactor solicite acceso, decide si aprobarlo. Solo entonces verá las pruebas, la referencia completa y tus instrucciones de pago.</li>
          <li>Cuando el acreedor confirme el pago, marca la deuda como pagada.</li>
        </ol>
      </div>

      <div className="card pad" id="benefactores" style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Si quieres ayudar</h2>
        <ol>
          <li>Crea una cuenta de <b>benefactor</b> (persona o entidad).</li>
          <li>Explora los casos y filtra por país, acreedor, categoría o importe.</li>
          <li>Pulsa <b>“Quiero pagar esta deuda”</b>, preséntate e indica cuánto te planteas cubrir.</li>
          <li>Si el titular aprueba tu solicitud, revisa la documentación.</li>
          <li><b>Paga directamente al acreedor</b> con la referencia oficial y pide el justificante.</li>
        </ol>
        <div className="alert ok"><ShieldCheck size={16} /> Pagar directamente al acreedor elimina el riesgo de que el dinero se desvíe: la deuda queda saldada a nombre del titular.</div>
      </div>
    </div>
  )
}

export function Download() {
  return (
    <div className="container" style={{ maxWidth: 820, paddingBottom: 60 }}>
      <div className="page-head center">
        <Smartphone size={44} color="var(--brand)" style={{ margin: '0 auto 14px' }} />
        <h1>Alivia para Android</h1>
        <p className="muted">La misma experiencia de la web, en una app nativa para tu móvil.</p>
        <div className="row wrap" style={{ justifyContent: 'center', marginTop: 20 }}>
          <a href={APK_URL} download className="btn btn-brand btn-lg"><DownloadIcon size={19} /> Descargar APK</a>
          <a href={APK_RELEASE_URL} target="_blank" rel="noreferrer" className="btn btn-ghost btn-lg"><ExternalLink size={17} /> Ver versiones</a>
        </div>
      </div>
      <div className="card pad">
        <h2 style={{ fontSize: 19 }}>Instalación</h2>
        <ul className="checklist">
          <li><CircleCheck size={18} /> Descarga el archivo <code>alivia.apk</code> desde tu móvil Android.</li>
          <li><CircleCheck size={18} /> Ábrelo desde las notificaciones o la carpeta Descargas.</li>
          <li><CircleCheck size={18} /> Si Android lo pide, permite “Instalar apps de fuentes desconocidas” para tu navegador.</li>
          <li><CircleCheck size={18} /> Requiere Android 7.0 o superior.</li>
        </ul>
      </div>
    </div>
  )
}

export function Legal() {
  return (
    <div className="container legal" style={{ maxWidth: 820, paddingBottom: 60 }}>
      <div className="page-head"><h1>Términos, privacidad y riesgos</h1></div>
      <div className="card pad">
        <h2 style={{ marginTop: 0 }}>Naturaleza del servicio</h2>
        <p>Alivia es una plataforma que permite a las personas publicar información sobre deudas propias con administraciones públicas o entidades financieras, y a terceros (benefactores) contactar con ellas para pagarlas de forma voluntaria. Alivia no es una entidad de crédito, no presta servicios de pago, no custodia fondos y no interviene en ninguna transacción.</p>
        <h2>Veracidad</h2>
        <p>Quien publica una deuda declara que la información y los documentos son veraces y le pertenecen. La publicación de información falsa o de documentos manipulados con ánimo de obtener un beneficio puede constituir un delito de estafa o falsedad documental. Las cuentas fraudulentas serán eliminadas y, en su caso, comunicadas a las autoridades.</p>
        <h2>Privacidad de las pruebas</h2>
        <p>Los documentos se almacenan en un espacio privado. Solo pueden verlos el titular y los benefactores a quienes el titular conceda acceso expresamente. Recomendamos ocultar datos personales innecesarios antes de subirlos. El titular puede retirar su publicación y sus pruebas en cualquier momento.</p>
        <h2 id="riesgos">Aviso de riesgos para benefactores</h2>
        <div className="alert warn"><TriangleAlert size={16} /> Verifica siempre la deuda con el acreedor antes de pagar y realiza el pago directamente a éste. Nunca envíes dinero a cuentas personales del deudor.</div>
        <p style={{ marginTop: 14 }}>Los pagos son liberalidades voluntarias. Consulta con tu asesor las implicaciones fiscales (por ejemplo, el impuesto sobre donaciones en tu país). Alivia no garantiza la autenticidad de la información publicada.</p>
        <p className="muted small">¿Dudas? Consulta <Link to="/como-funciona" style={{ textDecoration: 'underline' }}>cómo funciona</Link>.</p>
      </div>
    </div>
  )
}
