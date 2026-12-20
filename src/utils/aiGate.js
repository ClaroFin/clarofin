/**
 * Compuerta de consentimiento INDEPENDIENTE para el análisis con IA (Gemini).
 * Lógica pura (sin React ni red). El consentimiento del análisis local NO autoriza
 * enviar nada a Google: aquí se exige un consentimiento propio y una confirmación
 * explícita antes de CADA envío.
 */
import { validateText } from './analysisGate.js'
import { protect, privacyIssue } from './aiPrivacy.js'

export const AI_GATE_MESSAGES = {
  no_ai_consent: 'Para usar el análisis con IA debes aceptar, por separado, que el texto se envíe a Google (Gemini).',
  not_confirmed: 'Confirma que revisaste el texto y autorizas enviarlo a Google antes de continuar.',
}

/** ¿Se puede abrir la vista previa? Texto válido + consentimiento de IA (true estricto). */
export function checkAiReadiness({ text, aiConsent }) {
  const validation = validateText(text)
  if (!validation.ok) return validation
  if (aiConsent !== true) return { ok: false, code: 'no_ai_consent', message: AI_GATE_MESSAGES.no_ai_consent }
  return { ok: true }
}

/** ¿Se puede enviar ahora? Además de lo anterior, exige la confirmación de ESTE envío (true estricto). */
export function canSendToAi({ text, aiConsent, confirmed }) {
  const readiness = checkAiReadiness({ text, aiConsent })
  if (!readiness.ok) return readiness
  const issue = privacyIssue(text)
  if (issue) return { ok: false, code: 'privacy_blocked', message: 'Posible dato pendiente de revisar (' + issue + '). Cancela y edita el original o usa el análisis local.' }
  if (confirmed !== true) return { ok: false, code: 'not_confirmed', message: AI_GATE_MESSAGES.not_confirmed }
  return { ok: true }
}

/**
 * Prepara exactamente el texto que se mostrará en la vista previa y se enviará.
 * La redacción es de mejor esfuerzo y NO garantiza anonimización.
 */
export function prepareAiPayload(text) {
  if (typeof text !== 'string') return { text: '', found: {}, total: 0 }
  return protect(text)
}

export const REDACTION_LABELS = {
  name: 'nombres', address: 'domicilios', id: 'identificadores',
  curp: 'CURP',
  claveElector: 'clave de elector',
  rfc: 'RFC',
  email: 'correos',
  phone: 'teléfonos',
  longNumber: 'números largos (tarjeta, cuenta, CLABE…)',
}

/** Resumen legible de lo que la redacción ocultó. */
export function describeRedaction(found) {
  return Object.entries(found)
    .filter(([, count]) => count > 0)
    .map(([key, count]) => `${count} × ${REDACTION_LABELS[key] ?? key}`)
    .join(', ')
}
