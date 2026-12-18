/**
 * Validación y compuerta de consentimiento para el Traductor de Letras Chiquitas.
 * Lógica pura (sin React) para poder probarla con node:test.
 * No hace peticiones de red, no guarda nada y no registra el texto.
 */
import { analyzeText } from './clauseRules.js'

export const MIN_CHARS = 40
export const MAX_CHARS = 30000

export const GATE_MESSAGES = {
  empty: 'Pega primero el texto de una cláusula o contrato para analizarlo.',
  too_short: `El texto es muy corto para analizarlo. Pega al menos ${MIN_CHARS} caracteres (una cláusula completa funciona mejor).`,
  too_long: `El texto es demasiado largo (máximo ${MAX_CHARS.toLocaleString('es-MX')} caracteres). Divídelo en partes y analiza una a la vez.`,
  invalid: 'El contenido no es texto válido.',
  no_consent: 'Para analizar el texto debes aceptar el aviso de privacidad y las limitaciones del análisis.',
}

/** Valida el texto. Devuelve { ok: true } o { ok: false, code, message }. */
export function validateText(text) {
  if (typeof text !== 'string') return fail('invalid')
  const length = text.trim().length
  if (length === 0) return fail('empty')
  if (length < MIN_CHARS) return fail('too_short')
  if (text.length > MAX_CHARS) return fail('too_long')
  return { ok: true }
}

/** Indica si se puede analizar: texto válido Y consentimiento explícito (true estricto). */
export function canRunAnalysis({ text, consent }) {
  const validation = validateText(text)
  if (!validation.ok) return validation
  if (consent !== true) return fail('no_consent')
  return { ok: true }
}

/**
 * Punto de entrada único para analizar. Sin consentimiento o con texto
 * inválido NO ejecuta el análisis.
 */
export function runLocalAnalysis({ text, consent }) {
  const gate = canRunAnalysis({ text, consent })
  if (!gate.ok) return { ok: false, code: gate.code, message: gate.message }
  return { ok: true, result: analyzeText(text) }
}

function fail(code) {
  return { ok: false, code, message: GATE_MESSAGES[code] }
}
