// The 12×12 board only appears in the campaign.
export const fleets = {8:[4,3,3,2], 10:[5,4,3,3,2], 12:[6,5,4,3,3,2]}
export const sizes = [8,10]
export const limits = [0,10,20,30,60]
export const modes = ['classic','skill']
export const seriesLengths = [1,3,5]
export const winsNeeded = ({series=1}) => (series+1)/2
export const defaults = {mode:'classic',events:false,series:1,size:10,limit:30,again:true,touch:false}
export const levels = {easy:'Dễ',normal:'Vừa',hard:'Khó'}

// Skill mode: hits earn energy, one skill may be used per turn.
export const skills = {radar:{name:'Radar',cost:2},shield:{name:'Khiên',cost:3},bomb:{name:'Bom',cost:4}}
export const startEnergy = 1
export const maxEnergy = 6

// Hidden in the water when sea events are on. Hitting one is still a miss.
export const crateEnergy = 2
export function hideItems(ships,size) {
  const taken = new Set(ships.flatMap((ship,i)=>cellsOf(ship,fleets[size][i],size)))
  const water = Array.from({length:size*size},(_,cell)=>cell).filter(cell=>!taken.has(cell)), each = size===8 ? 1 : 2
  return Array.from({length:each*2},(_,n)=>({cell:water.splice(Math.floor(Math.random()*water.length),1)[0],kind:n%2 ? 'mine' : 'crate'}))
}
// A storm moves one untouched ship to free water. Cells already fired at stay truthful.
export function driftShips({ships,shots,items},rules) {
  const {size} = rules, avoid = new Set([...shots,...items.map(item=>item.cell)])
  const options = ships.flatMap((ship,index)=>cellsOf(ship,fleets[size][index],size).some(cell=>shots.includes(cell)) ? [] :
    everyPlace(size).filter(p=>(p.at!==ship.at || p.down!==ship.down) && canPlace(ships,index,p,rules) &&
      !cellsOf(p,fleets[size][index],size).some(cell=>avoid.has(cell))).map(p=>({index,ship:p})))
  const move = options.length && pick(options)
  return move ? ships.map((ship,i)=>i===move.index ? move.ship : ship) : ships
}

export function cleanRules(value) {
  const {mode='classic',events=true,series=1,size,limit,again,touch} = value || {}
  if (!modes.includes(mode) || !sizes.includes(size) || typeof events!=='boolean' || !seriesLengths.includes(series) || !limits.includes(limit) || typeof again!=='boolean' || typeof touch!=='boolean') return null
  // Sea events pay out energy, so they only exist in skill mode.
  return {mode,events:mode==='skill' && events,series,size,limit,again,touch}
}

// A ship is {at,down}: its top or left cell, and whether it runs downwards.
export function cellsOf({at,down},length,size) {
  if (!Number.isInteger(at) || at<0 || at>=size*size) return null
  if ((down ? Math.floor(at/size) : at%size)+length>size) return null
  return Array.from({length},(_,n)=>at+n*(down ? size : 1))
}

function around(cells,size) {
  const area = new Set()
  for (const cell of cells) {
    const x=cell%size, y=Math.floor(cell/size)
    for (let row=Math.max(0,y-1);row<=Math.min(size-1,y+1);row++)
      for (let col=Math.max(0,x-1);col<=Math.min(size-1,x+1);col++) area.add(row*size+col)
  }
  return area
}

export function canPlace(ships,index,ship,{size,touch}) {
  const cells = cellsOf(ship,fleets[size][index],size)
  if (!cells) return false
  const area = touch ? new Set(cells) : around(cells,size)
  return ships.every((other,i)=>i===index || !other ||
    !cellsOf(other,fleets[size][i],size).some(cell=>area.has(cell)))
}

export function cleanFleet(value,rules) {
  if (!Array.isArray(value) || value.length!==fleets[rules.size].length) return null
  const ships = []
  for (const ship of value) {
    if (typeof ship?.down!=='boolean' || !canPlace(ships,ships.length,ship,rules)) return null
    ships.push({at:ship.at,down:ship.down})
  }
  return ships
}

const pick = list => list[Math.floor(Math.random()*list.length)]
function everyPlace(size) {
  return Array.from({length:size*size*2},(_,n)=>({at:n>>1,down:n%2===1}))
}

export function randomFleet(rules) {
  const places = everyPlace(rules.size)
  for (;;) {
    const ships = []
    for (let i=0;i<fleets[rules.size].length;i++) {
      const ship = pick(places.filter(place=>canPlace(ships,i,place,rules)))
      if (!ship) break
      ships.push(ship)
    }
    if (ships.length===fleets[rules.size].length) return ships
  }
}

// Turn in place when possible, otherwise use the nearest free position.
export function rotate(ships,index,rules) {
  const {size} = rules, ship = ships[index]
  const distance = at => Math.hypot(at%size-ship.at%size,Math.floor(at/size)-Math.floor(ship.at/size))
  const next = everyPlace(size).filter(p=>p.down!==ship.down && canPlace(ships,index,p,rules))
    .sort((a,b)=>distance(a.at)-distance(b.at))[0]
  return next ? ships.map((s,i)=>i===index ? next : s) : ships
}

// Everything the shooter is allowed to know about a board.
export function report({ships,shots},size) {
  const placed = (ships || []).map((ship,i)=>({...ship,index:i,cells:cellsOf(ship,fleets[size][i],size)}))
  return {
    shots,
    hits:shots.filter(shot=>placed.some(ship=>ship.cells.includes(shot))),
    sunk:placed.filter(ship=>ship.cells.every(cell=>shots.includes(cell))).map(({index,at,down})=>({index,at,down}))
  }
}

// The 3×3 radar area, moved inwards at the edges.
export function radarArea(cell,size) {
  const inside = value => Math.max(1,Math.min(size-2,value))
  return [...around([inside(Math.floor(cell/size))*size+inside(cell%size)],size)]
}
export function bombArea(cell,size) {
  const x = cell%size
  return [cell,cell-size,cell+size,x>0 ? cell-1 : -1,x<size-1 ? cell+1 : -1].filter(c=>c>=0 && c<size*size)
}

export function computerShot({shots,hits,sunk},{size,touch},level='normal') {
  const blocked = new Set(shots.filter(shot=>!hits.includes(shot)))
  for (const ship of sunk) {
    const cells = cellsOf(ship,fleets[size][ship.index],size)
    for (const cell of touch ? cells : around(cells,size)) blocked.add(cell)
  }
  const burning = new Set(hits.filter(hit=>!blocked.has(hit)))
  const score = Array(size*size).fill(0)
  fleets[size].forEach((length,index)=>{
    if (sunk.some(ship=>ship.index===index)) return
    for (const place of everyPlace(size)) {
      const cells = cellsOf(place,length,size)
      if (!cells || cells.some(cell=>blocked.has(cell))) continue
      const known = cells.filter(cell=>burning.has(cell)).length
      for (const cell of cells) if (!burning.has(cell)) score[cell] += 40**known
    }
  })
  const options = score.map((value,cell)=>({value,cell})).filter(o=>!shots.includes(o.cell)).sort((a,b)=>b.value-a.value)
  const slip = {easy:[.8,.65],normal:[.3,.2],hard:[0,0]}[level][burning.size ? 1 : 0]
  if (Math.random()<slip) return pick(options).cell
  if (burning.size) return options[0].cell
  if(level==='hard'){
    // Dò theo chiều dài tàu nhỏ nhất còn lại, chỉ dùng thông tin đã bắn.
    const stride=Math.min(...fleets[size].filter((_,i)=>!sunk.some(ship=>ship.index===i)))
    const hunt=options.filter(o=>o.value>0&&(Math.floor(o.cell/size)+o.cell%size)%stride===0)
    const pool=hunt.length?hunt:options
    return pick(pool.filter(o=>o.value>=pool[0].value*.92)).cell
  }
  // The middle level searches loosely until something is hit.
  const likely = options.filter(o=>o.value>0)
  return pick(likely.slice(0,Math.max(6,Math.ceil(likely.length/3)))).cell
}

export const emotes = ['😂','😱','👏','😭','🔥','😎']
