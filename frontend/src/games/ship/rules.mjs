export const fleets = {8:[4,3,3,2], 10:[5,4,3,3,2]}
export const limits = [0,10,20,30,60]
export const defaults = {size:10,limit:30,again:true,touch:false}

export function cleanRules(value) {
  const {size,limit,again,touch} = value || {}
  if (!Object.hasOwn(fleets,size) || !limits.includes(limit) || typeof again!=='boolean' || typeof touch!=='boolean') return null
  return {size:Number(size),limit,again,touch}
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

export function computerShot({shots,hits,sunk},{size,touch}) {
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
  if (burning.size) return options[0].cell
  // Search loosely until something is hit, so the computer stays beatable.
  const likely = options.filter(o=>o.value>0)
  return pick(likely.slice(0,Math.max(6,Math.ceil(likely.length/3)))).cell
}

export const emotes = ['😂','😱','👏','😭','🔥','😎']
