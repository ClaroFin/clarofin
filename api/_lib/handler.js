import { privacyIssue } from '../../src/utils/aiPrivacy.js'
import { DEFAULT_MODEL, GEMINI_TIMEOUT_MS, MAX_BODY_BYTES } from './limits.js'
import { ERROR_MESSAGES } from './messages.js'
import { validateExplainBody } from './validate.js'
import { GeminiError, callGemini } from './gemini.js'
import { validateAiResult } from './result.js'
import { clientKeyFromRequest, createRateLimiter } from './rateLimit.js'

function send(res, status, payload, extraHeaders = {}) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value)
  res.end(JSON.stringify(payload))
}

function sendError(res, status, code, extraHeaders) {
  send(res, status, { ok: false, code, message: ERROR_MESSAGES[code] ?? ERROR_MESSAGES.server_error }, extraHeaders)
}

const headerValue = (value) => (Array.isArray(value) ? value[0] : value)

/** Lee y parsea el cuerpo JSON respetando el tope de tamaño. */
async function readJsonBody(req) {
  let body
  try {
    body = req.body // en Vercel ya viene interpretado; si el JSON es inválido, el acceso puede lanzar.
  } catch {
    return { ok: false, status: 400, code: 'invalid_body' }
  }

  if (body === undefined || body === null) {
    if (typeof req[Symbol.asyncIterator] !== 'function') return { ok: false, status: 400, code: 'invalid_body' }
    const chunks = []
    let size = 0
    try {
      for await (const chunk of req) {
        size += chunk.length
        if (size > MAX_BODY_BYTES) return { ok: false, status: 413, code: 'payload_too_large' }
        chunks.push(Buffer.from(chunk))
      }
    } catch {
      return { ok: false, status: 400, code: 'invalid_body' }
    }
    body = Buffer.concat(chunks).toString('utf8')
  }

  if (Buffer.isBuffer(body)) body = body.toString('utf8')

  if (typeof body === 'string') {
    if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) return { ok: false, status: 413, code: 'payload_too_large' }
    try {
      return { ok: true, body: JSON.parse(body) }
    } catch {
      return { ok: false, status: 400, code: 'invalid_body' }
    }
  }

  if (typeof body === 'object') {
    let size
    try {
      size = Buffer.byteLength(JSON.stringify(body), 'utf8')
    } catch {
      return { ok: false, status: 400, code: 'invalid_body' }
    }
    if (size > MAX_BODY_BYTES) return { ok: false, status: 413, code: 'payload_too_large' }
    return { ok: true, body }
  }

  return { ok: false, status: 400, code: 'invalid_body' }
}

const GEMINI_ERROR_MAP = {
  quota: { status: 429, code: 'ai_quota', retryAfter: '60' },
  unavailable: { status: 503, code: 'ai_unavailable' },
  network: { status: 503, code: 'ai_unavailable' },
  timeout: { status: 503, code: 'ai_timeout' },
  blocked: { status: 422, code: 'ai_blocked' },
  bad_response: { status: 502, code: 'ai_bad_response' },
  config: { status: 500, code: 'server_error' },
}

/**
 * Crea el manejador de POST /api/explain.
 * Las dependencias son inyectables para poder probarlo sin red ni claves reales.
 */
export function createHandler({
  env = process.env,
  fetchImpl = globalThis.fetch,
  rateLimiter = createRateLimiter(),
  timeoutMs = GEMINI_TIMEOUT_MS,
} = {}) {
  return async function handler(req, res) {
    try {
      if (req.method !== 'POST') {
        return sendError(res, 405, 'method_not_allowed', { Allow: 'POST' })
      }

      // Mismo origen: si el navegador envía Origin, debe coincidir con el host del sitio.
      const origin = headerValue(req.headers?.origin)
      const host = headerValue(req.headers?.host)
      if (origin) {
        let originHost = null
        try {
          originHost = new URL(origin).host
        } catch {
          originHost = null
        }
        if (!originHost || !host || originHost !== host) return sendError(res, 403, 'forbidden_origin')
      }

      const contentType = String(headerValue(req.headers?.['content-type']) ?? '').toLowerCase()
      if (!contentType.includes('application/json')) return sendError(res, 415, 'unsupported_media_type')

      const declaredLength = Number(headerValue(req.headers?.['content-length']))
      if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
        return sendError(res, 413, 'payload_too_large')
      }

      const parsed = await readJsonBody(req)
      if (!parsed.ok) return sendError(res, parsed.status, parsed.code)

      const validation = validateExplainBody(parsed.body)
      if (!validation.ok) return sendError(res, validation.status, validation.code)
      if (privacyIssue(validation.text)) return sendError(res, 422, 'privacy_blocked')

      const apiKey = typeof env.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : ''
      if (!apiKey) {
        console.error('[explain] configuración incompleta')
        return sendError(res, 500, 'server_error')
      }
      const requestedModel = typeof env.GEMINI_MODEL === 'string' ? env.GEMINI_MODEL.trim() : ''
      const model = /^[a-z0-9][a-z0-9.-]{2,59}$/.test(requestedModel) ? requestedModel : DEFAULT_MODEL

      const limit = rateLimiter.check(clientKeyFromRequest(req))
      if (!limit.allowed) {
        return sendError(res, 429, 'rate_limited', { 'Retry-After': String(limit.retryAfterSeconds) })
      }

      let raw
      try {
        raw = await callGemini({ apiKey, model, text: validation.text, fetchImpl, timeoutMs })
      } catch (error) {
        const mapped = error instanceof GeminiError ? GEMINI_ERROR_MAP[error.kind] : null
        const final = mapped ?? { status: 500, code: 'server_error' }
        // Solo categorías fijas: nunca el texto, la clave ni el cuerpo de error de Google.
        console.error(`[explain] fallo de IA: ${error instanceof GeminiError ? error.kind : 'desconocido'}`)
        return sendError(res, final.status, final.code, final.retryAfter ? { 'Retry-After': final.retryAfter } : undefined)
      }

      const result = validateAiResult(raw, validation.text)
      if (!result) {
        console.error('[explain] respuesta de IA inválida')
        return sendError(res, 502, 'ai_bad_response')
      }

      return send(res, 200, { ok: true, model, result })
    } catch {
      console.error('[explain] error interno')
      return sendError(res, 500, 'server_error')
    }
  }
}
