export const levels=['Dễ · 4 khóa','Vừa · 5 khóa','Khó · 6 khóa']
export const maps=['Thao tác','Chuyên gia']
export const labels=['Dãy số','Lưới định vị','Mật hình','La bàn']
export const symbols=['★','◆','▲','●','✚','☾']
export const arrows=['↑','→','↓','←']
export const side=()=>0
export const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
const paths=[[0,1],[1,2],[2,3],[3,0],[0,1,2],[1,2,3],[2,3,0],[3,0,1]]
const permutations=[[0,1,2,3],[3,2,1,0],[1,0,3,2],[2,3,0,1]]
const select=(a,r)=>a[Math.floor(r()*a.length)]
function shuffle(list,r){
 const a=list.slice()
 for(let i=a.length-1;i>0;i--){
  const k=Math.floor(r()*(i+1));[a[i],a[k]]=[a[k],a[i]]
 }
 return a
}
export function solve(panel,rule){
 const {kind,items}=panel
 if(kind===0){
  const sorted=[...items].sort((a,b)=>a-b)
  return permutations[rule].map(i=>items.indexOf(sorted[i]))
 }
 if(kind===1)return [paths[rule].reduce((id,d)=>id+[-3,1,3,-1][d],4)]
 if(kind===2)return permutations[rule].map(i=>items.indexOf(panel.strip[i]))
 return [(panel.direction+rule)%4]
}
export function clue(kind,rule){
 if(kind===0)return ['Từ bé đến lớn','Từ lớn đến bé','Bé → lớn, đổi chỗ từng cặp','Lớn thứ 2, lớn nhất, bé nhất, bé thứ 2'][rule]
 if(kind===1)return paths[rule].map(d=>arrows[d]).join('  ')
 if(kind===2)return 'Vị trí '+permutations[rule].map(i=>i+1).join(' · ')
 return ['Giữ nguyên','Quay phải 90°','Quay 180°','Quay trái 90°'][rule]
}
function load(g,now,r){
 g.operator=(g.map+g.round)%g.players.length
 const kind=g.order[g.round]
 const items=kind===0?shuffle([1,2,3,4,5,6,7,8,9],r).slice(0,4):
  kind===1?[1,2,3,4,5,6,7,8,9]:kind===2?shuffle(symbols,r).slice(0,4):arrows
 g.panel={kind,items}
 if(kind===2)g.panel.strip=shuffle(items,r)
 if(kind===3)g.panel.direction=Math.floor(r()*4)
 const codes=shuffle(symbols.flatMap(a=>symbols.filter(b=>b!==a).map(b=>a+' '+b)),r)
 const rules=shuffle(kind===1?[0,1,2,3,4,5,6,7]:[0,1,2,3],r)
 g.manual=rules.slice(0,4).map((rule,i)=>({code:codes[i],rule}))
 g.signal=select(g.manual,r).code
 g.sent=false;g.reply=null;g.retry=0;g.botAt=now+1050
}
export function start(n,mode,map,bots,now,match=1,r=Math.random){
 const order=shuffle([0,1,2,3],r)
 order.push(...order.slice(0,mode))
 const g={mode,map,match,bots,phase:'play',begin:now,deadline:now+[180,150,120][mode]*1000,
  players:Array.from({length:n},()=>({solved:0,guided:0})),round:0,order,total:order.length,errors:0}
 load(g,now,r)
 return g
}
// Only transmit the current seat's view. The manual and panel stay separate.
export function snapshot(g,i){
 if(!g)return {}
 const {mode,map,match,phase,begin,deadline,players,round,total,errors,operator,sent,reply,retry,winner,bots,endedAt}=g
 return {mode,map,match,phase,begin,deadline,players,round,total,errors,operator,sent,reply,retry,winner,bots,endedAt,
  kind:g.panel.kind,signal:sent||i===operator?g.signal:null,...(i===operator?{panel:g.panel}:{manual:g.manual})}
}
function finish(g,now,winner){
 g.phase='end';g.winner=winner;g.endedAt=now
}
function apply(g,i,a,now,r){
 if(!a||g.phase!=='play'||g.paused||now>=g.deadline||a.round!==g.round||a.retry!==g.retry||!g.players[i])return false
 if(a.type==='send'&&i===g.operator&&!g.sent){
  g.sent=true;g.botAt=now+1350;return true
 }
 if(!g.sent)return false
 if(a.type==='hint'&&i!==g.operator&&valid(a.row,g.manual.length)){
  const rule=g.manual[a.row].rule
  if(g.reply?.rule===rule&&g.reply.i===i)return false
  g.reply={i,rule};g.botAt=now+1700;return true
 }
 if(a.type!=='answer'||i!==g.operator||!g.reply||!Array.isArray(a.values))return false
 const correct=g.manual.find(row=>row.code===g.signal).rule
 const answer=solve(g.panel,correct)
 if(a.values.length!==answer.length||new Set(a.values).size!==answer.length||!a.values.every(v=>valid(v,g.panel.items.length)))return false
 if(a.values.every((v,j)=>v===answer[j])){
  g.players[i].solved++
  if(correct===g.reply.rule)g.players[g.reply.i].guided++
  if(++g.round===g.total)finish(g,now,0)
  else load(g,now,r)
 }else{
  g.errors++;g.retry++;g.reply=null;g.botAt=now+1500
  if(g.errors===3)finish(g,now,1)
 }
 return true
}
export function input(g,i,a,now,r=Math.random){
 if(g.bots.includes(i))return false
 return apply(g,i,a,now,r)
}
export function advance(g,now,r=Math.random){
 if(g.phase!=='play'||g.paused)return false
 if(now>=g.deadline){finish(g,now,1);return true}
 if(now<g.botAt)return false
 const op=g.operator,a={round:g.round,retry:g.retry}
 if(g.bots.includes(op)){
  if(!g.sent)return apply(g,op,{...a,type:'send'},now,r)
  if(g.reply)return apply(g,op,{...a,type:'answer',values:solve(g.panel,g.reply.rule)},now,r)
 }else if(g.sent&&!g.reply&&g.bots.length===g.players.length-1){
  return apply(g,g.bots[g.round%g.bots.length],{...a,type:'hint',row:g.manual.findIndex(row=>row.code===g.signal)},now,r)
 }
 return false
}
