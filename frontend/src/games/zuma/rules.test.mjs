import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BALL_SPACING,
  ICE_DURATION,
  REVERSE_PUSH,
  buildSpiralPath,
  samplePath,
  createGame,
  swapBalls,
  insertBallAt,
  findMatchRun,
  resolveMatches,
  pushChainBack,
  fireProjectile,
  stepGame,
} from './rules.mjs'

test('buildSpiralPath tạo đường cong tăng dần khoảng cách và samplePath nội suy đúng', () => {
  const path = buildSpiralPath()
  assert.ok(path.points.length > 100)
  assert.ok(path.totalLength > 800)
  const start = samplePath(path, 0)
  const mid = samplePath(path, path.totalLength / 2)
  const end = samplePath(path, path.totalLength)
  assert.equal(start.x, path.points[0].x)
  assert.equal(end.x, path.points[path.points.length - 1].x)
  assert.ok(Number.isFinite(mid.x) && Number.isFinite(mid.y))
})

test('createGame khởi tạo đúng chế độ Cổ điển và Tốc độ', () => {
  const classic = createGame('classic', 1, () => 0.5)
  const speed = createGame('speed', 1, () => 0.5)
  assert.equal(classic.status, 'playing')
  assert.equal(classic.chain.length, 10)
  assert.ok(speed.speed > classic.speed)
  assert.equal(speed.colorCount, 5)
})

test('swapBalls hoán đổi bi hiện tại và bi kế tiếp', () => {
  const state = { status: 'playing', currentBall: 1, nextBall: 3 }
  const swapped = swapBalls(state)
  assert.equal(swapped.currentBall, 3)
  assert.equal(swapped.nextBall, 1)
})

test('insertBallAt chèn bi mới và giữ khoảng cách không chồng lấn', () => {
  const chain = [
    { id: 1, color: 0, dist: 56 },
    { id: 2, color: 1, dist: 28 },
  ]
  const next = insertBallAt(chain, 1, 0, 3)
  assert.equal(next.length, 3)
  assert.equal(next[1].id, 3)
  assert.ok(next[0].dist - next[1].dist >= BALL_SPACING - 0.01)
})

test('findMatchRun và resolveMatches nổ khi có >= 3 bi cùng màu', () => {
  const chain = [
    { id: 1, color: 2, dist: 140 },
    { id: 2, color: 0, dist: 112 },
    { id: 3, color: 0, dist: 84 },
    { id: 4, color: 0, dist: 56 },
    { id: 5, color: 1, dist: 28 },
  ]
  const run = findMatchRun(chain, 2)
  assert.equal(run.count, 3)
  assert.equal(run.start, 1)
  assert.equal(run.end, 3)

  const res = resolveMatches(chain, 2)
  assert.equal(res.removed.length, 3)
  assert.equal(res.chain.length, 2)
  assert.deepEqual(res.chain.map(b => b.id), [1, 5])
})

test('fireProjectile tạo đạn bay và stepGame phát hiện thắng/thua', () => {
  const state = createGame('classic', 1, () => 0.2)
  const fired = fireProjectile(state, 0, 500, () => 0.2)
  assert.equal(fired.projectiles.length, 1)

  // Trạng thái thắng khi hết bi và hết spawnLeft
  const almostWon = { ...state, chain: [], spawnLeft: 0 }
  const won = stepGame(almostWon, 0.016, () => 0.2)
  assert.equal(won.status, 'won')
  assert.ok(won.score > 0)

  // Trạng thái thua khi bi dẫn đầu chạm hố đích
  const almostLost = {
    ...state,
    chain: [{ id: 1, color: 0, dist: state.path.totalLength + 2 }],
    spawnLeft: 0,
  }
  const lost = stepGame(almostLost, 0.016, () => 0.2)
  assert.equal(lost.status, 'lost')
})

test('Bi Bom nổ thêm 2 viên hai bên khi bị phá', () => {
  const chain = [
    { id: 1, color: 2, dist: 224 },
    { id: 2, color: 3, dist: 196 },
    { id: 3, color: 1, dist: 168 },
    { id: 4, color: 0, dist: 140 },
    { id: 5, color: 0, dist: 112, special: 'bomb' },
    { id: 6, color: 0, dist: 84 },
    { id: 7, color: 1, dist: 56 },
    { id: 8, color: 4, dist: 28 },
    { id: 9, color: 2, dist: 0 },
  ]
  const res = resolveMatches(chain, 4)
  // 3 viên cùng màu (idx 3..5) + 2 viên bên trái (idx 1..2) + 2 viên bên phải (idx 6..7) = 7 viên
  assert.equal(res.removed.length, 7)
  assert.deepEqual(res.chain.map(b => b.id), [1, 9])
  assert.ok(res.specials.includes('bomb'))
})

test('Bi Lùi đẩy toàn bộ chuỗi bi lùi lại và giữ khoảng cách hợp lệ', () => {
  const chain = [
    { id: 1, color: 0, dist: 300 },
    { id: 2, color: 1, dist: 272 },
    { id: 3, color: 2, dist: 244 },
  ]
  const pushed = pushChainBack(chain, REVERSE_PUSH)
  assert.equal(pushed[0].dist, 300 - REVERSE_PUSH)
  assert.equal(pushed[1].dist, 272 - REVERSE_PUSH)
  assert.equal(pushed[2].dist, 244 - REVERSE_PUSH)
})

test('Bi Băng làm chậm tốc độ chuỗi 50% trong 4 giây', () => {
  const base = createGame('classic', 1, () => 0.5)
  const normal = {
    ...base,
    chain: [{ id: 1, color: 0, dist: 100 }],
    spawnLeft: 0,
    iceTimer: 0,
  }
  const frozen = {
    ...normal,
    iceTimer: ICE_DURATION,
  }
  const dt = 0.04
  const nextNormal = stepGame(normal, dt, () => 0.5)
  const nextFrozen = stepGame(frozen, dt, () => 0.5)
  const moveNormal = nextNormal.chain[0].dist - 100
  const moveFrozen = nextFrozen.chain[0].dist - 100
  assert.ok(Math.abs(moveFrozen - moveNormal * 0.5) < 1e-6)
  assert.ok(nextFrozen.iceTimer < ICE_DURATION && nextFrozen.iceTimer > 3.9)
})

test('Bi đặc biệt xuất hiện định kỳ mỗi 10-12 viên khi sinh thêm bi', () => {
  let st = createGame('classic', 1, () => 0.5)
  // Chạy đủ bước để sinh thêm nhiều bi
  for (let i = 0; i < 400 && st.spawnLeft > 0; i++) {
    st = stepGame(st, 0.05, () => 0.5)
  }
  const specials = st.chain.filter(b => b.special)
  assert.ok(specials.length >= 1)
})
