import test from 'node:test'
import assert from 'node:assert/strict'
import {
  GRAVITY,
  GROUND_Y,
  MAX_SPEED,
  SLING_X,
  SLING_Y,
  STAGES,
  SWEEP_BONUS,
  buildEndlessStage,
  freshGame,
  isSettled,
  nextStage,
  predictTrajectory,
  settleThrow,
  stepPhysics,
  throwSandal,
} from './rules.mjs'

test('STAGES has 12 handcrafted valid stages with 3 sandals each', () => {
  assert.equal(STAGES.length, 12)
  const kindsSeen = new Set()
  STAGES.forEach((stage, index) => {
    assert.equal(stage.id, index + 1)
    assert.ok(stage.name.length > 0)
    assert.equal(stage.sandals, 3)
    assert.ok(stage.platforms.length >= 1)
    assert.ok(stage.layout.length >= 3)
    for (const c of stage.layout) kindsSeen.add(c.kind)

    const g = freshGame({ mode: 'stages', stageIndex: index })
    assert.equal(g.phase, 'aiming')
    assert.equal(g.sandalsLeft, 3)
    assert.equal(g.cans.length, stage.layout.length)
    assert.equal(g.cans.every(c => !c.down), true)
  })
  assert.ok(kindsSeen.has('normal'))
  assert.ok(kindsSeen.has('gold'))
  assert.ok(kindsSeen.has('bomb'))
  assert.ok(kindsSeen.has('steel'))
})

test('endless mode generates progressive waves', () => {
  const w1 = buildEndlessStage(1)
  const w6 = buildEndlessStage(6)
  assert.equal(w1.sandals, 3)
  assert.ok(w1.layout.length >= 3)
  assert.notEqual(w6.wind, 0)
  assert.ok(w6.platforms.length >= 2)
})

test('throwSandal launches sandal, decrements count, and clamps speed', () => {
  const g0 = freshGame({ mode: 'stages', stageIndex: 0 })
  // Too weak -> ignored
  assert.equal(throwSandal(g0, 5, 5), g0)

  const g1 = throwSandal(g0, 5000, -5000)
  assert.equal(g1.phase, 'flying')
  assert.equal(g1.sandalsLeft, 2)
  assert.ok(g1.sandal)
  assert.equal(g1.sandal.x, SLING_X)
  assert.equal(g1.sandal.y, SLING_Y)
  const spd = Math.hypot(g1.sandal.vx, g1.sandal.vy)
  assert.ok(Math.abs(spd - MAX_SPEED) < 1e-6)
})

test('gravity arc and wind act on flying sandal', () => {
  let g = freshGame({ mode: 'stages', stageIndex: 4 }) // Stage 5 has wind -50
  assert.ok(g.wind < 0)
  g = throwSandal(g, 520, -420)
  const initialVx = g.sandal.vx
  const initialVy = g.sandal.vy

  for (let i = 0; i < 15; i++) {
    g = stepPhysics(g, 1 / 60)
  }
  // Gravity increases vy (downward)
  assert.ok(g.sandal.vy > initialVy + GRAVITY * 0.2)
  // Negative wind reduces vx
  assert.ok(g.sandal.vx < initialVx)
  // Sandal moved right and rose before falling
  assert.ok(g.sandal.x > SLING_X)

  const arc = predictTrajectory(g, 520, -420, 12)
  assert.ok(arc.length > 0)
  assert.ok(arc[0].x > SLING_X)
})

test('direct hit knocks cans off platform and awards points', () => {
  let g = freshGame({ mode: 'stages', stageIndex: 0 })
  // Aim directly toward the 3-can pyramid around (605, 367)
  g = throwSandal(g, 760, -255)
  let knockedEvents = 0
  for (let i = 0; i < 240; i++) {
    g = stepPhysics(g, 1 / 60)
    knockedEvents += g.events.filter(e => e.type === 'knock').length
    if (isSettled(g)) break
  }
  const downCount = g.cans.filter(c => c.down).length
  assert.ok(downCount >= 1, `expected at least 1 can knocked down, got ${downCount}`)
  assert.ok(g.score >= 100)
  assert.equal(knockedEvents, downCount)
})

test('explosive can triggers chain explosion and knocks neighbors', () => {
  // Stage 11 (index 10) has two bomb cans on the bottom row
  let g = freshGame({ mode: 'stages', stageIndex: 10 })
  const firstBomb = g.cans.find(c => c.kind === 'bomb')
  assert.ok(firstBomb)

  // Place sandal just to the left of the first bomb moving fast into it
  g = {
    ...g,
    phase: 'flying',
    sandalsLeft: 2,
    sandal: {
      x: firstBomb.x - 36,
      y: firstBomb.y,
      vx: 720,
      vy: 0,
      angle: 0,
      omega: 12,
      r: 22,
      hits: 0,
      age: 0,
      alive: true,
      trail: [],
    },
  }

  let explodeCount = 0
  for (let i = 0; i < 90; i++) {
    g = stepPhysics(g, 1 / 60)
    explodeCount += g.events.filter(e => e.type === 'explode').length
  }
  assert.ok(explodeCount >= 2, `expected chain explosion of >=2 bombs, got ${explodeCount}`)
  const knocked = g.cans.filter(c => c.down).length
  assert.ok(knocked >= 4, `expected explosion to knock >=4 cans, got ${knocked}`)
})

test('heavy steel can takes 2 hits when remaining on platform', () => {
  let g = freshGame({ mode: 'stages', stageIndex: 6 }) // Stage 7 has a steel can
  const steel = g.cans.find(c => c.kind === 'steel')
  assert.equal(steel.hp, 2)

  // Moderate impact hits steel can -> dents it from hp 2 to 1
  g = {
    ...g,
    phase: 'flying',
    sandalsLeft: 2,
    sandal: {
      x: steel.x - 36,
      y: steel.y,
      vx: 320,
      vy: 0,
      angle: 0,
      omega: 8,
      r: 22,
      hits: 0,
      age: 0,
      alive: true,
      trail: [],
    },
  }
  let sawDent = false
  for (let i = 0; i < 10; i++) {
    g = stepPhysics(g, 1 / 60)
    if (g.events.some(e => e.type === 'dent' && e.id === steel.id)) sawDent = true
  }
  const steelAfter = g.cans.find(c => c.id === steel.id)
  assert.equal(sawDent, true)
  assert.equal(steelAfter.hp, 1)
})

test('settleThrow detects stage clear with bonus & stars, and nextStage advances', () => {
  let g = freshGame({ mode: 'stages', stageIndex: 0 })
  g = throwSandal(g, 500, -300) // sandalsLeft becomes 2
  // Simulate all cans knocked down
  g = {
    ...g,
    cans: g.cans.map(c => ({ ...c, down: true, scored: true, y: GROUND_Y - 25 })),
    score: 350,
  }
  const won = settleThrow(g)
  assert.equal(won.phase, 'won')
  assert.equal(won.stars, 3)
  assert.equal(won.stageBonus, 300) // 2 spare sandals * 150
  assert.equal(won.score, 650)

  const stage2 = nextStage(won)
  assert.equal(stage2.stageIndex, 1)
  assert.equal(stage2.phase, 'aiming')
  assert.equal(stage2.score, 650)
})

test('settleThrow detects out-of-sandals loss when cans remain', () => {
  let g = freshGame({ mode: 'stages', stageIndex: 0 })
  // Throw all 3 sandals backwards/away so no cans fall
  for (let t = 0; t < 3; t++) {
    g = throwSandal(g, -220, -150)
    g = stepPhysics(g, 0.05)
    g = settleThrow(g)
  }
  assert.equal(g.sandalsLeft, 0)
  assert.equal(g.phase, 'lost')
})

test('tính điểm theo lượt: mỗi lượt một dép, hai người ném chung một tháp rồi so điểm', () => {
  const land = (g, downs) => settleThrow({
    ...g,
    phase: 'flying',
    score: g.score + downs * 100,
    cans: g.cans.map((c, i) => ({ ...c, down: i < downs })),
  })
  const solo = freshGame({ mode: 'turns' })
  assert.equal(solo.turnsTotal, 10)
  assert.equal(solo.sandalsLeft, 1)
  const swept = land(solo, solo.cans.length)
  assert.equal(swept.turn, 1)
  assert.equal(swept.phase, 'aiming')
  assert.equal(swept.score, 300 + SWEEP_BONUS)
  assert.equal(swept.lastThrow.sweep, true)

  let duo = freshGame({ mode: 'turns', players: 2 })
  const tower = duo.stageName
  duo = land(duo, 2)
  assert.equal(duo.player, 1)
  assert.equal(duo.score, 0)
  assert.equal(duo.stageName, tower)
  while (duo.phase !== 'won') duo = land(duo, duo.player === 0 ? 1 : 0)
  assert.equal(duo.turn, 11)
  assert.deepEqual(duo.scores, [700, 0])
})
