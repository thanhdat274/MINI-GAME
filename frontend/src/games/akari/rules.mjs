// Thắp đèn (Akari): mọi ô trắng phải sáng, đèn không chiếu nhau, ô số đúng số đèn kề.
export const SIZES = { easy: 6, hard: 8 }
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

export function near(n, i) {
  const x = i % n, y = Math.floor(i / n)
  return DIRS.flatMap(([dx, dy]) => x + dx >= 0 && x + dx < n && y + dy >= 0 && y + dy < n ? [i + dx + dy * n] : [])
}
// Các ô một đèn ở i chiếu tới, dừng ở tường.
export function beam(n, walls, i) {
  const x = i % n, y = Math.floor(i / n), cells = [i]
  for (const [dx, dy] of DIRS) for (let a = x + dx, b = y + dy; a >= 0 && b >= 0 && a < n && b < n && !walls[b * n + a]; a += dx, b += dy) cells.push(b * n + a)
  return cells
}

// clues[i]: null = ô trắng, -1 = tường không số, 0..4 = tường có số.
export function check(n, clues, bulbs) {
  const walls = clues.map(c => c !== null), lit = new Set(), clash = new Set(), wrong = new Set()
  for (const b of bulbs) for (const c of beam(n, walls, b)) {
    lit.add(c)
    if (c !== b && bulbs.has(c)) clash.add(b)
  }
  clues.forEach((c, i) => { if (c !== null && c >= 0 && near(n, i).filter(j => bulbs.has(j)).length !== c) wrong.add(i) })
  const solved = !clash.size && !wrong.size && clues.every((c, i) => c !== null || lit.has(i))
  return { lit, clash, wrong, solved }
}

// Đếm lời giải, dừng ở 2. Trả về { count, first }.
export function solve(n, clues) {
  const walls = clues.map(c => c !== null), beams = clues.map((c, i) => c === null ? beam(n, walls, i) : null)
  const clueCells = clues.flatMap((c, i) => c !== null && c >= 0 ? [i] : []).map(i => [clues[i], near(n, i).filter(j => !walls[j])])
  let count = 0, first = null, visits = 0
  function search(state) {
    if (count >= 2 || ++visits > 4000) return
    // state: 0 chưa biết, 1 đèn, 2 không đèn
    const lit = new Uint8Array(n * n)
    state.forEach((v, i) => { if (v === 1) for (const c of beams[i]) lit[c] = 1 })
    let changed = false
    const set = (i, v) => { state[i] = v; changed = true; if (v === 1) for (const c of beams[i]) { lit[c] = 1; if (c !== i) { if (state[c] === 1) return false; state[c] = 2 } } return true }
    do {
      changed = false
      for (const [need, cells] of clueCells) {
        const on = cells.filter(c => state[c] === 1).length, free = cells.filter(c => state[c] === 0 && !lit[c])
        if (on > need || on + free.length < need) return
        if (free.length && on === need) { for (const c of free) set(c, 2) }
        else if (free.length && on + free.length === need) { for (const c of free) if (!lit[c] && !set(c, 1)) return }
      }
      for (let i = 0; i < n * n; i++) {
        if (walls[i] || lit[i]) continue
        const options = beams[i].filter(c => state[c] === 0 && !lit[c])
        if (!options.length) return
        if (options.length === 1 && !set(options[0], 1)) return
      }
    } while (changed)
    const pick = state.findIndex((v, i) => v === 0 && !walls[i] && !lit[i])
    if (pick < 0) {
      if (clueCells.some(([need, cells]) => cells.filter(c => state[c] === 1).length !== need)) return
      count++
      first ||= new Set(state.flatMap((v, i) => v === 1 ? [i] : []))
      return
    }
    for (const v of [1, 2]) {
      const copy = [...state]
      if (v === 1) { copy[pick] = 1; for (const c of beams[pick]) if (c !== pick) copy[c] = 2 } else copy[pick] = 2
      search(copy)
    }
  }
  search(Array(n * n).fill(0))
  return { count: visits > 4000 ? 2 : count, first }
}

export function generate(level, rng = Math.random) {
  const n = SIZES[level]
  for (;;) {
    const walls = Array.from({ length: n * n }, () => rng() < 0.22)
    const bulbs = new Set(), lit = new Set()
    for (const i of [...walls.keys()].sort(() => rng() - 0.5)) {
      if (walls[i] || lit.has(i)) continue
      bulbs.add(i)
      for (const c of beam(n, walls, i)) lit.add(c)
    }
    const clues = walls.map((w, i) => w ? near(n, i).filter(j => bulbs.has(j)).length : null)
    if (solve(n, clues).count !== 1) continue
    // Bỏ bớt số mà đề vẫn chỉ có một đáp án; mức dễ giữ lại nhiều hơn.
    for (const i of [...walls.keys()].sort(() => rng() - 0.5)) {
      if (!walls[i] || rng() < (level === 'easy' ? 0.7 : 0.3)) continue
      const old = clues[i]
      clues[i] = -1
      if (solve(n, clues).count !== 1) clues[i] = old
    }
    return { n, clues }
  }
}
