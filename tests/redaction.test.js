import { test } from 'node:test'
import assert from 'node:assert/strict'
import { redactPersonalData, containsPersonalData } from '../src/utils/redaction.js'

test('oculta CURP ficticia', () => {
  const r = redactPersonalData('Mi CURP es GOMC800101HDFRRL09 para el trámite.')
  assert.equal(r.text, 'Mi CURP es [CURP] para el trámite.')
  assert.equal(r.found.curp, 1)
})

test('oculta RFC ficticio de persona física y moral', () => {
  const r = redactPersonalData('RFC GOMC800101AB1 y empresa ABC010203XY9.')
  assert.equal(r.text, 'RFC [RFC] y empresa [RFC].')
  assert.equal(r.found.rfc, 2)
})

test('oculta correo ficticio', () => {
  const r = redactPersonalData('Escríbeme a juan.perez+prueba@correo-ejemplo.com.mx por favor.')
  assert.equal(r.text, 'Escríbeme a [CORREO] por favor.')
})

test('oculta teléfonos ficticios en varios formatos', () => {
  for (const phone of ['5512345678', '55 1234 5678', '(55) 1234-5678', '+52 55 1234 5678', '722-123-4567']) {
    const r = redactPersonalData(`Tel: ${phone} fin`)
    assert.equal(r.text, 'Tel: [TELEFONO] fin', `formato ${phone}`)
  }
})

test('oculta números largos (tarjeta, CLABE)', () => {
  assert.equal(redactPersonalData('Tarjeta 4111 1111 1111 1111.').text, 'Tarjeta [NUMERO_LARGO].')
  assert.equal(redactPersonalData('CLABE 012345678901234567 fin').text, 'CLABE [NUMERO_LARGO] fin')
})

test('no altera texto financiero normal', () => {
  const input =
    'Préstamo de $1,000,000.00 a 12 meses con tasa anual de 36.5%, CAT 48.2% y pagos mensuales de $9,876.54 a partir del 15/03/2025. Comisión de $1,500.'
  const r = redactPersonalData(input)
  assert.equal(r.text, input)
  assert.equal(r.total, 0)
  assert.equal(containsPersonalData(input), false)
})

test('entradas vacías o inválidas', () => {
  assert.deepEqual(redactPersonalData(''), { text: '', found: {}, total: 0 })
  assert.equal(redactPersonalData(null).total, 0)
})

test('texto largo no bloquea', () => {
  const start = Date.now()
  redactPersonalData('1 '.repeat(20000))
  redactPersonalData('a.'.repeat(20000) + '@')
  redactPersonalData('A'.repeat(30000))
  assert.ok(Date.now() - start < 3000)
})
