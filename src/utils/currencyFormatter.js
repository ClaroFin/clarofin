const currencyFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const percentFormatter = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
})

const integerFormatter = new Intl.NumberFormat('es-MX', {
  maximumFractionDigits: 0,
})

/** Formatea un número como pesos mexicanos: $10,000.00 */
export function formatCurrency(value) {
  if (!Number.isFinite(value)) return '—'
  return currencyFormatter.format(value)
}

/** Formatea un número que ya está en porcentaje (20.5 -> "20.5%") */
export function formatPercent(value) {
  if (!Number.isFinite(value)) return '—'
  return `${percentFormatter.format(value)}%`
}

export function formatInteger(value) {
  if (!Number.isFinite(value)) return '—'
  return integerFormatter.format(value)
}
