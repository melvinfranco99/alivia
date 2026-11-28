export function money(amount, currency = 'EUR') {
  const n = Number(amount || 0)
  try {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always',
    }).format(n)
  } catch {
    return `${n.toFixed(2)} ${currency}`
  }
}

export function compactMoney(amount, currency = 'EUR') {
  try {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1,
    }).format(Number(amount || 0))
  } catch {
    return money(amount, currency)
  }
}

export function date(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function relative(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
  const steps = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [2592000, 'day'], [31536000, 'month']]
  let unit = 'year', div = 31536000
  for (let i = 0; i < steps.length; i++) {
    if (diff < steps[i][0]) { unit = steps[i][1]; div = i === 0 ? 1 : steps[i - 1][0]; break }
  }
  return rtf.format(-Math.round(diff / div), unit)
}

export function maskReference(ref) {
  if (!ref) return '—'
  const s = String(ref)
  if (s.length <= 4) return '••••'
  return '•'.repeat(Math.min(8, s.length - 4)) + s.slice(-4)
}

export function bytes(n) {
  if (n < 1024) return `${n} B`
  if (n < 1048576) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1048576).toFixed(1)} MB`
}

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?'
}
