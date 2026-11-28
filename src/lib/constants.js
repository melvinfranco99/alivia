export const CREDITOR_TYPES = {
  estado: { label: 'Estado / Administración pública', short: 'Estado' },
  banco: { label: 'Banco / Entidad financiera', short: 'Banco' },
}

export const CATEGORIES = {
  impuestos: { label: 'Impuestos (IRPF, IVA, tasas)', type: 'estado' },
  seguridad_social: { label: 'Seguridad Social', type: 'estado' },
  multas: { label: 'Multas y sanciones', type: 'estado' },
  ayudas: { label: 'Reintegro de ayudas o prestaciones', type: 'estado' },
  hipoteca: { label: 'Hipoteca', type: 'banco' },
  prestamo: { label: 'Préstamo personal', type: 'banco' },
  tarjeta: { label: 'Tarjeta de crédito', type: 'banco' },
  descubierto: { label: 'Descubierto en cuenta', type: 'banco' },
  estudios: { label: 'Préstamo de estudios', type: 'banco' },
  otro: { label: 'Otra', type: null },
}

export const CURRENCIES = ['EUR', 'USD', 'MXN', 'COP', 'ARS', 'CLP', 'PEN', 'GBP']

export const COUNTRIES = [
  'España', 'México', 'Colombia', 'Argentina', 'Chile', 'Perú', 'Ecuador',
  'Venezuela', 'Uruguay', 'Estados Unidos', 'Reino Unido', 'Otro',
]

export const DEBT_STATUS = {
  open: { label: 'Pendiente', tone: 'amber' },
  in_progress: { label: 'En proceso de pago', tone: 'blue' },
  paid: { label: 'Pagada', tone: 'green' },
}

export const REQUEST_STATUS = {
  pending: { label: 'Pendiente', tone: 'amber' },
  approved: { label: 'Aprobada', tone: 'green' },
  rejected: { label: 'Rechazada', tone: 'red' },
}

export const MAX_PROOF_BYTES = 8 * 1024 * 1024
export const DEMO_MAX_PROOF_BYTES = 1.5 * 1024 * 1024

export const APK_URL = './alivia.apk'
export const APK_RELEASE_URL = 'https://github.com/melvinfranco99/alivia/releases/latest'
