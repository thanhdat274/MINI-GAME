import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BALL_R,
  BOARD_H,
  BOARD_W,
  FIRE_DURATION,
  LEVELS,
  MAX_BALLS,
  PADDLE_H,
  PADDLE_Y,
  applyPowerup,
  buildLevelBricks,
  countBreakable,
  freshGame,
  launchBall,
  nextLevel,
  stepGame
} from './rules.mjs'

test('all 15 handcrafted levels exist with valid patterns and all 4 brick types', () => {
  assert.equal(LEVELS.length, 15)
  const expectedNames = [
    'Cầu vồng',
    'Kim tự tháp',
    'Trái tim',
    'Thành lũy',
    'Kim cương',
    'Tàu vũ trụ',
    'Mê cung',
    'Đồng hồ cát',
    'Pháo đài',
    'Vệ binh','Sóng ngầm','Đôi cánh','Đài thiên văn','Thành phố đêm','Lõi mặt trời'
  ]
  assert.deepEqual(LEVELS.map(l => l.name), expectedNames)

  const seenTypes = new Set()
  for (let i = 1; i <= LEVELS.length; i++) {
    const { bricks } = buildLevelBricks(i)
    assert.ok(bricks.length > 0, `Level ${i} should have bricks`)
    assert.ok(countBreakable(bricks) > 0, `Level ${i} should have breakable bricks`)
    for (const b of bricks) {
      seenTypes.add(b.type)
      assert.ok(b.x >= 0 && b.x + b.w <= BOARD_W, `Brick within horizontal bounds in level ${i}`)
      if (b.type === 'steel') {
        assert.equal(b.breakable, false)
        assert.equal(b.hp, Infinity)
      } else if (b.type === 'silver') {
        assert.equal(b.hp, 2)
      } else if (b.type === 'gold') {
        assert.equal(b.hp, 3)
      } else {
        assert.equal(b.hp, 1)
      }
    }
  }
  assert.deepEqual([...seenTypes].sort(), ['gold', 'normal', 'silver', 'steel'])
})

test('paddle bounce angle control: left, center, and right hits', () => {
  const base = freshGame({ mode: 'stages', difficulty: 'vua', level: 1 })
  const paddleX = base.paddle.x
  const paddleTop = PADDLE_Y - PADDLE_H / 2
  const halfW = base.paddle.w / 2

  function bounceAt(offsetRatio) {
    const st = {
      ...base,
      balls: [{
        id: 1,
        x: paddleX + offsetRatio * halfW,
        y: paddleTop - BALL_R + 1,
        vx: 0,
        vy: 300,
        r: BALL_R,
        speed: 350,
        stuck: false,
        trail: []
      }]
    }
    return stepGame(st, 0.016, paddleX, { rng: () => 0.99 })
  }

  const leftRes = bounceAt(-0.8)
  const centerRes = bounceAt(0)
  const rightRes = bounceAt(0.8)

  assert.ok(leftRes.balls[0].vy < 0, 'Left hit bounces upward')
  assert.ok(leftRes.balls[0].vx < -100, 'Left hit angles to the left')

  assert.ok(centerRes.balls[0].vy < 0, 'Center hit bounces upward')
  assert.ok(Math.abs(centerRes.balls[0].vx) < 1, 'Center hit bounces straight up')

  assert.ok(rightRes.balls[0].vy < 0, 'Right hit bounces upward')
  assert.ok(rightRes.balls[0].vx > 100, 'Right hit angles to the right')
})

test('brick HP damage & break for normal (1), silver (2), gold (3), and steel (unbreakable)', () => {
  const base = freshGame({ mode: 'stages', difficulty: 'vua', level: 1 })
  const makeBrick = (id, type, hp, breakable = true) => ({
    id,
    row: 0,
    col: 0,
    x: 180,
    y: 200,
    w: 40,
    h: 18,
    code: type === 'silver' ? 'S' : type === 'gold' ? 'D' : type === 'steel' ? 'X' : 'R',
    type,
    hp,
    maxHp: hp,
    breakable,
    points: type === 'gold' ? 50 : type === 'silver' ? 25 : type === 'steel' ? 0 : 10
  })

  function hitOnce(brick) {
    // Keep a dummy breakable brick elsewhere so level does not immediately clear
    const dummy = makeBrick(999, 'normal', 1, true)
    dummy.x = 10
    dummy.y = 60
    const st = {
      ...base,
      bricks: [brick, dummy],
      balls: [{
        id: 1,
        x: brick.x + brick.w / 2,
        y: brick.y + brick.h + BALL_R + 1,
        vx: 0,
        vy: -360,
        r: BALL_R,
        speed: 360,
        stuck: false,
        trail: []
      }]
    }
    return stepGame(st, 0.02, base.paddle.x, { rng: () => 0.99 })
  }

  // Normal 1 HP -> breaks in 1 hit
  const rNormal = hitOnce(makeBrick(1, 'normal', 1))
  assert.equal(rNormal.bricks.find(b => b.id === 1), undefined)
  assert.ok(rNormal.score > 0)

  // Silver 2 HP -> survives 1st hit with 1 HP, breaks on 2nd hit
  const rSilver1 = hitOnce(makeBrick(2, 'silver', 2))
  const silverAfter1 = rSilver1.bricks.find(b => b.id === 2)
  assert.ok(silverAfter1)
  assert.equal(silverAfter1.hp, 1)
  const rSilver2 = hitOnce(silverAfter1)
  assert.equal(rSilver2.bricks.find(b => b.id === 2), undefined)

  // Gold 3 HP -> 3 -> 2 -> 1 -> broken
  const rGold1 = hitOnce(makeBrick(3, 'gold', 3))
  assert.equal(rGold1.bricks.find(b => b.id === 3).hp, 2)
  const rGold2 = hitOnce(rGold1.bricks.find(b => b.id === 3))
  assert.equal(rGold2.bricks.find(b => b.id === 3).hp, 1)
  const rGold3 = hitOnce(rGold2.bricks.find(b => b.id === 3))
  assert.equal(rGold3.bricks.find(b => b.id === 3), undefined)

  // Steel -> never breaks, ball bounces back downward
  const rSteel = hitOnce(makeBrick(4, 'steel', Infinity, false))
  const steelAfter = rSteel.bricks.find(b => b.id === 4)
  assert.ok(steelAfter)
  assert.equal(steelAfter.hp, Infinity)
  assert.ok(rSteel.balls[0].vy > 0, 'Ball bounces off steel brick')
})

test('multi-ball spawning creates 3 balls and respects MAX_BALLS cap', () => {
  let state = launchBall(freshGame({ mode: 'stages', difficulty: 'vua', level: 1 }))
  assert.equal(state.balls.length, 1)

  state = applyPowerup(state, 'multi')
  assert.equal(state.balls.length, 3)
  assert.ok(state.balls.every(b => !b.stuck))

  for (let i = 0; i < 6; i++) {
    state = applyPowerup(state, 'multi')
  }
  assert.ok(state.balls.length <= MAX_BALLS)
})

test('fireball pierces through breakable bricks without bouncing for 8 seconds', () => {
  const base = freshGame({ mode: 'stages', difficulty: 'vua', level: 1 })
  let st = applyPowerup(base, 'fire')
  assert.equal(st.timers.fire, FIRE_DURATION)

  const goldBrick = {
    id: 1,
    row: 0,
    col: 0,
    x: 180,
    y: 200,
    w: 40,
    h: 18,
    code: 'D',
    type: 'gold',
    hp: 3,
    maxHp: 3,
    breakable: true,
    points: 50
  }
  const dummy = { ...goldBrick, id: 2, x: 10, y: 60 }

  st = {
    ...st,
    bricks: [goldBrick, dummy],
    balls: [{
      id: 1,
      x: 200,
      y: 200 + 18 + BALL_R + 1,
      vx: 0,
      vy: -360,
      r: BALL_R,
      speed: 360,
      stuck: false,
      trail: []
    }]
  }

  const next = stepGame(st, 0.02, st.paddle.x, { rng: () => 0.99 })
  assert.equal(next.bricks.find(b => b.id === 1), undefined, 'Fireball instantly destroys gold brick')
  assert.ok(next.balls[0].vy < 0, 'Fireball keeps moving upward without bouncing')
})

test('wide, laser, and life power-ups apply expected effects', () => {
  let st = launchBall(freshGame({ mode: 'stages', difficulty: 'vua', level: 1 }))
  const baseW = st.paddle.w
  const baseLives = st.lives

  st = applyPowerup(st, 'wide')
  assert.ok(st.paddle.w > baseW)
  assert.ok(st.timers.wide > 0)

  st = applyPowerup(st, 'life')
  assert.equal(st.lives, baseLives + 1)

  st = applyPowerup(st, 'laser')
  assert.ok(st.timers.laser > 0)
  const afterLaser = stepGame(st, 0.02, st.paddle.x, { rng: () => 0.99 })
  assert.equal(afterLaser.lasers.length, 2, 'Laser power-up fires twin bolts')
})

test('life loss respawns stuck ball and zero lives triggers game over', () => {
  let st = freshGame({ mode: 'stages', difficulty: 'vua', level: 1 })
  st = {
    ...st,
    lives: 2,
    balls: [{
      id: 1,
      x: 200,
      y: BOARD_H + BALL_R + 10,
      vx: 0,
      vy: 300,
      r: BALL_R,
      speed: 350,
      stuck: false,
      trail: []
    }]
  }

  const afterLoss = stepGame(st, 0.02, st.paddle.x)
  assert.equal(afterLoss.lives, 1)
  assert.equal(afterLoss.status, 'playing')
  assert.equal(afterLoss.balls.length, 1)
  assert.equal(afterLoss.balls[0].stuck, true)

  // Drop final ball with 1 life remaining -> gameover
  const finalDrop = {
    ...afterLoss,
    balls: [{
      ...afterLoss.balls[0],
      y: BOARD_H + BALL_R + 10,
      vy: 300,
      stuck: false
    }]
  }
  const afterGameOver = stepGame(finalDrop, 0.02, finalDrop.paddle.x)
  assert.equal(afterGameOver.lives, 0)
  assert.equal(afterGameOver.status, 'gameover')
})

test('level clear transition ignores steel bricks and advances levels', () => {
  const base = freshGame({ mode: 'stages', difficulty: 'vua', level: 1 })
  const lastBrick = {
    id: 1,
    row: 0,
    col: 0,
    x: 180,
    y: 200,
    w: 40,
    h: 18,
    code: 'R',
    type: 'normal',
    hp: 1,
    maxHp: 1,
    breakable: true,
    points: 10
  }
  const steelAccent = {
    id: 2,
    row: 0,
    col: 1,
    x: 10,
    y: 60,
    w: 34,
    h: 18,
    code: 'X',
    type: 'steel',
    hp: Infinity,
    maxHp: Infinity,
    breakable: false,
    points: 0
  }

  const st = {
    ...base,
    bricks: [lastBrick, steelAccent],
    balls: [{
      id: 1,
      x: 200,
      y: 200 + 18 + BALL_R + 1,
      vx: 0,
      vy: -360,
      r: BALL_R,
      speed: 360,
      stuck: false,
      trail: []
    }]
  }

  const cleared = stepGame(st, 0.02, st.paddle.x, { rng: () => 0.99 })
  assert.equal(cleared.status, 'cleared')
  assert.ok(cleared.events.some(e => e.type === 'levelClear'))

  const lv2 = nextLevel(cleared)
  assert.equal(lv2.level, 2)
  assert.equal(lv2.levelName, 'Kim tự tháp')
  assert.equal(lv2.status, 'playing')
  assert.ok(countBreakable(lv2.bricks) > 0)

  const last = freshGame({ mode: 'endless', difficulty: 'vua', level: LEVELS.length })
  const loop = nextLevel(last)
  assert.equal(loop.level, LEVELS.length + 1)
  assert.equal(loop.levelName, 'Cầu vồng')
  assert.ok(loop.ballSpeed > last.ballSpeed)
})
