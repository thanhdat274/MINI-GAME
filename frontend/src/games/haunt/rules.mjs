export const maps=['Dãy lớp A','Khu nội trú','Khoa thực nghiệm']
export const levels=['Dễ','Thường','Ác mộng']
export const side=()=>0
export const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
export const width=17,height=13,dirs=[-width,1,width,-1],gate=25
export const x=id=>id%width,z=id=>Math.floor(id/width)
export const distance=(a,b)=>Math.abs(x(a)-x(b))+Math.abs(z(a)-z(b))
const plan=[
 '#################',
 '#...............#',
 '#..##.#...#.##..#',
 '#..#..#...#..#..#',
 '#.###.##.##.###.#',
 '#...............#',
 '###.###...###.###',
 '#.....#...#.....#',
 '#.###.##.##.###.#',
 '#...#.......#...#',
 '#...#.#...#.#...#',
 '#...............#',
 '#################'
]
export const floors=maps.map((_,i)=>{
 const tiles=plan.join('').split('')
 if(i===1)for(const id of [37,47,71,81,108,112,139,149,174,182])tiles[id]='.'
 if(i===2)for(const id of [38,46,57,61,70,82,106,114,140,148,176,180])tiles[id]='.'
 return tiles
})
export const lockers=[18,32,90,96,188,202]
const spawn=195
const patrol=[25,32,100,202,195,188,86,18]
export function path(map,from,to){
 if(from===to)return []
 const q=[from],prev={[from]:-1}
 for(let j=0;j<q.length;j++)for(const d of dirs){
  const next=q[j]+d
  if(floors[map][next]!=='.'||next in prev)continue
  prev[next]=q[j]
  if(next===to){
   const steps=[]
   for(let k=to;k!==from;k=prev[k])steps.unshift(k)
   return steps
  }
  q.push(next)
 }
 return []
}
export function start(n,mode,map,bots,now,match=1,random=Math.random){
 const pools=[[35,52,53],[49,65,66],[120,121,124],[130,133,134],[154,156,171],[166,168,185],[22,28,42]]
 const seals=pools.map(a=>a[Math.floor(random()*a.length)])
 while(seals.length>4+mode)seals.splice(Math.floor(random()*seals.length),1)
 const players=Array.from({length:n},(_,i)=>({id:[spawn,194,196,178,177,179][i],dir:0,light:true,battery:1000,keys:0,saves:0,hidden:false,down:false,immune:45,noise:0,next:0,queue:[],seq:0}))
 return {players,bots,match,mode,map,phase:'play',at:now+2500,begin:now+2500,tick:0,limit:[2100,1800,1500][mode],seals,total:seals.length,
 ghosts:Array.from({length:mode===2?2:1},(_,i)=>({id:i?86:25,way:i?4:1,next:30,alert:0,target:-1}))}
}
export function snapshot(g){
 if(!g)return {}
 return {...g,players:g.players.map(({queue,...p})=>p)}
}
export function input(g,i,commands){
 const p=g.players[i]
 if(!p||g.paused||g.phase!=='play'||p.down||!Array.isArray(commands)||commands.length>8)return false
 let dirty=false
 for(const cmd of commands){
  if(!valid(cmd?.seq,1e9)||cmd.seq<=p.seq||!['up','down','left','right','hide','light'].includes(cmd.key))continue
  if(p.queue.length>=3)break
  p.seq=cmd.seq;p.queue.push(cmd.key);dirty=true
 }
 return dirty
}
function move(g,p,key){
 const t=g.tick
 p.next=t+2
 if(key==='hide'&&lockers.includes(p.id)){p.hidden=!p.hidden;p.light=false;p.noise=0;return}
 if(p.hidden)return
 if(key==='light'){p.light=!p.light&&p.battery>50;return}
 if(key==='left'||key==='right'){p.dir=(p.dir+(key==='left'?3:1))%4;return}
 const id=p.id+dirs[p.dir]*(key==='up'?1:-1)
 if(floors[g.map][id]!=='.')return
 p.noise=t-p.walk<=5?t+13:t+3;p.walk=t;p.id=id;p.next=t+4
}
function bot(g,p,i){
 const hurt=g.players.find(q=>q.down)
 // Split up when possible, then regroup at the gate.
 const choices=g.seals.filter(id=>!g.players.some(q=>q!==p&&!q.down&&q.goal===id))
 const targets=choices.length?choices:g.seals
 const aim=hurt?.id??targets.slice().sort((a,b)=>distance(a,p.id)-distance(b,p.id))[0]??gate
 p.goal=aim
 let id=path(g.map,p.id,aim)[0]
 const ghost=g.ghosts.find(m=>distance(m.id,p.id)<=2)
 if(ghost&&!hurt&&p.immune<g.tick){
  p.light=false
  id=dirs.map(d=>p.id+d).find(k=>floors[g.map][k]==='.'&&distance(k,ghost.id)>distance(p.id,ghost.id))??id
 }
 if(id!==undefined){p.dir=dirs.indexOf(id-p.id);p.id=id;p.noise=g.tick+2}
 p.next=g.tick+6+(i%3)
}
function haunt(g,m){
 const t=g.tick
 let closest=99
 for(const [i,p] of g.players.entries()){
  if(p.hidden||p.down||p.immune>t)continue
  const d=distance(p.id,m.id)
  if(d>=closest||d>9)continue
  const route=path(g.map,m.id,p.id)
  const visible=route.length===d&&(x(p.id)===x(m.id)||z(p.id)===z(m.id))
  if(d<=1||visible&&d<=(p.light?9:3)||p.noise>t&&route.length<=6+g.mode){
   m.target=i;m.goal=p.id;m.alert=t+35;closest=d
  }
 }
 if(t>=m.alert||g.players[m.target]?.hidden||g.players[m.target]?.down)m.target=-1
 if(m.target<0&&m.id===patrol[m.way])m.way=(m.way+1)%patrol.length
 const aim=m.target<0?patrol[m.way]:m.goal
 m.id=path(g.map,m.id,aim)[0]??m.id
 m.next=t+(m.target<0?10:7)-g.mode
}
function step(g){
 const t=++g.tick
 for(const [i,p] of g.players.entries()){
  if(p.down)continue
  p.battery=Math.min(1000,Math.max(0,p.battery+(p.light?-2:3)))
  if(!p.battery)p.light=false
  if(t>=p.next){
   if(g.bots.includes(i)){p.hidden=false;bot(g,p,i)}
   else if(p.queue.length)move(g,p,p.queue.shift())
  }
  if(p.hidden)continue
  const index=g.seals.indexOf(p.id)
  if(index>=0){g.seals.splice(index,1);p.keys++}
  for(const q of g.players)if(q.down&&distance(p.id,q.id)<=1){
   q.down=false;q.immune=t+50;p.immune=t+35;p.saves++
  }
  if(!g.seals.length&&p.id===gate&&!g.bots.includes(i)){g.phase='end';g.winner=0;return}
 }
 for(const m of g.ghosts){
  if(t>=m.next)haunt(g,m)
  for(const p of g.players)if(!p.hidden&&!p.down&&p.immune<=t&&m.id===p.id){
   p.down=true;p.queue=[];p.light=false;m.target=-1;m.way=(m.way+2)%patrol.length
  }
 }
 if(t>=g.limit||g.players.every(p=>p.down)){g.phase='end';g.winner=1}
}
export function advance(g,now){
 if(g.paused||g.phase!=='play'||now<g.at+100)return false
 while(g.at+100<=now&&g.phase==='play'){g.at+=100;step(g)}
 return true
}
