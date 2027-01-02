import {greet} from '../airport/visit.mjs'
import {clothes,firstWare,isClothes,materials,usable,wares} from './clothes.mjs'
export {clothes,firstWare,materials,usable,wares}

export const minute=60000,slotTime=10*minute
// Màu vải: tên, mặt sáng, mặt tối, chủ đề sàn diễn.
export const colors=[['Kem','#fff1d6','#d9bd90','Mây trắng'],['Cam','#ffa35c','#d4733a','Mùa cam chín'],['Vàng','#ffd75e','#d6a02f','Đồng lúa nắng'],['Đỏ','#f4645f','#b93d48','Lễ hội đèn lồng'],
 ['Hồng','#ff9fc0','#d3668e','Vườn dâu tây'],['Xanh lá','#7fd08a','#46965f','Rừng nhiệt đới'],['Xanh biển','#6dbdf2','#3b7fbd','Biển mùa hè'],['Tím','#bb9bf0','#7d5fc0','Hoàng hôn tím']]
export const trims=[['🔘','Nút áo'],['💗','Trái tim'],['⭐','Ngôi sao'],['🌼','Bông hoa'],['🎀','Chiếc nơ'],['🐾','Dấu chân']]
export const goods={cloth:['🧻','Vải thường',6],wool:['🧶','Vải len',24],starch:['🥣','Hồ vải',8],dye:['🎨','Màu nhuộm',3]}
export const people=['Mèo Mun','Thỏ Bông','Gấu Nâu','Ếch Cốm','Gà Tơ','Cáo Cam']
export const upgrades={
 machine:['🧵','Máy may tự động','Thêm 1 máy may hàng loạt',[160,420]],
 motor:['⚡','Mô-tơ êm','Máy may nhanh hơn 20%',[90,220,480]],
 chair:['🪑','Ghế chờ','Thêm 1 khách mỗi lượt',[110,260]],
 window:['🪟','Tủ kính','Giá bán tại tiệm tăng 8%',[100,240,520]],
 iron:['♨️','Bàn ủi hơi nước','Khách trả thêm 8%',[130,300,600]],
 closet:['🚪','Tủ đồ lớn','Chứa được nhiều đồ may hơn',[70,190,450]],
 cat:['🐱','Mèo thợ phụ','Thêm 1 lần chỉ mũi kim mỗi món',[80,200,400]]
}
// Đồng phục cho chuỗi: món, số lượng, số lượt có tác dụng, tác dụng.
export const uniforms={
 bistro:['🍜','Nhà hàng',3,2,20,'khách trả thêm 6 xu'],
 factory:['🏭','Nhà máy',0,3,10,'mẻ chạy nhanh hơn 30%'],
 freight:['🚚','Vận chuyển',4,2,8,'chuyến xe thêm 25% cước'],
 farm:['🌾','Nông trại',2,2,5,'đơn hàng thêm 30% xu']
}
// Khung đường may trên khổ 200×220: điểm, vòng viền ngoài, các đường may trong có thể có.
const mesh=[
 {n:10,p:[[70,30],[130,30],[185,65],[165,103],[140,87],[140,190],[60,190],[60,87],[35,103],[15,65],[100,135]],e:[[0,7],[1,4],[7,4],[6,4],[7,5],[7,10],[4,10],[5,10],[6,10],[0,10],[1,10]]},
 {n:9,p:[[35,50],[100,30],[165,50],[162,97],[136,108],[146,192],[98,192],[94,114],[38,97]],e:[[1,7],[1,4],[7,4],[7,5],[4,6],[0,7],[2,4],[1,3],[1,8]]},
 {n:11,p:[[65,25],[135,25],[140,82],[160,97],[172,197],[114,197],[100,128],[86,197],[28,197],[40,97],[60,82]],e:[[10,2],[9,6],[3,6],[10,6],[2,6],[0,2],[1,10],[9,7],[3,5],[8,6],[4,6]]},
 {n:9,p:[[72,28],[128,28],[142,62],[124,96],[186,186],[100,203],[14,186],[76,96],[58,62]],e:[[7,3],[8,2],[7,5],[3,5],[0,3],[1,7],[0,2],[1,8]]},
 {n:8,p:[[57,66],[72,30],[128,30],[143,66],[165,124],[152,195],[48,195],[35,124],[70,128],[130,128]],e:[[0,3],[7,8],[8,9],[9,4],[8,6],[9,5],[0,8],[3,9],[0,9],[3,8]]},
 {n:15,p:[[42,28],[76,44],[124,44],[158,28],[163,78],[134,108],[178,128],[148,154],[154,200],[100,184],[46,200],[52,154],[22,128],[66,108],[37,78]],e:[[13,5],[11,7],[13,9],[5,9],[13,7],[5,11],[1,13],[2,5],[11,9],[7,9]]},
 {n:12,p:[[65,25],[100,52],[135,25],[182,70],[178,150],[146,150],[146,198],[100,198],[54,198],[54,150],[22,150],[18,70]],e:[[1,7],[0,9],[2,5],[9,5],[1,9],[1,5],[8,5],[9,6],[9,7],[7,5]]},
 {n:13,p:[[80,20],[120,20],[166,58],[178,114],[138,86],[127,118],[158,208],[100,192],[42,208],[73,118],[62,86],[22,114],[34,58]],e:[[10,4],[9,5],[9,7],[5,7],[0,4],[1,10],[10,5],[4,9],[0,10],[1,4]]}
]
export const level=g=>1+Math.floor(Math.sqrt(g.xp/20))
export const nextXp=lv=>20*lv**2
export const room=g=>[40,80,160,320][g.up.closet]
export const held=g=>g.bag.reduce((a,b)=>a+b,0)
export const machines=g=>1+g.up.machine
// Thị trấn càng đông, càng nhiều khách đặt may.
export const guestCount=(g,pop)=>2+g.up.chair+Math.min(3,Math.floor((pop||0)/15)+Number(pop>0))
export const slot=now=>Math.floor(now/slotTime)
export const key=(i,color)=>i*8+color

function check(ok,msg){if(!ok)throw Error(msg)}
function dice(seed){
 let a=seed>>>0
 return n=>{
  a=a+0x6D2B79F5>>>0
  let t=Math.imul(a^a>>>15,1|a)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return Math.floor(((t^t>>>14)>>>0)/4294967296*n)
 }
}
const open=lv=>clothes.flatMap((v,i)=>v[5]<=lv?[i]:[])
// Người đầu hàng luôn mang sẵn vải, nên ví rỗng vẫn có việc để làm.
function visitor(g,seed,own){
 const roll=dice(seed),lv=level(g),list=open(lv),i=list[roll(list.length)]
 const mine=own||roll(5)<2,price=clothes[i][2]
 return {seed,who:roll(people.length),i,color:roll(8),trim:roll(trims.length),own:mine,pay:mine?Math.round(12+lv*2+price*.4):Math.round(price*1.7+14+roll(8))}
}
export function fresh(seed){
 const g={coins:0,rev:0,xp:0,cloth:6,wool:2,starch:0,dye:[0,4,0,0,4,0,0,0],bag:wares.map(()=>0),best:clothes.map(()=>0),looks:{},
  up:Object.fromEntries(Object.keys(upgrades).map(k=>[k,0])),orders:[],job:null,lines:[],serial:0,sewn:0,earned:0,skip:0,show:-1,medals:0,history:[]}
 g.orders=Array.from({length:7},(_,k)=>visitor(g,seed+k*977,!k))
 return g
}

// ----- Đường kim: đi qua mỗi đường may đúng một lần, càng ít lần cắt chỉ càng đẹp -----
export const least=edges=>{
 const deg={}
 for(const e of edges)for(const p of e)deg[p]=(deg[p]||0)+1
 return Math.max(1,Object.values(deg).filter(n=>n%2).length/2)
}
const link=(a,b)=>a<b?a+'-'+b:b+'-'+a
function joined(edges){
 const seen=new Set([edges[0][0]])
 for(let grew=true;grew;){
  grew=false
  for(const [a,b] of edges)if(seen.has(a)!==seen.has(b)){seen.add(a);seen.add(b);grew=true}
 }
 return edges.every(e=>seen.has(e[0]))
}
const cache=new Map()
export function pattern({i,seed,size}){
 const id=i+':'+seed+':'+size
 if(cache.has(id))return cache.get(id)
 const {n,p,e}=mesh[i],roll=dice(seed^0x7a11),ring=Array.from({length:n},(_,k)=>[k,(k+1)%n])
 let edges=ring
 for(let t=0;t<120;t++){
  const pool=[...e],pick=[]
  while(pick.length<Math.min(size,e.length))pick.push(pool.splice(roll(pool.length),1)[0])
  const all=[...ring,...pick]
  if(joined(all)&&least(all)<=(size>4?2:1)+Number(t>=60)){edges=all;break}
 }
 const used=new Set(edges.flat())
 const made={points:p,ring:n,edges,dots:p.flatMap((_,k)=>used.has(k)?[k]:[]),least:least(edges)}
 cache.set(id,made)
 if(cache.size>40)cache.delete(cache.keys().next().value)
 return made
}
// Khung viền để vẽ hình món đồ, trùng khít với đường may.
export const outline=i=>mesh[i].p.slice(0,mesh[i].n)
export const undone=(edges,strokes)=>{
 const left=new Map(edges.map(e=>[link(...e),e]))
 for(const s of strokes)for(let k=1;k<s.length;k++)left.delete(link(s[k-1],s[k]))
 return left
}
// Số lần phải cắt chỉ thêm nếu kim đang ở điểm `at` và còn các đường `edges`.
function extra(edges,at){
 let rest=edges,sum=0
 while(rest.length){
  const seen=new Set([rest[0][0]])
  for(let grew=true;grew;){
   grew=false
   for(const [a,b] of rest)if(seen.has(a)!==seen.has(b)){seen.add(a);seen.add(b);grew=true}
  }
  const part=rest.filter(e=>seen.has(e[0])),odd=[...seen].filter(q=>part.filter(e=>e.includes(q)).length%2)
  sum+=!seen.has(at)?Math.max(1,odd.length/2):odd.length/2-Number(odd.includes(at))
  rest=rest.filter(e=>!seen.has(e[0]))
 }
 return sum
}
// Mũi kim nên đi tiếp để ít phải cắt chỉ nhất.
export function advise(edges,strokes){
 const left=[...undone(edges,strokes).values()]
 if(!left.length)return null
 const deg=q=>left.filter(e=>e.includes(q)).length,at=strokes.at(-1)?.at(-1)
 const from=at!==undefined&&deg(at)?at:(left.flat().find(q=>deg(q)%2)??left[0][0])
 const ways=left.filter(e=>e.includes(from)).map(e=>{
  const to=e[0]===from?e[1]:e[0]
  return [extra(left.filter(v=>v!==e),to),to]
 })
 return {from,to:ways.sort((a,b)=>a[0]-b[0])[0][1]}
}
export function judge(edges,strokes){
 check(Array.isArray(strokes)&&strokes.length>0&&strokes.length<=edges.length,'Đường may không hợp lệ.')
 const left=new Set(edges.map(e=>link(...e)))
 for(const s of strokes){
  check(Array.isArray(s)&&s.length>1&&s.length<=edges.length+1&&s.every(Number.isInteger),'Đường may không hợp lệ.')
  for(let k=1;k<s.length;k++)check(left.delete(link(s[k-1],s[k])),'Kim đi sai đường may.')
 }
 check(!left.size,'Còn đường chưa may xong.')
 return Math.max(1,3-(strokes.length-least(edges)))
}
export const limit=job=>Math.round(8+pattern(job).edges.length*1.5)*1000
export const quote=(g,o,{color,trim,starch,fast},stars)=>Math.round(o.pay*[0,.8,1,1.25][stars]*(o.color===color?1:.75)*(o.trim===trim?1:.85)*(starch?1.15:1)*(fast?1.25:1)*(1+.08*g.up.iron))

// ----- Bán hàng, xu hướng và sàn diễn -----
export const trend=now=>dice(slot(now)*31+7)(clothes.length)
export const shopPrice=(g,i,now)=>Math.round(clothes[i][2]*(1+.08*g.up.window)*(trend(now)===i?1.4:1))
export function theme(g,now){
 const roll=dice(slot(now)*17+3),list=open(level(g))
 return {color:roll(8),i:list[roll(list.length)]}
}
export function score(g,looks,now){
 const t=theme(g,now)
 let sum=0
 for(const k of looks){
  const i=Math.floor(k/8)
  sum+=(g.looks[k]||0)*8+(k%8===t.color?14:0)+(i===t.i?14:0)
 }
 if(looks.length===3&&new Set(looks.map(k=>Math.floor(k/8))).size===3)sum+=12
 return sum
}
export const seconds=(g,i)=>Math.round((30+clothes[i][5]*6)*.8**g.up.motor*(1-.04*(g.wing||0)))

// ----- Thao tác -----
const whole=(n,max)=>Number.isInteger(n)&&n>0&&n<=max
export function receive(g,i,count){
 check(usable(i)&&whole(count,100),'Xưởng may không dùng món này.')
 const [kind,color,n]=materials[i],gain=n*count
 check((kind==='dye'?g.dye[color]:g[kind])+gain<=9999,'Kho nguyên liệu đã đầy.')
 if(kind==='dye')g.dye[color]+=gain
 else g[kind]+=gain
 return gain+' phần '+(kind==='dye'?'màu '+colors[color][0].toLowerCase():goods[kind][1].toLowerCase())
}
export function take(g,i,count){
 check(isClothes(i)&&whole(count,100)&&g.bag[i]>=count,'Tủ đồ không đủ món này.')
 g.bag[i]-=count
}
export function act(g,d,{now,seed,pop}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 const spend=(i,n=1)=>{
  const [,,,cloth,wool]=clothes[i]
  check(g.cloth>=cloth*n&&g.wool>=wool*n,'Không đủ vải. Mua thêm ở mục Kho vải.')
  g.cloth-=cloth*n;g.wool-=wool*n
 }
 const item=Number.isInteger(d.i)&&clothes[d.i]&&clothes[d.i][5]<=level(g)
 if(d.op==='cut'){
  check(!g.job,'Hãy may xong món đang dở.')
  const o=d.order===null||d.order===undefined?null:g.orders.slice(0,guestCount(g,pop)).find(v=>v.seed===d.order)
  check(d.order===null||d.order===undefined||o,'Khách này đã rời tiệm.')
  const i=o?o.i:d.i
  check(o||item,'Chưa mở khóa mẫu này.')
  check(Number.isInteger(d.trim)&&trims[d.trim]&&Number.isInteger(d.color)&&colors[d.color],'Chọn màu và phụ kiện.')
  const color=o?.own?o.color:d.color,starch=!!o&&d.starch===true
  check(o||held(g)+2<=room(g),'Tủ đồ không đủ chỗ. Hãy bán hoặc gửi bớt.')
  check(o?.own||!color||g.dye[color]>0,'Hết màu '+colors[color][0].toLowerCase()+'. Mua thêm ở mục Kho vải.')
  check(!starch||g.starch>0,'Hết hồ vải.')
  if(!o?.own){spend(i);if(color)g.dye[color]--}
  if(starch)g.starch--
  // Bỏ dở rồi may lại vẫn gặp đúng mẫu cũ.
  g.job={i,color,trim:d.trim,starch,fast:d.fast===true,order:o?o.seed:null,own:!!o?.own,seed:o?o.seed:g.serial*7919+d.i,size:Math.min(8,2+Math.floor(level(g)/2)),at:now}
  return ''
 }
 if(d.op==='drop'){
  const j=g.job
  check(j,'Không có món đang may.')
  if(!j.own){g.cloth+=clothes[j.i][3];g.wool+=clothes[j.i][4];if(j.color)g.dye[j.color]++}
  if(j.starch)g.starch++
  g.job=null
  return 'Đã tháo chỉ, vải trả về kho.'
 }
 if(d.op==='sew'){
  const j=g.job
  check(j,'Không có món đang may.')
  const stars=judge(pattern(j).edges,d.strokes),fast=j.fast&&now-j.at<=limit(j)+2000,o=g.orders.find(v=>v.seed===j.order),k=key(j.i,j.color)
  g.sewn++;g.serial++;g.xp+=stars*3+clothes[j.i][5]
  g.best[j.i]=Math.max(g.best[j.i],stars)
  g.looks[k]=Math.max(g.looks[k]||0,stars)
  g.job=null
  let gain=0,made=0
  const tour=greet(g,'tailor')
  g.coins+=tour;g.earned+=tour
  if(o){
   gain=quote(g,o,{...j,fast},stars)
   g.coins+=gain;g.earned+=gain
   const at=g.orders.indexOf(o)
   g.orders[at]=visitor(g,seed,!at)
  }else{made=stars===3||fast?2:1;g.bag[firstWare+j.i]+=made}
  g.history=[{i:j.i,color:j.color,stars,gain},...g.history].slice(0,6)
  return stars+' sao'+(fast?' · kịp giờ':'')+(o?' · '+people[o.who]+' trả '+gain+' xu':' · cất '+made+' '+clothes[j.i][1].toLowerCase()+' vào tủ')+(tour?' · ✈️ Khách ghé +'+tour+' xu':'')
 }
 if(d.op==='skip'){
  const at=g.orders.slice(0,guestCount(g,pop)).findIndex(v=>v.seed===d.order)
  check(at>=0&&g.job?.order!==d.order,'Khách này đã rời tiệm.')
  check(now>=g.skip,'Chờ một chút rồi mời khách khác.')
  g.orders[at]=visitor(g,seed,!at);g.skip=now+15000
  return 'Đã mời khách tiếp theo.'
 }
 if(d.op==='buy'){
  check(typeof d.key==='string'&&Object.hasOwn(goods,d.key)&&whole(d.count,100),'Chọn từ 1 đến 100 phần.')
  const dye=d.key==='dye'
  check(!dye||Number.isInteger(d.color)&&d.color>0&&colors[d.color],'Chọn màu nhuộm.')
  check((dye?g.dye[d.color]:g[d.key])+d.count<=9999,'Kho nguyên liệu đã đầy.')
  pay(goods[d.key][2]*d.count)
  if(dye)g.dye[d.color]+=d.count
  else g[d.key]+=d.count
  return 'Đã mua '+d.count+' phần '+(dye?'màu '+colors[d.color][0].toLowerCase():goods[d.key][1].toLowerCase())+'.'
 }
 if(d.op==='run'){
  check(item,'Chưa mở khóa mẫu này.')
  check(g.best[d.i]===3,'Tự may mẫu này đạt 3 sao trước để máy học theo.')
  check(g.lines.length<machines(g),'Các máy đều đang chạy.')
  check(whole(d.count,5),'Mỗi mẻ từ 1 đến 5 món.')
  check(held(g)+g.lines.reduce((a,v)=>a+v.count,0)+d.count<=room(g),'Tủ đồ không đủ chỗ.')
  spend(d.i,d.count)
  const power=g.power>0
  if(power)g.power--
  g.lines.push({id:++g.serial,i:d.i,count:d.count,at:now,until:now+Math.ceil(seconds(g,d.i)*d.count*(power?.8:1)*(g.care>now?.88:1))*1000})
  return power?'Máy chạy bằng điện sạch, nhanh hơn 20%.':'Máy đã chạy.'
 }
 if(d.op==='gather'){
  const v=g.lines.find(v=>v.id===d.id)
  check(v&&v.until<=now,'Máy chưa may xong.')
  g.lines=g.lines.filter(x=>x!==v)
  g.bag[firstWare+v.i]+=v.count;g.sewn+=v.count;g.xp+=v.count
  return 'Đã cất '+v.count+' '+clothes[v.i][1].toLowerCase()+' vào tủ.'
 }
 if(d.op==='sell'){
  check(Number.isInteger(d.i)&&clothes[d.i],'Chọn món cần bán.')
  take(g,firstWare+d.i,d.count)
  const gain=shopPrice(g,d.i,now)*d.count
  g.coins+=gain;g.earned+=gain
  return 'Đã bán '+d.count+' '+clothes[d.i][1].toLowerCase()+' · +'+gain+' xu'
 }
 if(d.op==='upgrade'){
  check(typeof d.key==='string'&&Object.hasOwn(upgrades,d.key),'Chọn hạng mục nâng cấp.')
  const cost=upgrades[d.key][3][g.up[d.key]]
  check(cost,'Hạng mục này đã tối đa.')
  pay(cost);g.up[d.key]++
  return 'Đã nâng cấp '+upgrades[d.key][1].toLowerCase()+'.'
 }
 check(d.op==='show','Thao tác không hợp lệ.')
 check(g.show!==slot(now),'Đã diễn buổi này. Chờ chủ đề mới nhé.')
 check(Array.isArray(d.looks)&&d.looks.length===3&&new Set(d.looks).size===3&&d.looks.every(k=>Number.isInteger(k)&&g.looks[k]),'Chọn 3 bộ khác nhau trong bộ sưu tập.')
 const points=score(g,d.looks,now)
 g.show=slot(now);g.coins+=points;g.earned+=points;g.xp+=8
 if(points>=90)g.medals++
 return (points>=90?'🏅 Khán giả đứng dậy vỗ tay':'👏 Khán giả vỗ tay')+' · +'+points+' xu'
}
