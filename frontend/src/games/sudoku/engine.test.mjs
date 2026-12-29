import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ENGINES,
  cluesOf,
  DIFFICULTIES,
  DIFFICULTY_MAP,
  clearPeerNotes,
  countSolutions,
  createEmptyNotes,
  generatePuzzle,
  getCandidates,
  getConflicts,
  getHint,
  getRemainingCounts,
  isSolved,
  solveBoard,
  toggleNote,
} from './engine.js'

test('DIFFICULTIES có đủ 4 mức độ với nhãn tiếng Việt', () => {
  assert.equal(DIFFICULTIES.length, 4)
  assert.deepEqual(
    DIFFICULTIES.map(d => [d.id, d.label]),
    [
      ['easy', 'Dễ'],
      ['medium', 'Trung bình'],
      ['hard', 'Khó'],
      ['expert', 'Chuyên gia'],
    ],
  )
  for (const d of DIFFICULTIES) {
    assert.equal(DIFFICULTY_MAP[d.id], d)
    assert.ok(d.clues >= 17 && d.clues <= 50)
  }
})

test('generatePuzzle tạo đề có nghiệm duy nhất và nhanh cho cả 4 mức độ', () => {
  for (const { id, clues } of DIFFICULTIES) {
    const start = performance.now()
    const { puzzle, solution, difficulty } = generatePuzzle(id)
    const elapsed = performance.now() - start

    assert.equal(difficulty, id)
    assert.equal(puzzle.length, 81)
    assert.equal(solution.length, 81)
    assert.ok(isSolved(solution), `solution hợp lệ cho ${id}`)
    assert.equal(getConflicts(puzzle).size, 0)
    assert.equal(countSolutions(puzzle, 2), 1, `nghiệm duy nhất cho ${id}`)
    assert.deepEqual(solveBoard(puzzle), solution)

    const filled = puzzle.filter(v => v !== 0).length
    assert.ok(filled >= clues && filled <= clues + 8, `số ô gợi ý (${filled}) gần mục tiêu (${clues}) cho ${id}`)
    assert.ok(elapsed < 250, `sinh đề ${id} nhanh (${elapsed.toFixed(1)}ms)`)
  }
})

test('getConflicts phát hiện trùng hàng, cột và khối 3x3', () => {
  const board = new Array(81).fill(0)
  board[0] = 5
  board[4] = 5 // cùng hàng 0
  board[9] = 7
  board[18] = 7 // cùng cột 0
  board[40] = 9
  board[48] = 9 // cùng khối giữa (box 4: r=3..5, c=3..5 -> 40=(4,4), 48=(5,3))

  const conflicts = getConflicts(board)
  assert.deepEqual([...conflicts].sort((a, b) => a - b), [0, 4, 9, 18, 40, 48])
})

test('getCandidates trả về các số hợp lệ cho ô trống và rỗng cho ô đã điền', () => {
  const { puzzle, solution } = generatePuzzle('easy')
  const emptyIdx = puzzle.findIndex(v => v === 0)
  const filledIdx = puzzle.findIndex(v => v !== 0)

  const cands = getCandidates(puzzle, emptyIdx)
  assert.ok(cands.includes(solution[emptyIdx]))
  assert.deepEqual(getCandidates(puzzle, filledIdx), [])
})

test('toggleNote và clearPeerNotes hoạt động bất biến (immutable)', () => {
  const notes0 = createEmptyNotes()
  const notes1 = toggleNote(notes0, 0, 4)
  const notes2 = toggleNote(notes1, 0, 2)
  assert.deepEqual(notes0[0], [])
  assert.deepEqual(notes2[0], [2, 4])

  const notes3 = toggleNote(notes2, 0, 4)
  assert.deepEqual(notes3[0], [2])

  // Thêm ghi chú số 2 ở cùng hàng (1), cùng cột (9), cùng khối (10), và ô không liên quan (80)
  let notes = toggleNote(notes3, 1, 2)
  notes = toggleNote(notes, 9, 2)
  notes = toggleNote(notes, 10, 2)
  notes = toggleNote(notes, 80, 2)

  const cleared = clearPeerNotes(notes, 0, 2)
  assert.deepEqual(cleared[0], [])
  assert.deepEqual(cleared[1], [])
  assert.deepEqual(cleared[9], [])
  assert.deepEqual(cleared[10], [])
  assert.deepEqual(cleared[80], [2])
  // Bản gốc không bị thay đổi
  assert.deepEqual(notes[1], [2])
})

test('getHint ưu tiên ô đang chọn nếu trống/sai, nếu không chọn ô dễ nhất', () => {
  const { puzzle, solution } = generatePuzzle('medium')
  const emptyIdx = puzzle.findIndex(v => v === 0)

  const hintSelected = getHint(puzzle, solution, emptyIdx)
  assert.equal(hintSelected.index, emptyIdx)
  assert.equal(hintSelected.digit, solution[emptyIdx])
  assert.ok(hintSelected.reason.length > 0)

  const wrongBoard = puzzle.slice()
  wrongBoard[emptyIdx] = (solution[emptyIdx] % 9) + 1
  const hintWrong = getHint(wrongBoard, solution, emptyIdx)
  assert.equal(hintWrong.index, emptyIdx)
  assert.equal(hintWrong.digit, solution[emptyIdx])

  const hintAuto = getHint(puzzle, solution, -1)
  assert.ok(hintAuto !== null)
  assert.equal(hintAuto.digit, solution[hintAuto.index])

  assert.equal(getHint(solution, solution, 0), null)
})

test('isSolved và getRemainingCounts hoạt động chính xác', () => {
  const { puzzle, solution } = generatePuzzle('easy')
  assert.equal(isSolved(puzzle, solution), false)
  assert.equal(isSolved(solution, solution), true)
  assert.equal(isSolved(solution), true)

  const remainingSolved = getRemainingCounts(solution)
  for (let d = 1; d <= 9; d++) {
    assert.equal(remainingSolved[d], 0)
  }

  const remainingEmpty = getRemainingCounts(new Array(81).fill(0))
  for (let d = 1; d <= 9; d++) {
    assert.equal(remainingEmpty[d], 9)
  }
})

test('bàn 6×6 và Sudoku X có nghiệm duy nhất, đúng luật khối và đường chéo', () => {
  for (const kind of ['mini', 'x']) for (const { id } of DIFFICULTIES) {
    const engine = ENGINES[kind], began = performance.now()
    const { puzzle, solution } = engine.generatePuzzle(id), n = engine.size
    assert.ok(performance.now() - began < 1500, `${kind} ${id} quá chậm`)
    assert.equal(puzzle.length, n * n)
    assert.equal(engine.countSolutions(puzzle, 2), 1)
    assert.ok(engine.isSolved(solution))
    assert.ok(puzzle.filter(Boolean).length >= cluesOf(kind, id))
    if (kind === 'x') for (const pick of [i => i * (n + 1), i => (i + 1) * (n - 1)])
      assert.equal(new Set(Array.from({ length: n }, (_, i) => solution[pick(i)])).size, n)
  }
  assert.ok(ENGINES.x.isPeer(0, 80))
  assert.ok(!ENGINES.classic.isPeer(0, 80))
  assert.ok(ENGINES.mini.isPeer(0, 8) && !ENGINES.mini.isPeer(0, 14))
})

test('cùng nguồn ngẫu nhiên thì ra cùng đề', () => {
  const roll = () => { let n = 7; return () => (n = n * 48271 % 2147483647) / 2147483647 }
  assert.deepEqual(generatePuzzle('medium', roll()), generatePuzzle('medium', roll()))
})
