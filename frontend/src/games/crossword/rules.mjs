import { buildGrid } from './puzzles.mjs'

export const MAX_HINTS = 3

export function entryCells(entry) {
  const dr = entry.dir === 'down' ? 1 : 0
  const dc = entry.dir === 'across' ? 1 : 0
  const list = []
  for (let i = 0; i < entry.answer.length; i++) {
    list.push({ r: entry.row + dr * i, c: entry.col + dc * i })
  }
  return list
}

export function getActiveEntry(state) {
  if (!state.active) return state.grid.entries[0] || null
  const cell = state.grid.cells[state.active.r]?.[state.active.c]
  if (!cell) return state.grid.entries[0] || null
  return cell[state.dir] || cell.across || cell.down || null
}

export function freshGame(puzzle, hintsLeft = MAX_HINTS) {
  const grid = buildGrid(puzzle)
  const { size, cells, entries } = grid
  const board = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => (cells[r][c] ? '' : null))
  )
  const revealed = Array.from({ length: size }, () => Array(size).fill(false))
  const wrong = Array.from({ length: size }, () => Array(size).fill(false))
  const first = entries[0]

  return {
    puzzle,
    grid,
    board,
    revealed,
    wrong,
    active: first ? { r: first.row, c: first.col } : null,
    dir: first ? first.dir : 'across',
    hintsLeft,
    mistakes: 0,
    timer: 0,
    status: 'playing',
    lastCheckWrong: 0,
  }
}

export function isSolved(state) {
  const { size, cells } = state.grid
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const target = cells[r][c]
      if (!target) continue
      if (state.board[r][c] !== target.letter) return false
    }
  }
  return true
}

export function countProgress(state) {
  const { size, cells } = state.grid
  let filled = 0
  let total = 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!cells[r][c]) continue
      total++
      if (state.board[r][c]) filled++
    }
  }
  return { filled, total }
}

export function selectCell(state, r, c) {
  const cell = state.grid.cells[r]?.[c]
  if (!cell) return state

  const sameCell = state.active && state.active.r === r && state.active.c === c
  let nextDir = state.dir

  if (sameCell) {
    if (cell.across && cell.down) {
      nextDir = state.dir === 'across' ? 'down' : 'across'
    }
  } else if (!cell[nextDir]) {
    nextDir = cell.across ? 'across' : 'down'
  }

  return {
    ...state,
    active: { r, c },
    dir: nextDir,
  }
}

export function selectEntry(state, entry) {
  if (!entry) return state
  const list = entryCells(entry)
  const firstEmpty = list.find(({ r, c }) => !state.board[r][c])
  const target = firstEmpty || list[0]
  return {
    ...state,
    active: target,
    dir: entry.dir,
  }
}

export function stepClue(state, delta) {
  const { entries } = state.grid
  if (!entries.length) return state
  const current = getActiveEntry(state)
  const idx = current ? entries.indexOf(current) : 0
  const nextIdx = (idx + delta + entries.length) % entries.length
  return selectEntry(state, entries[nextIdx])
}

export function moveCursor(state, dr, dc) {
  if (!state.active) return state
  const { size, cells } = state.grid
  let r = state.active.r + dr
  let c = state.active.c + dc
  while (r >= 0 && r < size && c >= 0 && c < size) {
    const cell = cells[r][c]
    if (cell) {
      const preferDir = dc !== 0 ? 'across' : 'down'
      const nextDir = cell[preferDir] ? preferDir : cell.across ? 'across' : 'down'
      return {
        ...state,
        active: { r, c },
        dir: nextDir,
      }
    }
    r += dr
    c += dc
  }
  return state
}

function nextCellInEntry(state, r, c, board) {
  const entry = getActiveEntry({ ...state, active: { r, c } })
  if (!entry) return { r, c }
  const list = entryCells(entry)
  const idx = list.findIndex(pos => pos.r === r && pos.c === c)
  if (idx < 0) return { r, c }

  // Ưu tiên ô trống tiếp theo trong cùng từ
  for (let i = idx + 1; i < list.length; i++) {
    const pos = list[i]
    if (!board[pos.r][pos.c]) return pos
  }
  // Nếu phía sau đã có chữ, vẫn tiến sang ô kế tiếp
  if (idx + 1 < list.length) return list[idx + 1]
  return { r, c }
}

export function setCell(state, r, c, letter) {
  if (state.status !== 'playing') return state
  const cell = state.grid.cells[r]?.[c]
  if (!cell) return state

  const ch = String(letter || '').trim().toUpperCase()
  if (!/^[A-Z]$/.test(ch)) return state

  const board = state.board.map(row => row.slice())
  const wrong = state.wrong.map(row => row.slice())

  if (!state.revealed[r][c]) {
    board[r][c] = ch
    wrong[r][c] = false
  }

  const nextActive = nextCellInEntry(state, r, c, board)
  const next = {
    ...state,
    board,
    wrong,
    active: nextActive,
  }

  if (isSolved(next)) {
    return {
      ...next,
      status: 'won',
      wrong: Array.from({ length: state.grid.size }, () => Array(state.grid.size).fill(false)),
    }
  }
  return next
}

export function backspaceCell(state) {
  if (state.status !== 'playing' || !state.active) return state
  const { r, c } = state.active
  const cell = state.grid.cells[r]?.[c]
  if (!cell) return state

  const board = state.board.map(row => row.slice())
  const wrong = state.wrong.map(row => row.slice())

  // Nếu ô hiện tại đang có chữ và chưa bị khóa gợi ý thì xóa ngay ô đó
  if (board[r][c] && !state.revealed[r][c]) {
    board[r][c] = ''
    wrong[r][c] = false
    return { ...state, board, wrong }
  }

  // Ngược lại lùi về ô trước đó trong từ đang chọn và xóa
  const entry = getActiveEntry(state)
  if (!entry) return state
  const list = entryCells(entry)
  const idx = list.findIndex(pos => pos.r === r && pos.c === c)
  if (idx <= 0) return state

  const prev = list[idx - 1]
  if (!state.revealed[prev.r][prev.c]) {
    board[prev.r][prev.c] = ''
    wrong[prev.r][prev.c] = false
  }
  return {
    ...state,
    board,
    wrong,
    active: prev,
  }
}

export function revealLetter(state) {
  if (state.status !== 'playing' || state.hintsLeft <= 0) return state

  const { size, cells } = state.grid
  let target = null

  // 1. Ưu tiên ô đang chọn nếu chưa đúng hoặc chưa mở gợi ý
  if (state.active) {
    const { r, c } = state.active
    const cell = cells[r]?.[c]
    if (cell && state.board[r][c] !== cell.letter) {
      target = { r, c }
    }
  }

  // 2. Tiếp theo tìm ô chưa đúng trong cùng từ đang chọn
  if (!target) {
    const entry = getActiveEntry(state)
    if (entry) {
      for (const pos of entryCells(entry)) {
        if (state.board[pos.r][pos.c] !== cells[pos.r][pos.c].letter) {
          target = pos
          break
        }
      }
    }
  }

  // 3. Cuối cùng tìm bất kỳ ô chưa đúng nào trên bảng
  if (!target) {
    outer: for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (cells[r][c] && state.board[r][c] !== cells[r][c].letter) {
          target = { r, c }
          break outer
        }
      }
    }
  }

  if (!target) return state

  const board = state.board.map(row => row.slice())
  const revealed = state.revealed.map(row => row.slice())
  const wrong = state.wrong.map(row => row.slice())

  board[target.r][target.c] = cells[target.r][target.c].letter
  revealed[target.r][target.c] = true
  wrong[target.r][target.c] = false

  const nextActive = nextCellInEntry(state, target.r, target.c, board)
  const next = {
    ...state,
    board,
    revealed,
    wrong,
    hintsLeft: state.hintsLeft - 1,
    active: nextActive,
  }

  if (isSolved(next)) {
    return {
      ...next,
      status: 'won',
      wrong: Array.from({ length: size }, () => Array(size).fill(false)),
    }
  }
  return next
}

export function checkBoard(state) {
  if (state.status !== 'playing') return state
  const { size, cells } = state.grid
  const wrong = Array.from({ length: size }, () => Array(size).fill(false))
  let wrongCount = 0

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const target = cells[r][c]
      if (!target) continue
      const val = state.board[r][c]
      if (val && val !== target.letter) {
        wrong[r][c] = true
        wrongCount++
      }
    }
  }

  return {
    ...state,
    wrong,
    mistakes: state.mistakes + wrongCount,
    lastCheckWrong: wrongCount,
  }
}
