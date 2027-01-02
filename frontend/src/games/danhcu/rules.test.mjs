import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CENTER,
  ARENA_R,
  calcLaunchRpm,
  createGame,
  launchPlayerTop,
  stepGame,
} from './rules.mjs'

test('calcLaunchRpm rewards accuracy near 0.9 sweet spot', () => {
  const best = calcLaunchRpm(0.9)
  const low = calcLaunchRpm(0.1)
  assert.ok(best > low)
  assert.ok(best >= 1200)
})

test('createGame starts in launch phase and launchPlayerTop enters battle', () => {
  let g = createGame('ai', 'easy')
  assert.equal(g.phase, 'launch')
  g = stepGame(g, 0.1)
  g = launchPlayerTop(g)
  assert.equal(g.phase, 'battle')
  assert.ok(g.playerTop.rpm > 0)
})

test('player ring-out loses the match', () => {
  let g = launchPlayerTop(createGame('ai', 'easy'))
  g = {
    ...g,
    playerTop: { ...g.playerTop, x: CENTER + ARENA_R + 10, y: CENTER },
  }
  g = stepGame(g, 0.016)
  assert.equal(g.phase, 'lost')
})

test('enemy ring-out wins in ai mode and advances wave in survival mode', () => {
  let gAi = launchPlayerTop(createGame('ai', 'easy'))
  gAi = {
    ...gAi,
    enemyTop: { ...gAi.enemyTop, x: CENTER + ARENA_R + 10, y: CENTER },
  }
  gAi = stepGame(gAi, 0.016)
  assert.equal(gAi.phase, 'won')

  let gSurv = launchPlayerTop(createGame('survival', 'easy'))
  gSurv = {
    ...gSurv,
    enemyTop: { ...gSurv.enemyTop, x: CENTER + ARENA_R + 10, y: CENTER },
  }
  gSurv = stepGame(gSurv, 0.016)
  assert.equal(gSurv.phase, 'battle')
  assert.equal(gSurv.wave, 2)
  assert.equal(gSurv.score, 1)
})
