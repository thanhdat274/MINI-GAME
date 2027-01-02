// Luật chơi Nối ống nước — hàm thuần, không phụ thuộc React hay DOM.

export const N = 1
export const E = 2
export const S = 4
export const W = 8

export const DIRS = [
  { bit: N, dr: -1, dc: 0, opp: S },
  { bit: E, dr: 0, dc: 1, opp: W },
  { bit: S, dr: 1, dc: 0, opp: N },
  { bit: W, dr: 0, dc: -1, opp: E },
]

export const SIZES = [5, 6, 7]

export function rotateMask(mask, steps = 1) {
  let m = mask & 15
  const k = ((steps % 4) + 4) % 4
  for (let i = 0; i < k; i++) {
    let next = 0
    if (m & N) next |= E
    if (m & E) next |= S
    if (m & S) next |= W
    if (m & W) next |= N
    m = next
  }
  return m
}

export function classifyPipe(mask) {
  const m = mask & 15
  const count = ((m & N) ? 1 : 0) + ((m & E) ? 1 : 0) + ((m & S) ? 1 : 0) + ((m & W) ? 1 : 0)
  if (count === 1) return 'end'
  if (count === 4) return 'cross'
  if (count === 3) return 'tee'
  if (m === (N | S) || m === (E | W)) return 'straight'
  return 'corner'
}

export function computeWaterFlow(board, source, sink) {
  const size = board.length
  const watered = new Set()
  const queue = [[source.r, source.c]]
  watered.add(`${source.r},${source.c}`)

  while (queue.length > 0) {
    const [r, c] = queue.shift()
    const cell = board[r][c]
    for (const d of DIRS) {
      if (!(cell.mask & d.bit)) continue
      const nr = r + d.dr
      const nc = c + d.dc
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
      const key = `${nr},${nc}`
      if (watered.has(key)) continue
      const neighbor = board[nr][nc]
      if (neighbor.mask & d.opp) {
        watered.add(key)
        queue.push([nr, nc])
      }
    }
  }

  return {
    watered,
    reachedSink: watered.has(`${sink.r},${sink.c}`),
  }
}

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function createGame(size = 5, rng = Math.random) {
  const n = SIZES.includes(size) ? size : 5
  const source = { r: Math.floor(rng() * n), c: 0 }
  const sink = { r: Math.floor(rng() * n), c: n - 1 }

  // 1. Tạo cây khung ngẫu nhiên phủ toàn bộ bàn bằng DFS để đảm bảo 100% có đường nối từ nguồn đến đích.
  const masks = Array.from({ length: n }, () => Array(n).fill(0))
  const visited = Array.from({ length: n }, () => Array(n).fill(false))

  function dfs(r, c) {
    visited[r][c] = true
    const dirs = shuffleInPlace([...DIRS], rng)
    for (const d of dirs) {
      const nr = r + d.dr
      const nc = c + d.dc
      if (nr < 0 || nr >= n || nc < 0 || nc >= n || visited[nr][nc]) continue
      masks[r][c] |= d.bit
      masks[nr][nc] |= d.opp
      dfs(nr, nc)
    }
  }
  dfs(source.r, source.c)

  // 2. Thêm một ít nhánh phụ (~12%) để có thêm ống chữ T và ngã tư, nhưng không làm nguồn/đích quá nhiều đầu.
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if ((r === source.r && c === source.c) || (r === sink.r && c === sink.c)) continue
      for (const d of [DIRS[1], DIRS[2]]) {
        const nr = r + d.dr
        const nc = c + d.dc
        if (nr >= n || nc >= n) continue
        if ((nr === source.r && nc === source.c) || (nr === sink.r && nc === sink.c)) continue
        if (!(masks[r][c] & d.bit) && rng() < 0.14) {
          masks[r][c] |= d.bit
          masks[nr][nc] |= d.opp
        }
      }
    }
  }

  // 3. Xây dựng bàn chơi và xoay ngẫu nhiên các ô không cố định.
  const board = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => {
      const isSource = r === source.r && c === source.c
      const isSink = r === sink.r && c === sink.c
      const fixed = isSource || isSink
      const solvedMask = masks[r][c]
      const type = classifyPipe(solvedMask)
      let rot = 0
      if (!fixed && type !== 'cross') {
        const choices = type === 'straight' ? [1] : [1, 2, 3]
        // 80% xoay lệch khỏi đáp án, 20% giữ nguyên để bàn tự nhiên
        rot = rng() < 0.8 ? choices[Math.floor(rng() * choices.length)] : 0
      }
      const mask = rotateMask(solvedMask, rot)
      return {
        r,
        c,
        type,
        solvedMask,
        mask,
        rot,
        fixed,
        isSource,
        isSink,
      }
    })
  )

  // Đảm bảo bàn mới tạo chưa ở trạng thái thắng sẵn
  let flow = computeWaterFlow(board, source, sink)
  if (flow.reachedSink) {
    for (let r = 0; r < n && flow.reachedSink; r++) {
      for (let c = 0; c < n && flow.reachedSink; c++) {
        const cell = board[r][c]
        if (!cell.fixed && cell.type !== 'cross') {
          cell.rot = (cell.rot + 1) % 4
          cell.mask = rotateMask(cell.solvedMask, cell.rot)
          flow = computeWaterFlow(board, source, sink)
        }
      }
    }
  }

  return {
    size: n,
    source,
    sink,
    board,
    watered: flow.watered,
    moves: 0,
    status: flow.reachedSink ? 'won' : 'playing',
  }
}

export function rotateCell(state, r, c) {
  if (state.status !== 'playing') return state
  if (r < 0 || r >= state.size || c < 0 || c >= state.size) return state
  const target = state.board[r][c]
  if (target.fixed) return state

  const nextBoard = state.board.map((row, ri) =>
    ri !== r
      ? row
      : row.map((cell, ci) => {
          if (ci !== c) return cell
          const nextRot = (cell.rot + 1) % 4
          return {
            ...cell,
            rot: nextRot,
            mask: rotateMask(cell.solvedMask, nextRot),
          }
        })
  )

  const flow = computeWaterFlow(nextBoard, state.source, state.sink)
  return {
    ...state,
    board: nextBoard,
    watered: flow.watered,
    moves: state.moves + 1,
    status: flow.reachedSink ? 'won' : 'playing',
  }
}
