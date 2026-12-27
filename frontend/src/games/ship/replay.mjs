import { cellsOf, fleets } from './rules.mjs'

const live = ['battle','done']

// The next strike on one board: a shot, a whole bomb, or a hit that a shield turned away.
function strike(shown,next) {
  const at = shown.shots.length, block = next.blocks?.[shown.blocks?.length || 0]
  if (block && block.at<=at) return {cell:block.cell,blocked:true}
  if (next.shots.length<=at) return null
  const bomb = next.bombs?.find(b=>b.at===at)
  return bomb ? {cell:bomb.cell,count:bomb.count} : {cell:next.shots[at]}
}

// The next strike in `next` that `shown` has not displayed yet, or null when there is nothing to replay.
export function nextShot(shown,next) {
  if (!shown || !next || shown.code!==next.code || shown.round!==next.round || shown.phase!=='battle' || !live.includes(next.phase)) return null
  const waiting = ['own','foe'].filter(side=>strike(shown[side],next[side]))
  if (!waiting.length) return null
  // When both sides fired between two updates, the side of the latest shot comes last.
  const side = waiting.length>1 && next.last?.own ? 'foe' : waiting[0]
  return {own:side==='own',...strike(shown[side],next[side])}
}

// Shows one more strike. The rest of the room, such as whose turn it is, stays as it was.
export function land(shown,next,shot) {
  const side = shot.own ? 'own' : 'foe', {size} = next.rules, before = shown[side]
  if (shot.blocked) return {room:{...shown,last:shot,[side]:{...before,shield:false,blocks:next[side].blocks.slice(0,(before.blocks?.length || 0)+1)}},
    impact:{...shot,kind:'shield',combo:0,struck:[],ships:[]}}
  const shots = next[side].shots.slice(0,before.shots.length+(shot.count || 1))
  const hits = next[side].hits.filter(cell=>shots.includes(cell))
  const sunk = next[side].sunk.filter(ship=>cellsOf(ship,fleets[size][ship.index],size).every(cell=>shots.includes(cell)))
  const ships = sunk.filter(ship=>!before.sunk.some(old=>old.index===ship.index))
  const struck = shots.slice(before.shots.length).filter(cell=>hits.includes(cell))
  let combo = 0
  while (combo<shots.length && hits.includes(shots.at(-1-combo))) combo++
  return {room:{...shown,[side]:{...before,shots,hits,sunk},last:shot},
    impact:{...shot,combo,struck,ships,kind:ships.length ? 'sunk' : combo ? 'hit' : 'miss'}}
}
