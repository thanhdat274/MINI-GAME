import test from 'node:test'
import assert from 'node:assert/strict'
import {
  autoMoveToFoundation,
  canAutoComplete,
  canPlaceOnFoundation,
  canPlaceOnTableau,
  dealGame,
  drawFromStock,
  findHint,
  moveFoundationToTableau,
  moveTableauToFoundation,
  moveTableauToTableau,
  moveWasteToFoundation,
  moveWasteToTableau,
  stepAutoComplete,
} from './rules.mjs'

const c = (suit, rank, faceUp = true) => ({ id: `${suit}${rank}`, suit, rank, faceUp })

test('dealGame chia đủ 52 lá theo chuẩn Klondike', () => {
  const g = dealGame(1, () => 0.5)
  assert.equal(g.stock.length, 24)
  assert.equal(g.waste.length, 0)
  assert.equal(g.tableau.length, 7)
  let total = g.stock.length
  g.tableau.forEach((col, i) => {
    assert.equal(col.length, i + 1)
    assert.equal(col[col.length - 1].faceUp, true)
    for (let j = 0; j < i; j++) assert.equal(col[j].faceUp, false)
    total += col.length
  })
  assert.equal(total, 52)
})

test('rút 1 lá, rút 3 lá và xoay lại chồng rút', () => {
  let g1 = dealGame(1, () => 0.2)
  g1 = drawFromStock(g1)
  assert.equal(g1.stock.length, 23)
  assert.equal(g1.waste.length, 1)
  assert.equal(g1.waste[0].faceUp, true)

  let g3 = dealGame(3, () => 0.2)
  g3 = drawFromStock(g3)
  assert.equal(g3.stock.length, 21)
  assert.equal(g3.waste.length, 3)

  // Rút hết rồi xoay lại
  while (g3.stock.length > 0) g3 = drawFromStock(g3)
  assert.equal(g3.stock.length, 0)
  assert.equal(g3.waste.length, 24)
  g3 = drawFromStock(g3)
  assert.equal(g3.stock.length, 24)
  assert.equal(g3.waste.length, 0)
})

test('luật đặt lên foundation và tableau', () => {
  assert.equal(canPlaceOnFoundation(c('S', 1), []), true)
  assert.equal(canPlaceOnFoundation(c('S', 2), []), false)
  assert.equal(canPlaceOnFoundation(c('S', 2), [c('S', 1)]), true)
  assert.equal(canPlaceOnFoundation(c('H', 2), [c('S', 1)]), false)

  assert.equal(canPlaceOnTableau(c('S', 13), []), true)
  assert.equal(canPlaceOnTableau(c('S', 12), []), false)
  assert.equal(canPlaceOnTableau(c('H', 12), [c('S', 13)]), true)
  assert.equal(canPlaceOnTableau(c('C', 12), [c('S', 13)]), false)
})

test('chuyển dãy bài giữa các cột tableau tự lật lá úp bên dưới', () => {
  const state = {
    stock: [],
    waste: [c('H', 1)],
    foundations: [[], [], [], []],
    tableau: [
      [c('C', 5, false), c('H', 7, true), c('S', 6, true)],
      [c('C', 8, true)],
      [], [], [], [], [],
    ],
    drawCount: 1,
    moves: 0,
    score: 0,
    won: false,
  }
  const next = moveTableauToTableau(state, 0, 1, 1)
  assert.ok(next)
  assert.equal(next.tableau[0].length, 1)
  assert.equal(next.tableau[0][0].faceUp, true)
  assert.equal(next.tableau[1].length, 3)

  const afterWaste = moveWasteToFoundation(next, 0)
  assert.ok(afterWaste)
  assert.equal(afterWaste.foundations[0].length, 1)

  const backToTab = moveFoundationToTableau({
    ...afterWaste,
    tableau: [[c('S', 2, true)], [], [], [], [], [], []],
  }, 0, 0)
  assert.ok(backToTab)
  assert.equal(backToTab.tableau[0].length, 2)
})

test('autoMoveToFoundation, autoComplete và findHint hoạt động đúng', () => {
  let state = {
    stock: [],
    waste: [],
    foundations: [[], [], [], []],
    tableau: [
      [c('S', 2), c('S', 1)],
      [c('H', 1)],
      [], [], [], [], [],
    ],
    drawCount: 1,
    moves: 0,
    score: 0,
    won: false,
  }
  assert.equal(canAutoComplete(state), true)
  const hint = findHint(state)
  assert.equal(hint.to.type, 'foundation')

  state = autoMoveToFoundation(state, { type: 'tableau', col: 0, index: 1 })
  assert.ok(state)
  assert.equal(state.foundations[0].length, 1)

  state = stepAutoComplete(state)
  assert.ok(state)
  state = stepAutoComplete(state)
  assert.ok(state)
  assert.equal(state.tableau[0].length, 0)
  assert.equal(state.tableau[1].length, 0)

  const wState = {
    ...state,
    waste: [c('C', 13)],
  }
  assert.ok(moveWasteToTableau(wState, 2))
  assert.equal(moveTableauToFoundation(wState, 0, 0), null)
})
