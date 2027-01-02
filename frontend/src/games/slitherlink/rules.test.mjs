import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PUZZLES,
  checkWin,
  createGame,
  hKey,
  isSingleLoop,
  toggleEdge,
  vKey,
} from './rules.mjs'

test('có đúng 12 màn và 100% lời giải đều hợp lệ (đúng số + đúng 1 vòng khép kín)', () => {
  assert.equal(PUZZLES.length, 12)
  for (const p of PUZZLES) {
    assert.equal(
      checkWin(p.rows, p.cols, p.clues, p.solution),
      true,
      `Màn ${p.id} (${p.name}) có lời giải không hợp lệ!`
    )
  }
})

test('từ chối 2 vòng tách rời nhau', () => {
  const twoLoops = {
    [hKey(0, 0)]: 1, [hKey(1, 0)]: 1, [vKey(0, 0)]: 1, [vKey(0, 1)]: 1,
    [hKey(2, 2)]: 1, [hKey(3, 2)]: 1, [vKey(2, 2)]: 1, [vKey(2, 3)]: 1,
  }
  assert.equal(isSingleLoop(twoLoops), false)
})

test('từ chối vòng có nhánh thừa', () => {
  const branched = {
    [hKey(0, 0)]: 1, [hKey(1, 0)]: 1, [vKey(0, 0)]: 1, [vKey(0, 1)]: 1,
    [hKey(0, 1)]: 1, // nhánh thừa
  }
  assert.equal(isSingleLoop(branched), false)
})

test('toggleEdge bật/tắt nét và đánh dấu X hoạt động chính xác', () => {
  let state = createGame('e1')
  const k = hKey(0, 0)
  state = toggleEdge(state, k, false)
  assert.equal(state.edges[k], 1)
  state = toggleEdge(state, k, true)
  assert.equal(state.edges[k], 2)
  state = toggleEdge(state, k, true)
  assert.equal(state.edges[k], undefined)
})
