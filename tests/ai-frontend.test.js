import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkAiReadiness, canSendToAi, prepareAiPayload, describeRedaction } from '../src/utils/aiGate.js'
import { requestAiExplanation, AI_ENDPOINT, isAiResultShape } from '../src/utils/aiClient.js'
import { runLocalAnalysis, MIN_CHARS, MAX_CHARS } from '../src/utils/analysisGate.js'
import * as backendLimits from '../api/_lib/limits.js'

const VALID = 'El acreditado pagará intereses moratorios por cada día de atraso en sus pagos mensuales.'
const RESULT = {
  summary: 'Resumen',
  overallRisk: 'medio',
  clauses: [],
  risks: [],
  keyConditions: [],
  missingInfo: [],
  questions: [],
  glossary: [],
}

/** fetch simulado que registra las llamadas. */
function spyFetch(responder) {
  const calls = []
  const fn = async (url, init) => {
    calls.push({ url, init })
    return responder(url, init)
  }
  fn.calls = calls
  return fn
}
const jsonResponse = (status, body) => new Response(JSON.stringify(body), { status })

/** Durante fn, cualquier uso del fetch global falla la prueba. */
async function withPoisonedGlobalFetch(fn) {
  const original = globalThis.fetch
  let used = 0
  globalThis.fetch = () => {
    used += 1
    throw new Error('fetch global no debe usarse')
  }
  try {
    await fn()
  } finally {
    globalThis.fetch = original
  }
  return used
}

test('los límites del backend coinciden con los del análisis local', () => {
  assert.equal(backendLimits.MIN_CHARS, MIN_CHARS)
  assert.equal(backendLimits.MAX_CHARS, MAX_CHARS)
})

test('consentimiento de IA independiente: exige true estricto y no depende del consentimiento local', () => {
  for (const aiConsent of [false, undefined, null, 'true', 1, 'on']) {
    const r = checkAiReadiness({ text: VALID, aiConsent })
    assert.equal(r.ok, false)
    assert.equal(r.code, 'no_ai_consent')
  }
  assert.equal(checkAiReadiness({ text: VALID, aiConsent: true }).ok, true)
  // Aceptar el aviso local (consent: true) NO autoriza el envío a Google.
  assert.equal(checkAiReadiness({ text: VALID, consent: true }).code, 'no_ai_consent')
  assert.equal(canSendToAi({ text: VALID, consent: true, confirmed: true }).code, 'no_ai_consent')
})

test('el consentimiento de IA no habilita el análisis local ni al revés', () => {
  assert.equal(runLocalAnalysis({ text: VALID, aiConsent: true }).code, 'no_consent')
  assert.equal(runLocalAnalysis({ text: VALID, consent: true }).ok, true)
})

test('validación de texto previa al envío: vacío, corto, largo y no texto', () => {
  assert.equal(checkAiReadiness({ text: '', aiConsent: true }).code, 'empty')
  assert.equal(checkAiReadiness({ text: 'a'.repeat(MIN_CHARS - 1), aiConsent: true }).code, 'too_short')
  assert.equal(checkAiReadiness({ text: 'a'.repeat(MAX_CHARS + 1), aiConsent: true }).code, 'too_long')
  assert.equal(checkAiReadiness({ text: 42, aiConsent: true }).code, 'invalid')
})

test('cada envío exige confirmación explícita (true estricto)', () => {
  for (const confirmed of [false, undefined, null, 'true', 1]) {
    const r = canSendToAi({ text: VALID, aiConsent: true, confirmed })
    assert.equal(r.ok, false)
    assert.equal(r.code, 'not_confirmed')
  }
  assert.equal(canSendToAi({ text: VALID, aiConsent: true, confirmed: true }).ok, true)
})

test('NO se envía nada sin consentimiento o sin confirmación (fetch jamás se llama)', async () => {
  const fetchImpl = spyFetch(() => jsonResponse(200, { ok: true, result: RESULT }))
  const used = await withPoisonedGlobalFetch(async () => {
    const cases = [
      { text: VALID, aiConsent: false, confirmed: true },
      { text: VALID, aiConsent: undefined, confirmed: true },
      { text: VALID, aiConsent: true, confirmed: false },
      { text: VALID, aiConsent: true },
      { text: '', aiConsent: true, confirmed: true },
      { text: 'a'.repeat(MAX_CHARS + 1), aiConsent: true, confirmed: true },
    ]
    for (const c of cases) {
      const r = await requestAiExplanation({ ...c, fetchImpl })
      assert.equal(r.ok, false)
    }
  })
  assert.equal(fetchImpl.calls.length, 0)
  assert.equal(used, 0)
})

test('cancelación antes del envío: sin confirmar no hay petición; tras cancelar, el texto sigue siendo el mismo', async () => {
  const fetchImpl = spyFetch(() => jsonResponse(200, { ok: true, result: RESULT }))
  const text = VALID
  // El usuario abre la vista previa y cancela: la UI nunca llama a requestAiExplanation con confirmed: true.
  const outcome = await requestAiExplanation({ text, aiConsent: true, confirmed: false, fetchImpl })
  assert.equal(outcome.code, 'not_confirmed')
  assert.equal(fetchImpl.calls.length, 0)
  assert.equal(text, VALID)
})

test('envío válido: solo al backend propio, con las dos claves exactas y sin credenciales', async () => {
  const fetchImpl = spyFetch(() => jsonResponse(200, { ok: true, model: 'gemini-3.5-flash-lite', result: RESULT }))
  const r = await requestAiExplanation({ text: VALID, aiConsent: true, confirmed: true, fetchImpl })
  assert.equal(r.ok, true)
  assert.equal(r.model, 'gemini-3.5-flash-lite')
  assert.deepEqual(r.result, RESULT)
  assert.equal(fetchImpl.calls.length, 1)
  const { url, init } = fetchImpl.calls[0]
  assert.equal(url, AI_ENDPOINT)
  assert.equal(AI_ENDPOINT, '/api/explain')
  assert.equal(init.method, 'POST')
  assert.deepEqual(JSON.parse(init.body), { text: VALID, aiConsent: true })
  assert.ok(!Object.keys(init.headers).some((h) => /authorization|key/i.test(h)))
})

test('errores del backend → mensajes comprensibles en español y código estable', async () => {
  const cases = [
    [429, 'ai_quota'],
    [429, 'rate_limited'],
    [503, 'ai_unavailable'],
    [503, 'ai_timeout'],
    [502, 'ai_bad_response'],
    [422, 'ai_blocked'],
    [500, 'server_error'],
    [413, 'text_too_long'],
  ]
  for (const [status, code] of cases) {
    const fetchImpl = spyFetch(() => jsonResponse(status, { ok: false, code, message: 'x' }))
    const r = await requestAiExplanation({ text: VALID, aiConsent: true, confirmed: true, fetchImpl })
    assert.equal(r.ok, false)
    assert.equal(r.code, code)
    assert.ok(r.message.length > 10 && /[áéíóúñ.]/.test(r.message))
  }
})

test('respuesta malformada, vacía o que no es JSON → error genérico, sin lanzar', async () => {
  const bad = [
    () => new Response('<html>502</html>', { status: 502 }),
    () => jsonResponse(200, { ok: true, result: { summary: 'sin listas' } }),
    () => jsonResponse(200, { ok: true }),
    () => jsonResponse(200, null),
    () => jsonResponse(200, { ok: false }),
  ]
  for (const make of bad) {
    const fetchImpl = spyFetch(make)
    const r = await requestAiExplanation({ text: VALID, aiConsent: true, confirmed: true, fetchImpl })
    assert.equal(r.ok, false)
    assert.ok(r.message)
  }
  assert.equal(isAiResultShape(null), false)
  assert.equal(isAiResultShape(RESULT), true)
})

test('red caída → network; cancelación del usuario → aborted (sin mensaje de error)', async () => {
  const down = spyFetch(() => {
    throw new TypeError('Failed to fetch')
  })
  const r1 = await requestAiExplanation({ text: VALID, aiConsent: true, confirmed: true, fetchImpl: down })
  assert.equal(r1.code, 'network')
  assert.ok(r1.message)

  const aborting = spyFetch(() => {
    throw new DOMException('abortado', 'AbortError')
  })
  const r2 = await requestAiExplanation({ text: VALID, aiConsent: true, confirmed: true, fetchImpl: aborting })
  assert.equal(r2.code, 'aborted')
  assert.equal(r2.message, '')
})

test('análisis local sin Gemini y fallback: funciona con Gemini caído y sin tocar la red', async () => {
  const down = spyFetch(() => jsonResponse(503, { ok: false, code: 'ai_unavailable' }))
  const used = await withPoisonedGlobalFetch(async () => {
    const ai = await requestAiExplanation({ text: VALID, aiConsent: true, confirmed: true, fetchImpl: down })
    assert.equal(ai.ok, false)
    // El mismo texto sigue disponible y el análisis local responde, sin red.
    const local = runLocalAnalysis({ text: VALID, consent: true })
    assert.equal(local.ok, true)
    assert.ok(local.result.alerts.length > 0)
  })
  assert.equal(used, 0)
})

test('redacción reutilizada: oculta datos evidentes por defecto aunque se intente desactivar; describe lo ocultado', () => {
  const raw = `${VALID} CURP GAPA800101HDFRRN09, correo ana@example.com, tel 55 1234 5678.`
  const on = prepareAiPayload(raw)
  assert.ok(!on.text.includes('GAPA800101HDFRRN09') && !on.text.includes('ana@example.com'))
  assert.ok(on.total >= 3)
  assert.match(describeRedaction(on.found), /CURP/)
  const off = prepareAiPayload(raw, { redact: false })
  assert.deepEqual(off, on)
  assert.equal(prepareAiPayload(undefined).text, '')
})

test('nombres, domicilios e identificadores con etiqueta se ocultan sin alterar cifras financieras', () => {
  const financial = 'El préstamo de $20,000 se paga a 12 meses con tasa anual del 45% y comisión del 6%.'
  for (const value of ['Nombre: Juan Pérez','Domicilio: Calle Luna 123, Toluca','Contrato: AB-2345','INE 12345678','Cuenta 1234 5678']) {
    const prepared = prepareAiPayload(value + '\n' + financial, {redact:false})
    assert.ok(prepared.text.startsWith('['),value)
    assert.ok(prepared.text.endsWith(financial))
    assert.ok(canSendToAi({text:prepared.text,aiConsent:true,confirmed:true}).ok)
  }
  assert.equal(prepareAiPayload(financial).text,financial)
  assert.ok(!prepareAiPayload('El acreditado Juan Pérez, con correo ana@example.com').text.includes('Juan'))
})
test('indicios residuales o datos sin filtrar impiden toda petición',async () => {
  let calls = 0
  for (const value of ['Calle Luna 43','ana arroba ejemplo punto com','ana@example.com','ana＠ejemplo.com','55.1234.5678','GAPA800101HDFRRN09','Confidencial']) {
    const result = await requestAiExplanation({text: VALID+' '+value,aiConsent:true,confirmed:true,fetchImpl:async()=>{calls++}})
    assert.equal(result.code,'privacy_blocked',value)
  }
  assert.equal(calls,0)
})
