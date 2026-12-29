export const DIFFICULTIES = [
  { id: 'easy', label: 'Dễ', clues: 42 },
  { id: 'medium', label: 'Trung bình', clues: 34 },
  { id: 'hard', label: 'Khó', clues: 28 },
  { id: 'expert', label: 'Chuyên gia', clues: 23 },
]

export const DIFFICULTY_MAP = Object.fromEntries(DIFFICULTIES.map(d => [d.id, d]))

// Ba kiểu bàn: 9×9 thường, 6×6 cho người mới, và X có thêm hai đường chéo.
export const KINDS = [
  { id: 'classic', label: '9×9', note: 'Luật thường', size: 9, boxRows: 3, boxCols: 3 },
  { id: 'mini', label: '6×6', note: 'Cho người mới', size: 6, boxRows: 2, boxCols: 3, clues: { easy: 22, medium: 18, hard: 14, expert: 11 } },
  { id: 'x', label: 'Sudoku X', note: 'Thêm hai đường chéo', size: 9, boxRows: 3, boxCols: 3, diagonal: true },
]
export const KIND_MAP = Object.fromEntries(KINDS.map(k => [k.id, k]))
export const cluesOf = (kind, difficulty) => KIND_MAP[kind]?.clues?.[difficulty] ?? DIFFICULTY_MAP[difficulty].clues

const POPCOUNT = new Uint8Array(512)
for (let m = 1; m < 512; m++) {
  POPCOUNT[m] = POPCOUNT[m >> 1] + (m & 1)
}

function shuffle(arr, random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

// D1, D2: đường chéo chứa ô đó, hoặc 2 và 3 (không dùng) nếu bàn không xét đường chéo.
const mark = (diag, d1, d2, bit) => { if (d1 < 2) diag[d1] |= bit; if (d2 < 2) diag[d2] |= bit }
const unmark = (diag, d1, d2, bit) => { if (d1 < 2) diag[d1] ^= bit; if (d2 < 2) diag[d2] ^= bit }

function createEngine({ id: kind, size: SIZE, boxRows, boxCols, diagonal }) {
  const CELLS = SIZE * SIZE
  const FULL = (1 << SIZE) - 1
  const ROW = new Uint8Array(CELLS)
  const COL = new Uint8Array(CELLS)
  const BOX = new Uint8Array(CELLS)
  const D1 = new Uint8Array(CELLS).fill(2)
  const D2 = new Uint8Array(CELLS).fill(3)
  for (let i = 0; i < CELLS; i++) {
    const r = Math.floor(i / SIZE)
    const c = i % SIZE
    ROW[i] = r
    COL[i] = c
    BOX[i] = Math.floor(r / boxRows) * (SIZE / boxCols) + Math.floor(c / boxCols)
    if (diagonal && r === c) D1[i] = 0
    if (diagonal && r + c === SIZE - 1) D2[i] = 1
  }
  const PEERS = Array.from({ length: CELLS }, (_, i) => {
    const list = []
    for (let j = 0; j < CELLS; j++) {
      if (j !== i && (ROW[j] === ROW[i] || COL[j] === COL[i] || BOX[j] === BOX[i] || D1[i] < 2 && D1[j] === D1[i] || D2[i] < 2 && D2[j] === D2[i])) list.push(j)
    }
    return list
  })
  const isPeer = (a, b) => a >= 0 && b >= 0 && PEERS[a].includes(b)

  function initState(board) {
    if (!board || board.length !== CELLS) return null
    const grid = new Uint8Array(CELLS)
    const rowMask = new Uint16Array(SIZE)
    const colMask = new Uint16Array(SIZE)
    const boxMask = new Uint16Array(SIZE)
    const diagMask = new Uint16Array(4)

    for (let i = 0; i < CELLS; i++) {
      const v = board[i] | 0
      if (v < 0 || v > SIZE) return null
      grid[i] = v
      if (v !== 0) {
        const bit = 1 << (v - 1)
        const r = ROW[i]
        const c = COL[i]
        const b = BOX[i]
        if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit) || ((diagMask[D1[i]] | diagMask[D2[i]]) & bit)) {
          return null
        }
        rowMask[r] |= bit
        colMask[c] |= bit
        boxMask[b] |= bit
        mark(diagMask, D1[i], D2[i], bit)
      }
    }

    return { grid, rowMask, colMask, boxMask, diagMask }
  }

  function findMRVCell(grid, rowMask, colMask, boxMask, diagMask) {
    let bestIdx = -1
    let bestMask = 0
    let bestCount = SIZE + 1

    for (let i = 0; i < CELLS; i++) {
      if (grid[i] !== 0) continue
      const used = rowMask[ROW[i]] | colMask[COL[i]] | boxMask[BOX[i]] | diagMask[D1[i]] | diagMask[D2[i]]
      const avail = (~used) & FULL
      if (avail === 0) return { idx: i, mask: 0 }
      const count = POPCOUNT[avail]
      if (count < bestCount) {
        bestCount = count
        bestIdx = i
        bestMask = avail
        if (count === 1) break
      }
    }

    return { idx: bestIdx, mask: bestMask }
  }

  function solveBoard(board, randomize = false, random = Math.random) {
    const state = initState(board)
    if (!state) return null
    const { grid, rowMask, colMask, boxMask, diagMask } = state

    function backtrack() {
      const { idx, mask } = findMRVCell(grid, rowMask, colMask, boxMask, diagMask)
      if (idx === -1) return true
      if (mask === 0) return false

      const r = ROW[idx]
      const c = COL[idx]
      const b = BOX[idx]

      if (randomize) {
        const digits = []
        for (let d = 1; d <= SIZE; d++) {
          if (mask & (1 << (d - 1))) digits.push(d)
        }
        shuffle(digits, random)
        for (let k = 0; k < digits.length; k++) {
          const d = digits[k]
          const bit = 1 << (d - 1)
          grid[idx] = d
          rowMask[r] |= bit
          colMask[c] |= bit
          boxMask[b] |= bit
          mark(diagMask, D1[idx], D2[idx], bit)
          if (backtrack()) return true
          grid[idx] = 0
          rowMask[r] ^= bit
          colMask[c] ^= bit
          boxMask[b] ^= bit
          unmark(diagMask, D1[idx], D2[idx], bit)
        }
        return false
      }

      let m = mask
      while (m) {
        const bit = m & -m
        m ^= bit
        const d = 32 - Math.clz32(bit)
        grid[idx] = d
        rowMask[r] |= bit
        colMask[c] |= bit
        boxMask[b] |= bit
        mark(diagMask, D1[idx], D2[idx], bit)
        if (backtrack()) return true
        grid[idx] = 0
        rowMask[r] ^= bit
        colMask[c] ^= bit
        boxMask[b] ^= bit
        unmark(diagMask, D1[idx], D2[idx], bit)
      }
      return false
    }

    return backtrack() ? Array.from(grid) : null
  }

  function countSolutions(board, limit = 2) {
    if (limit <= 0) return 0
    const state = initState(board)
    if (!state) return 0
    const { grid, rowMask, colMask, boxMask, diagMask } = state
    let count = 0

    function backtrack() {
      if (count >= limit) return
      const { idx, mask } = findMRVCell(grid, rowMask, colMask, boxMask, diagMask)
      if (idx === -1) {
        count++
        return
      }
      if (mask === 0) return

      const r = ROW[idx]
      const c = COL[idx]
      const b = BOX[idx]
      let m = mask
      while (m) {
        const bit = m & -m
        m ^= bit
        const d = 32 - Math.clz32(bit)
        grid[idx] = d
        rowMask[r] |= bit
        colMask[c] |= bit
        boxMask[b] |= bit
        mark(diagMask, D1[idx], D2[idx], bit)
        backtrack()
        grid[idx] = 0
        rowMask[r] ^= bit
        colMask[c] ^= bit
        boxMask[b] ^= bit
        unmark(diagMask, D1[idx], D2[idx], bit)
        if (count >= limit) return
      }
    }

    backtrack()
    return count
  }

  function generatePuzzle(difficulty = 'medium', random = Math.random) {
    const key = typeof difficulty === 'string' ? difficulty : difficulty?.id
    const config = DIFFICULTY_MAP[key] || DIFFICULTY_MAP.medium
    const target = cluesOf(kind, config.id)
    const start = new Array(CELLS).fill(0)
    shuffle(Array.from({ length: SIZE }, (_, i) => i + 1), random).forEach((digit, i) => { start[i] = digit })
    const solution = solveBoard(start, true, random)
    const puzzle = solution.slice()
    const indices = shuffle(Array.from({ length: CELLS }, (_, i) => i), random)

    let clues = CELLS
    for (let i = 0; i < indices.length && clues > target; i++) {
      const idx = indices[i]
      const backup = puzzle[idx]
      puzzle[idx] = 0
      if (countSolutions(puzzle, 2) === 1) {
        clues--
      } else {
        puzzle[idx] = backup
      }
    }

    return {
      puzzle,
      solution,
      difficulty: config.id,
    }
  }

  function getConflicts(board) {
    const conflicts = new Set()
    if (!board || board.length !== CELLS) return conflicts

    for (let i = 0; i < CELLS; i++) {
      const v = board[i]
      if (!v) continue
      const peers = PEERS[i]
      for (let k = 0; k < peers.length; k++) {
        const p = peers[k]
        if (board[p] === v) {
          conflicts.add(i)
          conflicts.add(p)
        }
      }
    }

    return conflicts
  }

  function getCandidates(board, index) {
    if (!board || index < 0 || index >= CELLS || board[index] !== 0) return []
    let used = 0
    const peers = PEERS[index]
    for (let k = 0; k < peers.length; k++) {
      const v = board[peers[k]]
      if (v >= 1 && v <= SIZE) used |= 1 << (v - 1)
    }
    const result = []
    for (let d = 1; d <= SIZE; d++) {
      if (!(used & (1 << (d - 1)))) result.push(d)
    }
    return result
  }

  function createEmptyNotes() {
    return Array.from({ length: CELLS }, () => [])
  }

  function toggleNote(notes, index, digit) {
    if (index < 0 || index >= CELLS || digit < 1 || digit > SIZE) return notes
    const next = notes.slice()
    const current = Array.isArray(notes[index]) ? notes[index] : Array.from(notes[index] || [])
    if (current.includes(digit)) {
      next[index] = current.filter(d => d !== digit)
    } else {
      next[index] = [...current, digit].sort((a, b) => a - b)
    }
    return next
  }

  function clearPeerNotes(notes, index, digit) {
    if (index < 0 || index >= CELLS || digit < 1 || digit > SIZE) return notes
    const next = notes.slice()
    const targets = [index, ...PEERS[index]]
    for (let k = 0; k < targets.length; k++) {
      const idx = targets[k]
      const current = Array.isArray(next[idx]) ? next[idx] : Array.from(next[idx] || [])
      if (current.includes(digit)) {
        next[idx] = current.filter(d => d !== digit)
      }
    }
    return next
  }

  function getHint(board, solution, selectedIndex = -1) {
    if (!board || !solution || board.length !== CELLS || solution.length !== CELLS) return null
    if (isSolved(board, solution)) return null

    const formatCell = idx => `hàng ${ROW[idx] + 1}, cột ${COL[idx] + 1}`

    if (selectedIndex >= 0 && selectedIndex < CELLS && board[selectedIndex] !== solution[selectedIndex]) {
      const digit = solution[selectedIndex]
      if (board[selectedIndex] !== 0) {
        return {
          index: selectedIndex,
          digit,
          reason: `Ô đang chọn (${formatCell(selectedIndex)}) chưa đúng — đổi thành số ${digit}.`,
        }
      }
      const cands = getCandidates(board, selectedIndex)
      if (cands.length === 1 && cands[0] === digit) {
        return {
          index: selectedIndex,
          digit,
          reason: `Ô đang chọn (${formatCell(selectedIndex)}) chỉ còn duy nhất số ${digit} hợp lệ.`,
        }
      }
      return {
        index: selectedIndex,
        digit,
        reason: `Điền số ${digit} vào ô đang chọn (${formatCell(selectedIndex)}).`,
      }
    }

    let bestIdx = -1
    let bestCount = SIZE + 1
    for (let i = 0; i < CELLS; i++) {
      if (board[i] !== 0) continue
      const cands = getCandidates(board, i)
      const count = cands.length
      if (count > 0 && count < bestCount) {
        bestCount = count
        bestIdx = i
        if (count === 1) break
      }
    }

    if (bestIdx === -1) {
      for (let i = 0; i < CELLS; i++) {
        if (board[i] !== solution[i]) {
          bestIdx = i
          break
        }
      }
    }

    if (bestIdx === -1) return null

    const digit = solution[bestIdx]
    if (board[bestIdx] !== 0) {
      return {
        index: bestIdx,
        digit,
        reason: `Ô ${formatCell(bestIdx)} đang sai — đổi thành số ${digit}.`,
      }
    }

    const cands = getCandidates(board, bestIdx)
    if (cands.length === 1 && cands[0] === digit) {
      return {
        index: bestIdx,
        digit,
        reason: `Ô ${formatCell(bestIdx)} chỉ còn duy nhất số ${digit} hợp lệ.`,
      }
    }

    return {
      index: bestIdx,
      digit,
      reason: `Ô ${formatCell(bestIdx)} có ít lựa chọn nhất — điền số ${digit}.`,
    }
  }

  function isSolved(board, solution) {
    if (!board || board.length !== CELLS) return false
    for (let i = 0; i < CELLS; i++) {
      const v = board[i]
      if (v < 1 || v > SIZE) return false
      if (solution && v !== solution[i]) return false
    }
    return solution ? true : getConflicts(board).size === 0
  }

  function getRemainingCounts(board) {
    const counts = Object.fromEntries(Array.from({ length: SIZE }, (_, i) => [i + 1, SIZE]))
    if (!board) return counts
    for (let i = 0; i < board.length; i++) {
      const v = board[i]
      if (v >= 1 && v <= SIZE && counts[v] > 0) {
        counts[v]--
      }
    }
    return counts
  }

  return { size: SIZE, solveBoard, countSolutions, generatePuzzle, getConflicts, getCandidates, createEmptyNotes, toggleNote, clearPeerNotes, getHint, isSolved, getRemainingCounts, isPeer }
}

export const ENGINES = Object.fromEntries(KINDS.map(k => [k.id, createEngine(k)]))
export const {
  solveBoard,
  countSolutions,
  generatePuzzle,
  getConflicts,
  getCandidates,
  createEmptyNotes,
  toggleNote,
  clearPeerNotes,
  getHint,
  isSolved,
  getRemainingCounts,
  isPeer,
} = ENGINES.classic
