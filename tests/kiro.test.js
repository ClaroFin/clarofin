import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
const read = name => readFileSync(new URL('../src/kiro/' + name, import.meta.url))
const tips = JSON.parse(read('consejos.json'))
test('Kiro tiene cinco secciones y consejos distintos', () => {
  assert.equal(tips.length, 5)
  for (const i of [0,1,2,3]) assert.equal(new Set(tips.map(t => t[i])).size,5)
})
for (const [mood,section] of tips) test('Kiro en ' + section, () => {
  const file = read('imagenes/' + mood.toLowerCase() + '.webp')
  assert.equal(file.toString('ascii',8,12),'WEBP')
  assert.ok(read('Kiro.jsx').toString().includes(section))
})
