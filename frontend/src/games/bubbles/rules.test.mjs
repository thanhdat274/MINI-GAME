import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EVEN_COLS,
  ODD_COLS,
  MAX_ROWS,
  RAINBOW,
  PUZZLES,
  colsForRow,
  cellCenter,
  hexNeighbors,
  freshGame,
  snapPosition,
  findCluster,
  findFloating,
  swapShooter,
  dropCeiling,
  applyShot
} from './rules.mjs'

const detRng = (seq) => {
  let i = 0
  return () => seq[i++ % seq.length]
}

test('hexNeighbors returns exact 6 neighbors for interior even and odd rows', () => {
  // Even row (parity 0): row 2, col 4 -> same row (2,3),(2,5), upper (1,3),(1,4), lower (3,3),(3,4)
  const evenNbs = hexNeighbors(2, 4, 0)
  assert.equal(evenNbs.length, 6)
  assert.deepEqual(
    evenNbs.map(n => `${n.r},${n.c}`).sort(),
    ['1,3', '1,4', '2,3', '2,5', '3,3', '3,4'].sort()
  )

  // Odd row (parity 0): row 1, col 3 -> same row (1,2),(1,4), upper (0,3),(0,4), lower (2,3),(2,4)
  const oddNbs = hexNeighbors(1, 3, 0)
  assert.equal(oddNbs.length, 6)
  assert.deepEqual(
    oddNbs.map(n => `${n.r},${n.c}`).sort(),
    ['0,3', '0,4', '1,2', '1,4', '2,3', '2,4'].sort()
  )

  // Corner (0,0) on even row has only 2 neighbors: (0,1) and (1,0)
  const corner = hexNeighbors(0, 0, 0)
  assert.deepEqual(
    corner.map(n => `${n.r},${n.c}`).sort(),
    ['0,1', '1,0']
  )

  // Parity 1 flips row 0 to odd (8 cols) so (0,0) touches (0,1), (1,0), (1,1)
  assert.equal(colsForRow(0, 1), ODD_COLS)
  assert.equal(colsForRow(1, 1), EVEN_COLS)
  const cornerP1 = hexNeighbors(0, 0, 1)
  assert.deepEqual(
    cornerP1.map(n => `${n.r},${n.c}`).sort(),
    ['0,1', '1,0', '1,1']
  )
})

test('findCluster and applyShot pop connected clusters >= 3 and keep < 3', () => {
  const base = freshGame({ mode: 'classic', difficulty: 'de', rng: detRng([0.1]) })
  base.grid = [
    [1, 1, 2, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0]
  ]
  base.current = 1
  base.next = 2

  // Shooting color 1 at (1,0) connects to (0,0) and (0,1) -> cluster of 3 -> pops!
  const pos = cellCenter(1, 0, 0)
  const res = applyShot(base, pos.x, pos.y, detRng([0.2]))
  assert.equal(res.popped.length, 3)
  assert.equal(res.state.grid[0][0], 0)
  assert.equal(res.state.grid[0][1], 0)
  assert.equal(res.state.grid[0][2], 2)
  assert.ok(res.gained >= 30)
  assert.equal(res.state.combo, 1)

  // Shooting color 2 next to single color 2 -> only 2 bubbles -> does not pop
  const pos2 = cellCenter(0, 3, 0)
  const res2 = applyShot(res.state, pos2.x, pos2.y, detRng([0.3]))
  assert.equal(res2.popped.length, 0)
  assert.equal(res2.state.grid[0][3], 2)
  assert.equal(res2.state.combo, 0)
})

test('rainbow wild bubble matches adjacent clusters of >= 3', () => {
  const grid = [
    [1, 1, 0, 2, 2, 0, 0, 0, 0],
    [0, RAINBOW, 0, 0, 0, 0, 0, 0]
  ]
  // (1,1) on odd row touches (0,1)=1 and (0,2)=0; let's test (0,2) touching (0,1)=1 and (0,3)=2
  const grid2 = [
    [1, 1, RAINBOW, 2, 2, 0, 0, 0, 0]
  ]
  const cluster = findCluster(grid2, 0, 2, 0)
  // Bridges both red (3) and blue (3) -> total 5 bubbles!
  assert.equal(cluster.length, 5)
  assert.equal(findCluster(grid, 1, 1, 0).length, 3)
})

test('findFloating detaches disconnected bubbles after anchor cluster pops', () => {
  const state = freshGame({ mode: 'classic', difficulty: 'de', rng: detRng([0.1]) })
  state.grid = [
    [1, 1, 0, 0, 0, 0, 0, 0, 0],
    [0, 3, 0, 0, 0, 0, 0, 0],
    [0, 4, 5, 0, 0, 0, 0, 0, 0]
  ]
  state.current = 1
  state.next = 2

  // Pop the (0,0)-(0,1) red anchor by shooting red at (1,0)
  const target = cellCenter(1, 0, 0)
  const res = applyShot(state, target.x, target.y, detRng([0.2]))
  assert.equal(res.popped.length, 3)
  assert.equal(res.dropped.length, 3) // (1,1), (2,1), (2,2) all drop!
  assert.ok(res.gained >= 30 + 75)

  // Direct unit test on findFloating
  const detached = findFloating([
    [0, 0, 2, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [3, 4, 0, 0, 0, 0, 0, 0, 0]
  ], 0)
  assert.equal(detached.length, 2)
})

test('swapShooter swaps current and next bubble cleanly', () => {
  const state = freshGame({ mode: 'classic', difficulty: 'vua', rng: detRng([0.1, 0.5]) })
  state.current = 1
  state.next = 4
  const swapped = swapShooter(state)
  assert.equal(swapped.current, 4)
  assert.equal(swapped.next, 1)
  // Original state remains unchanged
  assert.equal(state.current, 1)
  assert.equal(state.next, 4)
})

test('dropCeiling shifts rows down, flips parity, and triggers lose at MAX_ROWS', () => {
  const state = freshGame({ mode: 'classic', difficulty: 'kho', rng: detRng([0.2]) })
  assert.equal(state.parity, 0)
  const origTop = state.grid[0].slice()

  const { state: s1, lost: l1 } = dropCeiling(state, detRng([0.4]))
  assert.equal(l1, false)
  assert.equal(s1.parity, 1)
  assert.equal(s1.grid[0].length, ODD_COLS)
  assert.deepEqual(s1.grid[1], origTop)

  // Fill down to row MAX_ROWS - 1, then drop ceiling -> bubble lands on row MAX_ROWS -> lost!
  const nearLose = freshGame({ mode: 'classic', difficulty: 'kho', rng: detRng([0.1]) })
  nearLose.grid = Array.from({ length: MAX_ROWS }, (_, r) => {
    const row = Array(colsForRow(r, 0)).fill(0)
    row[0] = 1
    return row
  })
  const { state: lostState, lost } = dropCeiling(nearLose, detRng([0.2]))
  assert.equal(lost, true)
  assert.equal(lostState.status, 'lost')
})

test('classic mode drops ceiling automatically after dropEvery missed shots', () => {
  const state = freshGame({ mode: 'classic', difficulty: 'kho', rng: detRng([0.1]) })
  state.grid = [[1, 0, 0, 0, 0, 0, 0, 0, 0]]
  state.current = 2
  state.next = 3
  state.misses = state.dropEvery - 1

  const pos = cellCenter(0, 1, 0)
  const res = applyShot(state, pos.x, pos.y, detRng([0.2]))
  assert.equal(res.ceilingDropped, true)
  assert.equal(res.state.misses, 0)
  assert.equal(res.state.parity, 1)
})

test('puzzle mode win and lose conditions work across all 30 stages', () => {
  assert.equal(PUZZLES.length, 30)
  for (let i = 1; i <= 30; i++) {
    const g = freshGame({ mode: 'puzzle', stage: i, rng: detRng([0.1, 0.4, 0.7]) })
    assert.equal(g.stage, i)
    assert.equal(g.status, 'playing')
    assert.ok(g.shotsLeft > 0)
  }

  // Win condition: clear last 2 bubbles with 1 shot
  const p = freshGame({ mode: 'puzzle', stage: 1, rng: detRng([0.1]) })
  p.grid = [[1, 1, 0, 0, 0, 0, 0, 0, 0]]
  p.current = 1
  p.next = 1
  p.shotsLeft = 4
  const winRes = applyShot(p, { r: 0, c: 2 }, undefined, detRng([0.1]))
  assert.equal(winRes.state.status, 'won')
  assert.equal(winRes.state.shotsLeft, 3)
  assert.ok(winRes.gained >= 30 + 3 * 150)

  // Lose condition: run out of shots with bubbles still on board
  const pLose = freshGame({ mode: 'puzzle', stage: 1, rng: detRng([0.1]) })
  pLose.grid = [[1, 0, 0, 0, 0, 0, 0, 0, 0]]
  pLose.current = 2
  pLose.next = 2
  pLose.shotsLeft = 1
  const loseRes = applyShot(pLose, { r: 0, c: 1 }, undefined, detRng([0.1]))
  assert.equal(loseRes.state.status, 'lost')
  assert.equal(loseRes.state.shotsLeft, 0)
})

test('every puzzle stage is well formed and hangs from the ceiling', () => {
  assert.equal(new Set(PUZZLES.map(p => p.name)).size, 30)
  PUZZLES.forEach((p, i) => {
    assert.equal(p.id, i + 1)
    assert.ok(p.rows.length <= MAX_ROWS - 2, `Màn ${p.id} quá dài`)
    p.rows.forEach((row, r) => {
      if (p.id > 10) assert.equal(row.length, colsForRow(r), `Màn ${p.id} hàng ${r}`)
      assert.match(row, /^[.1-6]+$/)
    })
    const { grid } = freshGame({ mode: 'puzzle', stage: p.id })
    assert.deepEqual(findFloating(grid), [], `Màn ${p.id} có bóng lơ lửng`)
  })
})

test('snapPosition picks nearest empty valid cell attached to grid', () => {
  const grid = [
    [1, 1, 0, 0, 0, 0, 0, 0, 0]
  ]
  const near = cellCenter(1, 0, 0)
  const snapped = snapPosition(grid, near.x + 2, near.y + 3, 0)
  assert.deepEqual(snapped, { r: 1, c: 0 })
})
