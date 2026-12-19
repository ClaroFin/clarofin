/**
 * Límites y constantes del backend de análisis con IA.
 * Los límites de texto coinciden con los del análisis local (src/utils/analysisGate.js);
 * hay una prueba que lo verifica.
 */
export const MIN_CHARS = 40
export const MAX_CHARS = 30000

/** Tamaño máximo del cuerpo de la solicitud, en bytes (muy por debajo del límite de la plataforma). */
export const MAX_BODY_BYTES = 150_000

/** Modelo por defecto (verificado en la documentación oficial de Gemini como disponible y GA). */
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite'

/** Tiempo máximo de espera a Gemini. Hobby permite hasta 300 s, pero el usuario no debe esperar tanto. */
export const GEMINI_TIMEOUT_MS = 25_000

/** Tope de tokens de salida. */
export const MAX_OUTPUT_TOKENS = 4096

/**
 * Control básico de abuso, EN MEMORIA y por instancia de la función.
 * No es un rate limiting completo: las instancias no comparten memoria y se reinician.
 */
export const RATE_LIMIT = {
  windowMs: 10 * 60 * 1000,
  perClient: 6,
  global: 60,
  maxTrackedClients: 5000,
}
