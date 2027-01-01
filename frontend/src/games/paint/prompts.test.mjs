import test from 'node:test'
import assert from 'node:assert/strict'
import { prompts } from './prompts.mjs'

test('Bộ từ Vẽ hình đoán chữ đủ đa dạng, không rỗng và không trùng lặp', () => {
  assert.ok(prompts.length >= 90)
  for (const word of prompts) {
    assert.equal(typeof word, 'string')
    assert.ok(word.trim().length >= 2)
  }
  assert.equal(new Set(prompts).size, prompts.length)
})
