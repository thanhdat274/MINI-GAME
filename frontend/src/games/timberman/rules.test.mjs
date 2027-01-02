import test from 'node:test'
import assert from 'node:assert/strict'
import {
  VISIBLE_SEGMENTS,
  FEVER_TARGET,
  FEVER_DURATION,
  CHARACTERS,
  createGame,
  chopTree,
  stepGame,
} from './rules.mjs'

const fixedRng = () => 0.9 // always generates 'none'

test('createGame initializes ready state with safe bottom segments', () => {
  const g = createGame('classic', fixedRng)
  assert.equal(g.status, 'ready')
  assert.equal(g.segments.length, VISIBLE_SEGMENTS)
  assert.equal(g.segments[0], 'none')
  assert.equal(g.segments[1], 'none')
  assert.equal(g.score, 0)
})

test('chopTree starts game, increments score, and restores time', () => {
  const g0 = createGame('classic', fixedRng)
  const res = chopTree(g0, 'left', fixedRng)
  assert.equal(res.events.chopped, true)
  assert.equal(res.events.hitBranch, false)
  assert.equal(res.state.status, 'playing')
  assert.equal(res.state.score, 1)
  assert.ok(res.state.timeLeft > g0.timeLeft)
})

test('chopping under a falling branch ends game with branch reason', () => {
  const g0 = createGame('classic', fixedRng)
  g0.segments[1] = 'right'
  const res = chopTree(g0, 'right', fixedRng)
  assert.equal(res.events.hitBranch, true)
  assert.equal(res.state.status, 'over')
  assert.equal(res.state.reason, 'branch')
})

test('time drains during playing and ends game on timeout', () => {
  let g = chopTree(createGame('turbo', fixedRng), 'left', fixedRng).state
  let timedOut = false
  for (let i = 0; i < 200; i++) {
    const res = stepGame(g, 0.05)
    g = res.state
    if (res.events.timeout) {
      timedOut = true
      break
    }
  }
  assert.equal(timedOut, true)
  assert.equal(g.status, 'over')
  assert.equal(g.reason, 'timeout')
})

test('Chế độ Cuồng Nộ kích hoạt sau 15 nhát chặt nhanh, ×2 điểm và khóa tụt thời gian', () => {
  let g = createGame('classic', fixedRng)
  let feverStarted = false
  for (let i = 0; i < FEVER_TARGET; i++) {
    const res = chopTree(g, 'left', fixedRng)
    g = res.state
    if (res.events.feverStarted) feverStarted = true
  }
  assert.equal(feverStarted, true)
  assert.equal(g.feverTimer, FEVER_DURATION)

  // Trong Fever, thanh thời gian không bị tụt khi stepGame
  const timeBefore = g.timeLeft
  const stepped = stepGame(g, 0.05)
  assert.equal(stepped.state.timeLeft, timeBefore)
  assert.ok(stepped.state.feverTimer < FEVER_DURATION)

  // Trong Fever, chặt 1 nhát được +2 điểm
  const scoreBefore = stepped.state.score
  const chopped = chopTree(stepped.state, 'left', fixedRng)
  assert.equal(chopped.state.score, scoreBefore + 2)
})

test('CHARACTERS có đủ 3 nhân vật Tiều phu, Gấu trúc, Robot Cưa', () => {
  assert.deepEqual(Object.keys(CHARACTERS), ['lumberjack', 'panda', 'robot'])
})
