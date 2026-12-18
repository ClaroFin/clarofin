import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyzeText } from '../src/utils/clauseRules.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ids = (r) => r.alerts.map((a) => a.id)
const find = (r, id) => r.alerts.find((a) => a.id === id)

/* ---------- 1) Vencimiento anticipado ---------- */
const CASO_1 = 'La institución podrá exigir el pago anticipado de la totalidad del crédito ante cualquier incumplimiento.'

test('1. el caso reportado es "Vencimiento anticipado" y NO "Cancelación o pago anticipado"', () => {
  const r = analyzeText(CASO_1)
  assert.ok(ids(r).includes('early_maturity'))
  assert.ok(!ids(r).includes('cancellation'))
  assert.equal(find(r, 'early_maturity').title, 'Vencimiento anticipado')
})

test('1. muestra el fragmento original, significado, condiciones y preguntas', () => {
  const a = find(analyzeText(CASO_1), 'early_maturity')
  assert.equal(a.fragments[0].text, CASO_1.replace(/\.$/, '.'))
  assert.match(a.why, /liquidación total de la deuda/)
  assert.match(a.meaning, /pagar todo el saldo/)
  assert.match(a.meaning, /no es lo mismo que tu derecho a pagar antes de tiempo/i)
  assert.ok(a.conditions.some((c) => /Cualquier incumplimiento/.test(c)))
  assert.ok(a.ask.length >= 3)
  assert.ok(a.ask.some((q) => /causas que permiten exigir el pago total/.test(q)))
})

test('1. el nivel depende del contexto y no se asume abusiva', () => {
  const amplio = find(analyzeText(CASO_1), 'early_maturity')
  assert.equal(amplio.level, 'high')
  assert.ok(amplio.levelReasons.length > 0)
  assert.match(amplio.meaning, /no si la cláusula es legal o abusiva/)

  const acotado = find(
    analyzeText('El acreedor podrá exigir el pago de la totalidad del adeudo si el acreditado deja de pagar dos mensualidades consecutivas, previo aviso por escrito.'),
    'early_maturity',
  )
  assert.equal(acotado.level, 'medium')
  assert.deepEqual(acotado.levelReasons, [])
  assert.ok(acotado.conditions.some((c) => /Falta o atraso en el pago|pagos incumplidos/.test(c)))
  assert.ok(acotado.conditions.some((c) => /aviso o plazo previo/.test(c)))

  const sinAviso = find(
    analyzeText('El banco podrá exigir la totalidad del saldo sin previo aviso en caso de falta de pago.'),
    'early_maturity',
  )
  assert.equal(sinAviso.level, 'high')
})

test('1. si el texto no precisa condiciones, lo dice', () => {
  const a = find(analyzeText('Se podrá declarar vencido anticipadamente el crédito conforme a este contrato y sus anexos aplicables.'), 'early_maturity')
  assert.deepEqual(a.conditions, [])
  assert.match(a.conditionsEmpty, /no precisa en qué casos/)
})

test('1. el derecho del cliente a liquidar antes NO es vencimiento anticipado', () => {
  for (const text of [
    'El cliente podrá liquidar anticipadamente el crédito en cualquier momento mediante pago anticipado de la totalidad.',
    'El acreditado podrá efectuar pagos anticipados parciales o totales sin que se le pueda exigir comisión alguna.',
    'El cliente puede solicitar la liquidación total del préstamo antes del plazo pactado mediante prepago.',
  ]) {
    const r = analyzeText(text)
    assert.ok(ids(r).includes('cancellation'), text)
    assert.ok(!ids(r).includes('early_maturity'), text)
  }
})

test('1. variantes de vencimiento anticipado por la institución', () => {
  for (const text of [
    'La acreditante podrá dar por vencido anticipadamente el plazo del crédito.',
    'El banco podrá reclamar el pago total e inmediato del saldo insoluto.',
    'En caso de incumplimiento se hará exigible de inmediato el saldo del crédito.',
    'La institución podrá exigir de inmediato el pago total de las cantidades adeudadas.',
  ]) {
    const r = analyzeText(text)
    assert.ok(ids(r).includes('early_maturity'), text)
    assert.ok(!ids(r).includes('cancellation'), text)
  }
})

/* ---------- 3) Fragmentos precisos ---------- */
test('3. ordinarios y moratorios en la misma oración: cada fragmento es el suyo', () => {
  const r = analyzeText('Los intereses ordinarios serán del 3% mensual y los intereses moratorios serán del 5% mensual sobre saldos vencidos.')
  const ord = find(r, 'ordinary_interest').fragments[0]
  const mor = find(r, 'moratory_interest').fragments[0]
  assert.match(ord.text, /ordinarios/)
  assert.doesNotMatch(ord.text, /moratorios|5%/)
  assert.deepEqual(ord.figures, ['3%'])
  assert.match(mor.text, /moratorios/)
  assert.doesNotMatch(mor.text, /ordinarios|3%/)
  assert.deepEqual(mor.figures, ['5%'])
})

test('3. orden inverso y referencia corta ("los ordinarios")', () => {
  const r = analyzeText('Los intereses moratorios serán del 5% mensual, mientras que los ordinarios serán del 3% anual.')
  const mor = find(r, 'moratory_interest').fragments[0]
  const ord = find(r, 'ordinary_interest').fragments[0]
  assert.doesNotMatch(mor.text, /ordinarios|3%/)
  assert.deepEqual(mor.figures, ['5%'])
  assert.doesNotMatch(ord.text, /moratorios|5%/)
  assert.deepEqual(ord.figures, ['3%'])
})

test('3. oraciones separadas siguen separadas y las cifras no se cruzan', () => {
  const r = analyzeText('Los intereses ordinarios serán del 24% anual. Los intereses moratorios serán del 48% anual.')
  assert.deepEqual(find(r, 'ordinary_interest').fragments[0].figures, ['24%'])
  assert.deepEqual(find(r, 'moratory_interest').fragments[0].figures, ['48%'])
})

test('3. otros temas en la misma oración tampoco se mezclan (comisión vs penalización)', () => {
  const r = analyzeText('Se cobrará una comisión por apertura del 3% y una pena convencional del 10% sobre el saldo.')
  const fee = find(r, 'opening_fee').fragments[0]
  const pen = find(r, 'penalty').fragments[0]
  assert.deepEqual(fee.figures, ['3%'])
  assert.deepEqual(pen.figures, ['10%'])
  assert.doesNotMatch(fee.text, /pena convencional/)
  assert.doesNotMatch(pen.text, /apertura/)
})

test('3. si el texto habla de ambos juntos, se muestra tal cual (no se parte una frase compartida)', () => {
  const r = analyzeText('Intereses ordinarios y moratorios del 4% mensual.')
  assert.equal(find(r, 'moratory_interest').fragments[0].text, 'Intereses ordinarios y moratorios del 4% mensual.')
})

test('3. los fragmentos son siempre subcadenas del texto original (sin inventar ni modificar)', () => {
  const input =
    'Los intereses ordinarios serán del 3% mensual y los intereses moratorios serán del 5% mensual sobre saldos vencidos. ' +
    'Se cobrará una comisión por apertura del 3% y una pena convencional del 10% sobre el saldo. ' +
    'La institución podrá exigir el pago anticipado de la totalidad del crédito ante cualquier incumplimiento.'
  const r = analyzeText(input)
  assert.ok(r.alerts.length >= 4)
  for (const alert of r.alerts) {
    for (const f of alert.fragments) {
      assert.ok(input.includes(f.text.replace(/…$/, '')), `no es subcadena: ${f.text}`)
      assert.ok(input.includes(f.matched), `coincidencia no original: ${f.matched}`)
      for (const fig of f.figures) assert.ok(f.text.includes(fig), `${fig} no está en su fragmento`)
    }
  }
})

test('rendimiento: los nuevos patrones no bloquean con texto largo', () => {
  const t = Date.now()
  analyzeText('exigir '.repeat(4000))
  analyzeText(('exigir ' + 'a '.repeat(60) + 'totalidad. ').repeat(100))
  analyzeText('intereses moratorios, '.repeat(1300))
  assert.ok(Date.now() - t < 3000)
})

/* ---------- 2) Encabezado de las alertas ---------- */
test('2. nivel y categoría están separados en el componente (espacio, separador y etiqueta accesible)', () => {
  const src = readFileSync(resolve(root, 'src/components/ClauseAlerts.jsx'), 'utf8')
  const head = src.slice(src.indexOf('alert.levelLabel') - 200, src.indexOf('alert.title'))
  assert.match(head, /gap-x-3/)
  assert.match(head, /<\/span>\{' '\}/) // nodo de espacio tras el badge
  assert.match(head, /rounded-full bg-slate-400/) // separador visual
  assert.match(head, /sr-only">Categoría: /)
  assert.match(head, /mt-2/) // el título queda aparte del encabezado
  // ningún nivel/categoría pegados sin elemento ni espacio entre ellos
  assert.doesNotMatch(src, /\{alert\.levelLabel\}\s*\{alert\.category\}/)
})
