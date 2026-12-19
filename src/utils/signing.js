export const questions = [
  {
    topic: 'Contrato completo', critical: true,
    title: '¿Tienes el contrato completo y sin espacios pendientes de llenar?',
    tip: 'Busca los anexos que menciona el contrato. Revisa que estén escritos el monto, el plazo y los datos de las partes.',
    action: 'Solicita una copia completa y pide que llenen los espacios pendientes antes de firmar.',
    ask: '¿Me entregan la versión final con todos sus anexos?',
  },
  {
    topic: 'Costo total',
    title: '¿Sabes cuánto recibirás y cuánto pagarás en total?',
    tip: 'Compara el dinero que te entregan con la suma de todos los pagos. Revisa la tasa, el CAT, las comisiones y los seguros.',
    action: 'Pide el desglose del costo en pesos y confirma si puede cambiar.',
    ask: '¿Cuánto me depositan después de descuentos y cuánto terminaría pagando?',
  },
  {
    topic: 'Presupuesto', critical: true,
    title: '¿Puedes cubrir cada pago sin descuidar tus gastos básicos?',
    tip: 'Piensa en un mes con menos ingresos. Considera renta, comida, transporte, otras deudas y un margen para imprevistos.',
    action: 'Revisa cuánto queda después de tus gastos. Si el pago no cabe, detente y considera otras opciones.',
    ask: '¿Qué monto debo cubrir en cada fecha y qué podría hacerlo subir?',
  },
  {
    topic: 'Atrasos y consecuencias',
    title: '¿Tienes claro qué pasaría si te atrasas en un pago?',
    tip: 'Busca intereses moratorios, penalizaciones y vencimiento anticipado. Este último puede implicar que te pidan toda la deuda de una vez.',
    action: 'Pide un ejemplo de atraso en pesos y localiza las condiciones de cobro.',
    ask: '¿Cuánto costaría atrasarme una semana y cuándo podrían exigirme el saldo completo?',
  },
  {
    topic: 'Decisión libre', critical: true,
    title: '¿Puedes tomarte tiempo para decidir sin que te presionen?',
    tip: 'Piensa si te permiten llevarte el documento, hacer preguntas y comparar opciones con calma.',
    action: 'Haz una pausa. Tómate tiempo para revisar la oferta con alguien de confianza.',
    ask: '¿Puedo llevarme la oferta por escrito y responder después?',
  },
]
export const choices = ['Sí', 'No', 'No estoy seguro']
export function evaluateSigning(answers) {
  if (!Array.isArray(answers) || answers.length !== questions.length ||
      !questions.every((_, i) => choices.includes(answers[i]))) return null
  const pending = questions.map((q, i) => ({ ...q, answer: answers[i], index: i }))
    .filter(q => q.answer !== 'Sí')
  const stop = pending.some(q => q.critical && q.answer === 'No')
  return { pending, level: stop ? 'red' : pending.length ? 'yellow' : 'green' }
}
