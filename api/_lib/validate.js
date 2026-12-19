import { MAX_CHARS, MIN_CHARS } from './limits.js'

const ALLOWED_KEYS = new Set(['text', 'aiConsent'])

function fail(status, code) {
  return { ok: false, status, code }
}

/**
 * Validación estricta del cuerpo de la solicitud.
 * Solo se aceptan las claves `text` (cadena) y `aiConsent` (true estricto).
 * @returns {{ ok: true, text: string } | { ok: false, status: number, code: string }}
 */
export function validateExplainBody(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'invalid_body')
  if (Object.keys(body).some((key) => !ALLOWED_KEYS.has(key))) return fail(400, 'invalid_body')

  if (body.aiConsent !== true) return fail(400, 'consent_required')

  if (typeof body.text !== 'string') return fail(400, 'invalid_text')
  const trimmed = body.text.trim().length
  if (trimmed === 0) return fail(400, 'empty_text')
  if (trimmed < MIN_CHARS) return fail(400, 'text_too_short')
  if (body.text.length > MAX_CHARS) return fail(413, 'text_too_long')

  return { ok: true, text: body.text }
}
