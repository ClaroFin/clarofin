import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => readFileSync(resolve(root, rel), 'utf8')
const sha = (rel) => createHash('sha256').update(readFileSync(resolve(root, rel), 'utf8').replace(/\r\n/g, '\n')).digest('hex')
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}
const filesIn = (rel, exts) => walk(resolve(root, rel)).filter((f) => exts.some((e) => f.endsWith(e)))

const NEW_FRONTEND = [
  'src/utils/aiGate.js',
  'src/utils/aiClient.js',
  'src/components/ModeSelector.jsx',
  'src/components/AiConsent.jsx',
  'src/components/AiPreviewDialog.jsx',
  'src/components/AiExplanation.jsx',
  'src/pages/ContractTranslator.jsx',
]

test('archivos protegidos conservan exactamente su SHA-256 original', () => {
  const expected = {
    'src/pages/LoanSimulator.jsx': '918bcd8d8c41351652399fcec9eb440d6ed9453c8537c14d9176274913de90ce',
    'src/utils/loanCalculations.js': '443e6b0b06b8bd16769b66f434caae8cf0e64b3c8975d02628970424278ef365',
    'src/utils/currencyFormatter.js': '0514f4f76fa8fb59bb81cad352156b59ba53fdc8cca4edf2d7e00f67484053e4',
  }
  for (const [file, hash] of Object.entries(expected)) assert.equal(sha(file), hash, `${file} fue modificado`)
})

test('Antes de Firmar está habilitado y conserva su ruta', () => {
  const app = read('src/App.jsx')
  assert.match(app, /checklist: SigningChecklist/)
  assert.match(app, /import SigningChecklist from '\.\/pages\/SigningChecklist\.jsx'/)
  const tools = read('src/config/tools.js')
  assert.match(tools.slice(tools.indexOf("id: 'checklist'")).split('},')[0], /status: 'ready'/)
})

test('no se borró ningún archivo antiguo o duplicado', () => {
  for (const rel of [
    'components/Navigation.jsx',
    'components/CostBar.jsx',
    'components/AnimatedNumber.jsx',
    'components/RiskAlert.jsx',
    'pages/LoanSimulator.jsx',
    'src copy/App.jsx',
    'src copy/pages/ContractTranslator.jsx',
    'index copy.html',
    'index copy 2.html',
    'App.jsx',
    'index.css',
  ]) {
    assert.ok(existsSync(resolve(root, rel)), `falta ${rel}`)
  }
})

test('la clave de Gemini no aparece en el frontend ni en variables VITE_', () => {
  const frontend = [...filesIn('src', ['.js', '.jsx', '.css']), resolve(root, 'index.html'), resolve(root, 'vite.config.js')]
  for (const file of frontend) {
    const src = readFileSync(file, 'utf8')
    const rel = relative(root, file)
    assert.doesNotMatch(src, /GEMINI_API_KEY/, `${rel} menciona GEMINI_API_KEY`)
    assert.doesNotMatch(src, /VITE_[A-Z_]*(GEMINI|API|KEY|SECRET)/i, `${rel} usa variable VITE_ sensible`)
    assert.doesNotMatch(src, /import\.meta\.env/, `${rel} usa import.meta.env`)
    assert.doesNotMatch(src, /generativelanguage\.googleapis/i, `${rel} llama directamente a Google`)
    assert.doesNotMatch(src, /@google\/genai|@google\/generative-ai/i, `${rel} importa el SDK de Google`)
    assert.doesNotMatch(src, /AIza[0-9A-Za-z_-]{20,}/, `${rel} contiene algo que parece una clave de Google`)
  }
})

test('la clave solo se lee en el backend, desde process.env/env inyectado', () => {
  const users = [...filesIn('api', ['.js']), ...filesIn('src', ['.js', '.jsx'])]
    .filter((f) => readFileSync(f, 'utf8').includes('GEMINI_API_KEY'))
    .map((f) => relative(root, f))
  assert.deepEqual(users, [join('api', '_lib', 'handler.js')])
  assert.match(read('api/_lib/handler.js'), /env = process\.env/)
})

test('el repositorio no contiene claves ni archivos .env con valores', () => {
  const example = read('.env.example')
  assert.match(example, /^GEMINI_API_KEY=\s*$/m)
  assert.ok(!existsSync(resolve(root, '.env')))
  for (const file of [...filesIn('api', ['.js']), ...filesIn('src', ['.js', '.jsx']), ...filesIn('tests', ['.js'])]) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /AIza[0-9A-Za-z_-]{30,}/, `${relative(root, file)} contiene una posible clave`)
  }
  assert.ok(read('.gitignore').split(/\r?\n/).includes('.env'))
})

test('el build público (dist) no contiene la clave, su nombre ni la URL de Google (si existe dist)', () => {
  const dist = resolve(root, 'dist')
  if (!existsSync(dist)) return
  for (const file of walk(dist)) {
    const src = readFileSync(file, 'utf8')
    assert.doesNotMatch(src, /GEMINI_API_KEY/, `${relative(root, file)}`)
    assert.doesNotMatch(src, /generativelanguage\.googleapis/i, `${relative(root, file)}`)
    assert.doesNotMatch(src, /x-goog-api-key/i, `${relative(root, file)}`)
  }
})

test('el frontend solo hace red hacia /api/explain, y solo desde aiClient.js', () => {
  const withNetwork = filesIn('src', ['.js', '.jsx'])
    .filter((f) => /\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|EventSource/.test(readFileSync(f, 'utf8')))
    .map((f) => relative(root, f).replaceAll('\\', '/'))
  assert.deepEqual(withNetwork, ['src/utils/aiClient.js'])
  assert.match(read('src/utils/aiClient.js'), /AI_ENDPOINT = '\/api\/explain'/)
  // Único enlace externo permitido en los archivos nuevos: términos de Google (navegación, no datos).
  for (const file of NEW_FRONTEND) {
    for (const m of read(file).matchAll(/https?:\/\/[^\s'"`)]+/g)) {
      assert.equal(m[0], 'https://ai.google.dev/gemini-api/terms', `${file}: URL inesperada ${m[0]}`)
    }
  }
})

test('no se guardan contratos: sin storage, cookies ni bases de datos (frontend y backend)', () => {
  const files = [...NEW_FRONTEND, ...filesIn('api', ['.js']).map((f) => relative(root, f))]
  const banned = [/localStorage/, /sessionStorage/, /document\.cookie/, /indexedDB/, /Set-Cookie/i, /caches\./, /writeFile/, /appendFile/, /createWriteStream/]
  for (const file of files) {
    const src = read(file)
    for (const re of banned) assert.doesNotMatch(src, re, `${file} contiene ${re}`)
  }
})

test('sin console en el frontend nuevo; en el backend solo mensajes estáticos', () => {
  for (const file of NEW_FRONTEND) assert.doesNotMatch(read(file), /console\./, `${file} usa console`)
  for (const file of filesIn('api', ['.js'])) {
    const src = readFileSync(file, 'utf8')
    for (const m of src.matchAll(/console\.(\w+)\s*\(([^)]*)\)/g)) {
      assert.equal(m[1], 'error', `${relative(root, file)}: solo console.error`)
      const arg = m[2].trim()
      // Solo literales de texto, o plantilla con la categoría de error (error.kind), nunca texto del usuario.
      assert.match(arg, /^('[^'$]*'|`[^`]*\$\{error instanceof GeminiError \? error\.kind : 'desconocido'\}`)$/, `${relative(root, file)}: argumento no permitido en console: ${arg}`)
    }
  }
})

test('sin HTML crudo ni evaluación dinámica en los archivos nuevos', () => {
  const files = [...NEW_FRONTEND, ...filesIn('api', ['.js']).map((f) => relative(root, f))]
  for (const file of files) {
    const src = read(file)
    assert.doesNotMatch(src, /dangerouslySetInnerHTML|innerHTML|\beval\s*\(|new Function\s*\(|document\.write/, file)
  }
})

test('el frontend deja ver el consentimiento independiente y la vista previa antes del envío', () => {
  const page = read('src/pages/ContractTranslator.jsx')
  // El envío solo ocurre desde el callback de confirmación de la vista previa.
  assert.equal(page.match(/requestAiExplanation\(/g).length, 1)
  assert.match(page, /onConfirm=\{handleAiConfirm\}/)
  assert.match(page, /onCancel=\{\(\) => setPreviewKey\(0\)\}/)
  assert.match(page, /confirmed: true/)
  // Estados de consentimiento separados, ambos inician en false.
  assert.match(page, /useState\(false\)/)
  assert.match(page, /const \[aiConsent, setAiConsent\] = useState\(false\)/)
  assert.match(page, /const \[consent, setConsent\] = useState\(false\)/)
  // Fallback al análisis local conservando el texto.
  assert.match(page, /handleBackToLocal/)
  const back = page.slice(page.indexOf('const handleBackToLocal'), page.indexOf('const handleAnalyze'))
  assert.doesNotMatch(back, /setText\(/)

  const dialog = read('src/components/AiPreviewDialog.jsx')
  assert.match(dialog, /useState\(false\)/) // la confirmación inicia sin marcar
  assert.match(dialog, /readOnly/)
  assert.match(dialog, /Cancelar, no enviar/)
  assert.match(dialog, /showModal\(\)/)
  const cancel = dialog.slice(dialog.indexOf('const handleCancel'), dialog.indexOf('const handleConfirm'))
  assert.doesNotMatch(cancel, /onConfirm/)
  assert.match(dialog, /if \(!gate\.ok\) return/)

  const consent = read('src/components/AiConsent.jsx')
  assert.match(consent, /type="checkbox"/)
  assert.doesNotMatch(consent, /defaultChecked/)
  assert.match(consent, /Google/)
  assert.match(consent, /revisores humanos/)
  assert.match(consent, /no garantiza anonimizar/)
})

test('dependencias de ClaroFin y lectura local de documentos limitadas a la lista aprobada', () => {
  const pkg = JSON.parse(read('package.json'))
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), [
    '@tailwindcss/vite', '@tesseract.js-data/spa', 'lucide-react', 'pdfjs-dist',
    'react', 'react-dom', 'tailwindcss', 'tesseract.js', 'tesseract.js-core',
  ])
  assert.deepEqual(Object.keys(pkg.devDependencies).sort(), ['@types/react', '@types/react-dom', '@vitejs/plugin-react', 'oxlint', 'vite'])
  assert.ok(!existsSync(resolve(root, 'vercel.json')), 'no se agregan configuraciones innecesarias de Vercel')
})

test('el endpoint está en api/explain.js y usa ESM compatible con Vercel', () => {
  assert.ok(existsSync(resolve(root, 'api/explain.js')))
  assert.match(read('api/explain.js'), /export default createHandler\(\)/)
  assert.equal(JSON.parse(read('package.json')).type, 'module')
})
