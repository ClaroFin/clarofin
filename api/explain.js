import { createHandler } from './_lib/handler.js'

/**
 * POST /api/explain — Vercel Function (Node.js).
 * Navegador → esta función → Gemini → esta función → navegador.
 * La clave de Gemini se lee únicamente del entorno del servidor (ver _lib/handler.js).
 */
export default createHandler()
