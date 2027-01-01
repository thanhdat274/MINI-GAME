import {catalog} from './catalog.mjs'
export const modes=['Sự nghiệp','Đấu máy','Chung thiết bị','Online','Đấu giá mù','Đấu giá tốc độ','Sinh tồn tài chính']
export const traits=['Thận trọng','Săn hàng hiếm','Mạo hiểm','Buôn nhanh']
export const goals=['Sau 15 ngày, đứng đầu và đạt mốc tài sản: Dễ 25.000, Vừa 22.000, Khó 18.000 xu.','Thi đấu với các tay buôn do máy điều khiển.','Chuyển thiết bị cho người tiếp theo sau mỗi lượt.','Thi đấu trực tuyến, tối đa 12 người.','Mọi thùng đều kín, không được soi trước.','Mỗi lượt trả giá chỉ có 8 giây.','Phí thuê kho tăng mỗi ngày. Ai hết tài sản sẽ bị loại.']
const rand=n=>Math.floor(Math.random()*n)
const index=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
// Máy càng khó càng tranh giá cao nên mốc tài sản thấp dần, nếu không gần như không thể đạt.
export const target=g=>[25000,22000,18000][g.level]??25000
export const minimum=g=>g.bid+(g.leader<0?0:100)
export const price=(g,x)=>Math.round(catalog[x.id].base*g.market[catalog[x.id].group]/100*(x.broken?.39:1))
export const repair=x=>Math.ceil(catalog[x.id].base*.26)
export const wealth=(g,p)=>p.cash+p.items.reduce((v,x)=>v+price(g,x),0)
export const fee=g=>g.mode===6?500+g.day*260:0
export const tasks=p=>[[p.won>=1,'Thắng một kho',300],[p.fixed>=3,'Sửa 3 món',450],[p.seen.length>=20,'Sưu tầm 20 món',700],[p.seen.some(i=>catalog[i].tier===4),'Tìm đồ huyền thoại',1000],[p.sales>=15000,'Bán hàng được 15.000 xu',900]]
function reward(g,p){
 if(g.mode!==0)return
 tasks(p).forEach(([done,,bonus],j)=>{if(done&&!p.claimed.includes(j)){p.claimed.push(j);p.cash+=bonus}})
}
function item(group,rare=false){
 const roll=rand(100)
 const k=rare?13+rand(8):roll<46?rand(8):roll<76?8+rand(5):roll<93?13+rand(4):roll<99?17+rand(3):20
 return {id:group*21+k,broken:rand(100)<38}
}
function timer(g,t){
 g.until=g.phase==='end'?0:t+(g.phase==='bid'?(g.mode===5?8000:g.online?30000:0):g.online?60000:0)
 if(g.until===t)g.until=0
}
function turn(g,t,from){
 for(let d=1;d<=g.players.length;d++){
  const i=(from+d)%g.players.length,p=g.players[i]
  if(!p.out&&!p.pass&&i!==g.leader&&wealth(g,p)>=minimum(g)){
   g.turn=i;timer(g,t);return
  }
 }
 if(g.leader<0){
  g.phase='unsold';g.turn=g.players.findIndex(p=>!p.out);timer(g,t)
 }else{
  const p=g.players[g.leader]
  p.cash-=g.bid;p.won++
  g.turn=g.leader;g.phase='unpack';g.opened=[];timer(g,t)
  reward(g,p)
 }
}
function deal(g,t){
 g.phase='bid';g.day++;g.leader=-1;g.scans=[];g.opened=[]
 g.group=(g.first+g.day-1)%10
 g.market=Array.from({length:10},()=>75+rand(56))
 g.lot=Array.from({length:6},(_,i)=>item(rand(4)?g.group:rand(10),i===5&&g.day%4===0))
 g.bonus=g.day%4===0
 g.offer=item(rand(10));g.offerCost=Math.round(catalog[g.offer.id].base*(.65+rand(46)/100))
 g.bid=g.reserve=400+100*rand(7)
 g.players.forEach(p=>{p.pass=false;p.scanned=false;p.bought=false})
 turn(g,t,(g.day-2+g.players.length)%g.players.length)
}
export function start(n,mode,now,match=1,level=1,days=5,online=false){
 if(!index(mode,7)||!Number.isInteger(n)||n<2||n>(online?12:8))throw Error('Số người không hợp lệ')
 const g={match,mode,day:0,days:mode===0?15:mode===6?10:[3,5,10].includes(days)?days:5,level,online,rev:0,first:rand(10),
 players:Array.from({length:n},(_,i)=>({cash:10000,items:[],seen:[],won:0,fixed:0,sales:0,claimed:[],out:false,bot:!online&&mode!==2&&i>0}))}
 deal(g,now)
 return g
}
function collect(p,x){
 p.items.push({...x})
 if(!p.seen.includes(x.id))p.seen.push(x.id)
}
function unpack(g,j){
 if(g.opened.includes(j))return
 g.opened.push(j);collect(g.players[g.leader],g.lot[j])
}
function sell(g,p,j){
 const v=price(g,p.items[j])
 p.cash+=v;p.sales+=v;p.items.splice(j,1)
}
function finish(g){
 g.phase='end';g.until=0
 const eligible=g.players.filter(p=>!p.out)
 const high=Math.max(...eligible.map(p=>wealth(g,p)))
 g.winners=g.players.flatMap((p,i)=>!p.out&&wealth(g,p)===high?[i]:[])
 if(g.mode===0&&high<target(g))g.winners=[]
}
function next(g,t){
 g.last={leader:g.leader,day:g.day,bid:g.bid,value:g.lot.reduce((sum,x)=>sum+price(g,x),0),lot:g.lot}

 if(g.mode===6)for(const p of g.players)if(!p.out){
  while(p.cash<fee(g)&&p.items.length)sell(g,p,0)
  p.cash-=fee(g)
  if(wealth(g,p)<=0){p.out=true;p.cash=0}
 }
 if(g.day>=g.days||g.players.filter(p=>!p.out).length<2)finish(g)
 else deal(g,t)
}
export function act(g,i,d,t){
 if(g.phase==='end'||d.rev!==g.rev||d.match!==g.match||!g.players[i]||g.players[i].out)return false
 const p=g.players[i],j=d.slot,k=d.op
 const freeOp=['buy','sell','bulk','fix'].includes(k)
 if(i!==g.turn&&!freeOp)return false
 if(k==='next'&&g.phase!=='bid'){
  if(g.phase==='unpack')for(let a=0;a<6;a++)unpack(g,a)
  reward(g,p);next(g,t)
 }else if(k==='open'&&g.phase==='unpack'&&index(j,6)&&!g.opened.includes(j))unpack(g,j)
 else if(k==='scan'&&g.phase==='bid'&&g.mode!==4&&!p.scanned&&index(j,6)&&j>=3&&p.cash>=60){
  p.cash-=60;p.scanned=true;g.scans.push({i,j})
 }else if(k==='pass'&&g.phase==='bid'){
  p.pass=true;turn(g,t,i)
 }else if(k==='bid'&&g.phase==='bid'&&Number.isSafeInteger(d.amount)&&d.amount>=minimum(g)&&d.amount<=p.cash){
  g.bid=d.amount;g.leader=i;turn(g,t,i)
 }else if(k==='buy'&&!p.bought&&p.cash>=g.offerCost){
  p.bought=true;p.cash-=g.offerCost;collect(p,g.offer)
 }else if(k==='sell'&&index(j,p.items.length))sell(g,p,j)
 else if(k==='bulk'&&p.items.length){while(p.items.length)sell(g,p,0)}
 else if(k==='fix'&&index(j,p.items.length)&&p.items[j].broken&&p.cash>=repair(p.items[j])){
  p.cash-=repair(p.items[j]);p.items[j].broken=false;p.fixed++
 }else return false
 reward(g,p);g.rev++
 return true
}
export function advance(g,t){
 if(g.phase==='end'||!g.until||t<g.until)return false
 return act(g,g.turn,{op:g.phase==='bid'?'pass':'next',rev:g.rev,match:g.match},t)
}
export function leave(g,i,t){
 if(g.phase==='end'||g.players[i].out)return
 const p=g.players[i];p.out=true
 if(g.players.filter(q=>!q.out).length<=1){finish(g);return}
 if(g.phase==='bid'&&g.leader===i){g.leader=-1;g.bid=g.reserve}
 if(g.turn===i){
  if(g.phase==='bid')turn(g,t,i)
  else next(g,t)
 }
 g.rev++
}
export function view(g,i){
 if(!g)return null
 const {first,scans,...v}=g
 return {...v,lot:g.lot.map((x,j)=>g.phase==='bid'?(g.mode!==4&&(j<3||scans.some(a=>a.i===i&&a.j===j))?x:null):g.phase==='unpack'&&!g.opened.includes(j)?null:x),
 players:g.players.map((p,k)=>k===i?p:{cash:p.cash,out:p.out,pass:p.pass,won:p.won,value:wealth(g,p),bot:p.bot})}
}
export function bot(g,t){
 const i=g.turn,p=g.players[i]
 if(!p?.bot||g.phase==='end')return
 const play=(op,slot,amount)=>act(g,i,{op,slot,amount,rev:g.rev,match:g.match},t)
 if(g.phase!=='bid'){
  if(g.phase==='unpack')for(let j=0;j<6;j++)play('open',j)
  p.items.forEach((x,j)=>{if(x.broken)play('fix',j)})
  play('bulk');play('next');return
 }
 const style=(i+3)%4
 if(g.level>0&&g.mode!==4&&!p.scanned)play('scan',3+rand(3))
 const visible=view(g,i).lot
 const estimate=visible.reduce((v,x)=>v+(x?price(g,x):465),0)
 const noise=(Math.random()-.5)*[.95,.52,.19][g.level]
 const ceiling=estimate*([.69,.82,.94][g.level]+noise+[-.09,.03,.14,0][style])+(style===1&&g.bonus?550:0)
 const min=minimum(g)
 if(min>ceiling||min>p.cash)play('pass')
 else play('bid',null,Math.min(p.cash,min+[0,100,300,200][style]))
}
