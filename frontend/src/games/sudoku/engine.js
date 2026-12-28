export const DIFFICULTIES = [
  { id: 'easy', label: 'Dễ', clues: 42 },
  { id: 'medium', label: 'Trung bình', clues: 34 },
  { id: 'hard', label: 'Khó', clues: 28 },
  { id: 'expert', label: 'Chuyên gia', clues: 23 },
]

export const DIFFICULTY_MAP = Object.fromEntries(DIFFICULTIES.map(d => [d.id, d]))

const ROW = new Uint8Array(81)
const COL = new Uint8Array(81)
const BOX = new Uint8Array(81)
const PEERS = Array.from({ length: 81 }, () => [])

for (let i = 0; i < 81; i++) {
  const r = Math.floor(i / 9)
  const c = i % 9
  const b = Math.floor(r / 3) * 3 + Math.floor(c / 3)
  ROW[i] = r
  COL[i] = c
  BOX[i] = b
}

for (let i = 0; i < 81; i++) {
  const set = new Set()
  const r = ROW[i]
  const c = COL[i]
  const br = Math.floor(r / 3) * 3
  const bc = Math.floor(c / 3) * 3
  for (let k = 0; k < 9; k++) {
    set.add(r * 9 + k)
    set.add(k * 9 + c)
    set.add((br + Math.floor(k / 3)) * 9 + (bc + (k % 3)))
  }
  set.delete(i)
  PEERS[i] = [...set]
}

const POPCOUNT = new Uint8Array(512)
for (let m = 1; m < 512; m++) {
  POPCOUNT[m] = POPCOUNT[m >> 1] + (m & 1)
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

function initState(board) {
  if (!board || board.length !== 81) return null
  const grid = new Uint8Array(81)
  const rowMask = new Uint16Array(9)
  const colMask = new Uint16Array(9)
  const boxMask = new Uint16Array(9)

  for (let i = 0; i < 81; i++) {
    const v = board[i] | 0
    if (v < 0 || v > 9) return null
    grid[i] = v
    if (v !== 0) {
      const bit = 1 << (v - 1)
      const r = ROW[i]
      const c = COL[i]
      const b = BOX[i]
      if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) {
        return null
      }
      rowMask[r] |= bit
      colMask[c] |= bit
      boxMask[b] |= bit
    }
  }

  return { grid, rowMask, colMask, boxMask }
}

function findMRVCell(grid, rowMask, colMask, boxMask) {
  let bestIdx = -1
  let bestMask = 0
  let bestCount = 10

  for (let i = 0; i < 81; i++) {
    if (grid[i] !== 0) continue
    const used = rowMask[ROW[i]] | colMask[COL[i]] | boxMask[BOX[i]]
    const avail = (~used) & 0x1ff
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

export function solveBoard(board, randomize = false) {
  const state = initState(board)
  if (!state) return null
  const { grid, rowMask, colMask, boxMask } = state

  function backtrack() {
    const { idx, mask } = findMRVCell(grid, rowMask, colMask, boxMask)
    if (idx === -1) return true
    if (mask === 0) return false

    const r = ROW[idx]
    const c = COL[idx]
    const b = BOX[idx]

    if (randomize) {
      const digits = []
      for (let d = 1; d <= 9; d++) {
        if (mask & (1 << (d - 1))) digits.push(d)
      }
      shuffle(digits)
      for (let k = 0; k < digits.length; k++) {
        const d = digits[k]
        const bit = 1 << (d - 1)
        grid[idx] = d
        rowMask[r] |= bit
        colMask[c] |= bit
        boxMask[b] |= bit
        if (backtrack()) return true
        grid[idx] = 0
        rowMask[r] ^= bit
        colMask[c] ^= bit
        boxMask[b] ^= bit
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
      if (backtrack()) return true
      grid[idx] = 0
      rowMask[r] ^= bit
      colMask[c] ^= bit
      boxMask[b] ^= bit
    }
    return false
  }

  return backtrack() ? Array.from(grid) : null
}

export function countSolutions(board, limit = 2) {
  if (limit <= 0) return 0
  const state = initState(board)
  if (!state) return 0
  const { grid, rowMask, colMask, boxMask } = state
  let count = 0

  function backtrack() {
    if (count >= limit) return
    const { idx, mask } = findMRVCell(grid, rowMask, colMask, boxMask)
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
      backtrack()
      grid[idx] = 0
      rowMask[r] ^= bit
      colMask[c] ^= bit
      boxMask[b] ^= bit
      if (count >= limit) return
    }
  }

  backtrack()
  return count
}

function generateSolvedBoard() {
  const board = new Array(81).fill(0)
  for (let box = 0; box < 9; box += 4) {
    const br = Math.floor(box / 3) * 3
    const bc = (box % 3) * 3
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])
    for (let k = 0; k < 9; k++) {
      board[(br + Math.floor(k / 3)) * 9 + (bc + (k % 3))] = digits[k]
    }
  }
  return solveBoard(board, true)
}

export function generatePuzzle(difficulty = 'medium') {
  const key = typeof difficulty === 'string' ? difficulty : difficulty?.id
  const config = DIFFICULTY_MAP[key] || DIFFICULTY_MAP.medium
  const solution = generateSolvedBoard()
  const puzzle = solution.slice()
  const indices = shuffle(Array.from({ length: 81 }, (_, i) => i))

  let clues = 81
  for (let i = 0; i < indices.length && clues > config.clues; i++) {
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

export function getConflicts(board) {
  const conflicts = new Set()
  if (!board || board.length !== 81) return conflicts

  for (let i = 0; i < 81; i++) {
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

export function getCandidates(board, index) {
  if (!board || index < 0 || index >= 81 || board[index] !== 0) return []
  let used = 0
  const peers = PEERS[index]
  for (let k = 0; k < peers.length; k++) {
    const v = board[peers[k]]
    if (v >= 1 && v <= 9) used |= 1 << (v - 1)
  }
  const result = []
  for (let d = 1; d <= 9; d++) {
    if (!(used & (1 << (d - 1)))) result.push(d)
  }
  return result
}

export function createEmptyNotes() {
  return Array.from({ length: 81 }, () => [])
}

export function toggleNote(notes, index, digit) {
  if (index < 0 || index >= 81 || digit < 1 || digit > 9) return notes
  const next = notes.slice()
  const current = Array.isArray(notes[index]) ? notes[index] : Array.from(notes[index] || [])
  if (current.includes(digit)) {
    next[index] = current.filter(d => d !== digit)
  } else {
    next[index] = [...current, digit].sort((a, b) => a - b)
  }
  return next
}

export function clearPeerNotes(notes, index, digit) {
  if (index < 0 || index >= 81 || digit < 1 || digit > 9) return notes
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

export function getHint(board, solution, selectedIndex = -1) {
  if (!board || !solution || board.length !== 81 || solution.length !== 81) return null
  if (isSolved(board, solution)) return null

  const formatCell = idx => `hàng ${ROW[idx] + 1}, cột ${COL[idx] + 1}`

  if (selectedIndex >= 0 && selectedIndex < 81 && board[selectedIndex] !== solution[selectedIndex]) {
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
  let bestCount = 10
  for (let i = 0; i < 81; i++) {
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
    for (let i = 0; i < 81; i++) {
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

export function isSolved(board, solution) {
  if (!board || board.length !== 81) return false
  for (let i = 0; i < 81; i++) {
    const v = board[i]
    if (v < 1 || v > 9) return false
    if (solution && v !== solution[i]) return false
  }
  return solution ? true : getConflicts(board).size === 0
}

export function getRemainingCounts(board) {
  const counts = { 1: 9, 2: 9, 3: 9, 4: 9, 5: 9, 6: 9, 7: 9, 8: 9, 9: 9 }
  if (!board) return counts
  for (let i = 0; i < board.length; i++) {
    const v = board[i]
    if (v >= 1 && v <= 9 && counts[v] > 0) {
      counts[v]--
    }
  }
  return counts
}
