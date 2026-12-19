/**
 * Validación y normalización de la respuesta de Gemini.
 * La salida del modelo se trata como no confiable: se comprueban tipos, se recortan
 * longitudes y se descartan citas que no aparezcan literalmente en el texto enviado.
 */

const CAPS = {
  summary: 1800,
  title: 160,
  category: 80,
  quote: 300,
  explanation: 1000,
  detail: 1000,
  item: 400,
  term: 80,
  definition: 500,
}
const MAX_ITEMS = { clauses: 20, risks: 12, keyConditions: 15, missingInfo: 12, questions: 12, glossary: 12 }
const LEVELS = new Set(['alto', 'medio', 'bajo', 'informativo'])
const OVERALL = new Set(['alto', 'medio', 'bajo', 'indeterminado'])

function clean(value, max) {
  if (typeof value !== 'string') return ''
  // eslint-disable-next-line no-control-regex
  const text = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

function squash(text) {
  return text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
}

function stringList(value, max, cap) {
  if (!Array.isArray(value)) return null
  return value.map((item) => clean(item, cap)).filter(Boolean).slice(0, max)
}

/**
 * @returns {object|null} resultado normalizado, o null si la estructura no es válida.
 */
export function validateAiResult(raw, sourceText = '') {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null

  const summary = clean(raw.summary, CAPS.summary)
  if (!summary) return null

  const keyConditions = stringList(raw.keyConditions, MAX_ITEMS.keyConditions, CAPS.item)
  const missingInfo = stringList(raw.missingInfo, MAX_ITEMS.missingInfo, CAPS.item)
  const questions = stringList(raw.questions, MAX_ITEMS.questions, CAPS.item)
  if (!keyConditions || !missingInfo || !questions) return null
  if (!Array.isArray(raw.clauses) || !Array.isArray(raw.risks) || !Array.isArray(raw.glossary)) return null

  const haystack = squash(String(sourceText))

  const clauses = raw.clauses
    .filter((c) => c && typeof c === 'object')
    .map((c) => {
      const quote = clean(c.quote, CAPS.quote)
      return {
        title: clean(c.title, CAPS.title),
        category: clean(c.category, CAPS.category),
        // Una cita que no está literalmente en el texto se descarta (posible invención).
        quote: quote && haystack.includes(squash(quote)) ? quote : '',
        explanation: clean(c.explanation, CAPS.explanation),
        level: LEVELS.has(c.level) ? c.level : 'informativo',
      }
    })
    .filter((c) => c.title && c.explanation)
    .slice(0, MAX_ITEMS.clauses)

  const risks = raw.risks
    .filter((r) => r && typeof r === 'object')
    .map((r) => ({
      title: clean(r.title, CAPS.title),
      detail: clean(r.detail, CAPS.detail),
      level: LEVELS.has(r.level) ? r.level : 'informativo',
    }))
    .filter((r) => r.title && r.detail)
    .slice(0, MAX_ITEMS.risks)

  const glossary = raw.glossary
    .filter((g) => g && typeof g === 'object')
    .map((g) => ({ term: clean(g.term, CAPS.term), definition: clean(g.definition, CAPS.definition) }))
    .filter((g) => g.term && g.definition)
    .slice(0, MAX_ITEMS.glossary)

  return {
    summary,
    overallRisk: OVERALL.has(raw.overallRisk) ? raw.overallRisk : 'indeterminado',
    clauses,
    risks,
    keyConditions,
    missingInfo,
    questions,
    glossary,
  }
}
