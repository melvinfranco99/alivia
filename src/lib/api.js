// Capa de datos de Alivia.
// - Si existen VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY se usa Supabase (backend real, multiusuario).
// - Si no, se usa el MODO DEMO: base de datos local en el navegador (localStorage) con datos de ejemplo.
import { createClient } from '@supabase/supabase-js'
import { buildSeed } from './seed'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const IS_DEMO = !(SUPABASE_URL && SUPABASE_KEY)

const PUBLIC_DEBT_FIELDS = 'id,user_id,creditor_type,category,creditor_name,title,amount,currency,reference_hint,description,story,country,status,amount_paid,proofs_count,created_at'

function applyFilters(list, f = {}) {
  let out = list
  if (f.creditor_type) out = out.filter((d) => d.creditor_type === f.creditor_type)
  if (f.category) out = out.filter((d) => d.category === f.category)
  if (f.country) out = out.filter((d) => d.country === f.country)
  if (f.status) out = out.filter((d) => d.status === f.status)
  if (f.currency) out = out.filter((d) => d.currency === f.currency)
  if (f.q) {
    const q = f.q.toLowerCase()
    out = out.filter((d) => [d.title, d.description, d.creditor_name].join(' ').toLowerCase().includes(q))
  }
  const sorters = {
    recent: (a, b) => new Date(b.created_at) - new Date(a.created_at),
    amount_desc: (a, b) => b.amount - a.amount,
    amount_asc: (a, b) => a.amount - b.amount,
  }
  return [...out].sort(sorters[f.sort || 'recent'])
}

/* ------------------------------------------------------------------ */
/*  MODO DEMO                                                          */
/* ------------------------------------------------------------------ */
async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('alivia:' + text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const DB_KEY = 'alivia_demo_db_v1'
const SESSION_KEY = 'alivia_demo_session'
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))
const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms))

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

function createDemoApi() {
  let db = null
  const listeners = new Set()

  async function load() {
    if (db) return db
    const raw = localStorage.getItem(DB_KEY)
    if (raw) db = JSON.parse(raw)
    else { db = buildSeed(await sha('demo1234')); save() }
    return db
  }
  function save() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)) } catch (e) {
      throw new Error('El almacenamiento local del navegador está lleno. En modo demo los archivos deben ser pequeños.')
    }
  }
  const publicUser = (u) => u && ({ id: u.id, display_name: u.display_name, role: u.role, country: u.country, bio: u.bio, verified: u.verified, created_at: u.created_at })
  const withOwner = (d) => ({ ...d, owner: publicUser(db.users.find((u) => u.id === d.user_id)) })
  const currentId = () => localStorage.getItem(SESSION_KEY)
  async function me() {
    await load()
    const u = db.users.find((x) => x.id === currentId())
    return u ? { ...publicUser(u), email: u.email } : null
  }
  async function requireUser() {
    const u = await me()
    if (!u) throw new Error('Debes iniciar sesión.')
    return u
  }
  const emit = async () => { const u = await me(); listeners.forEach((cb) => cb(u)) }
  const canSeePrivate = (debt, user) => !!user && (debt.user_id === user.id ||
    db.requests.some((r) => r.debt_id === debt.id && r.benefactor_id === user.id && r.status === 'approved'))

  return {
    mode: 'demo',
    async getUser() { return me() },
    onAuthChange(cb) { listeners.add(cb); return () => listeners.delete(cb) },
    async signUp({ email, password, display_name, role, country }) {
      await load(); await delay()
      email = email.trim().toLowerCase()
      if (db.users.some((u) => u.email === email)) throw new Error('Ya existe una cuenta con ese correo.')
      const u = { id: uid(), email, password: await sha(password), display_name, role, country, bio: '', verified: false, created_at: new Date().toISOString() }
      db.users.push(u); save()
      localStorage.setItem(SESSION_KEY, u.id); await emit()
      return { needsConfirmation: false }
    },
    async signIn({ email, password }) {
      await load(); await delay()
      const u = db.users.find((x) => x.email === email.trim().toLowerCase())
      if (!u || u.password !== await sha(password)) throw new Error('Correo o contraseña incorrectos.')
      localStorage.setItem(SESSION_KEY, u.id); await emit()
    },
    async signOut() { localStorage.removeItem(SESSION_KEY); await emit() },
    async updateProfile(patch) {
      const user = await requireUser()
      const u = db.users.find((x) => x.id === user.id)
      Object.assign(u, { display_name: patch.display_name ?? u.display_name, country: patch.country ?? u.country, bio: patch.bio ?? u.bio })
      save(); await emit()
    },

    async listDebts(filters) {
      await load(); await delay(80)
      return applyFilters(db.debts, filters).map(withOwner)
    },
    async getDebt(id) {
      await load(); await delay(60)
      const d = db.debts.find((x) => x.id === id)
      if (!d) throw new Error('Esta deuda no existe o ha sido retirada.')
      return withOwner(d)
    },
    async myDebts() {
      const u = await requireUser()
      return applyFilters(db.debts.filter((d) => d.user_id === u.id)).map(withOwner)
    },
    async createDebt(data, files = []) {
      const u = await requireUser()
      const id = uid()
      const { reference_full, payment_instructions, contact_info, ...pub } = data
      const debt = {
        ...pub, id, user_id: u.id, status: 'open', amount_paid: 0, proofs_count: 0,
        reference_hint: (reference_full || '').slice(-4), created_at: new Date().toISOString(),
      }
      const proofs = []
      for (const f of files) {
        proofs.push({ id: uid(), debt_id: id, user_id: u.id, file_name: f.name, mime: f.type, size: f.size, data: await fileToDataUrl(f), created_at: debt.created_at })
      }
      debt.proofs_count = proofs.length
      db.debts.push(debt); db.proofs.push(...proofs)
      db.privates.push({ debt_id: id, reference_full, payment_instructions, contact_info })
      save()
      return id
    },
    async updateDebt(id, patch) {
      const u = await requireUser()
      const d = db.debts.find((x) => x.id === id && x.user_id === u.id)
      if (!d) throw new Error('No tienes permiso para modificar esta deuda.')
      Object.assign(d, patch); save()
    },
    async deleteDebt(id) {
      const u = await requireUser()
      if (!db.debts.some((x) => x.id === id && x.user_id === u.id)) throw new Error('No tienes permiso.')
      db.debts = db.debts.filter((x) => x.id !== id)
      db.proofs = db.proofs.filter((x) => x.debt_id !== id)
      db.privates = db.privates.filter((x) => x.debt_id !== id)
      db.requests = db.requests.filter((x) => x.debt_id !== id)
      save()
    },

    async getPrivate(debtId) {
      await load()
      const user = await me()
      const d = db.debts.find((x) => x.id === debtId)
      if (!d || !canSeePrivate(d, user)) return null
      const p = db.privates.find((x) => x.debt_id === debtId) || {}
      const proofs = db.proofs.filter((x) => x.debt_id === debtId).map((x) => ({ id: x.id, file_name: x.file_name, mime: x.mime, size: x.size, url: x.data }))
      return { ...p, proofs }
    },

    async requestAccess(debtId, { message, pledge_amount }) {
      const u = await requireUser()
      if (u.role !== 'benefactor') throw new Error('Solo las cuentas de benefactor pueden solicitar acceso a las pruebas.')
      const d = db.debts.find((x) => x.id === debtId)
      if (d.user_id === u.id) throw new Error('No puedes solicitar acceso a tu propia deuda.')
      if (db.requests.some((r) => r.debt_id === debtId && r.benefactor_id === u.id)) throw new Error('Ya has enviado una solicitud para esta deuda.')
      db.requests.push({ id: uid(), debt_id: debtId, benefactor_id: u.id, message, pledge_amount: Number(pledge_amount) || null, status: 'pending', created_at: new Date().toISOString() })
      save()
    },
    async myRequestFor(debtId) {
      const u = await me()
      if (!u) return null
      return db.requests.find((r) => r.debt_id === debtId && r.benefactor_id === u.id) || null
    },
    async incomingRequests() {
      const u = await requireUser()
      const mine = new Set(db.debts.filter((d) => d.user_id === u.id).map((d) => d.id))
      return db.requests.filter((r) => mine.has(r.debt_id))
        .map((r) => ({ ...r, debt: db.debts.find((d) => d.id === r.debt_id), benefactor: publicUser(db.users.find((x) => x.id === r.benefactor_id)) }))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    },
    async outgoingRequests() {
      const u = await requireUser()
      return db.requests.filter((r) => r.benefactor_id === u.id)
        .map((r) => ({ ...r, debt: withOwner(db.debts.find((d) => d.id === r.debt_id)) }))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    },
    async respondRequest(id, status) {
      const u = await requireUser()
      const r = db.requests.find((x) => x.id === id)
      const d = r && db.debts.find((x) => x.id === r.debt_id)
      if (!d || d.user_id !== u.id) throw new Error('No tienes permiso.')
      r.status = status
      if (status === 'approved' && d.status === 'open') d.status = 'in_progress'
      save()
    },

    async stats() {
      await load()
      const eur = db.debts
      return {
        total: eur.length,
        paid: eur.filter((d) => d.status === 'paid').length,
        benefactors: db.users.filter((u) => u.role === 'benefactor').length,
      }
    },
    resetDemo() { localStorage.removeItem(DB_KEY); localStorage.removeItem(SESSION_KEY); db = null },
  }
}

/* ------------------------------------------------------------------ */
/*  SUPABASE                                                           */
/* ------------------------------------------------------------------ */
function createSupabaseApi() {
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, detectSessionInUrl: true } })
  const check = ({ data, error }) => { if (error) throw new Error(error.message); return data }
  const OWNER = 'owner:profiles!debts_user_id_fkey(id,display_name,role,country,verified,created_at)'

  async function me() {
    const { data: { session } } = await sb.auth.getSession()
    if (!session) return null
    const { data: p } = await sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
    return { ...(p || {}), id: session.user.id, email: session.user.email }
  }
  async function requireUser() {
    const u = await me()
    if (!u) throw new Error('Debes iniciar sesión.')
    return u
  }

  return {
    mode: 'supabase',
    getUser: me,
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange(() => { setTimeout(async () => cb(await me()), 0) })
      return () => data.subscription.unsubscribe()
    },
    async signUp({ email, password, display_name, role, country }) {
      const data = check(await sb.auth.signUp({
        email, password,
        options: { data: { display_name, role, country }, emailRedirectTo: window.location.origin + window.location.pathname },
      }))
      return { needsConfirmation: !data.session }
    },
    async signIn({ email, password }) {
      const { error } = await sb.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : error.message)
    },
    async signOut() { await sb.auth.signOut() },
    async updateProfile(patch) {
      const u = await requireUser()
      check(await sb.from('profiles').update({ display_name: patch.display_name, country: patch.country, bio: patch.bio }).eq('id', u.id))
    },

    async listDebts(f = {}) {
      let q = sb.from('debts').select(`${PUBLIC_DEBT_FIELDS},${OWNER}`)
      for (const k of ['creditor_type', 'category', 'country', 'status', 'currency']) if (f[k]) q = q.eq(k, f[k])
      if (f.q) q = q.or(`title.ilike.%${f.q}%,description.ilike.%${f.q}%,creditor_name.ilike.%${f.q}%`)
      const order = { recent: ['created_at', false], amount_desc: ['amount', false], amount_asc: ['amount', true] }[f.sort || 'recent']
      return check(await q.order(order[0], { ascending: order[1] }).limit(200))
    },
    async getDebt(id) {
      const d = check(await sb.from('debts').select(`${PUBLIC_DEBT_FIELDS},${OWNER}`).eq('id', id).maybeSingle())
      if (!d) throw new Error('Esta deuda no existe o ha sido retirada.')
      return d
    },
    async myDebts() {
      const u = await requireUser()
      return check(await sb.from('debts').select(`${PUBLIC_DEBT_FIELDS},${OWNER}`).eq('user_id', u.id).order('created_at', { ascending: false }))
    },
    async createDebt(data, files = []) {
      const u = await requireUser()
      const { reference_full, payment_instructions, contact_info, ...pub } = data
      const debt = check(await sb.from('debts').insert({ ...pub, user_id: u.id, reference_hint: (reference_full || '').slice(-4) }).select('id').single())
      check(await sb.from('debt_private').insert({ debt_id: debt.id, reference_full, payment_instructions, contact_info }))
      for (const f of files) {
        const safe = f.name.replace(/[^\w.-]+/g, '_')
        const path = `${debt.id}/${Date.now()}-${safe}`
        const up = await sb.storage.from('proofs').upload(path, f, { contentType: f.type, upsert: false })
        if (up.error) throw new Error('Error subiendo ' + f.name + ': ' + up.error.message)
        check(await sb.from('proofs').insert({ debt_id: debt.id, user_id: u.id, file_path: path, file_name: f.name, mime: f.type, size: f.size }))
      }
      return debt.id
    },
    async updateDebt(id, patch) { check(await sb.from('debts').update(patch).eq('id', id)) },
    async deleteDebt(id) {
      const files = check(await sb.from('proofs').select('file_path').eq('debt_id', id))
      if (files.length) await sb.storage.from('proofs').remove(files.map((f) => f.file_path))
      check(await sb.from('debts').delete().eq('id', id))
    },

    async getPrivate(debtId) {
      // La RLS de Supabase solo devuelve filas al propietario o a benefactores aprobados.
      const p = check(await sb.from('debt_private').select('*').eq('debt_id', debtId).maybeSingle())
      if (!p) return null
      const rows = check(await sb.from('proofs').select('*').eq('debt_id', debtId).order('created_at'))
      const proofs = []
      for (const r of rows) {
        const { data } = await sb.storage.from('proofs').createSignedUrl(r.file_path, 60 * 30)
        proofs.push({ id: r.id, file_name: r.file_name, mime: r.mime, size: r.size, url: data?.signedUrl })
      }
      return { ...p, proofs }
    },

    async requestAccess(debtId, { message, pledge_amount }) {
      const u = await requireUser()
      if (u.role !== 'benefactor') throw new Error('Solo las cuentas de benefactor pueden solicitar acceso a las pruebas.')
      const { error } = await sb.from('access_requests').insert({ debt_id: debtId, benefactor_id: u.id, message, pledge_amount: Number(pledge_amount) || null })
      if (error) throw new Error(error.code === '23505' ? 'Ya has enviado una solicitud para esta deuda.' : error.message)
    },
    async myRequestFor(debtId) {
      const u = await me()
      if (!u) return null
      return check(await sb.from('access_requests').select('*').eq('debt_id', debtId).eq('benefactor_id', u.id).maybeSingle())
    },
    async incomingRequests() {
      const u = await requireUser()
      return check(await sb.from('access_requests')
        .select('*, debt:debts!inner(id,title,amount,currency,user_id,status), benefactor:profiles!access_requests_benefactor_id_fkey(id,display_name,role,country,verified,bio)')
        .eq('debt.user_id', u.id).order('created_at', { ascending: false }))
    },
    async outgoingRequests() {
      const u = await requireUser()
      return check(await sb.from('access_requests')
        .select(`*, debt:debts(${PUBLIC_DEBT_FIELDS},${OWNER})`)
        .eq('benefactor_id', u.id).order('created_at', { ascending: false }))
    },
    async respondRequest(id, status) {
      check(await sb.from('access_requests').update({ status }).eq('id', id))
    },

    async stats() {
      const { data } = await sb.rpc('platform_stats')
      return data || { total: 0, paid: 0, benefactors: 0 }
    },
  }
}

export const api = IS_DEMO ? createDemoApi() : createSupabaseApi()
