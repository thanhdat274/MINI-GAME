export const levels = [
  { name:'Dễ', cols:9, rows:9, mines:10 },
  { name:'Trung bình', cols:16, rows:16, mines:40 },
  { name:'Khó', cols:30, rows:16, mines:99 }
]

export function fresh(level) {
  const {cols,rows} = level
  return {level, status:'ready', cells:Array.from({length:cols*rows},()=>({count:0}))}
}

function around({cols,rows}, i) {
  const x=i%cols, y=Math.floor(i/cols), result=[]
  for(let r=Math.max(0,y-1);r<=Math.min(rows-1,y+1);r++)
    for(let c=Math.max(0,x-1);c<=Math.min(cols-1,x+1);c++)
      if(r*cols+c!==i) result.push(r*cols+c)
  return result
}

function plant(cells,level,first) {
  const safe=new Set([first,...around(level,first)])
  const pool=cells.map((_,i)=>i).filter(i=>!safe.has(i))
  for(let n=0;n<level.mines;n++) {
    const k=Math.floor(Math.random()*pool.length)
    const index=pool[k]
    pool[k]=pool[pool.length-1]
    pool.pop()
    cells[index].mine=true
    for(const j of around(level,index)) cells[j].count++
  }
}

export function move(game,i,flag=false,now=Date.now()) {
  const {level,status}=game
  const target=game.cells[i]
  if(status==='won'||status==='lost'||target.open||(!flag&&target.flag)) return game
  const cells=game.cells.map(c=>({...c}))
  if(flag) {
    cells[i].flag=!target.flag
    return {...game,cells}
  }
  if(status==='ready') plant(cells,level,i)
  const next={...game,cells,start:game.start??now,status:'playing'}
  if(cells[i].mine) {
    cells[i].hit=true
    return {...next,status:'lost',end:now}
  }
  const stack=[i]
  while(stack.length) {
    const j=stack.pop(), cell=cells[j]
    if(cell.open||cell.flag) continue
    cell.open=true
    if(!cell.count) stack.push(...around(level,j))
  }
  if(cells.every(c=>c.mine||c.open)) {
    for(const c of cells) if(c.mine) c.flag=true
    return {...next,status:'won',end:now}
  }
  return next
}
