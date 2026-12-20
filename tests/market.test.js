import test from 'node:test'
import assert from 'node:assert/strict'
import { compare, reference } from '../src/utils/market.js'
import { calculateLoan } from '../src/utils/loanCalculations.js'

for (const [type, amount, months, rate] of [
  ['personal',5000,12,56.5], ['personal',5001,30,59.3], ['personal',30000,31,51],
  ['personal',30001,12,33.9], ['payroll',40000,12,33.1], ['payroll',40001,12,26.8],
  ['individual',20000,12,58], ['group',20000,12,73.1], ['car',150000,36,13.8], ['home',800000,180,11.29],
]) test(type + ' / ' + amount + ' / ' + months, () => {
  const ref = reference(type, amount, months)
  assert.equal(ref.rate, rate)
  assert.ok(ref.url.startsWith('https://www.banxico.org.mx/'))
})
const loan = (rate, frequency='monthly') => ({ type:'personal',
  ...calculateLoan({amount:20000,months:12,rate,frequency}) })
test('Diferencia en pesos y puntos', () => {
  const ref = compare(loan(60))
  assert.equal(ref.points,0.7)
  assert.equal(ref.pesos,89.01)
  assert.equal(compare(loan(59.3)).pesos,0)
  assert.equal(compare(loan(0,'biweekly')).total,loan(59.3,'biweekly').totalPaid)
  assert.ok(compare(loan(0)).pesos < 0)
  assert.equal(compare({...loan(60),type:'other'}),null)
})
