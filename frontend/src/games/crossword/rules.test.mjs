import test from 'node:test'
import assert from 'node:assert/strict'
import { PUZZLES, buildGrid } from './puzzles.mjs'
import {
  freshGame,
  setCell,
  backspaceCell,
  revealLetter,
  checkBoard,
  isSolved,
  selectCell,
  stepClue,
  getActiveEntry,
  entryCells,
} from './rules.mjs'

test('tất cả 8 bộ ô chữ đều hợp lệ, không xung đột giao điểm và không dính ô thừa', () => {
  assert.equal(PUZZLES.length, 8)
  const ids = new Set()

  for (const puzzle of PUZZLES) {
    assert.ok(!ids.has(puzzle.id), `Trùng id ${puzzle.id}`)
    ids.add(puzzle.id)
    assert.ok(puzzle.title.trim().length > 0, `Thiếu tiêu đề ở ${puzzle.id}`)
    assert.ok(puzzle.size >= 7 && puzzle.size <= 9, `Kích thước ngoài 7..9 ở ${puzzle.id}`)
    assert.ok(puzzle.entries.length >= 6, `Quá ít từ ở ${puzzle.id}`)

    // buildGrid sẽ ném lỗi nếu tràn biên, sai ký tự A-Z, hoặc xung đột chữ giao điểm
    const grid = buildGrid(puzzle)
    assert.ok(grid.letterCount > 0)

    for (const entry of puzzle.entries) {
      assert.ok(entry.clue && entry.clue.trim().length > 0, `Thiếu gợi ý ở ${puzzle.id}/${entry.answer}`)
      assert.ok(entry.display && entry.display.trim().length > 0, `Thiếu đáp án có dấu ở ${puzzle.id}/${entry.answer}`)
    }

    // Kiểm tra nghiêm ngặt: mọi dãy ngang/dọc >= 2 ô liền nhau phải tương ứng đúng 1 entry
    const { size, cells } = grid
    for (let r = 0; r < size; r++) {
      let c = 0
      while (c < size) {
        if (!cells[r][c]) { c++; continue }
        const start = c
        while (c < size && cells[r][c]) c++
        const len = c - start
        if (len >= 2) {
          const match = puzzle.entries.find(
            e => e.dir === 'across' && e.row === r && e.col === start && e.answer.length === len
          )
          assert.ok(match, `Dãy ngang thừa ở ${puzzle.id} tại hàng ${r}, cột ${start}..${c - 1}`)
        }
      }
    }
    for (let c = 0; c < size; c++) {
      let r = 0
      while (r < size) {
        if (!cells[r][c]) { r++; continue }
        const start = r
        while (r < size && cells[r][c]) r++
        const len = r - start
        if (len >= 2) {
          const match = puzzle.entries.find(
            e => e.dir === 'down' && e.col === c && e.row === start && e.answer.length === len
          )
          assert.ok(match, `Dãy dọc thừa ở ${puzzle.id} tại cột ${c}, hàng ${start}..${r - 1}`)
        }
      }
    }

    // Kiểm tra liên thông: tất cả ô chữ thuộc cùng 1 thành phần liên thông
    const visited = new Set()
    const first = puzzle.entries[0]
    const queue = [[first.row, first.col]]
    visited.add(`${first.row},${first.col}`)
    while (queue.length) {
      const [r, c] = queue.shift()
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc
        const key = `${nr},${nc}`
        if (nr >= 0 && nr < size && nc >= 0 && nc < size && cells[nr][nc] && !visited.has(key)) {
          visited.add(key)
          queue.push([nr, nc])
        }
      }
    }
    assert.equal(visited.size, grid.letterCount, `Lưới không liên thông ở ${puzzle.id}`)
  }
})

test('nhập chữ và tự động tiến con trỏ dọc theo từ đang chọn', () => {
  let state = freshGame(PUZZLES[0])
  assert.equal(state.status, 'playing')
  assert.equal(state.hintsLeft, 3)
  assert.deepEqual(state.active, { r: 0, c: 0 })
  assert.equal(state.dir, 'across')

  state = setCell(state, 0, 0, 'p')
  assert.equal(state.board[0][0], 'P')
  assert.deepEqual(state.active, { r: 0, c: 1 })

  state = setCell(state, 0, 1, 'h')
  assert.equal(state.board[0][1], 'H')
  assert.deepEqual(state.active, { r: 0, c: 2 })

  // Ký tự không phải A-Z bị bỏ qua
  const before = state
  state = setCell(state, 0, 2, '9')
  assert.equal(state, before)
})

test('chạm lại ô giao điểm để đổi hướng Ngang/Dọc và chuyển gợi ý Trước/Sau', () => {
  let state = freshGame(PUZZLES[0])
  // Ô (0,3) là giao điểm giữa PHOBO (across) và BUNBO (down)
  state = selectCell(state, 0, 3)
  assert.equal(state.dir, 'across')
  state = selectCell(state, 0, 3)
  assert.equal(state.dir, 'down')
  assert.equal(getActiveEntry(state).answer, 'BUNBO')

  state = stepClue(state, 1)
  assert.equal(getActiveEntry(state).answer, 'MIEN')
  state = stepClue(state, -1)
  assert.equal(getActiveEntry(state).answer, 'BUNBO')
})

test('backspaceCell xóa ô hiện tại hoặc lùi về ô trước trong từ', () => {
  let state = freshGame(PUZZLES[0])
  state = setCell(state, 0, 0, 'P')
  state = setCell(state, 0, 1, 'H')
  // Con trỏ đang ở (0,2) trống -> backspace lùi về (0,1) và xóa 'H'
  assert.deepEqual(state.active, { r: 0, c: 2 })
  state = backspaceCell(state)
  assert.deepEqual(state.active, { r: 0, c: 1 })
  assert.equal(state.board[0][1], '')

  // Lùi tiếp về (0,0) và xóa 'P'
  state = backspaceCell(state)
  assert.deepEqual(state.active, { r: 0, c: 0 })
  assert.equal(state.board[0][0], '')
})

test('revealLetter mở chữ đúng, trừ lượt gợi ý và khóa ô đã mở', () => {
  let state = freshGame(PUZZLES[0])
  state = revealLetter(state)
  assert.equal(state.board[0][0], 'P')
  assert.equal(state.revealed[0][0], true)
  assert.equal(state.hintsLeft, 2)
  assert.deepEqual(state.active, { r: 0, c: 1 })

  // Không thể ghi đè ô đã mở bằng gợi ý
  state = setCell(state, 0, 0, 'Z')
  assert.equal(state.board[0][0], 'P')
})

test('checkBoard đánh dấu các chữ sai và cộng số lỗi', () => {
  let state = freshGame(PUZZLES[0])
  state = setCell(state, 0, 0, 'P') // đúng
  state = setCell(state, 0, 1, 'X') // sai (đúng là H)
  state = setCell(state, 0, 2, 'Z') // sai (đúng là O)

  state = checkBoard(state)
  assert.equal(state.lastCheckWrong, 2)
  assert.equal(state.mistakes, 2)
  assert.equal(state.wrong[0][0], false)
  assert.equal(state.wrong[0][1], true)
  assert.equal(state.wrong[0][2], true)

  // Sửa lại chữ sai thì xóa đánh dấu đỏ ở ô đó
  state = setCell(state, 0, 1, 'H')
  assert.equal(state.wrong[0][1], false)
})

test('isSolved và trạng thái thắng khi điền đủ toàn bộ bảng', () => {
  let state = freshGame(PUZZLES[4]) // Động vật 7x7
  assert.equal(isSolved(state), false)

  for (const entry of state.puzzle.entries) {
    const cells = entryCells(entry)
    for (let i = 0; i < cells.length; i++) {
      const { r, c } = cells[i]
      if (state.status === 'playing') {
        state = setCell(state, r, c, entry.answer[i])
      }
    }
  }

  assert.equal(isSolved(state), true)
  assert.equal(state.status, 'won')
})
