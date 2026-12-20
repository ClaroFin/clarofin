import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MAX_CHARS } from '../src/utils/analysisGate.js'
import { checkImage, checkPages, checkSize, fileKind, joinPage, MAX_BYTES, MAX_PAGES, pdfText, DocumentError } from '../src/utils/documentRules.js'
import { readDocument } from '../src/utils/readDocument.js'

test('identifica PDF y tres formatos de imagen por su firma', () => {
  assert.equal(fileKind(Buffer.from('%PDF-1.6')), 'pdf')
  assert.equal(fileKind(Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10)), 'png')
  assert.equal(fileKind(Uint8Array.of(255, 216, 255, 225)), 'jpeg')
  assert.equal(fileKind(Buffer.from('RIFF1234WEBP')), 'webp')
})

test('rechaza contenido incompatible aunque se llame documento.pdf', async () => {
  const file = new File(['<html>hola</html>'], 'documento.pdf', { type: 'application/pdf' })
  await assert.rejects(readDocument(file, { signal: new AbortController().signal, report() {} }), DocumentError)
})

test('verifica el tamaño antes de abrir el archivo', async () => {
  assert.doesNotThrow(() => checkSize(MAX_BYTES))
  for (const size of [0, NaN, -1, MAX_BYTES + 1]) {
    await assert.rejects(readDocument({ size }, {}), DocumentError)
  }
})

test('los PDF largos se rechazan completos en vez de cortar páginas', () => {
  assert.doesNotThrow(() => checkPages(MAX_PAGES))
  for (const n of [0, -1, 1.1, MAX_PAGES + 1]) assert.throws(() => checkPages(n), DocumentError)
})

test('limita las dimensiones de las imágenes', () => {
  assert.doesNotThrow(() => checkImage(4032, 3024))
  for (const dims of [[0, 500], [6000, 6000], [15000, 10], [NaN, 400]]) {
    assert.throws(() => checkImage(...dims), DocumentError)
  }
})

test('conserva importes, decimales y tasas divididas entre fragmentos', () => {
  const item = (str, x, y, width, hasEOL = false) => ({ str, transform: [10, 0, 0, 10, x, y], width, height: 10, hasEOL })
  assert.equal(pdfText([
    { type: 'beginMarkedContent' }, item('Monto', 0, 30, 25), item('$20,', 30, 30, 20),
    item('000.50', 50, 30, 30, true), item('45', 0, 20, 10), item('%', 10, 20, 5), item('anual', 18, 20, 25),
    item('10% mensual', 0, 10, 60),
  ]), 'Monto $20,000.50\n45% anual\n10% mensual')
})

test('separa páginas sin inventar contenido para las vacías', () => {
  assert.equal(joinPage(joinPage('Primera', '   '), '  Segunda '), 'Primera\n\nSegunda')
})

test('rechaza exceso de caracteres sin truncar el contrato', () => {
  assert.equal(joinPage('', 'a'.repeat(MAX_CHARS)).length, MAX_CHARS)
  assert.throws(() => joinPage('a'.repeat(MAX_CHARS), 'b'), DocumentError)
})

test('cancelar antes de abrir el PDF evita la lectura y el análisis', async () => {
  const signal = AbortSignal.abort()
  const file = new File(['%PDF-1.6'], 'contrato.pdf')
  await assert.rejects(readDocument(file, { signal, report: assert.fail }), { name: 'AbortError' })
})

test('los lectores de archivos no hacen envíos ni almacenan contratos', () => {
  for (const name of ['components/DocumentImport.jsx', 'utils/readDocument.js', 'utils/ocrEngine.js', 'utils/pdfEngine.js', 'utils/documentRules.js']) {
    const content = readFileSync(new URL('../src/' + name, import.meta.url), 'utf8')
    assert.doesNotMatch(content, /https?:|\bfetch\b|XMLHttpRequest|sendBeacon|console\.|localStorage|sessionStorage|indexedDB|requestAiExplanation|\/api\//)
  }
  const ocr = readFileSync(new URL('../src/utils/ocrEngine.js', import.meta.url), 'utf8')
  assert.match(ocr, /window\.location\.origin/)
  assert.match(ocr, /cacheMethod: 'none'/)
})

test('la protección es obligatoria y la confirmación empieza desmarcada', () => {
  const dialog = readFileSync(new URL('../src/components/AiPreviewDialog.jsx', import.meta.url), 'utf8')
  assert.doesNotMatch(dialog, /setRedact|checked=\{redact\}/)
  assert.match(dialog, /const \[confirmed, setConfirmed\] = useState\(false\)/)
  assert.match(dialog, /disabled=\{!gate.ok\}/)
  assert.equal(dialog.match(/type="checkbox"/g).length, 1)
})
