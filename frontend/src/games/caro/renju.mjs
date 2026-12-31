// Luật Renju: quân đi trước (đen) không được tạo hai ba thoáng, hai bốn hay từ 6 quân trở lên,
// trừ khi nước đó xếp được đúng 5 quân. `black`, `empty` là giá trị quân đen và ô trống trong `source`.
const DIRECTIONS = [[1,0],[0,1],[1,1],[1,-1]]

export function forbidden(source, index, side, black = 'X', empty = '') {
  if (source[index] !== empty) return false
  return check(Array.from(source), index)

  function check(cells, cell) {
    cells[cell] = black
    const result = judge(cells, cell)
    cells[cell] = empty
    return result
  }
  function judge(cells, cell) {
    const rows = DIRECTIONS.map(([dx,dy]) => line(cell, dx, dy)), runs = rows.map(row => run(cells, row))
    if (runs.some(n => n === 5)) return false
    if (runs.some(n => n > 5)) return true
    let fours = 0, threes = 0
    rows.forEach((row, n) => {
      const wins = row.filter(at => cells[at] === empty && filled(cells, row, at) === 5)
      if (wins.length) fours += runs[n] === 4 ? 1 : wins.length
      else if (row.some(at => cells[at] === empty && straight(cells, row, at) && !check(cells, at))) threes++
    })
    return fours > 1 || threes > 1
  }
  // Mười ba ô trên một đường, ô đang xét ở giữa; ngoài bàn là -1.
  function line(cell, dx, dy) {
    const x = cell % side, y = Math.floor(cell / side)
    return Array.from({ length: 13 }, (_, n) => {
      const cx = x + dx * (n - 6), cy = y + dy * (n - 6)
      return cx >= 0 && cx < side && cy >= 0 && cy < side ? cy * side + cx : -1
    })
  }
  function ends(cells, row) {
    let a = 6, b = 6
    while (a > 0 && cells[row[a - 1]] === black) a--
    while (b < 12 && cells[row[b + 1]] === black) b++
    return [a, b]
  }
  function run(cells, row) {
    const [a, b] = ends(cells, row)
    return b - a + 1
  }
  function filled(cells, row, at) {
    cells[at] = black
    const length = run(cells, row)
    cells[at] = empty
    return length
  }
  // Thêm một quân ở `at` thì có bốn quân liền, hai đầu đều đi tiếp được thành đúng 5.
  function straight(cells, row, at) {
    cells[at] = black
    const [a, b] = ends(cells, row)
    const good = b - a === 3 && [row[a - 1], row[b + 1]].every(end => cells[end] === empty && filled(cells, row, end) === 5)
    cells[at] = empty
    return good
  }
}
