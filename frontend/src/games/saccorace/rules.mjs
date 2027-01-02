// Nhảy bao bố: bấm đúng lúc kim nằm trong vùng xanh thì nhảy xa, lệch thì ngã.
export const GOAL = 30
export const LEVELS = { easy: { swing: 1.4, skill: 0.6 }, hard: { swing: 1, skill: 0.85 } }
export const ZONE = [0.38, 0.62]
export const needle = (t, swing) => { const x = (t / swing) % 2; return x <= 1 ? x : 2 - x }
export const createRace = () => ({ time: 0, runners: [0, 1].map(() => ({ pos: 0, wait: 0 })), winner: null })

export function tick(race, dt) {
  if (race.winner !== null) return race
  return { ...race, time: race.time + dt, runners: race.runners.map(r => ({ ...r, wait: Math.max(0, r.wait - dt) })) }
}

export function hop(race, who, at) {
  const runner = race.runners[who]
  if (race.winner !== null || runner.wait > 0) return { race, result: null }
  const result = at < ZONE[0] || at > ZONE[1] ? 'fall' : Math.abs(at - 0.5) < 0.05 ? 'great' : 'good'
  const next = { pos: Math.min(GOAL, runner.pos + { great: 2, good: 1.4, fall: 0 }[result]), wait: result === 'fall' ? 1.2 : 0.45 }
  return { race: { ...race, runners: race.runners.map((r, i) => i === who ? next : r), winner: next.pos >= GOAL ? who : null }, result }
}

// Máy đợi kim vào vùng xanh rồi nhảy; `skill` là tỉ lệ không hụt.
export function aiTarget(level, rng = Math.random) {
  if (rng() > LEVELS[level].skill) return rng() < 0.5 ? 0.2 : 0.8
  return 0.4 + rng() * 0.2
}
