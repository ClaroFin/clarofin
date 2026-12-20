/**
 * Cliente del análisis con IA. Único módulo del frontend que hace una petición de red,
 * y solo al backend propio (/api/explain): el navegador NUNCA llama a Google ni conoce la clave.
 * No guarda nada en el navegador ni escribe el texto en consola.
 */
import { canSendToAi } from './aiGate.js'

export const AI_ENDPOINT = '/api/explain'

export const AI_ERROR_MESSAGES = {
  network: 'No pudimos conectar con el servicio de IA. Revisa tu conexión e inténtalo de nuevo.',
  rate_limited: 'Hiciste varias consultas seguidas. Espera unos minutos e inténtalo de nuevo.',
  ai_quota: 'El servicio de IA alcanzó su límite de uso por ahora. Inténtalo más tarde o usa el análisis local.',
  ai_unavailable: 'El servicio de IA no está disponible en este momento. Inténtalo más tarde o usa el análisis local.',
  ai_timeout: 'El servicio de IA tardó demasiado en responder. Inténtalo de nuevo o usa el análisis local.',
  privacy_blocked: 'Envío bloqueado por privacidad. Revisa el texto o usa el análisis local.',
  ai_blocked: 'El servicio de IA no pudo procesar este texto. Prueba con otro fragmento o usa el análisis local.',
  ai_bad_response: 'La IA devolvió una respuesta que no pudimos interpretar. Inténtalo de nuevo o usa el análisis local.',
  text_too_long: 'El texto es demasiado largo. Divídelo en partes y analiza una a la vez.',
  payload_too_large: 'El texto es demasiado grande. Divídelo en partes y analiza una a la vez.',
  empty_text: 'Pega primero el texto de una cláusula o contrato para analizarlo.',
  text_too_short: 'El texto es muy corto para analizarlo. Pega una cláusula completa.',
  server_error: 'El análisis con IA no está disponible por ahora. Puedes usar el análisis local.',
}

const GENERIC_ERROR = AI_ERROR_MESSAGES.server_error

/** Comprobación mínima de forma: el servidor ya validó y normalizó el resultado. */
export function isAiResultShape(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof value.summary === 'string' &&
    Array.isArray(value.clauses) &&
    Array.isArray(value.risks) &&
    Array.isArray(value.keyConditions) &&
    Array.isArray(value.missingInfo) &&
    Array.isArray(value.questions) &&
    Array.isArray(value.glossary)
  )
}

/**
 * Pide la explicación con IA. NO hace ninguna petición si falta el consentimiento
 * de IA o la confirmación de este envío.
 *
 * @returns {Promise<{ok:true,result:object,model:string|null} | {ok:false,code:string,message:string}>}
 */
export async function requestAiExplanation({ text, aiConsent, confirmed, signal, fetchImpl }) {
  const gate = canSendToAi({ text, aiConsent, confirmed })
  if (!gate.ok) return { ok: false, code: gate.code, message: gate.message }

  const send = fetchImpl ?? globalThis.fetch
  let response
  try {
    response = await send(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, aiConsent: true }),
      signal,
      cache: 'no-store',
      credentials: 'same-origin',
    })
  } catch (error) {
    if (error?.name === 'AbortError') return { ok: false, code: 'aborted', message: '' }
    return { ok: false, code: 'network', message: AI_ERROR_MESSAGES.network }
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (response.ok && payload?.ok === true && isAiResultShape(payload.result)) {
    return { ok: true, result: payload.result, model: typeof payload.model === 'string' ? payload.model : null }
  }

  const code = typeof payload?.code === 'string' ? payload.code : 'server_error'
  return { ok: false, code, message: AI_ERROR_MESSAGES[code] ?? GENERIC_ERROR }
}
