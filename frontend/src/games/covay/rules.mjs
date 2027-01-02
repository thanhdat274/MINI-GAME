export const EMPTY = 0
export const BLACK = 1
export const WHITE = 2
export const KOMI = 5.5
export const SIZES = [9, 13]

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

const DIAGS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
]

export function opponent(color) {
  return color === BLACK ? WHITE : BLACK
}

export function starPoints(size) {
  if (size === 13) {
    return [
      [3, 3],
      [3, 9],
      [6, 6],
      [9, 3],
      [9, 9],
    ]
  }
  return [
    [2, 2],
    [2, 6],
    [4, 4],
    [6, 2],
    [6, 6],
  ]
}

export function boardKey(board) {
  return board.join('')
}

export function getGroup(board, size, r, c) {
  if (r < 0 || r >= size || c < 0 || c >= size) {
    return { color: EMPTY, stones: [], liberties: [] }
  }
  const startIdx = r * size + c
  const color = board[startIdx]
  if (color === EMPTY) {
    return { color: EMPTY, stones: [], liberties: [] }
  }

  const visited = new Uint8Array(size * size)
  const libSeen = new Uint8Array(size * size)
  const stack = [startIdx]
  visited[startIdx] = 1

  const stones = []
  const liberties = []

  while (stack.length > 0) {
    const idx = stack.pop()
    const cr = Math.floor(idx / size)
    const cc = idx % size
    stones.push([cr, cc])

    for (let i = 0; i < 4; i++) {
      const nr = cr + DIRS[i][0]
      const nc = cc + DIRS[i][1]
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
      const nIdx = nr * size + nc
      const val = board[nIdx]
      if (val === EMPTY) {
        if (!libSeen[nIdx]) {
          libSeen[nIdx] = 1
          liberties.push([nr, nc])
        }
      } else if (val === color && !visited[nIdx]) {
        visited[nIdx] = 1
        stack.push(nIdx)
      }
    }
  }

  return { color, stones, liberties }
}

export function freshGame(size = 9) {
  const s = SIZES.includes(size) ? size : 9
  const board = new Array(s * s).fill(EMPTY)
  return {
    size: s,
    board,
    turn: BLACK,
    captures: { [BLACK]: 0, [WHITE]: 0 },
    prevBoardKey: null,
    boardKey: boardKey(board),
    passes: 0,
    lastMove: null,
    moveCount: 0,
    done: false,
    winner: null,
    endReason: null,
    score: null,
  }
}

export function checkMove(state, r, c) {
  if (!state || state.done) return { ok: false, reason: 'done' }
  const { size, board, turn, prevBoardKey } = state
  if (r < 0 || r >= size || c < 0 || c >= size) {
    return { ok: false, reason: 'bounds' }
  }
  const idx = r * size + c
  if (board[idx] !== EMPTY) {
    return { ok: false, reason: 'occupied' }
  }

  const nextBoard = board.slice()
  nextBoard[idx] = turn
  const opp = opponent(turn)
  const captured = []
  const capturedSeen = new Uint8Array(size * size)

  for (let i = 0; i < 4; i++) {
    const nr = r + DIRS[i][0]
    const nc = c + DIRS[i][1]
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
    const nIdx = nr * size + nc
    if (nextBoard[nIdx] === opp && !capturedSeen[nIdx]) {
      const grp = getGroup(nextBoard, size, nr, nc)
      if (grp.liberties.length === 0) {
        for (const [sr, sc] of grp.stones) {
          const sIdx = sr * size + sc
          if (!capturedSeen[sIdx]) {
            capturedSeen[sIdx] = 1
            nextBoard[sIdx] = EMPTY
            captured.push([sr, sc])
          }
        }
      }
    }
  }

  const ownGroup = getGroup(nextBoard, size, r, c)
  if (ownGroup.liberties.length === 0) {
    return { ok: false, reason: 'suicide' }
  }

  const nextKey = boardKey(nextBoard)
  if (prevBoardKey !== null && nextKey === prevBoardKey) {
    return { ok: false, reason: 'ko' }
  }

  return { ok: true, board: nextBoard, boardKey: nextKey, captured, ownGroup }
}

export function playMove(state, r, c) {
  const res = checkMove(state, r, c)
  if (!res.ok) return null

  const color = state.turn
  return {
    ...state,
    board: res.board,
    turn: opponent(color),
    captures: {
      ...state.captures,
      [color]: state.captures[color] + res.captured.length,
    },
    prevBoardKey: state.boardKey,
    boardKey: res.boardKey,
    passes: 0,
    lastMove: { type: 'play', r, c, color, captured: res.captured },
    moveCount: state.moveCount + 1,
    done: false,
    winner: null,
    endReason: null,
    score: null,
  }
}

export function scoreBoard(board, size, komi = KOMI) {
  let blackStones = 0
  let whiteStones = 0
  let blackTerritory = 0
  let whiteTerritory = 0
  let neutral = 0
  const territoryMap = new Array(size * size).fill(EMPTY)
  const visited = new Uint8Array(size * size)

  for (let i = 0; i < size * size; i++) {
    if (board[i] === BLACK) {
      blackStones++
    } else if (board[i] === WHITE) {
      whiteStones++
    } else if (!visited[i]) {
      const stack = [i]
      visited[i] = 1
      const region = []
      let touchesBlack = false
      let touchesWhite = false

      while (stack.length > 0) {
        const cur = stack.pop()
        region.push(cur)
        const cr = Math.floor(cur / size)
        const cc = cur % size

        for (let d = 0; d < 4; d++) {
          const nr = cr + DIRS[d][0]
          const nc = cc + DIRS[d][1]
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
          const nIdx = nr * size + nc
          const v = board[nIdx]
          if (v === EMPTY) {
            if (!visited[nIdx]) {
              visited[nIdx] = 1
              stack.push(nIdx)
            }
          } else if (v === BLACK) {
            touchesBlack = true
          } else if (v === WHITE) {
            touchesWhite = true
          }
        }
      }

      if (touchesBlack && !touchesWhite) {
        blackTerritory += region.length
        for (const idx of region) territoryMap[idx] = BLACK
      } else if (touchesWhite && !touchesBlack) {
        whiteTerritory += region.length
        for (const idx of region) territoryMap[idx] = WHITE
      } else {
        neutral += region.length
      }
    }
  }

  const black = blackStones + blackTerritory
  const white = whiteStones + whiteTerritory + komi
  const winner = black > white ? BLACK : WHITE
  const margin = Math.round(Math.abs(black - white) * 10) / 10

  return {
    black,
    white,
    blackStones,
    whiteStones,
    blackTerritory,
    whiteTerritory,
    neutral,
    komi,
    winner,
    margin,
    territoryMap,
  }
}

export function passTurn(state) {
  if (!state || state.done) return null
  const color = state.turn
  const passes = state.passes + 1

  if (passes >= 2) {
    const score = scoreBoard(state.board, state.size, KOMI)
    return {
      ...state,
      turn: opponent(color),
      prevBoardKey: state.boardKey,
      passes,
      lastMove: { type: 'pass', color },
      moveCount: state.moveCount + 1,
      done: true,
      winner: score.winner,
      endReason: 'score',
      score,
    }
  }

  return {
    ...state,
    turn: opponent(color),
    prevBoardKey: state.boardKey,
    passes,
    lastMove: { type: 'pass', color },
    moveCount: state.moveCount + 1,
  }
}

// Tính lại điểm sau khi bỏ các quân chết khỏi bàn. Bàn cờ hiển thị vẫn giữ nguyên quân.
export function settleDead(state, dead) {
  if (!state?.done || state.endReason !== 'score') return state
  const gone = new Set(dead)
  const board = state.board.map((v, i) => (gone.has(i) ? EMPTY : v))
  const score = scoreBoard(board, state.size, KOMI)
  return { ...state, dead: [...gone], score, winner: score.winner }
}

// Chạm một quân thì cả cụm đổi giữa sống và chết.
export function toggleDead(state, r, c) {
  const group = getGroup(state.board, state.size, r, c)
  if (!group.stones.length) return state
  const dead = new Set(state.dead)
  const kill = !dead.has(r * state.size + c)
  for (const [y, x] of group.stones) dead[kill ? 'add' : 'delete'](y * state.size + x)
  return settleDead(state, dead)
}

function neighborsOf(size) {
  return Array.from({ length: size * size }, (_, i) => {
    const r = Math.floor(i / size)
    const c = i % size
    return DIRS.filter(([dr, dc]) => r + dr >= 0 && r + dr < size && c + dc >= 0 && c + dc < size)
      .map(([dr, dc]) => (r + dr) * size + c + dc)
  })
}

// Cụm hết khí thì trả về danh sách quân, còn khí thì trả về null.
function chokedGroup(board, near, start, mark, stamp) {
  const color = board[start]
  const stones = [start]
  mark[start] = stamp
  for (let i = 0; i < stones.length; i++) {
    for (const n of near[stones[i]]) {
      if (board[n] === EMPTY) return null
      if (board[n] === color && mark[n] !== stamp) {
        mark[n] = stamp
        stones.push(n)
      }
    }
  }
  return stones
}

// Đoán quân chết: đánh thử ngẫu nhiên nhiều lần tới hết bàn rồi xem cụm nào hầu như không giữ được chỗ.
export function estimateDead(board, size, rng = Math.random, rounds = 60) {
  const area = size * size
  const near = neighborsOf(size)
  const kept = new Float64Array(area)
  const mark = new Int32Array(area)
  let stamp = 0

  for (let round = 0; round < rounds; round++) {
    const b = Uint8Array.from(board)
    let color = round % 2 ? WHITE : BLACK
    let passes = 0
    for (let move = 0; move < area * 3 && passes < 2; move++) {
      const spots = []
      for (let i = 0; i < area; i++) if (b[i] === EMPTY) spots.push(i)
      let placed = false
      while (spots.length && !placed) {
        const at = Math.floor(rng() * spots.length)
        const i = spots[at]
        spots[at] = spots[spots.length - 1]
        spots.pop()
        if (isOwnEye(b, size, Math.floor(i / size), i % size, color)) continue
        b[i] = color
        let took = false
        for (const n of near[i]) {
          if (b[n] === EMPTY || b[n] === color) continue
          const gone = chokedGroup(b, near, n, mark, ++stamp)
          if (gone) {
            took = true
            for (const g of gone) b[g] = EMPTY
          }
        }
        if (!took && chokedGroup(b, near, i, mark, ++stamp)) {
          b[i] = EMPTY
          continue
        }
        placed = true
      }
      passes = placed ? 0 : passes + 1
      color = opponent(color)
    }
    const { territoryMap } = scoreBoard(b, size)
    for (let i = 0; i < area; i++) {
      if (board[i] !== EMPTY && (b[i] || territoryMap[i]) === board[i]) kept[i]++
    }
  }

  const dead = []
  const seen = new Set()
  for (let i = 0; i < area; i++) {
    if (board[i] === EMPTY || seen.has(i)) continue
    const stones = getGroup(board, size, Math.floor(i / size), i % size).stones.map(([r, c]) => r * size + c)
    let sum = 0
    for (const s of stones) {
      seen.add(s)
      sum += kept[s]
    }
    if (sum / stones.length / rounds < 0.3) dead.push(...stones)
  }
  return dead
}

export function resignGame(state, color = state?.turn) {
  if (!state || state.done) return null
  const winner = opponent(color)
  return {
    ...state,
    done: true,
    winner,
    endReason: 'resign',
    score: scoreBoard(state.board, state.size, KOMI),
    lastMove: { type: 'resign', color },
  }
}

export function isOwnEye(board, size, r, c, color) {
  if (board[r * size + c] !== EMPTY) return false

  for (let i = 0; i < 4; i++) {
    const nr = r + DIRS[i][0]
    const nc = c + DIRS[i][1]
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
    if (board[nr * size + nc] !== color) return false
  }

  let diagTotal = 0
  let diagOwn = 0
  for (let i = 0; i < 4; i++) {
    const nr = r + DIAGS[i][0]
    const nc = c + DIAGS[i][1]
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
    diagTotal++
    if (board[nr * size + nc] === color) diagOwn++
  }

  // Ở góc hoặc cạnh cần toàn bộ đường chéo là quân mình; ở giữa cần ít nhất 3/4.
  return diagTotal < 4 ? diagOwn === diagTotal : diagOwn >= 3
}

function scoreMoveHeuristic(state, r, c, res, hoshiSet, level) {
  const { size, board, turn, moveCount } = state
  const opp = opponent(turn)
  const nextBoard = res.board
  const ownGroup = res.ownGroup
  const capturedCount = res.captured.length
  let score = 0

  // 1. Ăn quân địch
  if (capturedCount > 0) {
    score += 48 * capturedCount + (capturedCount >= 2 ? 24 : 0)
  }

  // 2. Cứu nhóm quân mình đang bị atari (còn 1 khí) trước nước đi này
  const ownSeenBefore = new Set()
  const oppSeenBefore = new Set()
  let adjacentOwnGroups = 0
  let adjacentOppGroups = 0

  for (let i = 0; i < 4; i++) {
    const nr = r + DIRS[i][0]
    const nc = c + DIRS[i][1]
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
    const nIdx = nr * size + nc
    const val = board[nIdx]
    if (val === turn && !ownSeenBefore.has(nIdx)) {
      const grp = getGroup(board, size, nr, nc)
      for (const [sr, sc] of grp.stones) ownSeenBefore.add(sr * size + sc)
      adjacentOwnGroups++
      if (grp.liberties.length === 1) {
        if (ownGroup.liberties.length >= 2) {
          score += 36 + grp.stones.length * 10
        } else {
          score -= 18
        }
      } else if (grp.liberties.length === 2 && ownGroup.liberties.length >= 3) {
        score += 10 + grp.stones.length * 2
      }
    } else if (val === opp && !oppSeenBefore.has(nIdx)) {
      const grp = getGroup(board, size, nr, nc)
      for (const [sr, sc] of grp.stones) oppSeenBefore.add(sr * size + sc)
      adjacentOppGroups++
    }
  }

  // 3. Tấn công / dọa atari nhóm địch trên bàn cờ mới
  const oppSeenAfter = new Set()
  for (let i = 0; i < 4; i++) {
    const nr = r + DIRS[i][0]
    const nc = c + DIRS[i][1]
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue
    const nIdx = nr * size + nc
    if (nextBoard[nIdx] === opp && !oppSeenAfter.has(nIdx)) {
      const grp = getGroup(nextBoard, size, nr, nc)
      for (const [sr, sc] of grp.stones) oppSeenAfter.add(sr * size + sc)
      if (grp.liberties.length === 1) {
        score += 28 + grp.stones.length * 9
      } else if (grp.liberties.length === 2) {
        score += 9 + grp.stones.length * 2
      }
    }
  }

  // 4. Tránh tự atari (nhóm mới chỉ còn 1 khí và không ăn được quân)
  if (ownGroup.liberties.length === 1) {
    if (capturedCount === 0) {
      score -= 62 + ownGroup.stones.length * 10
    } else if (capturedCount === 1 && ownGroup.stones.length === 1) {
      // Snapback / Ko: nhẹ tay hơn một chút
      score -= 6
    }
  } else if (ownGroup.liberties.length === 2 && capturedCount === 0) {
    score -= 3
  } else if (ownGroup.liberties.length >= 3) {
    score += 5
  }

  // 5. Nối quân mình hoặc cắt quân địch
  if (adjacentOwnGroups >= 2) score += 13
  if (adjacentOppGroups >= 2) score += 14

  // 6. Khai cuộc: ưu tiên điểm sao (hoshi), đường 3-4, tránh biên 1 sớm
  const edgeDist = Math.min(r, c, size - 1 - r, size - 1 - c)
  const isOpening = moveCount < size * 2.2
  if (hoshiSet.has(r * size + c)) {
    score += isOpening ? 20 : 6
  } else if (edgeDist === 2 || (size === 13 && edgeDist === 3)) {
    score += isOpening ? 11 : 4
  } else if (edgeDist === 0) {
    score -= isOpening ? 16 : 6
  } else if (edgeDist === 1) {
    score += isOpening ? 1 : 2
  }

  // 7. Chiến đấu cục bộ (kề hoặc chéo với quân có sẵn)
  let nearStones = 0
  for (let i = 0; i < 4; i++) {
    const nr = r + DIRS[i][0]
    const nc = c + DIRS[i][1]
    if (nr >= 0 && nr < size && nc >= 0 && nc < size && board[nr * size + nc] !== EMPTY) {
      nearStones += 2
    }
    const dr = r + DIAGS[i][0]
    const dc = c + DIAGS[i][1]
    if (dr >= 0 && dr < size && dc >= 0 && dc < size && board[dr * size + dc] !== EMPTY) {
      nearStones += 1
    }
  }
  if (nearStones > 0) {
    score += Math.min(12, nearStones * 2.5)
  }

  // Khuyến khích phản ứng gần nước đi cuối của đối thủ
  if (state.lastMove && state.lastMove.type === 'play') {
    const dist = Math.abs(r - state.lastMove.r) + Math.abs(c - state.lastMove.c)
    if (dist <= 2) score += 7
    else if (dist <= 3) score += 3
  }

  if (level === 'kho' && moveCount >= size * size * 0.35) {
    const afterScore = scoreBoard(nextBoard, size, KOMI)
    const diff = turn === BLACK ? afterScore.black - afterScore.white : afterScore.white - afterScore.black
    score += diff * 1.4
  }

  return score
}

export function chooseBotMove(state, level = 'vua') {
  if (!state || state.done) return { type: 'pass' }

  const { size, board, turn, passes, moveCount } = state
  const hoshiSet = new Set(starPoints(size).map(([r, c]) => r * size + c))
  const candidates = []

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (board[r * size + c] !== EMPTY) continue
      if (isOwnEye(board, size, r, c, turn)) continue
      const res = checkMove(state, r, c)
      if (!res.ok) continue
      candidates.push({ r, c, res })
    }
  }

  if (candidates.length === 0) {
    return { type: 'pass' }
  }

  // Nếu đã chơi rất dài mà không còn nước tốt, hoặc đối thủ vừa pass và mình đang dẫn điểm
  const curScore = scoreBoard(board, size, KOMI)
  const curLead = turn === BLACK ? curScore.black - curScore.white : curScore.white - curScore.black

  if (level === 'de') {
    // Dễ: tránh tự atari lộ liễu, chọn ngẫu nhiên có ưu tiên nhẹ cho ăn quân và nước gần
    const safe = candidates.filter(
      m => m.res.ownGroup.liberties.length >= 2 || m.res.captured.length > 0
    )
    const pool = safe.length > 0 ? safe : candidates
    if (passes >= 1 && (safe.length === 0 || (curLead > 0 && moveCount >= size * 3))) {
      return { type: 'pass' }
    }
    if (moveCount >= size * size * 1.35) {
      return { type: 'pass' }
    }
    const scored = pool.map(m => ({
      m,
      s:
        m.res.captured.length * 18 +
        (hoshiSet.has(m.r * size + m.c) ? 6 : 0) +
        Math.random() * 24,
    }))
    scored.sort((a, b) => b.s - a.s)
    const pick = scored[0].m
    return { type: 'play', r: pick.r, c: pick.c }
  }

  const scored = candidates.map(m => ({
    m,
    s: scoreMoveHeuristic(state, m.r, m.c, m.res, hoshiSet, level),
  }))
  scored.sort((a, b) => b.s - a.s)

  // Nếu tất cả nước đều âm nặng (chỉ còn tự atari vô ích), bỏ lượt
  if (scored[0].s < -25) {
    return { type: 'pass' }
  }

  // Nếu đối thủ vừa bỏ lượt, kiểm tra xem nước tốt nhất có thực sự đáng đi không
  if (passes >= 1) {
    const best = scored[0]
    if (curLead > 0 && best.s < 18 && best.m.res.captured.length === 0) {
      return { type: 'pass' }
    }
    if (moveCount >= size * size * 1.2 && best.s < 12) {
      return { type: 'pass' }
    }
  }

  if (level === 'kho') {
    // Khó: xem trước 1 nước phản công của đối thủ trên top 8 ứng viên
    const topK = scored.slice(0, 8)
    let bestChoice = topK[0]
    let bestAdjusted = -Infinity

    for (const item of topK) {
      const nextState = playMove(state, item.m.r, item.m.c)
      if (!nextState) continue

      let maxOppThreat = 0
      // Quét các ô trống kề nhóm vừa đặt hoặc kề khu vực vừa đánh để phát hiện phản đòn ăn quân
      const opp = nextState.turn
      const checked = new Set()
      for (const [lr, lc] of item.m.res.ownGroup.liberties) {
        const key = lr * size + lc
        if (checked.has(key)) continue
        checked.add(key)
        const reply = checkMove(nextState, lr, lc)
        if (reply.ok) {
          let threat = reply.captured.length * 46
          if (reply.ownGroup.liberties.length >= 2) {
            // Kiểm tra xem đối thủ có đặt atari vào nhóm ta không
            const afterOwn = getGroup(reply.board, size, item.m.r, item.m.c)
            if (afterOwn.color === turn && afterOwn.liberties.length === 1) {
              threat += 20 + afterOwn.stones.length * 6
            }
          }
          if (threat > maxOppThreat) maxOppThreat = threat
        }
      }

      const adjusted = item.s - maxOppThreat * 0.75 + Math.random() * 1.5
      if (adjusted > bestAdjusted) {
        bestAdjusted = adjusted
        bestChoice = item
      }
    }

    if (bestAdjusted < -25) return { type: 'pass' }
    return { type: 'play', r: bestChoice.m.r, c: bestChoice.m.c }
  }

  // Vừa: chọn ngẫu nhiên có trọng số trong top 3 ứng viên tốt nhất
  const top = scored.slice(0, Math.min(3, scored.length))
  const cutoff = top[0].s - 10
  const viable = top.filter(x => x.s >= cutoff)
  const pick = viable[Math.floor(Math.random() * viable.length)].m
  return { type: 'play', r: pick.r, c: pick.c }
}
