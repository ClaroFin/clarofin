/**
 * Redacción conservadora de datos personales evidentes.
 *
 * ADVERTENCIA: es una ayuda de mejor esfuerzo. NO garantiza anonimización:
 * nombres, direcciones y otros datos pueden permanecer en el texto.
 * En la Entrega A el análisis es local y esta función aún no se usa para
 * enviar nada; queda lista para etapas posteriores.
 *
 * Los patrones son lineales y están acotados para no bloquear la interfaz.
 */

export const PLACEHOLDERS = {
  curp: '[CURP]',
  claveElector: '[CLAVE_ELECTOR]',
  rfc: '[RFC]',
  email: '[CORREO]',
  phone: '[TELEFONO]',
  longNumber: '[NUMERO_LARGO]',
}

// El orden importa: primero los patrones más específicos.
const PATTERNS = [
  // CURP: 4 letras + 6 dígitos (fecha) + H/M + 2 letras (estado) + 3 consonantes + 2 caracteres
  { key: 'curp', re: /\b[A-Z]{4}\d{6}[HM][A-Z]{2}[A-Z]{3}[A-Z0-9]\d\b/gi },
  // Clave de elector (INE): 6 letras + 8 dígitos + H/M + 3 dígitos
  { key: 'claveElector', re: /\b[A-Z]{6}\d{8}[HM]\d{3}\b/gi },
  // RFC persona física (13) o moral (12): letras/&/Ñ + 6 dígitos + homoclave
  { key: 'rfc', re: /\b[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}\b/gi },
  // Correo electrónico (longitudes acotadas)
  { key: 'email', re: /[A-Z0-9._%+-]{1,64}@[A-Z0-9-]{1,63}(?:\.[A-Z0-9-]{1,63}){1,4}/gi },
  // Teléfono mexicano (10 dígitos, con lada y/o +52). No toca montos con $ ni decimales.
  {
    key: 'phone',
    re: /(?<![\d$.,])(?:\+?52[\s.-]?)?(?:\(?\d{2,3}\)?[\s.-]\d{3,4}[\s.-]\d{4}|\d{10})(?![\d]|[.,]\d)/g,
  },
  // Números largos (11+ dígitos, opcionalmente agrupados): tarjetas, CLABE, cuentas, NSS
  { key: 'longNumber', re: /(?<![\w$])\d(?:[\s-]?\d){10,}(?!\w)/g },
]

/**
 * Oculta datos personales evidentes.
 * @param {string} text
 * @returns {{ text: string, found: Record<string, number>, total: number }}
 */
export function redactPersonalData(text) {
  const found = {}
  if (typeof text !== 'string' || text.length === 0) return { text: '', found, total: 0 }

  let output = text
  let total = 0
  for (const { key, re } of PATTERNS) {
    output = output.replace(re, () => {
      found[key] = (found[key] ?? 0) + 1
      total += 1
      return PLACEHOLDERS[key]
    })
  }
  return { text: output, found, total }
}

/** Indica si el texto parece contener datos personales evidentes (sin modificarlo). */
export function containsPersonalData(text) {
  return redactPersonalData(text).total > 0
}
