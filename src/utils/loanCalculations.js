/**
 * Lógica de cálculo del Simulador de Préstamo Real.
 * Todo se calcula en el navegador, sin servicios externos.
 */

export const LIMITS = {
  maxAmount: 100000000,
  maxRate: 1000,
  maxMonths: 600,
}

export const FREQUENCIES = {
  monthly: {
    id: 'monthly',
    label: 'Mensual',
    periodsPerMonth: 1,
    periodsPerYear: 12,
    paymentTitle: 'Pago mensual estimado',
    cadence: 'cada mes',
    periodNoun: 'pagos mensuales',
  },
  biweekly: {
    id: 'biweekly',
    label: 'Quincenal',
    periodsPerMonth: 2,
    periodsPerYear: 24,
    paymentTitle: 'Pago quincenal estimado',
    cadence: 'cada quincena',
    periodNoun: 'pagos quincenales',
  },
}

/** Umbrales educativos internos de ClaroFin (NO son límites legales). */
export const COST_THRESHOLDS = {
  low: 15, // hasta 15% del capital -> verde
  medium: 30, // hasta 30% del capital -> amarillo; más -> rojo
}

/** Deja solo caracteres numéricos razonables mientras la persona escribe. */
export function sanitizeNumericInput(raw) {
  return String(raw ?? '').replace(/[^\d.,-]/g, '')
}

/** Convierte texto a número. Acepta comas de miles ("10,000"). */
export function parseNumericInput(raw) {
  const cleaned = String(raw ?? '').replace(/[\s,$%]/g, '')
  if (cleaned === '') return { empty: true, value: NaN }
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return { empty: false, value: NaN }
  return { empty: false, value: Number(cleaned) }
}

/**
 * Valida los datos capturados.
 * @returns {{ errors: Object, parsed: Object }}
 */
export function validateLoanInputs(values) {
  const errors = {}

  const amount = parseNumericInput(values.amount)
  if (amount.empty) {
    errors.amount = 'Ingresa el monto del préstamo.'
  } else if (Number.isNaN(amount.value)) {
    errors.amount = 'Escribe un monto válido, solo con números.'
  } else if (amount.value <= 0) {
    errors.amount = 'El monto debe ser mayor a cero.'
  } else if (amount.value > LIMITS.maxAmount) {
    errors.amount = 'El monto es demasiado alto. Revisa que esté bien escrito.'
  }

  const rate = parseNumericInput(values.rate)
  if (rate.empty) {
    errors.rate = 'Ingresa la tasa anual. Si el préstamo no cobra intereses, escribe 0.'
  } else if (Number.isNaN(rate.value)) {
    errors.rate = 'Escribe una tasa válida, solo con números.'
  } else if (rate.value < 0) {
    errors.rate = 'La tasa no puede ser negativa.'
  } else if (rate.value > LIMITS.maxRate) {
    errors.rate = 'La tasa parece demasiado alta. Revisa que esté bien escrita.'
  }

  const months = parseNumericInput(values.months)
  if (months.empty) {
    errors.months = 'Ingresa el plazo en meses.'
  } else if (Number.isNaN(months.value)) {
    errors.months = 'Escribe un plazo válido, solo con números.'
  } else if (months.value < 1) {
    errors.months = 'El plazo debe ser de al menos 1 mes.'
  } else if (!Number.isInteger(months.value)) {
    errors.months = 'El plazo debe ser un número entero de meses.'
  } else if (months.value > LIMITS.maxMonths) {
    errors.months = 'El plazo es demasiado largo. Revisa que esté bien escrito.'
  }

  if (!FREQUENCIES[values.frequency]) {
    errors.frequency = 'Selecciona la frecuencia de pago.'
  }

  return {
    errors,
    parsed: {
      amount: amount.value,
      rate: rate.value,
      months: months.value,
      frequency: values.frequency,
    },
  }
}

/**
 * Pago periódico fijo: P × r / (1 − (1+r)^−n).
 * Es algebraicamente idéntica a P × [r(1+r)^n] / [(1+r)^n − 1],
 * pero evita desbordamientos con plazos largos y tasas altas.
 */
export function calculatePayment(principal, periodicRate, periods) {
  if (periodicRate === 0) return principal / periods
  const denominator = 1 - Math.pow(1 + periodicRate, -periods)
  if (!(denominator > 0)) return principal / periods
  return (principal * periodicRate) / denominator
}

/** Clasifica el costo según el porcentaje de intereses sobre el capital. */
export function getCostLevel(interestPercent) {
  const rounded = Math.round(interestPercent * 100) / 100
  if (rounded <= COST_THRESHOLDS.low) return 'low'
  if (rounded <= COST_THRESHOLDS.medium) return 'medium'
  return 'high'
}

/**
 * Calcula el préstamo con datos ya validados.
 * @returns {Object|null} null si el resultado no es un número finito.
 */
export function calculateLoan({ amount, rate, months, frequency }) {
  const config = FREQUENCIES[frequency]
  const periods = months * config.periodsPerMonth
  const periodicRate = rate / config.periodsPerYear / 100

  const payment = calculatePayment(amount, periodicRate, periods)
  const totalPaid = payment * periods
  const totalInterest = Math.max(totalPaid - amount, 0)
  const interestPercent = (totalInterest / amount) * 100

  const values = [payment, totalPaid, totalInterest, interestPercent]
  if (!values.every(Number.isFinite)) return null

  const interestShare = totalPaid > 0 ? (totalInterest / totalPaid) * 100 : 0

  return {
    principal: amount,
    annualRate: rate,
    months,
    frequency,
    periods,
    periodicRate,
    payment,
    totalPaid,
    totalInterest,
    interestPercent,
    interestShare,
    principalShare: 100 - interestShare,
    level: getCostLevel(interestPercent),
  }
}

/**
 * Punto de entrada: valida y calcula.
 * @returns {{ ok: true, result: Object } | { ok: false, errors: Object }}
 */
export function simulateLoan(values) {
  const { errors, parsed } = validateLoanInputs(values)
  if (Object.keys(errors).length > 0) return { ok: false, errors }

  const result = calculateLoan(parsed)
  if (!result) {
    return {
      ok: false,
      errors: {
        form: 'No pudimos calcular con esos datos. Revisa los valores e inténtalo de nuevo.',
      },
    }
  }
  return { ok: true, result }
}
