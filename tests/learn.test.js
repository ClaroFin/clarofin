import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { allocateExtra, annualExample, cycles, debts, lessonFromHash, lessons, nextPending } from '../src/learn/lessons.js'

test('Aprende · con un pago anual sin comisión el CAT coincide con la tasa', () => {
  assert.deepEqual(annualExample(false), { amount: 10000, fee: 0, received: 10000, payment: 11500, cat: 15 })
})

test('Aprende · la comisión reduce la entrega inicial y no se vuelve a cobrar', () => {
  const example = annualExample(true)
  assert.equal(example.received, 9600)
  assert.equal(example.amount - example.received, 400)
  assert.equal(example.payment, annualExample(false).payment)
  assert.equal(example.cat, 19.79)
  assert.ok(Math.abs(example.received * (1 + example.cat / 100) - example.payment) < 0.5)
})

test('Aprende · el cargo registrado tras el corte corresponde al periodo siguiente', () => {
  assert.deepEqual(cycles.map(c => [c.purchase, c.cut, c.due, c.after]), [
    ['12 de junio', '15 de junio', '5 de julio', false],
    ['18 de junio', '15 de julio', '5 de agosto', true],
  ])
})

test('Aprende · sin abono los saldos no cambian', () => {
  for (const method of ['rate', 'balance']) {
    const { accounts, interest } = allocateExtra(method, 0)
    assert.deepEqual(accounts.map(a => a.remaining), [3200, 800])
    assert.equal(interest, 144)
  }
})

test('Aprende · avalancha reduce el saldo con mayor tasa', () => {
  const { accounts, interest, priority } = allocateExtra('rate', 800)
  assert.equal(priority, 0)
  assert.deepEqual(accounts.map(a => a.remaining), [2400, 800])
  assert.equal(interest, 112)
})

test('Aprende · bola de nieve liquida primero el saldo menor', () => {
  const { accounts, interest, priority } = allocateExtra('balance', 800)
  assert.equal(priority, 1)
  assert.deepEqual(accounts.map(a => a.remaining), [3200, 0])
  assert.equal(interest, 128)
})

test('Aprende · cada posición del control abona exactamente una vez y conserva los datos base', () => {
  const initial = structuredClone(debts)
  for (let extra = 0; extra <= 800; extra += 100) {
    for (const method of ['rate', 'balance']) {
      const { accounts, interest } = allocateExtra(method, extra)
      assert.ok(accounts.every(a => a.remaining >= 0))
      assert.equal(accounts[0].remaining + accounts[1].remaining, 4000 - extra)
      assert.equal(interest, 144 - extra * (method === 'rate' ? 0.04 : 0.02))
    }
  }
  assert.deepEqual(debts, initial)
})

test('Aprende · rechaza estrategia desconocida e importes inválidos', () => {
  assert.throws(() => allocateExtra('otro', 400), RangeError)
  for (const extra of [NaN, Infinity, '400', -1, 1.2, 801, null]) {
    assert.throws(() => allocateExtra('balance', extra), RangeError)
  }
})

test('Aprende · identifica los enlaces directos y respeta los demás anclajes', () => {
  assert.deepEqual(['cat', 'tarjeta', 'deudas'].map(id => lessonFromHash('#aprende/' + id)), [0, 1, 2])
  for (const hash of ['', '#contenido', '#aprende/', '#aprende/cat-extra']) assert.equal(lessonFromHash(hash), -1)
})

test('Aprende · el siguiente tema salta los completados y vuelve al primero pendiente', () => {
  assert.equal(nextPending([2, 0, 0], 0), 1)
  assert.equal(nextPending([2, 2, 0], 0), 2)
  assert.equal(nextPending([1, 2, 2], 2), 0)
  assert.equal(nextPending([2, 2, 2], 2), -1)
})

test('Aprende · seis preguntas con respuesta, pista, explicación y fuentes por tema', () => {
  assert.deepEqual(lessons.map(l => l.questions.length), [2, 2, 2])
  assert.deepEqual(lessons.flatMap(l => l.questions.map(q => q.options[q.answer])),
    ['Sube', 'El CAT', '15 de julio', '$900', 'En la tarjeta al 4% mensual', 'Pasar ese pago a la siguiente deuda'])
  for (const lesson of lessons) {
    assert.ok(lesson.sources.length > 0)
    for (const [, url] of lesson.sources) assert.equal(new URL(url).protocol, 'https:')
    for (const q of lesson.questions) {
      assert.ok(q.prompt && q.hint && q.why)
      assert.equal(new Set(q.options).size, 3)
    }
  }
})

test('Aprende · sin peticiones automáticas, almacenamiento de progreso ni lectura del formulario', () => {
  for (const name of ['Aprende.jsx', 'Examples.jsx', 'lessons.js']) {
    const source = readFileSync(new URL('../src/learn/' + name, import.meta.url), 'utf8')
    assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|cookie)\b|contract-text|\/api\//)
  }
})
