import { GEMINI_TIMEOUT_MS, MAX_OUTPUT_TOKENS } from './limits.js'
import { RESPONSE_SCHEMA, SYSTEM_INSTRUCTION, buildUserContent } from './prompt.js'

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
const BLOCKING_FINISH = new Set(['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII', 'RECITATION', 'IMAGE_SAFETY'])

/**
 * Error controlado. `kind` es una categoría fija; nunca lleva el texto del contrato,
 * la clave ni el cuerpo de error de Google.
 */
export class GeminiError extends Error {
  constructor(kind, upstreamStatus = null) {
    super(kind)
    this.name = 'GeminiError'
    this.kind = kind
    this.upstreamStatus = upstreamStatus
  }
}

function kindFromStatus(status) {
  if (status === 429) return 'quota'
  // 400/401/403/404: clave inválida, permisos, modelo inexistente o solicitud mal formada → problema nuestro.
  if (status === 400 || status === 401 || status === 403 || status === 404) return 'config'
  return 'unavailable'
}

/**
 * Llama a la API REST de Gemini (generateContent) y devuelve el JSON ya interpretado.
 * La clave viaja solo en el encabezado x-goog-api-key.
 * No se envían temperature/top_p/top_k (deprecados para los modelos 3.5+).
 */
export async function callGemini({ apiKey, model, text, fetchImpl = globalThis.fetch, timeoutMs = GEMINI_TIMEOUT_MS }) {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  let response
  try {
    response = await fetchImpl(`${API_BASE}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: buildUserContent(text) }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseJsonSchema: RESPONSE_SCHEMA,
          maxOutputTokens: MAX_OUTPUT_TOKENS,
        },
      }),
      signal: controller.signal,
    })
  } catch {
    clearTimeout(timer)
    throw new GeminiError(timedOut ? 'timeout' : 'network')
  }

  try {
    if (!response.ok) throw new GeminiError(kindFromStatus(response.status), response.status)

    let data
    try {
      data = await response.json()
    } catch (error) {
      if (timedOut) throw new GeminiError('timeout')
      throw error instanceof GeminiError ? error : new GeminiError('bad_response')
    }

    if (data?.promptFeedback?.blockReason) throw new GeminiError('blocked')

    const candidate = data?.candidates?.[0]
    if (!candidate) throw new GeminiError('bad_response')
    if (BLOCKING_FINISH.has(candidate.finishReason)) throw new GeminiError('blocked')
    if (candidate.finishReason === 'MAX_TOKENS') throw new GeminiError('bad_response')

    const parts = Array.isArray(candidate.content?.parts) ? candidate.content.parts : []
    const raw = parts
      .filter((part) => part && part.thought !== true && typeof part.text === 'string')
      .map((part) => part.text)
      .join('')
      .trim()
    if (!raw) throw new GeminiError('bad_response')

    try {
      return JSON.parse(raw)
    } catch {
      throw new GeminiError('bad_response')
    }
  } finally {
    clearTimeout(timer)
  }
}
