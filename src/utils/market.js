import { calculateLoan } from './loanCalculations.js'

export const products = {
  other: 'Otro / No estoy seguro',
  personal: 'Personal',
  payroll: 'Nómina',
  car: 'Automotriz',
  home: 'Hipotecario a tasa fija',
  individual: 'Microcrédito individual',
  group: 'Microcrédito grupal',
}

const base = 'https://www.banxico.org.mx/publicaciones-y-prensa/'
const personal = 'rib-creditos-personales/%7B37673162-E08E-A3AA-39F3-1A68702AF683%7D.pdf'
const payroll = 'rib-creditos-de-nomina/%7B747B8DA9-450C-370F-0992-472AACC50AF1%7D.pdf'
const car = 'rib-creditos-automotrices/%7B572ACDE0-49AA-C006-F68A-387432DD86E0%7D.pdf'
const home = 'agregados-monetarios-y-actividad-financiera/%7BB7207A08-C7CF-38DE-F718-58502D62B902%7D.pdf'

// Las tasas son anuales. Actualizar cada segmento junto con el periodo y el informe.
export function reference(type, amount, months) {
  const row = (rate, segment, period, path) => ({
    rate, segment, period, url: base + path,
    method: type === 'home' ? 'Promedio del ejercicio hipotecario' : 'Promedio ponderado por saldo',
  })
  if (type === 'personal') {
    const loan = (rate, label) => row(rate, 'Personal · ' + label, 'mar 2025 – feb 2026', personal)
    if (amount <= 5000) return loan(56.5, 'hasta $5,000')
    if (amount > 30000) return loan(33.9, 'más de $30,000')
    return loan(months <= 30 ? 59.3 : 51,
      'más de $5,000 y hasta $30,000 · ' + (months <= 30 ? 'hasta 30 meses' : 'más de 30 meses'))
  }
  if (type === 'payroll') return row(amount <= 40000 ? 33.1 : 26.8,
    'Nómina · ' + (amount <= 40000 ? 'hasta $40,000' : 'más de $40,000'), 'ene – dic 2025', payroll)
  if (type === 'car') return row(13.8, 'Automotriz · todos los montos', 'may 2025 – abr 2026', car)
  if (type === 'home') return row(11.29, 'Hipoteca fija · ejemplo de $800,000 a 15 años en CDMX', 'oct 2026', home)
  if (type === 'individual' || type === 'group') return row(type === 'group' ? 73.1 : 58,
    products[type] + ' · cartera vigente', 'feb 2026', personal)
  return null
}

export function compare(result) {
  const { type, principal, months, frequency, annualRate, totalPaid } = result
  const ref = reference(type, principal, months)
  if (!ref) return null
  const alt = calculateLoan({ amount: principal, months, frequency, rate: ref.rate })
  if (!alt) return null
  return { ...ref, points: Number((annualRate - ref.rate).toFixed(10)),
    total: alt.totalPaid, pesos: (Math.round(totalPaid * 100) - Math.round(alt.totalPaid * 100)) / 100 }
}
