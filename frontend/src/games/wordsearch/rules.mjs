export const SIZES = {
  9: { id: 9, name: '9×9', note: '7 từ · Vừa tay', wordCount: 7 },
  11: { id: 11, name: '11×11', note: '10 từ · Thử thách', wordCount: 10 },
}

export const THEMES = {
  dongvat: {
    id: 'dongvat',
    name: 'Động vật',
    words: ['Sư tử', 'Cá heo', 'Con voi', 'Chim công', 'Gấu trúc', 'Ngựa vằn', 'Con cáo', 'Thỏ trắng', 'Rùa biển', 'Con sóc', 'Con hổ', 'Con mèo', 'Con trâu', 'Con khỉ'],
  },
  traicay: {
    id: 'traicay',
    name: 'Trái cây',
    words: ['Quả xoài', 'Dưa hấu', 'Chôm chôm', 'Măng cụt', 'Thanh long', 'Quả bưởi', 'Quả nhãn', 'Quả chuối', 'Đu đủ', 'Quả táo', 'Quả nho', 'Quả cam', 'Quả mít', 'Quả dứa'],
  },
  thiennhien: {
    id: 'thiennhien',
    name: 'Thiên nhiên',
    words: ['Biển cả', 'Núi cao', 'Sông dài', 'Rừng xanh', 'Ánh nắng', 'Cơn mưa', 'Đám mây', 'Cầu vồng', 'Ánh trăng', 'Ngôi sao', 'Suối mát', 'Thác nước', 'Gió thu', 'Hoa sen'],
  },
  amthuc: {
    id: 'amthuc',
    name: 'Ẩm thực',
    words: ['Phở bò', 'Bún chả', 'Bánh mì', 'Bánh chưng', 'Cơm tấm', 'Gỏi cuốn', 'Bánh xèo', 'Nem rán', 'Cháo lòng', 'Xôi gấc', 'Chè sen', 'Cà phê', 'Trà đá', 'Lẩu thái'],
  },
  diadanh: {
    id: 'diadanh',
    name: 'Địa danh',
    words: ['Hà Nội', 'Đà Nẵng', 'Hạ Long', 'Đà Lạt', 'Phú Quốc', 'Hội An', 'Cần Thơ', 'Nha Trang', 'Vũng Tàu', 'Sa Pa', 'Cố đô Huế', 'Mũi Né', 'Côn Đảo', 'Tràng An'],
  },
  thethao: {
    id: 'thethao',
    name: 'Thể thao',
    words: ['Bóng đá', 'Cầu lông', 'Bơi lội', 'Chạy bộ', 'Bóng rổ', 'Quần vợt', 'Bóng bàn', 'Đá cầu', 'Cờ vua', 'Đua xe', 'Bóng chuyền', 'Võ thuật', 'Bắn cung', 'Nhảy cao'],
  },
}

export const DIRS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, -1],
  [-1, 1],
]

const FILLERS = 'ABCDEGHIKLMNOPQRSTUVXY'

export function normalizeWord(label) {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'D')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase()
}

function shuffle(arr, rng) {
  const copy = arr.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function generatePuzzle(themeId = 'dongvat', size = 9, rng = Math.random) {
  const theme = THEMES[themeId] || THEMES.dongvat
  const sizeCfg = SIZES[size] || SIZES[9]
  const n = sizeCfg.id
  const grid = Array(n * n).fill('')

  const candidates = shuffle(
    theme.words
      .map(label => ({ label, key: normalizeWord(label) }))
      .filter(w => w.key.length >= 3 && w.key.length <= n),
    rng
  )

  const placements = []
  for (const word of candidates) {
    if (placements.length >= sizeCfg.wordCount) break
    let placed = false
    const dirs = shuffle(DIRS, rng)
    for (let attempt = 0; attempt < 60 && !placed; attempt++) {
      const [dr, dc] = dirs[attempt % dirs.length]
      const r0 = Math.floor(rng() * n)
      const c0 = Math.floor(rng() * n)
      const rEnd = r0 + dr * (word.key.length - 1)
      const cEnd = c0 + dc * (word.key.length - 1)
      if (rEnd < 0 || rEnd >= n || cEnd < 0 || cEnd >= n) continue

      const cells = []
      let ok = true
      for (let k = 0; k < word.key.length; k++) {
        const idx = (r0 + dr * k) * n + (c0 + dc * k)
        const existing = grid[idx]
        if (existing !== '' && existing !== word.key[k]) {
          ok = false
          break
        }
        cells.push(idx)
      }
      if (!ok) continue

      for (let k = 0; k < word.key.length; k++) {
        grid[cells[k]] = word.key[k]
      }
      placements.push({ label: word.label, key: word.key, cells })
      placed = true
    }
  }

  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) {
      grid[i] = FILLERS[Math.floor(rng() * FILLERS.length)]
    }
  }

  return {
    themeId: theme.id,
    size: n,
    grid,
    placements,
    found: [],
    hintsUsed: 0,
  }
}

export function getLineCells(size, startIdx, endIdx) {
  if (startIdx == null || endIdx == null) return null
  const r1 = Math.floor(startIdx / size)
  const c1 = startIdx % size
  const r2 = Math.floor(endIdx / size)
  const c2 = endIdx % size
  const dr = r2 - r1
  const dc = c2 - c1
  if (dr === 0 && dc === 0) return [startIdx]
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null

  const steps = Math.max(Math.abs(dr), Math.abs(dc))
  const sr = Math.sign(dr)
  const sc = Math.sign(dc)
  const cells = []
  for (let k = 0; k <= steps; k++) {
    cells.push((r1 + sr * k) * size + (c1 + sc * k))
  }
  return cells
}

export function checkSelection(puzzle, cells) {
  if (!cells || cells.length < 2) return { puzzle, matched: null }
  const text = cells.map(i => puzzle.grid[i]).join('')
  const rev = text.split('').reverse().join('')

  const foundSet = new Set(puzzle.found)
  const match = puzzle.placements.find(p => {
    if (foundSet.has(p.key)) return false
    if (p.key !== text && p.key !== rev) return false
    // Also accept if the selected cells match the placement cells or any valid spelling
    return true
  })

  if (!match) return { puzzle, matched: null }

  const next = {
    ...puzzle,
    found: [...puzzle.found, match.key],
    // Record exact cells found so highlighting matches what player dragged
    placements: puzzle.placements.map(p => (p.key === match.key ? { ...p, foundCells: cells } : p)),
  }
  return { puzzle: next, matched: match }
}

export function getHintCell(puzzle) {
  const foundSet = new Set(puzzle.found)
  const target = puzzle.placements.find(p => !foundSet.has(p.key))
  return target ? target.cells[0] : null
}

export function isSolved(puzzle) {
  return puzzle.placements.length > 0 && puzzle.found.length >= puzzle.placements.length
}
