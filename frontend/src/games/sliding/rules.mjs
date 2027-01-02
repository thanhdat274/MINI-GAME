// Luật chơi Xếp tranh trượt 15 ô — hàm thuần, không phụ thuộc React hay DOM.

export const SIZES = [3, 4, 5]

export function solvedBoard(size) {
  const total = size * size
  const board = []
  for (let i = 1; i < total; i++) board.push(i)
  board.push(0)
  return board
}

export function isSolved(board) {
  const total = board.length
  for (let i = 0; i < total - 1; i++) {
    if (board[i] !== i + 1) return false
  }
  return board[total - 1] === 0
}

export function countInversions(board) {
  let inv = 0
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0) continue
    for (let j = i + 1; j < board.length; j++) {
      if (board[j] !== 0 && board[i] > board[j]) inv++
    }
  }
  return inv
}

export function isSolvable(board, size) {
  const inv = countInversions(board)
  if (size % 2 === 1) {
    return inv % 2 === 0
  }
  const blankIdx = board.indexOf(0)
  const blankRowFromBottom = size - Math.floor(blankIdx / size)
  return (inv + blankRowFromBottom) % 2 === 1
}

export function shuffleBoard(size = 4, rng = Math.random) {
  const n = SIZES.includes(size) ? size : 4
  const board = solvedBoard(n)

  for (let i = board.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[board[i], board[j]] = [board[j], board[i]]
  }

  // Nếu parity không giải được, đổi chỗ 2 ô khác 0 đầu tiên để đảo parity
  if (!isSolvable(board, n)) {
    const a = board[0] !== 0 ? 0 : 1
    const b = board[a + 1] !== 0 ? a + 1 : a + 2
    ;[board[a], board[b]] = [board[b], board[a]]
  }

  // Nếu tình cờ trúng trạng thái đã giải sẵn, thực hiện 2 bước hợp lệ
  if (isSolved(board)) {
    const last = board.length - 1
    ;[board[last], board[last - 1]] = [board[last - 1], board[last]]
    ;[board[last - 1], board[last - 1 - n]] = [board[last - 1 - n], board[last - 1]]
  }

  return board
}

export function canMove(board, size, index) {
  if (index < 0 || index >= board.length) return false
  if (board[index] === 0) return false
  const blank = board.indexOf(0)
  const r1 = Math.floor(index / size)
  const c1 = index % size
  const r2 = Math.floor(blank / size)
  const c2 = blank % size
  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1
}

export function createGame(size = 4, rng = Math.random) {
  const n = SIZES.includes(size) ? size : 4
  return {
    size: n,
    board: shuffleBoard(n, rng),
    moves: 0,
    status: 'playing',
  }
}

export function moveTile(state, index) {
  if (state.status !== 'playing') return state
  if (!canMove(state.board, state.size, index)) return state
  const blank = state.board.indexOf(0)
  const nextBoard = [...state.board]
  ;[nextBoard[index], nextBoard[blank]] = [nextBoard[blank], nextBoard[index]]
  const won = isSolved(nextBoard)
  return {
    ...state,
    board: nextBoard,
    moves: state.moves + 1,
    status: won ? 'won' : 'playing',
  }
}

export function moveByDirection(state, dir) {
  if (state.status !== 'playing') return state
  const { size, board } = state
  const blank = board.indexOf(0)
  const br = Math.floor(blank / size)
  const bc = blank % size

  // Ví dụ bấm mũi tên Lên ('up'): trượt ô nằm phía dưới ô trống đi lên vào ô trống
  let tr = br
  let tc = bc
  if (dir === 'up') tr = br + 1
  else if (dir === 'down') tr = br - 1
  else if (dir === 'left') tc = bc + 1
  else if (dir === 'right') tc = bc - 1
  else return state

  if (tr < 0 || tr >= size || tc < 0 || tc >= size) return state
  return moveTile(state, tr * size + tc)
}
