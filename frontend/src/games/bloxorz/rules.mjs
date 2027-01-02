// Luật chơi Lăn khối gỗ vào lỗ (Bloxorz) — hàm thuần, không phụ thuộc DOM/React.

export const DIRS = ['up', 'down', 'left', 'right']

// 12 màn thiết kế sẵn từ Dễ đến Khó.
// Ký hiệu bản đồ:
// '.' = khoảng trống (rơi)
// '#' = gạch đá thường
// 'S' = ô xuất phát (gạch đá)
// 'G' = ô đích (chỉ thắng khi đứng thẳng)
// 'O' = gạch cam yếu (rơi nếu đứng thẳng lên)
// 'B' = cầu (mặc định đóng, mở khi kích hoạt công tắc)
// 'x' = công tắc mềm (chạm là bật/tắt cầu)
// 'X' = công tắc cứng (đứng thẳng mới bật/tắt cầu)
export const LEVELS = [
  {
    id: 1,
    name: 'Bước đầu tiên',
    difficulty: 'Dễ',
    map: [
      '###.......',
      '#S####....',
      '#########.',
      '.########.',
      '.....##G#.',
      '......###.',
    ],
    switches: [],
  },
  {
    id: 2,
    name: 'Khúc cua chữ L',
    difficulty: 'Dễ',
    map: [
      '####......',
      '#S##......',
      '####......',
      '..####....',
      '..#######.',
      '.....##G#.',
      '.....####.',
    ],
    switches: [],
  },
  {
    id: 3,
    name: 'Cây cầu hẹp',
    difficulty: 'Dễ',
    map: [
      '####......',
      '#S########',
      '####..####',
      '......#G##',
      '......####',
    ],
    switches: [],
  },
  {
    id: 4,
    name: 'Đường vòng',
    difficulty: 'Dễ',
    map: [
      '....######',
      '....##..##',
      '#####...##',
      '#S###..###',
      '#####..#G#',
      '.......###',
    ],
    switches: [],
  },
  {
    id: 5,
    name: 'Gạch cam dễ vỡ',
    difficulty: 'Thường',
    map: [
      '###OOO###.',
      '#S#OOO###.',
      '###OOO#G#.',
      '......###.',
    ],
    switches: [],
  },
  {
    id: 6,
    name: 'Công tắc đầu tiên',
    difficulty: 'Thường',
    map: [
      '####......',
      '#S##..####',
      '###xBB##G#',
      '####..####',
    ],
    switches: [
      { r: 2, c: 3, hard: false, targets: [[2, 4], [2, 5]] },
    ],
  },
  {
    id: 7,
    name: 'Hai nhịp cầu',
    difficulty: 'Thường',
    map: [
      '####......',
      '#S#x......',
      '####BB####',
      '......##G#',
      '......####',
    ],
    switches: [
      { r: 1, c: 3, hard: false, targets: [[2, 4], [2, 5]] },
    ],
  },
  {
    id: 8,
    name: 'Cầu và gạch yếu',
    difficulty: 'Thường',
    map: [
      '####..####',
      '#S##BB#OO#',
      '###x..#OO#',
      '......##G#',
      '......####',
    ],
    switches: [
      { r: 2, c: 3, hard: false, targets: [[1, 4], [1, 5]] },
    ],
  },
  {
    id: 9,
    name: 'Nút bấm cứng',
    difficulty: 'Khó',
    map: [
      '#####......',
      '#S###......',
      '###X#BB####',
      '#####..##G#',
      '.......####',
    ],
    switches: [
      { r: 2, c: 3, hard: true, targets: [[2, 5], [2, 6]] },
    ],
  },
  {
    id: 10,
    name: 'Sàn cam mê cung',
    difficulty: 'Khó',
    map: [
      '###OOOO###',
      '#S#OOOO###',
      '###OO##G##',
      '...OOOO###',
    ],
    switches: [],
  },
  {
    id: 11,
    name: 'Hai công tắc',
    difficulty: 'Khó',
    map: [
      '####......',
      '#S#xBB####',
      '####..#x##',
      '......#B##',
      '......#B##',
      '......##G#',
      '......####',
    ],
    switches: [
      { r: 1, c: 3, hard: false, targets: [[1, 4], [1, 5]] },
      { r: 2, c: 7, hard: false, targets: [[3, 7], [4, 7]] },
    ],
  },
  {
    id: 12,
    name: 'Thử thách cuối',
    difficulty: 'Khó',
    map: [
      '####..####',
      '#S##..#OO#',
      '###XBB#OO#',
      '####..###x',
      '......#BB#',
      '......##G#',
      '......####',
    ],
    switches: [
      { r: 2, c: 3, hard: true, targets: [[2, 4], [2, 5]] },
      { r: 3, c: 9, hard: false, targets: [[4, 7], [4, 8]] },
    ],
  },
]

export function parseLevel(level) {
  const rows = level.map.length
  const cols = Math.max(...level.map.map(row => row.length))
  const grid = level.map.map(row => row.padEnd(cols, '.').split(''))
  let start = null
  let goal = null
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 'S') start = { r, c }
      if (grid[r][c] === 'G') goal = { r, c }
    }
  }
  return { rows, cols, grid, start, goal, switches: level.switches || [] }
}

export function getOccupiedCells(block) {
  const { r, c, orient } = block
  if (orient === 'U') return [[r, c]]
  if (orient === 'H') return [[r, c], [r, c + 1]]
  return [[r, c], [r + 1, c]]
}

export function rollBlock(block, dir) {
  const { r, c, orient } = block
  if (orient === 'U') {
    if (dir === 'up') return { r: r - 2, c, orient: 'V' }
    if (dir === 'down') return { r: r + 1, c, orient: 'V' }
    if (dir === 'left') return { r, c: c - 2, orient: 'H' }
    if (dir === 'right') return { r, c: c + 1, orient: 'H' }
  } else if (orient === 'H') {
    if (dir === 'up') return { r: r - 1, c, orient: 'H' }
    if (dir === 'down') return { r: r + 1, c, orient: 'H' }
    if (dir === 'left') return { r, c: c - 1, orient: 'U' }
    if (dir === 'right') return { r, c: c + 2, orient: 'U' }
  } else {
    if (dir === 'up') return { r: r - 1, c, orient: 'U' }
    if (dir === 'down') return { r: r + 2, c, orient: 'U' }
    if (dir === 'left') return { r, c: c - 1, orient: 'V' }
    if (dir === 'right') return { r, c: c + 1, orient: 'V' }
  }
  return block
}

export function bridgeKey(r, c) {
  return `${r},${c}`
}

export function createGame(levelIndex = 0) {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex))
  const level = LEVELS[idx]
  const parsed = parseLevel(level)
  return {
    levelIndex: idx,
    level,
    rows: parsed.rows,
    cols: parsed.cols,
    grid: parsed.grid,
    switches: parsed.switches,
    block: { r: parsed.start.r, c: parsed.start.c, orient: 'U' },
    openBridges: [],
    moves: 0,
    history: [],
    status: 'playing', // 'playing' | 'won' | 'fell'
    fellReason: null,  // 'edge' | 'fragile' | null
  }
}

export function stepGame(game, dir) {
  if (game.status !== 'playing') return game
  const nextBlock = rollBlock(game.block, dir)
  const cells = getOccupiedCells(nextBlock)
  const openSet = new Set(game.openBridges)

  // Kiểm tra rơi khỏi bản đồ hoặc cầu đóng
  for (const [r, c] of cells) {
    if (r < 0 || r >= game.rows || c < 0 || c >= game.cols) {
      return {
        ...game,
        block: nextBlock,
        moves: game.moves + 1,
        history: [...game.history, { block: game.block, openBridges: game.openBridges }],
        status: 'fell',
        fellReason: 'edge',
      }
    }
    const tile = game.grid[r][c]
    if (tile === '.' || (tile === 'B' && !openSet.has(bridgeKey(r, c)))) {
      return {
        ...game,
        block: nextBlock,
        moves: game.moves + 1,
        history: [...game.history, { block: game.block, openBridges: game.openBridges }],
        status: 'fell',
        fellReason: 'edge',
      }
    }
  }

  // Kiểm tra đứng thẳng lên gạch cam yếu
  if (nextBlock.orient === 'U') {
    const [r, c] = cells[0]
    if (game.grid[r][c] === 'O') {
      return {
        ...game,
        block: nextBlock,
        moves: game.moves + 1,
        history: [...game.history, { block: game.block, openBridges: game.openBridges }],
        status: 'fell',
        fellReason: 'fragile',
      }
    }
    if (game.grid[r][c] === 'G') {
      return {
        ...game,
        block: nextBlock,
        moves: game.moves + 1,
        history: [...game.history, { block: game.block, openBridges: game.openBridges }],
        status: 'won',
        fellReason: null,
      }
    }
  }

  // Kích hoạt công tắc
  const nextOpen = new Set(openSet)
  for (const sw of game.switches) {
    const hit = sw.hard
      ? nextBlock.orient === 'U' && cells[0][0] === sw.r && cells[0][1] === sw.c
      : cells.some(([r, c]) => r === sw.r && c === sw.c)
    if (hit) {
      for (const [tr, tc] of sw.targets) {
        const k = bridgeKey(tr, tc)
        if (nextOpen.has(k)) nextOpen.delete(k)
        else nextOpen.add(k)
      }
    }
  }

  return {
    ...game,
    block: nextBlock,
    openBridges: [...nextOpen].sort(),
    moves: game.moves + 1,
    history: [...game.history, { block: game.block, openBridges: game.openBridges }],
    status: 'playing',
    fellReason: null,
  }
}

export function undoMove(game) {
  if (game.history.length === 0) return game
  const prev = game.history[game.history.length - 1]
  return {
    ...game,
    block: prev.block,
    openBridges: prev.openBridges,
    moves: Math.max(0, game.moves - 1),
    history: game.history.slice(0, -1),
    status: 'playing',
    fellReason: null,
  }
}

export function resetLevel(game) {
  return createGame(game.levelIndex)
}

// Giải màn bằng BFS để kiểm chứng 100% màn chơi có lời giải và tìm số bước tối ưu.
export function solveLevel(levelIndex) {
  const startGame = createGame(levelIndex)
  const stateKey = g => `${g.block.r},${g.block.c},${g.block.orient}|${g.openBridges.join(';')}`
  const visited = new Set([stateKey(startGame)])
  const queue = [{ game: startGame, path: [] }]

  while (queue.length > 0) {
    const { game, path } = queue.shift()
    for (const dir of DIRS) {
      const next = stepGame(game, dir)
      if (next.status === 'won') {
        return [...path, dir]
      }
      if (next.status === 'playing') {
        const k = stateKey(next)
        if (!visited.has(k)) {
          visited.add(k)
          queue.push({ game: next, path: [...path, dir] })
        }
      }
    }
  }
  return null
}
