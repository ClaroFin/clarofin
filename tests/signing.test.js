import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateSigning, questions, choices } from '../src/utils/signing.js'

test('cinco puntos distintos y tres respuestas explícitas', () => {
  assert.equal(new Set(questions.map(q => q.topic)).size, 5)
  assert.deepEqual(choices, ['Sí', 'No', 'No estoy seguro'])
})
test('no emite resultado parcial o inválido', () => {
  for (const item of [null, {}, [], Array(5), Array(4).fill('Sí'), Array(6).fill('Sí'), Array(5).fill(true)]) {
    assert.equal(evaluateSigning(item), null)
  }
})
test('las 243 combinaciones respetan la prioridad y muestran cada pendiente', () => {
  const counts = { green: 0, yellow: 0, red: 0 }
  for (let i = 0; i < 243; i++) {
    const a = Object.freeze(Array.from({length:5}, (_, j) => choices[Math.floor(i / 3 ** j) % 3]))
    const { level, pending } = evaluateSigning(a)
    counts[level]++
    assert.equal(level, [a[0],a[2],a[4]].includes('No') ? 'red' : a.every(x => x === 'Sí') ? 'green' : 'yellow')
    assert.deepEqual(pending.map(q => q.index), a.flatMap((x,j) => x === 'Sí' ? [] : [j]))
    for (const q of pending) assert.ok(q.ask.endsWith('?') && q.action && q.answer === a[q.index])
  }
  assert.deepEqual(counts, { green: 1, yellow: 71, red: 171 })
})
test('corregir una respuesta crítica actualiza el resultado', () => {
  const a = ['Sí','No','No','Sí','Sí']
  assert.equal(evaluateSigning(a).level,'red')
  a[2] = 'Sí'
  assert.equal(evaluateSigning(a).level,'yellow')
  a[1] = 'Sí'
  assert.equal(evaluateSigning(a).level,'green')
})
