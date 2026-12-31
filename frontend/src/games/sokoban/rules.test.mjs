import test from 'node:test'
import assert from 'node:assert/strict'
import { create, isOpen, isWon, levels, levelsOf, mapOf, placed, readProgress, replay, starsOf, step, stuck, tiers, undo, walk } from './rules.mjs'
import { solutions } from './solutions.mjs'

const demo = { id: 'demo', tier: 'easy', number: 1, par: 1, coop: { at: 11, owners: '0', par: 1 }, rows: ['#######', '# @$. #', '#     #', '#######'] }

test('Có 30 màn, mỗi mức 10 màn và không trùng bản đồ', () => {
  assert.equal(levels.length, 30)
  for (const { id } of tiers) assert.deepEqual(levelsOf(id).map(l => l.number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert.equal(new Set(levels.map(l => l.rows.join('\n'))).size, 30)
})

test('Bản đồ kín, số thùng bằng số chỗ đặt và tăng theo mức', () => {
  const boxes = { easy: 2, medium: 3, hard: 4 }
  for (const level of levels) {
    const { cols, rows, floor, goals, boxes: at } = mapOf(level)
    assert.equal(at.length, boxes[level.tier], level.id)
    assert.equal(goals.size, at.length, level.id)
    for (const c of floor) assert.ok(c % cols > 0 && c % cols < cols - 1 && c >= cols && c < cols * (rows - 1), level.id)
    for (const c of [...goals, ...at, level.coop.at]) assert.ok(floor.has(c), level.id)
    assert.ok(![...at, mapOf(level).player].includes(level.coop.at), level.id)
    assert.ok(!stuck(create(level)), level.id)
  }
})

test('Màn nào cũng giải được khi chơi một mình và hai người, đúng số bước mốc', () => {
  for (const level of levels) for (const coop of [false, true]) {
    const moves = solutions[level.id][Number(coop)], game = replay(level, coop, moves)
    assert.ok(game && isWon(game), level.id + ' ' + coop)
    assert.equal(moves.length, coop ? level.coop.par : level.par)
    assert.equal(starsOf(level, coop, moves.length), 3)
  }
})

test('Hai người: mỗi người đều có thùng riêng phải đẩy', () => {
  for (const { id, coop } of levels) assert.deepEqual([...new Set(coop.owners)].sort(), ['0', '1'], id)
})

test('Đẩy được một thùng, không xuyên tường, không đẩy hai thùng', () => {
  const start = create(demo), pushed = step(start, 0, 'r')
  assert.ok(isWon(pushed))
  assert.equal(step(pushed, 0, 'd'), pushed, 'thắng rồi thì dừng')
  assert.equal(step(start, 0, 'u'), start)
  const two = create({ ...demo, id: 'demo2', rows: ['########', '# @$$..#', '########'] })
  assert.equal(step(two, 0, 'r'), two)
})

test('Hai người không đẩy thùng của nhau và không đi xuyên nhau', () => {
  const level = { ...demo, id: 'demo3', coop: { at: 15, owners: '1', par: 1 } }
  const start = create(level, true)
  assert.equal(step(start, 0, 'r'), start, 'thùng của người 2')
  const below = step(start, 0, 'd')
  assert.equal(step(below, 0, 'l'), below, 'người 2 đang đứng đó')
  assert.equal(below.moves, 'd')
  assert.equal(step(start, 1, 'r').moves, 'R')
  assert.equal(step(create(level), 1, 'r').moves, '', 'chơi một mình không có người 2')
})

test('Đi lại, phát hiện kẹt và tìm đường', () => {
  const level = { ...demo, id: 'demo4', rows: ['#######', '#     #', '# $@. #', '#     #', '#######'] }
  const start = create(level), dead = step(start, 0, 'l')
  assert.ok(stuck(dead))
  assert.deepEqual(undo(dead), start)
  assert.equal(undo(start), start)
  assert.equal(walk(start, 0, 15).length, 4, 'đi vòng qua thùng')
  assert.equal(walk(start, 0, 16), null)
  assert.equal(placed(start), 0)
})

test('Chuỗi nước đi và tiến độ hỏng bị bỏ qua, màn mở lần lượt', () => {
  assert.equal(replay(demo, false, 'x'), null)
  assert.equal(replay(demo, false, 'uuu'), null)
  assert.equal(replay(demo, false, null), null)
  assert.deepEqual(readProgress('{'), {})
  assert.deepEqual(readProgress('null'), {})
  assert.deepEqual(readProgress('{"easy-1":9,"easy-2":"x","la":3}'), { 'easy-1': 9 })
  const [one, two, three] = levelsOf('easy')
  assert.deepEqual([one, two, three].map(l => isOpen(l, { 'easy-1': 9 })), [true, true, false])
  assert.ok(isOpen(levelsOf('hard')[0], {}))
})
