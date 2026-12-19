import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runLocalAnalysis, canRunAnalysis, MIN_CHARS, MAX_CHARS } from '../src/utils/analysisGate.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(resolve(root, rel), 'utf8')
const VALID = 'El acreditado pagará intereses moratorios por cada día de atraso en sus pagos mensuales.'

test('consentimiento obligatorio antes de analizar (lógica)', () => {
  for (const consent of [false, undefined, null, 'true', 1]) {
    const r = runLocalAnalysis({ text: VALID, consent })
    assert.equal(r.ok, false)
    assert.equal(r.code, 'no_consent')
    assert.equal(r.result, undefined)
  }
  const ok = runLocalAnalysis({ text: VALID, consent: true })
  assert.equal(ok.ok, true)
  assert.ok(ok.result.alerts.length > 0)
})

test('validación: vacío, corto, largo y no texto', () => {
  assert.equal(canRunAnalysis({ text: '', consent: true }).code, 'empty')
  assert.equal(canRunAnalysis({ text: 'a'.repeat(MIN_CHARS - 1), consent: true }).code, 'too_short')
  assert.equal(canRunAnalysis({ text: 'a'.repeat(MAX_CHARS + 1), consent: true }).code, 'too_long')
  assert.equal(canRunAnalysis({ text: 42, consent: true }).code, 'invalid')
})

test('la pantalla usa la compuerta, casilla sin marcar y sin APIs de riesgo', () => {
  const page = read('src/pages/ContractTranslator.jsx')
  assert.match(page, /runLocalAnalysis\(\{ text, consent \}\)/)
  assert.match(page, /useState\(false\)/) // consentimiento inicia en false
  assert.doesNotMatch(page, /ComingSoon/)
  const consent = read('src/components/PrivacyConsent.jsx')
  assert.match(consent, /type="checkbox"/)
  assert.doesNotMatch(consent, /defaultChecked/)
})

test('privacidad técnica: sin red, sin almacenamiento, sin consola, sin HTML crudo', () => {
  const files = [
    'src/pages/ContractTranslator.jsx',
    'src/components/PrivacyConsent.jsx',
    'src/components/ClauseAlerts.jsx',
    'src/components/LocalExplanation.jsx',
    'src/utils/clauseRules.js',
    'src/utils/redaction.js',
    'src/utils/analysisGate.js',
  ]
  const banned = [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /localStorage/, /sessionStorage/, /indexedDB/, /console\./, /dangerouslySetInnerHTML/, /generativelanguage/i, /@google\/genai/i, /import\(/, /api[_-]?key/i, /https?:\/\//]
  for (const file of files) {
    const src = read(file)
    for (const re of banned) assert.doesNotMatch(src, re, `${file} contiene ${re}`)
  }
})

test('los imports relativos de los archivos nuevos existen', () => {
  const files = [
    'src/pages/ContractTranslator.jsx',
    'src/components/PrivacyConsent.jsx',
    'src/components/ClauseAlerts.jsx',
    'src/components/LocalExplanation.jsx',
    'src/utils/analysisGate.js',
  ]
  for (const file of files) {
    const dir = dirname(resolve(root, file))
    for (const m of read(file).matchAll(/from '(\.[^']+)'/g)) {
      assert.ok(existsSync(resolve(dir, m[1])), `${file}: import roto ${m[1]}`)
    }
  }
})

test('navegación: traductor registrado, listo y el resto sin cambios', () => {
  const tools = read('src/config/tools.js')
  const block = (id) => tools.slice(tools.indexOf(`id: '${id}'`)).split('},')[0]
  assert.match(block('translator'), /status: 'ready'/)
  assert.match(block('simulator'), /status: 'ready'/)
  assert.match(block('checklist'), /status: 'ready'/)
  const app = read('src/App.jsx')
  assert.match(app, /translator: ContractTranslator/)
  assert.match(app, /import ContractTranslator from '\.\/pages\/ContractTranslator\.jsx'/)
  const nav = read('src/components/Navigation.jsx')
  assert.match(nav, /TOOLS\.map/) // la navegación se genera desde tools.js
})

test('.gitignore protege .env y .vercel y conserva reglas previas', () => {
  const ignore = read('.gitignore')
  for (const rule of ['.env', '.env.*', '!.env.example', '.vercel', 'node_modules', 'dist']) {
    assert.ok(ignore.split(/\r?\n/).includes(rule), `falta ${rule}`)
  }
})
