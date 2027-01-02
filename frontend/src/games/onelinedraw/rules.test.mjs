import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LEVELS,
  createState,
  getStartHints,
  isStuck,
  resetState,
  stepNode,
  undoStep,
  validateEulerian,
} from './rules.mjs'

test('có đúng 18 màn và mọi màn đều có đường đi Euler hợp lệ', () => {
  assert.equal(LEVELS.length, 18)
  for (const level of LEVELS) {
    const res = validateEulerian(level)
    assert.equal(res.valid, true, `Màn ${level.id} (${level.name}) không hợp lệ: ${res.reason}`)
  }
})

test('gợi ý đỉnh xuất phát trả về 2 đỉnh bậc lẻ cho màn 1 (Ngôi nhà nhỏ)', () => {
  const hints = getStartHints(LEVELS[0])
  assert.deepEqual(hints.sort((a, b) => a - b), [1, 2])
})

test('vẽ hết các cạnh của màn 1 sẽ thắng', () => {
  // Màn 1: 1-0-2-1-3-4-2
  let s = createState(1)
  for (const node of [1, 0, 2, 1, 3, 4, 2]) {
    s = stepNode(s, node)
  }
  assert.equal(s.status, 'won')
  assert.equal(s.usedEdges.length, LEVELS[0].edges.length)
})

test('không thể đi qua cạnh không tồn tại hoặc cạnh đã vẽ', () => {
  let s = createState(1)
  s = stepNode(s, 0)
  // 0 không nối với 3
  const same = stepNode(s, 3)
  assert.equal(same, s)

  // Đi 0 -> 1 rồi 1 -> 2 -> 0 -> 1 (cạnh 0-1 đã đi)
  s = stepNode(s, 1)
  s = stepNode(s, 2)
  s = stepNode(s, 0)
  const blocked = stepNode(s, 1)
  assert.equal(blocked, s)
})

test('hoàn tác, bấm lùi và làm lại hoạt động đúng', () => {
  let s = createState(1)
  s = stepNode(s, 1)
  s = stepNode(s, 0)
  // Bấm lại đỉnh 1 -> tự hoàn tác
  s = stepNode(s, 1)
  assert.deepEqual(s.path, [1])
  assert.equal(s.usedEdges.length, 0)

  s = stepNode(s, 2)
  s = undoStep(s)
  assert.deepEqual(s.path, [1])

  s = resetState(s)
  assert.deepEqual(s.path, [])
  assert.equal(s.usedEdges.length, 0)
})

test('phát hiện bế tắc khi không còn cạnh chưa vẽ từ đỉnh hiện tại', () => {
  // Màn 1: bắt đầu từ 0 -> 1 -> 2 -> 0 (đỉnh 0 hết cạnh)
  let s = createState(1)
  for (const n of [0, 1, 2, 0]) s = stepNode(s, n)
  assert.equal(isStuck(s), true)
})
