// 30 tranh pixel thủ công (5×5, 8×8, 10×10) + trình tạo bàn ngẫu nhiên cho Giải tranh số.

import { computeClues } from './rules.mjs'

function parseGrid(rows) {
  return rows.map(row => [...row].map(ch => (ch === '#' ? 1 : 0)))
}

export const SIZES = [5, 8, 10]

export const PUZZLES = [
  // ===== 5×5 (8 tranh) =====
  {
    id: '5-heart',
    size: 5,
    name: 'Trái tim',
    emoji: '❤️',
    color: '#e11d48',
    grid: parseGrid([
      '.#.#.',
      '#####',
      '#####',
      '.###.',
      '..#..',
    ]),
  },
  {
    id: '5-star',
    size: 5,
    name: 'Ngôi sao',
    emoji: '⭐',
    color: '#eab308',
    grid: parseGrid([
      '..#..',
      '#####',
      '.###.',
      '.###.',
      '.#.#.',
    ]),
  },
  {
    id: '5-arrow',
    size: 5,
    name: 'Mũi tên',
    emoji: '➡️',
    color: '#2563eb',
    grid: parseGrid([
      '..#..',
      '...#.',
      '#####',
      '...#.',
      '..#..',
    ]),
  },
  {
    id: '5-teacup',
    size: 5,
    name: 'Cốc trà',
    emoji: '🍵',
    color: '#16a34a',
    grid: parseGrid([
      '.#.#.',
      '.###.',
      '####.',
      '###.#',
      '.###.',
    ]),
  },
  {
    id: '5-house',
    size: 5,
    name: 'Ngôi nhà',
    emoji: '🏠',
    color: '#ea580c',
    grid: parseGrid([
      '..#..',
      '.###.',
      '#####',
      '#.#.#',
      '#####',
    ]),
  },
  {
    id: '5-music',
    size: 5,
    name: 'Nốt nhạc',
    emoji: '🎵',
    color: '#9333ea',
    grid: parseGrid([
      '..###',
      '..#..',
      '..#..',
      '###..',
      '###..',
    ]),
  },
  {
    id: '5-umbrella',
    size: 5,
    name: 'Chiếc ô',
    emoji: '☂️',
    color: '#0891b2',
    grid: parseGrid([
      '.###.',
      '#####',
      '..#..',
      '..#..',
      '.##..',
    ]),
  },
  {
    id: '5-smile',
    size: 5,
    name: 'Mặt cười',
    emoji: '😊',
    color: '#d97706',
    grid: parseGrid([
      '.#.#.',
      '.#.#.',
      '.....',
      '#...#',
      '.###.',
    ]),
  },

  // ===== 8×8 (8 tranh) =====
  {
    id: '8-cat',
    size: 8,
    name: 'Mèo con',
    emoji: '🐱',
    color: '#ea580c',
    grid: parseGrid([
      '#......#',
      '##....##',
      '########',
      '#.#..#.#',
      '########',
      '###..###',
      '.######.',
      '..####..',
    ]),
  },
  {
    id: '8-fish',
    size: 8,
    name: 'Con cá',
    emoji: '🐟',
    color: '#0284c7',
    grid: parseGrid([
      '...###..',
      '..#####.',
      '#.###.##',
      '########',
      '########',
      '#.######',
      '..#####.',
      '...###..',
    ]),
  },
  {
    id: '8-rocket',
    size: 8,
    name: 'Tên lửa',
    emoji: '🚀',
    color: '#dc2626',
    grid: parseGrid([
      '...##...',
      '..####..',
      '..####..',
      '.##..##.',
      '.######.',
      '########',
      '#..##..#',
      '..#..#..',
    ]),
  },
  {
    id: '8-flower',
    size: 8,
    name: 'Bông hoa',
    emoji: '🌸',
    color: '#db2777',
    grid: parseGrid([
      '..#..#..',
      '.######.',
      '.#.##.#.',
      '.######.',
      '..####..',
      '...##...',
      '.#.##.#.',
      '..####..',
    ]),
  },
  {
    id: '8-crown',
    size: 8,
    name: 'Vương miện',
    emoji: '👑',
    color: '#ca8a04',
    grid: parseGrid([
      '#..##..#',
      '#..##..#',
      '##.##.##',
      '########',
      '########',
      '#.#..#.#',
      '########',
      '########',
    ]),
  },
  {
    id: '8-butterfly',
    size: 8,
    name: 'Bướm',
    emoji: '🦋',
    color: '#7c3aed',
    grid: parseGrid([
      '##....##',
      '###..###',
      '########',
      '.######.',
      '..####..',
      '.######.',
      '###..###',
      '##....##',
    ]),
  },
  {
    id: '8-leaf',
    size: 8,
    name: 'Chiếc lá',
    emoji: '🍃',
    color: '#16a34a',
    grid: parseGrid([
      '.....###',
      '...#####',
      '..######',
      '.#####.#',
      '.####.##',
      '.###.###',
      '.##.....',
      '#.......',
    ]),
  },
  {
    id: '8-lantern',
    size: 8,
    name: 'Đèn lồng',
    emoji: '🏮',
    color: '#e11d48',
    grid: parseGrid([
      '..####..',
      '.######.',
      '###..###',
      '########',
      '########',
      '###..###',
      '.######.',
      '...##...',
    ]),
  },

  // ===== 10×10 (8 tranh) =====
  {
    id: '10-pine',
    size: 10,
    name: 'Cây thông',
    emoji: '🎄',
    color: '#15803d',
    grid: parseGrid([
      '....##....',
      '...####...',
      '..######..',
      '...####...',
      '..######..',
      '.########.',
      '##########',
      '....##....',
      '....##....',
      '...####...',
    ]),
  },
  {
    id: '10-sailboat',
    size: 10,
    name: 'Thuyền buồm',
    emoji: '⛵',
    color: '#0284c7',
    grid: parseGrid([
      '....#.....',
      '....##....',
      '...###....',
      '..####....',
      '.#####....',
      '....#.....',
      '##########',
      '.########.',
      '..######..',
      '#.##..##.#',
    ]),
  },
  {
    id: '10-pho',
    size: 10,
    name: 'Bát phở',
    emoji: '🍜',
    color: '#d97706',
    grid: parseGrid([
      '..#..#..#.',
      '.#..#..#..',
      '..#..#..#.',
      '..........',
      '##########',
      '##########',
      '.########.',
      '..######..',
      '...####...',
      '..######..',
    ]),
  },
  {
    id: '10-nonla',
    size: 10,
    name: 'Nón lá',
    emoji: '👒',
    color: '#ca8a04',
    grid: parseGrid([
      '....##....',
      '...####...',
      '..######..',
      '.########.',
      '##########',
      '##########',
      '.##....##.',
      '..#....#..',
      '...#..#...',
      '....##....',
    ]),
  },
  {
    id: '10-duck',
    size: 10,
    name: 'Chú vịt',
    emoji: '🦆',
    color: '#eab308',
    grid: parseGrid([
      '..###.....',
      '.####.....',
      '##.##.....',
      '.#####....',
      '..###....#',
      '..########',
      '.#########',
      '.#########',
      '..#######.',
      '...#####..',
    ]),
  },
  {
    id: '10-coffee',
    size: 10,
    name: 'Tách cà phê',
    emoji: '☕',
    color: '#92400e',
    grid: parseGrid([
      '..#...#...',
      '...#...#..',
      '..#...#...',
      '.#######..',
      '.########.',
      '.#######.#',
      '.#######.#',
      '.########.',
      '..#####...',
      '.#######..',
    ]),
  },
  {
    id: '10-apple',
    size: 10,
    name: 'Trái táo',
    emoji: '🍎',
    color: '#dc2626',
    grid: parseGrid([
      '.....##...',
      '....#.....',
      '..##..##..',
      '.########.',
      '##########',
      '##########',
      '##########',
      '.########.',
      '..######..',
      '...####...',
    ]),
  },
  {
    id: '10-penguin',
    size: 10,
    name: 'Chim cánh cụt',
    emoji: '🐧',
    color: '#334155',
    grid: parseGrid([
      '...####...',
      '..######..',
      '.##.##.##.',
      '..######..',
      '...####...',
      '..##..##..',
      '.###..###.',
      '.###..###.',
      '..######..',
      '..##..##..',
    ]),
  },
  {id:'5-bolt',size:5,name:'Tia chớp',emoji:'⚡',color:'#ed930e',grid:parseGrid(["..###",".###.","#####","..##.","..#.."])},
  {id:'5-gem',size:5,name:'Viên ngọc',emoji:'💎',color:'#1984c9',grid:parseGrid([".###.","#####","#####",".###.","..#.."])},
  {id:'8-mushroom',size:8,name:'Nấm rừng',emoji:'🍄',color:'#bf303d',grid:parseGrid(["..####..",".######.","##.##.##","########","########","...##...","..####..","..####.."])},
  {id:'8-anchor',size:8,name:'Mỏ neo',emoji:'⚓',color:'#345baf',grid:parseGrid(["...##...","..####..","...##...",".######.","...##...","#..##..#","########","..####.."])},
  {id:'10-castle',size:10,name:'Lâu đài',emoji:'🏰',color:'#7947ce',grid:parseGrid(["#.#....#.#","###.##.###","##########","##########","#.######.#","#.######.#","##########","####..####","###....###","###....###"])},
  {id:'10-robot',size:10,name:'Rô bốt',emoji:'🤖',color:'#067e70',grid:parseGrid(["....##....","....##....",".########.","##########","##..##..##","##..##..##","##########","###....###",".########.","..######.."])},
]

export function puzzlesBySize(size) {
  return PUZZLES.filter(p => p.size === size)
}

export function puzzleById(id) {
  return PUZZLES.find(p => p.id === id) || null
}

const RANDOM_COLORS = ['#7444eb', '#0284c7', '#16a34a', '#e11d48', '#d97706', '#9333ea']

// Mọi cách xếp các cụm `runs` vào một dòng dài n ô.
function arrangements(runs, n) {
  if (!runs.length || runs[0] === 0) return [Array(n).fill(0)]
  const [first, ...rest] = runs
  const tail = rest.reduce((sum, v) => sum + v + 1, 0)
  const out = []
  for (let gap = 0; gap + first + tail <= n; gap++) {
    const head = [...Array(gap).fill(0), ...Array(first).fill(1)]
    if (!rest.length) out.push([...head, ...Array(n - head.length).fill(0)])
    else for (const end of arrangements(rest, n - head.length - 1)) out.push([...head, 0, ...end])
  }
  return out
}

// Suy luận từng hàng, từng cột. Giải được hết nghĩa là tranh chỉ có một đáp án và không phải đoán mò.
export function isLogical(grid) {
  const n = grid.length
  const { rows, cols } = computeClues(grid)
  const lines = [...rows, ...cols].map(runs => arrangements(runs, n))
  const known = Array.from({ length: n }, () => Array(n).fill(-1))
  for (let changed = true; changed;) {
    changed = false
    for (let i = 0; i < 2 * n; i++) {
      const at = k => (i < n ? [i, k] : [k, i - n])
      lines[i] = lines[i].filter(line => line.every((v, k) => {
        const [r, c] = at(k)
        return known[r][c] < 0 || known[r][c] === v
      }))
      for (let k = 0; k < n; k++) {
        const [r, c] = at(k)
        if (known[r][c] >= 0 || !lines[i].every(line => line[k] === lines[i][0][k])) continue
        known[r][c] = lines[i][0][k]
        changed = true
      }
    }
  }
  return known.every(row => row.every(v => v >= 0))
}

// Bảng số có hai đáp án thì tô đúng luật vẫn bị trừ tim, nên bỏ và tạo lại.
export function generatePuzzle(size = 5, rand = Math.random) {
  let puzzle
  for (let i = 0; i < 200; i++) {
    puzzle = drawPuzzle(size, rand)
    if (isLogical(puzzle.grid)) break
  }
  return puzzle
}

// Tạo tranh ngẫu nhiên theo cụm để các hàng/cột có mảng số thú vị và không rỗng.
function drawPuzzle(size = 5, rand = Math.random) {
  const n = Math.max(3, Math.min(15, Math.floor(size)))
  const grid = Array.from({ length: n }, () => Array(n).fill(0))

  // Tạo mảng theo xu hướng gom cụm (Markov nhẹ theo hàng/cột) để dễ chơi hơn nhiễu trắng.
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let p = 0.56
      if (c > 0) p += grid[r][c - 1] ? 0.12 : -0.08
      if (r > 0) p += grid[r - 1][c] ? 0.10 : -0.06
      grid[r][c] = rand() < p ? 1 : 0
    }
  }

  // Đảm bảo mỗi hàng và mỗi cột đều có ít nhất 1 ô tô và không phải tất cả đều tô hết.
  for (let r = 0; r < n; r++) {
    const sum = grid[r].reduce((a, b) => a + b, 0)
    if (sum === 0) grid[r][Math.floor(rand() * n)] = 1
    else if (sum === n) grid[r][Math.floor(rand() * n)] = 0
  }
  for (let c = 0; c < n; c++) {
    let sum = 0
    for (let r = 0; r < n; r++) sum += grid[r][c]
    if (sum === 0) grid[Math.floor(rand() * n)][c] = 1
    else if (sum === n) grid[Math.floor(rand() * n)][c] = 0
  }

  const tag = Math.floor(rand() * 1e6).toString(36)
  return {
    id: `random-${n}-${tag}`,
    size: n,
    name: `Tranh ngẫu nhiên ${n}×${n}`,
    emoji: '🎲',
    color: RANDOM_COLORS[Math.floor(rand() * RANDOM_COLORS.length)],
    random: true,
    grid,
  }
}
