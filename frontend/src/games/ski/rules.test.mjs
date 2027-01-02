import test from 'node:test'
import assert from 'node:assert/strict'
import { WORLD_W, SKIER_Y, createRun, stepRun } from './rules.mjs'

test('createRun khởi tạo đúng chế độ Cổ điển và Dốc hiểm', () => {
  const classic = createRun('classic')
  const steep = createRun('steep')
  assert.equal(classic.status, 'playing')
  assert.equal(classic.skierX, WORLD_W / 2)
  assert.ok(steep.speed > classic.speed)
})

test('stepRun điều khiển trái/phải và giữ người trượt trong khung', () => {
  let st = createRun('classic')
  for (let i = 0; i < 40; i++) {
    st = stepRun(st, 0.05, -1, () => 0.9)
    // Xóa chướng ngại vật để chỉ test di chuyển
    st.obstacles = []
  }
  assert.ok(st.skierX >= 22 && st.skierX < WORLD_W / 2)
})

test('trượt xuyên cổng cờ cộng điểm thưởng & tăng combo, trượt hụt làm mất combo', () => {
  let st = createRun('classic')
  st.gates = [{ id: 1, cx: st.skierX, y: SKIER_Y + 2, halfWidth: 42, color: 'red', passed: false, missed: false }]
  st = stepRun(st, 0.05, 0, () => 0.5)
  assert.equal(st.gatesCleared, 1)
  assert.equal(st.combo, 1)
  assert.equal(st.bonusScore, 50)
  assert.equal(st.lastEvent?.type, 'gate')

  // Cổng thứ 2 ở xa -> trượt hụt -> reset combo về 0
  st.gates = [{ id: 2, cx: 40, y: SKIER_Y + 2, halfWidth: 30, color: 'blue', passed: false, missed: false }]
  st.skierX = 320
  st = stepRun(st, 0.05, 0, () => 0.5)
  assert.equal(st.combo, 0)
  assert.equal(st.lastEvent?.type, 'miss')
})

test('va chạm cây thông kết thúc lượt trượt', () => {
  let st = createRun('classic')
  st.obstacles = [{ id: 1, type: 'tree', x: st.skierX, y: SKIER_Y + 4, r: 16 }]
  st = stepRun(st, 0.02, 0, () => 0.5)
  assert.equal(st.status, 'over')
  assert.equal(st.lastEvent?.type, 'crash')
})
