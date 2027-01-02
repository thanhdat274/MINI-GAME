import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GRID_SIZE,
  createGame,
  setDirection,
  captureTerritory,
  stepGame,
  getLeaderboard,
  idx,
} from './rules.mjs'

test('createGame khởi tạo người chơi và bot với lãnh thổ 3x3', () => {
  const state = createGame('normal', 'Minh', () => 0.3)
  assert.equal(state.entities.length, 6) // 1 player + 5 bots
  assert.equal(state.entities[0].isPlayer, true)
  assert.equal(state.entities[0].name, 'Minh')
  const board = getLeaderboard(state)
  const p = board.find(r => r.isPlayer)
  assert.equal(p.cells, 9)
})

test('setDirection chặn quay đầu 180 độ', () => {
  const state = createGame('normal')
  const player = state.entities[0]
  player.dir = 'right'
  assert.equal(setDirection(player, 'left'), false)
  assert.equal(setDirection(player, 'up'), true)
  assert.equal(player.nextDir, 'up')
})

test('captureTerritory tô kín vùng khép kín bằng flood fill', () => {
  const size = 10
  const grid = new Uint8Array(size * size)
  // Tạo hình vuông viền 4x4 từ (2,2) đến (5,5)
  const trail = []
  for (let x = 2; x <= 5; x++) {
    trail.push([x, 2], [x, 5])
  }
  for (let y = 3; y <= 4; y++) {
    trail.push([2, y], [5, y])
  }
  const gained = captureTerritory(grid, size, 1, trail)
  assert.equal(gained, 16) // 12 ô viền + 4 ô bên trong
  assert.equal(grid[idx(3, 3, size)], 1)
  assert.equal(grid[idx(4, 4, size)], 1)
  assert.equal(grid[idx(0, 0, size)], 0)
})

test('đâm tường làm kết thúc ván của người chơi', () => {
  const state = createGame('normal', 'An')
  const player = state.entities[0]
  player.x = 0.2
  player.y = 5.5
  player.cellX = 0
  player.cellY = 5
  player.dir = 'left'
  player.nextDir = 'left'
  stepGame(state, 0.05)
  assert.equal(state.over, true)
  assert.equal(player.alive, false)
})

test('cắt đuôi đối thủ hạ gục đối thủ và tăng số hạ gục', () => {
  const state = createGame('normal', 'An')
  const player = state.entities[0]
  const bot = state.entities[1]
  // Đặt đuôi bot ngay trước mặt player
  const tx = player.cellX + 1
  const ty = player.cellY
  state.trailGrid[idx(tx, ty, GRID_SIZE)] = bot.id
  bot.trail = [[tx, ty]]
  player.dir = 'right'
  player.nextDir = 'right'
  player.x = player.cellX + 0.9
  player.y = player.cellY + 0.5
  stepGame(state, 0.05)
  assert.equal(bot.alive, false)
  assert.equal(player.kills, 1)
})

test('nhặt vật phẩm tăng tốc, khiên và đóng băng bot hoạt động đúng', () => {
  const state = createGame('normal', 'An', () => 0.5, 'gold')
  assert.equal(state.skinId, 'gold')
  const player = state.entities[0]
  const bot = state.entities[1]

  // Đặt vật phẩm freeze ngay trước mặt player
  player.dir = 'right'
  player.nextDir = 'right'
  player.x = player.cellX + 0.9
  player.y = player.cellY + 0.5
  state.powerups.push({ id: 99, type: 'freeze', x: player.cellX + 1, y: player.cellY })

  stepGame(state, 0.05)
  assert.ok(state.freezeTimer > 2.5)

  // Khi đang đóng băng, bot không di chuyển
  const bx = bot.x
  const by = bot.y
  stepGame(state, 0.05)
  assert.equal(bot.x, bx)
  assert.equal(bot.y, by)

  // Khiên bảo vệ đuôi không bị cắt
  state.freezeTimer = 0
  bot.shieldTimer = 4
  const tx = player.cellX + 1
  const ty = player.cellY
  state.trailGrid[idx(tx, ty, GRID_SIZE)] = bot.id
  bot.trail = [[tx, ty]]
  player.x = player.cellX + 0.9
  stepGame(state, 0.05)
  assert.equal(bot.alive, true)
})
