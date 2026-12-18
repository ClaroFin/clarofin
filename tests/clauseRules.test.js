import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyzeText } from '../src/utils/clauseRules.js'

const ids = (result) => result.alerts.map((a) => a.id)
const find = (result, id) => result.alerts.find((a) => a.id === id)

test('detecta intereses ordinarios', () => {
  const r = analyzeText('El acreditado pagará intereses ordinarios a una tasa anual del 36% sobre saldos insolutos.')
  assert.ok(ids(r).includes('ordinary_interest'))
  assert.match(find(r, 'ordinary_interest').fragments[0].text, /36%/)
})

test('detecta intereses moratorios', () => {
  const r = analyzeText('En caso de atraso se causarán intereses moratorios a razón de una tasa mensual del 5%.')
  assert.ok(ids(r).includes('moratory_interest'))
})

test('moratorios escalan a alto cuando hay intereses sobre intereses', () => {
  const r = analyzeText('Los intereses moratorios se calcularán por cada día de atraso y se capitalizarán mensualmente.')
  assert.equal(find(r, 'moratory_interest').level, 'high')
})

test('detecta comisión por apertura y administrativa', () => {
  const r = analyzeText('Se cobrará una comisión por apertura del 3% y una comisión por administración mensual de $150.')
  assert.ok(ids(r).includes('opening_fee'))
  assert.ok(ids(r).includes('admin_fee'))
})

test('comisión genérica solo se marca con contexto de cobro', () => {
  const sin = analyzeText('Las partes conocen la comisión mencionada en el folleto de la sucursal central.')
  assert.ok(!ids(sin).includes('generic_fee'))
  const con = analyzeText('Se aplicará una comisión de $200 pesos al cliente cuando solicite un duplicado.')
  assert.ok(ids(con).includes('generic_fee'))
})

test('detecta penalizaciones', () => {
  const r = analyzeText('Si el cliente liquida antes de tiempo, deberá pagar una pena convencional equivalente a dos mensualidades.')
  assert.ok(ids(r).includes('penalty'))
})

test('detecta vencimiento anticipado y escala sin aviso', () => {
  const r = analyzeText('El acreedor podrá dar por vencido anticipadamente el plazo sin previo aviso ante cualquier incumplimiento.')
  assert.equal(find(r, 'early_maturity').level, 'high')
})

test('detecta avales y garantías', () => {
  const r = analyzeText('El obligado solidario responderá por la deuda y se constituye hipoteca sobre el inmueble del acreditado.')
  assert.ok(ids(r).includes('third_party'))
  assert.ok(ids(r).includes('guarantee'))
})

test('detecta seguro obligatorio', () => {
  const r = analyzeText('El cliente deberá contratar un seguro obligatorio de vida cuya prima se cargará a su cuenta mensualmente.')
  assert.ok(ids(r).includes('mandatory_insurance'))
  assert.notEqual(find(r, 'mandatory_insurance').level, 'info')
})

test('detecta renovación automática', () => {
  const r = analyzeText('Al término del plazo el contrato se renovará automáticamente por periodos iguales, salvo aviso en contrario.')
  assert.ok(ids(r).includes('auto_renewal'))
})

test('detecta CAT', () => {
  const r = analyzeText('El Costo Anual Total (CAT) informativo es de 48.5% sin IVA para fines de comparación.')
  assert.ok(ids(r).includes('cat'))
})

test('detecta modificación unilateral, domiciliación, pago mínimo, cancelación e incumplimiento', () => {
  const r = analyzeText(
    'El banco se reserva el derecho de modificar las comisiones sin previo aviso. ' +
      'El cliente autoriza la domiciliación de sus pagos. ' +
      'El pago mínimo solo cubre intereses. ' +
      'La cancelación anticipada genera una comisión. ' +
      'En caso de incumplimiento se podrá rescindir el contrato y proceder al embargo.',
  )
  for (const id of ['unilateral_change', 'direct_debit', 'minimum_payment', 'cancellation', 'default_clause']) {
    assert.ok(ids(r).includes(id), `falta ${id}`)
  }
  assert.equal(find(r, 'unilateral_change').level, 'high')
  assert.equal(find(r, 'default_clause').level, 'high')
})

test('texto sin señales relevantes', () => {
  const r = analyzeText('Este documento describe el horario de atención de la sucursal y los datos de contacto para consultas generales del público.')
  assert.equal(r.status, 'ok')
  assert.equal(r.noSignals, true)
  assert.equal(r.alerts.length, 0)
  assert.match(r.summary.headline, /No se detectaron señales/)
})

test('texto vacío o no válido', () => {
  assert.equal(analyzeText('').status, 'empty')
  assert.equal(analyzeText('   \n ').status, 'empty')
  assert.equal(analyzeText(null).status, 'empty')
  assert.equal(analyzeText(undefined).alerts.length, 0)
})

test('soporta mayúsculas, minúsculas y acentos', () => {
  const a = analyzeText('INTERESES MORATORIOS: SE COBRARÁ UNA PENA CONVENCIONAL Y COMISIÓN POR APERTURA.')
  const b = analyzeText('intereses moratorios: se cobrara una pena convencional y comision por apertura.')
  assert.deepEqual(ids(a).sort(), ids(b).sort())
  assert.ok(ids(a).includes('moratory_interest') && ids(a).includes('penalty') && ids(a).includes('opening_fee'))
})

test('evita alertas duplicadas: una por regla aunque se repita', () => {
  const r = analyzeText(
    'Se cobrarán intereses moratorios. Los intereses moratorios se calculan diario. Además, los intereses moratorios no se capitalizan en ningún caso.',
  )
  assert.equal(ids(r).filter((id) => id === 'moratory_interest').length, 1)
  assert.ok(find(r, 'moratory_interest').fragments.length <= 3)
  assert.equal(new Set(ids(r)).size, ids(r).length)
})

test('evita duplicados equivalentes: moratorio no genera además interés ordinario genérico ni pago tardío', () => {
  const r = analyzeText('Por pago tardío se generarán intereses moratorios a la tasa anual del 40%.')
  assert.ok(ids(r).includes('moratory_interest'))
  assert.ok(!ids(r).includes('late_fee'))
  assert.ok(!ids(r).includes('ordinary_interest'))
})

test('una coincidencia aislada no genera alerta alta', () => {
  const r = analyzeText('La palabra seguro aparece en este texto sobre la seguridad de las instalaciones del edificio.')
  assert.ok(!r.alerts.some((a) => a.level === 'high'))
  assert.ok(!ids(r).includes('mandatory_insurance'))
})

test('no inventa cifras: los fragmentos provienen del texto original', () => {
  const input = 'La comisión por apertura es del 2.5% sobre el monto dispuesto y se cobra una sola vez al inicio.'
  const r = analyzeText(input)
  for (const alert of r.alerts) {
    for (const f of alert.fragments) {
      assert.ok(input.includes(f.text.replace(/…$/, '')))
      for (const fig of f.figures) assert.ok(input.includes(fig))
    }
  }
})

test('texto largo se procesa rápido (sin bloqueo por regex)', () => {
  const chunk = 'intereses '.repeat(10) + 'a'.repeat(300) + ' '
  const big = chunk.repeat(Math.floor(30000 / chunk.length))
  const start = Date.now()
  analyzeText(big)
  analyzeText('a'.repeat(30000))
  analyzeText(' .'.repeat(15000))
  assert.ok(Date.now() - start < 3000)
})
