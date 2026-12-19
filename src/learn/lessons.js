// Las cantidades son ejemplos ficticios en pesos mexicanos.
// Solo se usa esta fórmula para un desembolso inicial y un pago exactamente un año después.
export function annualExample(withFee) {
  const amount = 10000
  const fee = withFee ? 400 : 0
  const received = amount - fee
  const payment = amount + 1500
  const cat = Math.round((payment / received - 1) * 10000) / 100
  return { amount, fee, received, payment, cat }
}

// Fechas ilustrativas del estado de cuenta. El cargo ya está registrado.
export const cycles = [
  { purchase: '12 de junio', cut: '15 de junio', due: '5 de julio', after: false },
  { purchase: '18 de junio', cut: '15 de julio', due: '5 de agosto', after: true },
]

export const debts = [
  { name: 'Tarjeta', balance: 3200, monthlyRate: 4 },
  { name: 'Préstamo', balance: 800, monthlyRate: 2 },
]

// Los saldos ya contemplan los pagos requeridos. El abono extra reduce capital hoy.
export function allocateExtra(method, extra) {
  if (!['rate', 'balance'].includes(method) || !Number.isInteger(extra) || extra < 0 || extra > 800) {
    throw new RangeError('Elige una estrategia y un abono entre $0 y $800.')
  }
  const priority = method === 'rate' ? 0 : 1
  const accounts = debts.map((debt, index) => ({
    ...debt,
    remaining: debt.balance - (index === priority ? extra : 0),
  }))
  const interest = accounts.reduce((sum, debt) => sum + debt.remaining * debt.monthlyRate, 0) / 100
  return { accounts, interest, priority }
}

export const lessons = [
  {
    id: 'cat', label: 'El CAT', title: '¿Qué es el CAT?',
    intro: 'El Costo Anual Total expresa el costo de un crédito como porcentaje anual. Incluye los intereses y los gastos obligatorios, como ciertas comisiones y seguros.',
    sources: [
      ['Banco de México · Costo Anual Total', 'https://www.banxico.org.mx/CAT/'],
      ['Cómo se calcula', 'https://www.banxico.org.mx/CAT/Explicaciones.html'],
    ],
    questions: [
      {
        prompt: 'Si la tasa se queda en 15% y te descuentan $400 al inicio, ¿qué pasa con el CAT?',
        options: ['Baja', 'Sube', 'Se queda en 15%'], answer: 1,
        hint: 'Fíjate en el dinero que llega a tu cuenta y en lo que debes devolver.',
        why: 'Puedes usar $9,600 y devuelves $11,500. Con un solo pago al año, el CAT del ejemplo sube a 19.79%.',
      },
      {
        prompt: '¿Qué dato te ayuda a comparar el costo anual de dos créditos del mismo monto y plazo?',
        options: ['Solo la mensualidad', 'El nombre del banco', 'El CAT'], answer: 2,
        hint: 'Busca el indicador que también considera los cargos obligatorios.',
        why: 'El CAT resume esos costos en un porcentaje anual. Revisa también cuánto pagarías en pesos y en qué fechas.',
      },
    ],
  },
  {
    id: 'tarjeta', label: 'Tarjeta de crédito', title: '¿Cómo funciona una tarjeta de crédito?',
    intro: 'El banco te presta hasta un límite. Tus compras reducen el crédito disponible y al pagar recuperas parte de esa línea. El estado de cuenta te dice cuánto pagar y cuándo.',
    sources: [
      ['CONDUSEF · Tu estado de cuenta', 'https://www.condusef.gob.mx/?idc=905&idcat=1&p=contenido'],
      ['El pago mínimo', 'https://www.condusef.gob.mx/?idc=951&p=contenido'],
    ],
    questions: [
      {
        prompt: 'El corte es el 15 de junio. Si tu compra se registra el 18, ¿en qué corte aparece?',
        options: ['15 de julio', '15 de junio', '5 de julio'], answer: 0,
        hint: 'El día 18 ya cerró el periodo de junio. El día 5 es una fecha de pago.',
        why: 'El cargo entra en el siguiente corte. En este ejemplo se incluye el 15 de julio y vence el 5 de agosto.',
      },
      {
        prompt: 'Tu único consumo es de $900. El mínimo es $100 y el pago para no generar intereses es $900. ¿Cuánto cubres para evitar intereses?',
        options: ['$100', '$900', '$450'], answer: 1,
        hint: 'El mínimo te mantiene al corriente, pero puede dejar saldo que genere intereses.',
        why: 'Cubre los $900 a más tardar en la fecha límite. En una tarjeta real, revisa el importe indicado en tu estado de cuenta.',
      },
    ],
  },
  {
    id: 'deudas', label: 'Pagar deudas', title: 'Formas de pagar una deuda',
    intro: 'Primero aparta lo necesario para tus gastos básicos y los pagos requeridos de cada deuda. Si te queda dinero, puedes dirigirlo a la tasa más alta o al saldo más pequeño.',
    sources: [
      ['CONDUSEF · Estrategias para liquidar deudas (PDF)', 'https://revista.condusef.gob.mx/wp-content/uploads/2026/01/deuda_310.pdf#page=2'],
      ['CFPB · Plan de acción (PDF)', 'https://files.consumerfinance.gov/f/documents/cfpb_YMYG_toolkit_spanish_debt_action_plan_ADA3.21.pdf'],
    ],
    questions: [
      {
        prompt: 'Después de cubrir los pagos requeridos, ¿dónde pondrías el extra con el método avalancha?',
        options: ['En el préstamo al 2% mensual', 'Mitad en cada deuda', 'En la tarjeta al 4% mensual'], answer: 2,
        hint: 'Con avalancha importa la tasa más alta, aunque el saldo también sea mayor.',
        why: 'En este ejemplo, abonar $100 a la tarjeta reduce en $4 el interés del próximo mes. En el préstamo, el mismo abono lo reduce en $2.',
      },
      {
        prompt: 'Con el método bola de nieve, ¿qué haces cuando liquidas la deuda más pequeña?',
        options: ['Pasar ese pago a la siguiente deuda', 'Dejar de cubrir los otros mínimos', 'Volver a usar todo ese crédito'], answer: 0,
        hint: 'La idea es aprovechar el pago que acabas de liberar.',
        why: 'Al sumar ese dinero al pago de la siguiente deuda, puedes acelerar su liquidación sin descuidar las demás.',
      },
    ],
  },
]

export function lessonFromHash(hash) {
  return lessons.findIndex(lesson => hash === '#aprende/' + lesson.id)
}

export function nextPending(progress, current) {
  for (let offset = 1; offset <= lessons.length; offset++) {
    const index = (current + offset) % lessons.length
    if (progress[index] < lessons[index].questions.length) return index
  }
  return -1
}
