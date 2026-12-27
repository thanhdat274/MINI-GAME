import { cellsOf, fleets } from './rules.mjs'

const live = ['battle','done']

// The next shot in `next` that `shown` has not displayed yet, or null when there is nothing to replay.
export function nextShot(shown,next) {
  if (!shown || !next || shown.code!==next.code || shown.round!==next.round || shown.phase!=='battle' || !live.includes(next.phase)) return null
  const waiting = ['own','foe'].filter(side=>next[side].shots.length>shown[side].shots.length)
  if (!waiting.length) return null
  // When both sides fired between two updates, the side of the latest shot comes last.
  const side = waiting.length>1 && next.last?.own ? 'foe' : waiting[0]
  return {own:side==='own',cell:next[side].shots[shown[side].shots.length]}
}

// Shows one more shot. The rest of the room, such as whose turn it is, stays as it was.
export function land(shown,next,shot) {
  const side = shot.own ? 'own' : 'foe', {size} = next.rules
  const shots = next[side].shots.slice(0,shown[side].shots.length+1)
  const hits = next[side].hits.filter(cell=>shots.includes(cell))
  const sunk = next[side].sunk.filter(ship=>cellsOf(ship,fleets[size][ship.index],size).every(cell=>shots.includes(cell)))
  const fresh = sunk.find(ship=>!shown[side].sunk.some(old=>old.index===ship.index))
  let combo = 0
  while (combo<shots.length && hits.includes(shots.at(-1-combo))) combo++
  return {room:{...shown,[side]:{...shown[side],shots,hits,sunk},last:shot},
    impact:{...shot,combo,kind:fresh ? 'sunk' : combo ? 'hit' : 'miss',ship:fresh || null}}
}
