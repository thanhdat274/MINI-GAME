// Tòa nhà chọc trời: mỗi hàng, cột đủ các độ cao 1..n; số ngoài mép là số tòa nhìn thấy.
export const SIZES = { easy: 4, hard: 5 }
export const seen = line => line.reduce(([count, top], h) => h > top ? [count + 1, h] : [count, top], [0, 0])[0]
const perms = list => list.length < 2 ? [list] : list.flatMap((v, i) => perms([...list.slice(0, i), ...list.slice(i + 1)]).map(p => [v, ...p]))
const column = (rows, x) => rows.map(r => r[x])

export const cluesOf = rows => ({
  top: rows.map((_, x) => seen(column(rows, x))), bottom: rows.map((_, x) => seen(column(rows, x).reverse())),
  left: rows.map(seen), right: rows.map(r => seen([...r].reverse()))
})

// Đếm lời giải (dừng ở 2) theo số mép và ô cho sẵn (0 = trống).
export function solve(n, clues, given) {
  const all = perms(Array.from({ length: n }, (_, i) => i + 1))
  const fits = y => all.filter(p => (!clues.left[y] || seen(p) === clues.left[y]) && (!clues.right[y] || seen([...p].reverse()) === clues.right[y]) && p.every((h, x) => !given[y * n + x] || given[y * n + x] === h))
  const choices = Array.from({ length: n }, (_, y) => fits(y))
  let count = 0
  function search(rows) {
    if (count >= 2) return
    const y = rows.length
    if (y === n) {
      const got = cluesOf(rows)
      if (rows[0].every((_, x) => (!clues.top[x] || got.top[x] === clues.top[x]) && (!clues.bottom[x] || got.bottom[x] === clues.bottom[x]))) count++
      return
    }
    for (const p of choices[y]) if (p.every((h, x) => rows.every(r => r[x] !== h))) search([...rows, p])
  }
  search([])
  return count
}

export function generate(level, rng = Math.random) {
  const n = SIZES[level], shuffle = a => [...a].sort(() => rng() - 0.5)
  const order = [...Array(n).keys()]
  const rs = shuffle(order), cs = shuffle(order), values = shuffle(order)
  const rows = rs.map(r => cs.map(c => values[(r + c) % n] + 1))
  const clues = cluesOf(rows), given = rows.flat()
  // Bỏ dần ô cho sẵn, rồi bỏ dần số mép, miễn đề vẫn một đáp án.
  for (const i of shuffle([...given.keys()])) {
    const old = given[i]
    given[i] = 0
    if (solve(n, clues, given) !== 1) given[i] = old
  }
  for (const [side, i] of shuffle(Object.keys(clues).flatMap(s => order.map(i => [s, i])))) {
    if (level === 'easy' && rng() < 0.7) continue
    const old = clues[side][i]
    clues[side][i] = 0
    if (solve(n, clues, given) !== 1) clues[side][i] = old
  }
  return { n, clues, given }
}

export function solved({ n, clues }, cells) {
  if (cells.some(v => !v)) return false
  const rows = Array.from({ length: n }, (_, y) => cells.slice(y * n, y * n + n))
  const distinct = line => new Set(line).size === n
  if (!rows.every(distinct) || !rows.every((_, x) => distinct(column(rows, x)))) return false
  const got = cluesOf(rows)
  return Object.keys(clues).every(side => clues[side].every((v, i) => !v || v === got[side][i]))
}
