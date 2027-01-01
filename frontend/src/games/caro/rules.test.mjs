import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyGame, place, swapChoice } from './rules.mjs'

test('Luật Swap2: đặt 3 quân mở màn rồi chọn giữ, đổi bên hoặc đặt thêm 2 quân', () => {
  let g = emptyGame(false, { swap2: true })
  assert.equal(g.swapStage, 'open3')
  g = place(g, 112) // X
  g = place(g, 113) // O
  g = place(g, 127) // X
  assert.equal(g.swapStage, 'choose')
  assert.equal(place(g, 128), null) // Phải chọn bên trước khi đánh tiếp

  const swapped = swapChoice(g, 'swap')
  assert.equal(swapped.swapStage, 'play')
  assert.equal(swapped.swapped, true)

  let added = swapChoice(g, 'add2')
  assert.equal(added.swapStage, 'open2')
  added = place(added, 128) // O
  added = place(added, 129) // X
  assert.equal(added.swapStage, 'choose2')
  const kept = swapChoice(added, 'keep')
  assert.equal(kept.swapStage, 'play')
  assert.ok(place(kept, 130))
})

test('Luật thắng tự do và chặn hai đầu', () => {
  let g = emptyGame(false)
  for (let i = 0; i < 4; i++) {
    g = place(g, i)
    g = place(g, 15 + i)
  }
  g = place(g, 4)
  assert.equal(g.done, true)
  assert.equal(g.line.length, 5)
})
