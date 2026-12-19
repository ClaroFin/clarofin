import { createHash, randomBytes } from 'node:crypto'
import { RATE_LIMIT } from './limits.js'

/**
 * Control básico de abuso en memoria.
 *
 * LIMITACIONES (importante): cada instancia de la función tiene su propia memoria, que
 * además se pierde al reiniciarse. Esto reduce el abuso casual, pero NO es un rate limiting
 * completo ni protege la cuota de Gemini de forma garantizada. Para protección real haría
 * falta un almacén compartido (p. ej. Redis/KV) o las reglas de firewall de Vercel.
 *
 * No se guarda la IP: solo un hash con una sal aleatoria propia del proceso.
 */
export function createRateLimiter({ now = () => Date.now(), config = RATE_LIMIT } = {}) {
  const salt = randomBytes(16)
  const clients = new Map() // hash -> { count, resetAt }
  let globalState = { count: 0, resetAt: 0 }

  const hash = (key) => createHash('sha256').update(salt).update(String(key)).digest('hex').slice(0, 24)

  function sweep(time) {
    for (const [key, entry] of clients) {
      if (entry.resetAt <= time) clients.delete(key)
    }
  }

  /** @returns {{ allowed: true } | { allowed: false, retryAfterSeconds: number }} */
  function check(clientKey) {
    const time = now()

    if (globalState.resetAt <= time) globalState = { count: 0, resetAt: time + config.windowMs }
    if (globalState.count >= config.global) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((globalState.resetAt - time) / 1000)) }
    }

    if (clients.size >= config.maxTrackedClients) sweep(time)
    if (clients.size >= config.maxTrackedClients) clients.clear() // salvaguarda de memoria

    const id = hash(clientKey)
    let entry = clients.get(id)
    if (!entry || entry.resetAt <= time) {
      entry = { count: 0, resetAt: time + config.windowMs }
      clients.set(id, entry)
    }
    if (entry.count >= config.perClient) {
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - time) / 1000)) }
    }

    entry.count += 1
    globalState.count += 1
    return { allowed: true }
  }

  return { check }
}

/** IP del cliente según los encabezados que Vercel establece (mejor esfuerzo). */
export function clientKeyFromRequest(req) {
  const headers = req.headers ?? {}
  const first = (value) => (Array.isArray(value) ? value[0] : value)
  const real = first(headers['x-real-ip']) || first(headers['x-vercel-forwarded-for'])
  if (real) return String(real).trim()
  const forwarded = first(headers['x-forwarded-for'])
  if (forwarded) return String(forwarded).split(',')[0].trim()
  return req.socket?.remoteAddress || 'unknown'
}
