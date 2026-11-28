// Datos de ejemplo para el MODO DEMO. Todo es ficticio.

function proofSvg({ title, issuer, amount, ref, lines }) {
  const rows = lines.map((l, i) =>
    `<text x="40" y="${250 + i * 34}" font-size="18" fill="#334155">${l}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
<rect width="800" height="1000" fill="#ffffff"/><rect width="800" height="120" fill="#0f172a"/>
<text x="40" y="72" font-family="Arial" font-size="30" font-weight="bold" fill="#ffffff">${issuer}</text>
<text x="40" y="180" font-family="Arial" font-size="26" font-weight="bold" fill="#0f172a">${title}</text>
<text x="40" y="214" font-family="Arial" font-size="16" fill="#64748b">Referencia: ${ref}</text>
<g font-family="Arial">${rows}</g>
<rect x="40" y="760" width="720" height="90" rx="10" fill="#f1f5f9"/>
<text x="60" y="815" font-family="Arial" font-size="22" fill="#0f172a">Importe pendiente</text>
<text x="740" y="815" text-anchor="end" font-family="Arial" font-size="28" font-weight="bold" fill="#0f172a">${amount}</text>
<text x="400" y="940" text-anchor="middle" font-family="Arial" font-size="14" fill="#ef4444">DOCUMENTO DE EJEMPLO · MODO DEMO · SIN VALIDEZ</text>
</svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString()

export function buildSeed(hash) {
  const users = [
    { id: 'u-deudor', email: 'deudor@demo.alivia', password: hash, display_name: 'Laura Martín', role: 'debtor', country: 'España', bio: 'Enfermera. Madre de dos hijos.', verified: true, created_at: daysAgo(120) },
    { id: 'u-bene', email: 'benefactor@demo.alivia', password: hash, display_name: 'Fundación Horizonte', role: 'benefactor', country: 'España', bio: 'Family office con programa de alivio de deuda.', verified: true, created_at: daysAgo(200) },
    { id: 'u-2', email: 'carlos@demo.alivia', password: hash, display_name: 'Carlos Rivas', role: 'debtor', country: 'México', bio: '', verified: true, created_at: daysAgo(90) },
    { id: 'u-3', email: 'ana@demo.alivia', password: hash, display_name: 'Ana Beltrán', role: 'debtor', country: 'Colombia', bio: '', verified: false, created_at: daysAgo(60) },
    { id: 'u-4', email: 'jorge@demo.alivia', password: hash, display_name: 'Jorge Salinas', role: 'debtor', country: 'España', bio: '', verified: true, created_at: daysAgo(40) },
    { id: 'u-6', email: 'altamar@demo.alivia', password: hash, display_name: 'Ricardo Altamar', role: 'benefactor', country: 'Estados Unidos', bio: 'Inversor. Dona parte de sus beneficios anuales.', verified: true, created_at: daysAgo(300) },
    { id: 'u-5', email: 'marta@demo.alivia', password: hash, display_name: 'Marta Quiroga', role: 'debtor', country: 'Argentina', bio: '', verified: true, created_at: daysAgo(30) },
  ]

  const D = (o) => ({
    status: 'open', amount_paid: 0, currency: 'EUR', proofs_count: 0, ...o,
  })

  const debts = [
    D({ id: 'd-1', user_id: 'u-deudor', creditor_type: 'estado', category: 'impuestos', creditor_name: 'Agencia Tributaria (AEAT)', title: 'Liquidación de IRPF 2022 por error en deducción por vivienda', amount: 4873.42, reference: 'A2860023456789012', description: 'Liquidación provisional del IRPF del ejercicio 2022. Apliqué la deducción por vivienda habitual sin cumplir el requisito de adquisición anterior a 2013. La AEAT reclama la cuota más intereses de demora. Ya he solicitado aplazamiento, pero con mi salario no puedo asumir las cuotas.', story: 'Trabajo como enfermera en turnos de noche. Fue un error de buena fe al presentar la declaración por mi cuenta. Tengo dos hijos y el aplazamiento me deja sin margen para gastos básicos.', country: 'España', created_at: daysAgo(12), proofs_count: 2 }),
    D({ id: 'd-2', user_id: 'u-2', creditor_type: 'banco', category: 'tarjeta', creditor_name: 'BBVA México', title: 'Saldo de tarjeta de crédito tras gastos médicos de mi madre', amount: 86450.00, currency: 'MXN', reference: '4152 3100 9988 7741', description: 'Saldo vencido de tarjeta de crédito Azul. El saldo se generó al cubrir hospitalización y medicamentos de mi madre durante 2024. Intereses moratorios del 62% anual.', story: 'Soy repartidor. Mi madre ya está recuperada, pero la deuda crece cada mes más rápido de lo que puedo pagar.', country: 'México', created_at: daysAgo(5), proofs_count: 1 }),
    D({ id: 'd-3', user_id: 'u-3', creditor_type: 'banco', category: 'estudios', creditor_name: 'ICETEX', title: 'Crédito educativo de pregrado en Ingeniería Civil', amount: 38900000, currency: 'COP', reference: 'ICX-77120034', description: 'Crédito ACCES para financiar la matrícula de 10 semestres. Me gradué en 2023 y estoy en mora desde marzo de 2025 por pérdida de empleo.', story: 'Primera profesional de mi familia. Busco empleo estable en mi área.', country: 'Colombia', created_at: daysAgo(20), proofs_count: 1 }),
    D({ id: 'd-4', user_id: 'u-4', creditor_type: 'estado', category: 'seguridad_social', creditor_name: 'Tesorería General de la Seguridad Social', title: 'Cuotas de autónomo impagadas tras cierre del negocio', amount: 6214.80, reference: 'TGSS-28-2024-00451122', description: 'Cuotas del RETA de enero a septiembre de 2024 con recargo del 20%. Cerré mi pequeño taller de bicicletas en 2024 y no tramité la baja a tiempo.', story: 'Ahora trabajo por cuenta ajena. La deuda me impide acceder a ayudas y la Seguridad Social ya ha embargado parte de la nómina.', country: 'España', created_at: daysAgo(33), proofs_count: 2, status: 'in_progress', amount_paid: 2500 }),
    D({ id: 'd-5', user_id: 'u-5', creditor_type: 'banco', category: 'prestamo', creditor_name: 'Banco Nación', title: 'Préstamo personal para reparar la vivienda tras inundación', amount: 3150000, currency: 'ARS', reference: 'PP-0091-552301', description: 'Préstamo personal a 36 meses tomado tras la inundación de 2024 en Bahía Blanca. Me quedan 22 cuotas.', story: 'Jubilada. La cuota se ha vuelto inasumible con mi haber.', country: 'Argentina', created_at: daysAgo(2), proofs_count: 1 }),
    D({ id: 'd-6', user_id: 'u-deudor', creditor_type: 'estado', category: 'multas', creditor_name: 'Ayuntamiento de Madrid', title: 'Multas de zona de bajas emisiones acumuladas', amount: 1200.00, reference: 'MAD-ZBE-2025-883301', description: 'Seis sanciones de 200 € por circular con un vehículo sin etiqueta mientras llevaba a mi hijo a rehabilitación al hospital. Desconocía la ampliación de la ZBE.', story: '', country: 'España', created_at: daysAgo(70), proofs_count: 1, status: 'paid', amount_paid: 1200 }),
  ]

  const proofs = []
  const addProof = (debt_id, user_id, n, issuer, lines) => {
    const d = debts.find((x) => x.id === debt_id)
    proofs.push({
      id: `p-${debt_id}-${n}`, debt_id, user_id, file_name: `${n === 1 ? 'notificacion' : 'extracto'}-${debt_id}.svg`,
      mime: 'image/svg+xml', size: 48211,
      data: proofSvg({ title: d.title.slice(0, 48), issuer, ref: d.reference, amount: `${d.amount} ${d.currency}`, lines }),
      created_at: d.created_at,
    })
  }
  addProof('d-1', 'u-deudor', 1, 'Agencia Tributaria', ['Notificación de liquidación provisional', 'Ejercicio: 2022 · Modelo 100', 'Cuota: 4.410,00 €', 'Intereses de demora: 463,42 €'])
  addProof('d-1', 'u-deudor', 2, 'Agencia Tributaria', ['Acuerdo de aplazamiento', 'Plazos: 12 · Cuota mensual: 406,12 €'])
  addProof('d-2', 'u-2', 1, 'BBVA México', ['Estado de cuenta · Octubre 2026', 'Pago mínimo vencido', 'Días de atraso: 94'])
  addProof('d-3', 'u-3', 1, 'ICETEX', ['Certificado de deuda', 'Línea: ACCES pregrado', 'Estado: Mora'])
  addProof('d-4', 'u-4', 1, 'TGSS', ['Providencia de apremio', 'Régimen: RETA', 'Periodo: 01/2024 - 09/2024'])
  addProof('d-4', 'u-4', 2, 'TGSS', ['Diligencia de embargo de salario'])
  addProof('d-5', 'u-5', 1, 'Banco Nación', ['Cronograma de cuotas', 'Cuotas restantes: 22'])
  addProof('d-6', 'u-deudor', 1, 'Ayuntamiento de Madrid', ['Relación de expedientes sancionadores', 'Expedientes: 6'])

  const privates = debts.map((d) => ({
    debt_id: d.id,
    reference_full: d.reference,
    payment_instructions: `Pago directo al acreedor (${d.creditor_name}) indicando la referencia ${d.reference}. El acreedor emite justificante a nombre del deudor.`,
    contact_info: `${users.find((u) => u.id === d.user_id).email}`,
  }))
  debts.forEach((d) => { delete d.reference; d.reference_hint = privates.find((p) => p.debt_id === d.id).reference_full.slice(-4) })

  const requests = [
    { id: 'r-1', debt_id: 'd-4', benefactor_id: 'u-bene', message: 'Nos interesa cubrir el resto de esta deuda. Contacto: alivio@horizonte.demo', pledge_amount: 6214.80, status: 'approved', created_at: daysAgo(10) },
    { id: 'r-3', debt_id: 'd-1', benefactor_id: 'u-6', message: 'Me gustaría revisar la documentación para valorar pagar la totalidad directamente a la AEAT. Mi contacto: r.altamar@demo.alivia', pledge_amount: 4873.42, status: 'pending', created_at: daysAgo(1) },
    { id: 'r-2', debt_id: 'd-6', benefactor_id: 'u-bene', message: 'Pagamos la totalidad.', pledge_amount: 1200, status: 'approved', created_at: daysAgo(60) },
  ]

  return { users, debts, proofs, privates, requests }
}
