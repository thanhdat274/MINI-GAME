import {greet} from '../airport/visit.mjs'
import {firstGreen} from '../tailor/clothes.mjs'

export const minute=60000,hour=60*minute,slotTime=10*minute
export const slot=now=>Math.floor(now/slotTime)
// Đồ nghề: biểu tượng, tên, giá gốc.
export const mats=[['🔩','Ốc vít',4],['⚙️','Nhông xích',9],['🛞','Lốp xe',12],['🎨','Sơn xe',7],['💺','Nệm ghế',10]]
// Nơi gửi xe: biểu tượng, tên, đường dẫn, số việc sinh ra một xe, tên xe, đồ nghề cho lần sửa nhẹ.
export const sources={
 home:['🏘️','Khu phố','',0,'Xe máy nhà',[0,0,0,0,0]],
 farm:['🌾','Nông trại','nong-trai-vui-ve',24,'Máy cày',[2,1,1,0,0]],
 factory:['🏭','Nhà máy','quan-ly-nha-may-che-bien',4,'Xe nâng',[2,2,0,1,0]],
 freight:['🚚','Vận chuyển','van-chuyen-hang-hoa',3,'Xe tải',[1,1,2,0,0]],
 bistro:['🍜','Nhà hàng','nha-hang-hanh-phuc',6,'Xe bán phở',[2,0,1,1,1]],
 market:['🛒','Siêu thị','quan-ly-sieu-thi',5,'Xe giao hàng',[2,1,1,1,0]],
 port:['⚓','Cảng biển','quan-ly-cang-bien',2,'Xe cẩu',[3,2,1,0,0]],
 tailor:['🧵','Xưởng may','xuong-may-hanh-phuc',3,'Xe chở vải',[1,1,1,1,1]],
 recycle:['♻️','Tái chế','nha-may-tai-che',2,'Xe gom rác',[3,1,1,1,0]],
 energy:['⚡','Năng lượng','de-che-nang-luong',2,'Xe thợ điện',[2,2,1,0,0]],
 build:['🏗️','Xây dựng','cong-ty-xay-dung',2,'Xe ben',[3,1,2,0,0]],
 airport:['✈️','Sân bay','quan-ly-san-bay',2,'Xe kéo hành lý',[2,1,2,1,0]],
 furniture:['🪑','Nội thất','xuong-noi-that',2,'Xe chở gỗ',[2,1,2,0,1]],
 town:['🏡','Thị trấn','thi-tran-hanh-phuc',15,'Xe buýt',[1,1,1,0,2]]
}
// Mức sửa: tên, cấp mở, hệ số đồ nghề, phút chờ sơn khô, tiền công.
export const sizes=[['Nhẹ',1,1,3,20],['Vừa',3,2,8,44],['Nặng',5,4,18,92]]
// Bảo dưỡng xe máy cho cả chuỗi, tính theo giờ thật: biểu tượng, tên, đồ nghề, tác dụng.
export const cares={
 farm:['🌾','Nông trại',[3,2,1,0,0],'máy cày êm, cây lớn nhanh hơn 12%'],
 factory:['🏭','Nhà máy',[3,3,0,0,0],'băng chuyền trơn, mẻ nhanh hơn 12%'],
 freight:['🚚','Vận chuyển',[2,1,3,0,0],'lốp mới, xe chạy nhanh hơn 12%'],
 bistro:['🍜','Nhà hàng',[2,0,1,1,1],'xe phở sạch bóng, mỗi khách trả thêm 2 xu'],
 market:['🛒','Siêu thị',[2,1,1,1,0],'giao hàng tận nhà, mỗi hóa đơn thêm 2 xu'],
 port:['⚓','Cảng biển',[4,3,1,0,0],'cần cẩu chắc, chuyến tàu thêm 6% tiền'],
 tailor:['🧵','Xưởng may',[3,2,0,0,1],'máy may tra dầu, mẻ may nhanh hơn 12%'],
 recycle:['♻️','Tái chế',[3,2,1,0,0],'máy nghiền bén, chạy nhanh hơn 12%'],
 energy:['⚡','Năng lượng',[3,3,0,0,0],'trạm phát êm, thêm 8% điện'],
 build:['🏗️','Xây dựng',[4,2,1,0,0],'cần cẩu khỏe, thợ làm nhanh hơn 12%'],
 airport:['✈️','Sân bay',[2,2,2,0,0],'xe kéo chạy êm, chuyến bay nhanh hơn 12%'],
 furniture:['🪑','Nội thất',[3,2,0,1,0],'máy cưa bén, sơn khô nhanh hơn 12%'],
 town:['🏡','Thị trấn',[2,1,2,1,1],'xe buýt đúng giờ, dân vui thêm 4%']
}
export const careRoom=12*hour
export const careTime=g=>(3+g.up.oil)*hour
// Hàng thật của Nhà máy tái chế đổi thành đồ nghề: mã hàng, loại đồ nghề, số phần.
export const swaps=[[firstGreen+2,1,4],[firstGreen+3,3,5],[firstGreen+5,4,4]]
export const upgrades={
 oven:['🔥','Buồng sấy','Sơn khô nhanh hơn 10%',[110,280,560]],
 bay:['🛠️','Cầu nâng','Thêm 1 khoang sửa xe',[140,420]],
 store:['🗄️','Tủ đồ nghề','Chứa được nhiều đồ hơn',[90,240,500]],
 deal:['🤝','Mối quen','Mua đồ nghề rẻ hơn 5%',[100,260,520]],
 name:['🏅','Tay nghề','Tiền công tăng 8%',[120,300,600]],
 oil:['🛢️','Dầu nhớt tốt','Bảo dưỡng giữ lâu thêm 1 giờ',[130,340]],
 eye:['🔦','Đèn soi','Thêm 1 lần gợi ý mỗi xe',[80,200]]
}
export const clients=['Gấu Giao Kem','Cô Thỏ Đưa Thư','Đội cứu hỏa','Gánh xiếc Cầu Vồng','Taxi Cú Mèo','Trường Mầm Non']
// Xe cổ mua ở bãi xe cũ rồi tự tay làm mới: tên, giá, cấp mở, màu sơn lúc đầu.
export const classics=[
 ['Xe bọ rùa',90,1,0],['Xe ba bánh',140,1,2],['Xe bán kem',200,2,5],['Xe mui trần',290,3,3],
 ['Xe cắm trại',390,4,4],['Xe cứu hỏa cổ',520,5,0],['Xe đua số 7',680,6,1],['Xe hoàng gia',900,8,6]
]
export const paints=[['Đỏ dâu','#f0605a','#c03c3c'],['Cam','#ff9d45','#d0722a'],['Vàng nắng','#ffd24a','#d3a021'],['Xanh bạc hà','#5fcfa4','#36997a'],['Xanh trời','#62b4f2','#3a82c0'],['Hồng kẹo','#ff9ac4','#d3648f'],['Tím mộng','#a98bea','#7a5fc0'],['Kem sữa','#fff0d2','#d8bf94']]
export const decals=[['','Trơn'],['🌸','Hoa'],['⭐','Sao'],['⚡','Tia chớp'],['❤️','Trái tim'],['🐾','Dấu chân']]
export const bodyNeed=k=>[8+2*k,6+k,4,0,2+Math.floor(k/2)]
export const bodyTime=10*minute,paintNeed=[0,0,0,4,0]
// Xe cổ: 0 chờ sửa máy, 1 chờ gò vỏ, 2 đang gò hoặc chờ sơn, 3 đã vào phòng trưng bày.
export const shown=g=>Object.values(g.old).filter(v=>v.step===3).length

export const level=g=>1+Math.floor(Math.sqrt(g.xp/20))
export const nextXp=lv=>20*lv**2
export const room=g=>[40,70,120,200][g.up.store]
export const bays=g=>2+g.up.bay
export const hints=g=>1+g.up.eye
export const callCount=pop=>1+Number(pop>0)+Number(pop>=30)
export const waitMax=3

const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const whole=(n,max)=>Number.isInteger(n)&&n>0&&n<=max
function dice(seed){
 let a=seed>>>0
 return n=>{
  a=a+0x6D2B79F5>>>0
  let t=Math.imul(a^a>>>15,1|a)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return Math.floor(((t^t>>>14)>>>0)/4294967296*n)
 }
}

// ----- Giá đồ nghề đổi mỗi 10 phút -----
export const price=(k,now)=>Math.max(1,mats[k][2]+[-2,-1,0,0,1,2][dice(slot(now)*67+k*983+19)(6)])
export const cost=(g,k,count,now)=>Math.ceil(price(k,now)*count*(1-.05*g.up.deal))
export const need=(source,size)=>sources[source][5].map(n=>n*sizes[size][2])
export const enough=(g,list)=>list.every((n,k)=>g.bag[k]>=n)
function use(g,list){
 check(enough(g,list),'Tủ chưa đủ đồ nghề.')
 list.forEach((n,k)=>g.bag[k]-=n)
}
export function store(g,k,n){
 check(g.bag[k]+n<=room(g),'Tủ đồ nghề không đủ chỗ.')
 g.bag[k]+=n
}

// ----- Xe hỏng đến từ việc thật của từng trò -----
export const tally=(s,now)=>({farm:s.farm?.xp||0,factory:s.factory?.made||0,freight:s.freight?.done||0,bistro:s.bistro?.served||0,
 market:s.market?.customers||0,port:s.port?.sent||0,tailor:s.tailor?.sewn||0,recycle:s.recycle?.loads||0,energy:s.energy?.lit||0,build:s.build?.built||0,
 airport:s.airport?.flown||0,furniture:s.furniture?.crafted||0,town:s.town?s.town.tick+Math.max(0,Math.floor((now-s.town.at)/minute)):0})
export const pending=(g,counts,key)=>key==='home'?1:Math.max(0,Math.min(waitMax,Math.floor(((counts[key]||0)-(g.seen[key]||0))/sources[key][3])))

// ----- Hộp máy: lắp bánh răng vào các trục để sức quay truyền từ động cơ tới bánh xe -----
// Ba cỡ bánh răng theo bán kính. Số răng tỉ lệ với bán kính nên mọi bánh đều khớp nhau.
export const radii=[1,1.5,2],teeth=[10,15,20]
export const boards=[[10,8],[11.5,9.5],[12.5,11]]
const gap=.06
const far=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2)
// Phần cố định trong hộp: động cơ, bánh xe, quạt mát, đèn. Ba phần sau là ba ngôi sao.
export const ends=[['🔥','Động cơ',1],['🛞','Bánh xe',2],['🌀','Quạt mát',0],['💡','Đèn',0]]
const cache=new Map()
export function plan({seed,size}){
 const id=seed+':'+size
 if(cache.has(id))return cache.get(id)
 const [w,h]=boards[size],lens=[[1,1,1],[2,1,2],[3,2,2]][size]
 let made
 for(let a=0;!made;a++)made=build(dice(seed*139+a*7907),w,h,lens,size)
 cache.set(id,made)
 if(cache.size>40)cache.delete(cache.keys().next().value)
 return made
}
function build(roll,w,h,lens,size){
 const spot=s=>{const r=radii[s]+.15;return {x:r+roll(100)/100*(w-2*r),y:r+roll(100)/100*(h-2*r),s}}
 const all=[{...spot(ends[0][2]),end:0}]
 // Đặt một bánh chạm đúng bánh trước, không đụng bánh nào khác.
 const hang=(from,s)=>{
  for(let t=0;t<16;t++){
   const a=roll(360)*Math.PI/180,d=radii[from.s]+radii[s],v={x:from.x+Math.cos(a)*d,y:from.y+Math.sin(a)*d,s},r=radii[s]+.12
   if(v.x>=r&&v.y>=r&&v.x<=w-r&&v.y<=h-r&&all.every(o=>o===from||far(o,v)>radii[o.s]+radii[s]+.22))return v
  }
 }
 for(let k=0;k<3;k++){
  const main=all.filter(v=>!v.end&&!v.branch)
  let from=main[roll(main.length)]
  if(!k)from=all[0]
  for(let i=0;i<=lens[k];i++){
   const last=i===lens[k],v=hang(from,last?ends[k+1][2]:roll(3)?roll(2):2)
   if(!v)return
   all.push(Object.assign(v,last?{end:k+1}:{branch:k}));from=v
  }
 }
 const fixed=ends.map((_,k)=>all.find(v=>v.end===k)),parts=all.filter(v=>v.end===undefined)
 const sol=parts.map(({branch,s},i)=>({peg:i,s,branch}))
 const pegs=parts.map(({x,y})=>({x,y}))
 for(let t=0,more=2+size;t<300&&more;t++){
  const v={x:1.1+roll(100)/100*(w-2.2),y:1.1+roll(100)/100*(h-2.2)}
  if(pegs.every(o=>far(o,v)>=1.7)&&fixed.every(o=>far(o,v)>=radii[o.s]+.9)){pegs.push(v);more--}
 }
 // Xáo thứ tự trục để số thứ tự không lộ lời giải.
 const order=pegs.map((_,i)=>i)
 for(let i=order.length-1;i;i--){const j=roll(i+1);[order[i],order[j]]=[order[j],order[i]]}
 const tray=[0,0,0]
 sol.forEach(v=>tray[v.s]++)
 for(let i=0;i<=size;i++)tray[roll(3)]++
 const p={w,h,fixed:fixed.map(({x,y,s})=>({x,y,s})),pegs:order.map(i=>pegs[i]),tray,sol:sol.map(v=>({...v,peg:order.indexOf(v.peg)}))}
 p.way=turn(p,p.sol).spin[1]
 return p
}
// Mọi bánh trong hộp: bốn bánh cố định rồi tới các bánh người chơi đã lắp.
export const wheels=(p,put)=>[...p.fixed,...put.map(v=>({...p.pegs[v.peg],s:v.s}))]
export const blocked=(p,put,peg,s)=>wheels(p,put.filter(v=>v.peg!==peg)).some(o=>far(o,p.pegs[peg])<radii[o.s]+radii[s]-gap)
// Truyền sức quay từ động cơ. spin: 1 hoặc -1 là chiều quay, 0 là đứng yên. from: bánh kéo nó.
export function turn(p,put){
 const all=wheels(p,put),spin=all.map(()=>0),from=all.map(()=>-1),line=[0]
 let jam=false
 spin[0]=1
 for(const i of line)all.forEach((o,k)=>{
  if(k===i||Math.abs(far(all[i],o)-radii[all[i].s]-radii[o.s])>gap)return
  if(!spin[k]){spin[k]=-spin[i];from[k]=i;line.push(k)}
  else if(spin[k]===spin[i])jam=true
 })
 return {all,spin,from,line,jam}
}
// 0 sao là bánh xe chưa chạy tới. Quạt mát và đèn, mỗi thứ thêm một sao.
export const starsOf=(p,t)=>t.jam||t.spin[1]!==p.way?0:1+Number(!!t.spin[2])+Number(!!t.spin[3])
export const limit=p=>(25+p.sol.length*12)*1000
export function judge(draft,put){
 const p=plan(draft)
 check(Array.isArray(put)&&put.length<=p.pegs.length&&put.every(v=>v&&Number.isInteger(v.peg)&&p.pegs[v.peg]&&[0,1,2].includes(v.s))&&new Set(put.map(v=>v.peg)).size===put.length,'Hộp máy chưa hợp lệ.')
 check(radii.every((_,s)=>put.filter(v=>v.s===s).length<=p.tray[s]),'Khay không có nhiều bánh răng như vậy.')
 check(put.every(v=>!blocked(p,put,v.peg,v.s)),'Có bánh răng bị vướng nhau.')
 const stars=starsOf(p,turn(p,put))
 check(stars,'Bánh xe chưa chạy tới.')
 return {count:put.length,stars}
}

// ----- Xưởng: nhận xe, lắp hộp máy, sơn khô rồi trả khách -----
export const phase=(c,now)=>c.step==='fix'?'fix':now<c.until?'dry':'done'
export const span=(g,size)=>Math.round(sizes[size][3]*minute*(1-.1*g.up.oven)*(1-.04*(g.wing||0)))
export const worth=list=>list.reduce((a,n,k)=>a+n*mats[k][2],0)
// Khách trả lại tiền đồ nghề thêm 10% cộng tiền công. Sao chỉ tính trên tiền công.
export const fee=(g,c,stars=3,fast=false)=>Math.round(worth(c.used||need(c.source,c.size))*1.1+sizes[c.size][4]*(c.source==='home'?.7:1)*(c.who===undefined?1:1.3)*[0,.6,.8,1][stars]*(fast?1.25:1)*(1+.08*g.up.name)*(1+.03*shown(g)))
function makeCall(g,seed){
 const roll=dice(seed),keys=Object.keys(sources).slice(1),lv=level(g)
 return {seed,who:roll(clients.length),source:keys[roll(keys.length)],size:roll(lv<3?1:lv<5?2:3)}
}
export const callNeed=o=>need(o.source,o.size).map(n=>Math.ceil(n*1.5))
export function fresh(seed,now){
 const g={coins:0,rev:0,xp:0,at:now,bag:[12,6,6,4,3],cars:[],up:Object.fromEntries(Object.keys(upgrades).map(k=>[k,0])),
  seen:{},open:null,orders:[],serial:0,fixed:0,cogs:0,old:{},earned:0,skip:0,history:[]}
 g.orders=Array.from({length:3},(_,k)=>makeCall(g,seed+k*977))
 return g
}
// Bản vẽ hộp máy đang mở: của xe khách hoặc của xe cổ.
export const draftOf=(g,open=g.open)=>open.old===undefined?g.cars.find(c=>c.id===open.id)?.draft:{seed:open.old*4001+77,size:open.old<2?1:2}

export function act(g,d,{now,seed,pop,counts}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 const car=g.cars.find(c=>c.id===d.id),old=Number.isInteger(d.k)&&Object.hasOwn(g.old,d.k)?g.old[d.k]:null
 const begin=(source,size,used,extra={})=>{
  check(g.cars.length<bays(g),'Các khoang sửa xe đều đang bận.')
  use(g,used)
  const id=++g.serial
  g.cars.push({id,source,size,used,step:'fix',at:now,draft:{seed:id*7919+source.length*37,size},...extra})
  return sources[source][4]+' đã vào khoang. Mở nắp máy thôi!'
 }
 if(d.op==='buy'){
  check(Number.isInteger(d.k)&&mats[d.k]&&whole(d.count,room(g)),'Chọn đồ nghề và số lượng.')
  const c=cost(g,d.k,d.count,now)
  check(g.coins>=c,'Ví chung chưa đủ xu.')
  store(g,d.k,d.count);pay(c)
  return 'Đã mua '+d.count+' '+mats[d.k][1].toLowerCase()+'.'
 }
 if(d.op==='start'){
  check(typeof d.source==='string'&&Object.hasOwn(sources,d.source),'Chọn nơi gửi xe.')
  check(Number.isInteger(d.size)&&sizes[d.size]&&sizes[d.size][1]<=level(g),'Chưa mở khóa mức sửa này.')
  check(d.source!=='home'||d.size===0,'Khu phố chỉ cần sửa nhẹ.')
  check(pending(g,counts,d.source)>0,'Nơi này chưa có xe hỏng.')
  const text=begin(d.source,d.size,need(d.source,d.size)),per=sources[d.source][3]
  if(per)g.seen[d.source]=Math.max(g.seen[d.source]||0,counts[d.source]-(waitMax+1)*per+1)+per
  return text
 }
 if(d.op==='order'||d.op==='skip'){
  const at=g.orders.slice(0,callCount(pop)).findIndex(o=>o.seed===d.order),o=g.orders[at]
  check(at>=0,'Cuộc gọi này không còn nữa.')
  if(d.op==='skip'){
   check(now>=g.skip,'Chờ một chút rồi nghe cuộc gọi khác.')
   g.orders[at]=makeCall(g,seed);g.skip=now+15000
   return 'Có cuộc gọi mới.'
  }
  const text=begin(o.source,o.size,callNeed(o),{who:o.who})
  g.orders[at]=makeCall(g,seed)
  return 'Đã kéo xe về! '+text
 }
 if(d.op==='lift'){
  check(!g.open,'Hãy lắp xong hộp máy đang mở.')
  if(d.k===undefined){
   check(car&&car.step==='fix','Xe này không cần mở máy.')
   g.open={id:car.id,at:now,fast:d.fast===true}
  }else{
   check(old?.step===0,'Xe cổ này không cần sửa máy.')
   g.open={old:d.k,at:now,fast:false}
  }
  return 'Đã mở nắp máy.'
 }
 if(d.op==='later'){
  check(g.open,'Không có hộp máy nào đang mở.')
  g.open=null
  return 'Đã đậy nắp máy, lúc khác lắp tiếp.'
 }
 if(d.op==='gear'){
  const draft=g.open&&draftOf(g)
  check(draft,'Không có hộp máy nào đang mở.')
  const r=judge(draft,d.put)
  g.cogs+=r.count
  if(g.open.old!==undefined){
   Object.assign(g.old[g.open.old],{step:1,stars:r.stars});g.open=null;g.xp+=6
   return r.stars+' sao · máy xe cổ đã nổ giòn, giờ tới gò vỏ.'
  }
  const c=g.cars.find(v=>v.id===g.open.id)
  Object.assign(c,{step:'dry',stars:r.stars,fast:g.open.fast&&now-g.open.at<=limit(plan(c.draft))+2000,at:now,until:now+span(g,c.size)})
  g.open=null
  return r.stars+' sao · xe đã nổ máy, đang rửa và sơn lại.'
 }
 if(d.op==='hand'){
  check(car&&phase(car,now)==='done','Xe này chưa xong.')
  const got=fee(g,car,car.stars,car.fast)+greet(g,'garage')
  g.coins+=got;g.earned+=got;g.fixed++;g.xp+=[5,11,24][car.size]+car.stars
  g.cars=g.cars.filter(c=>c!==car)
  g.history=[{source:car.source,stars:car.stars,gain:got},...g.history].slice(0,6)
  return 'Đã trả '+sources[car.source][4].toLowerCase()+' · +'+got+' xu'
 }
 if(d.op==='tow'){
  const v=Number.isInteger(d.k)&&classics[d.k]
  check(v,'Chọn một chiếc xe cổ.')
  check(!old,'Chiếc này đã ở trong gara.')
  check(level(g)>=v[2],'Cần gara cấp '+v[2]+'.')
  pay(v[1]);g.old[d.k]={step:0,paint:v[3],decal:0}
  return 'Đã kéo '+v[0].toLowerCase()+' từ bãi xe cũ về.'
 }
 if(d.op==='body'){
  check(old?.step===1,'Hãy sửa máy chiếc này trước.')
  use(g,bodyNeed(d.k));Object.assign(old,{step:2,at:now,until:now+bodyTime})
  return 'Thợ đang gò lại vỏ xe.'
 }
 if(d.op==='paint'){
  check(old&&(old.step===3||old.step===2&&now>=old.until),'Vỏ xe chưa gò xong.')
  check(Number.isInteger(d.paint)&&paints[d.paint]&&Number.isInteger(d.decal)&&decals[d.decal],'Chọn màu sơn và hình dán.')
  use(g,paintNeed)
  const first=old.step===2
  Object.assign(old,{step:3,paint:d.paint,decal:d.decal})
  if(first)g.xp+=14+4*d.k
  return first?classics[d.k][0]+' đã vào phòng trưng bày, tiền công tăng thêm 3%!':'Đã sơn lại '+classics[d.k][0].toLowerCase()+'.'
 }
 check(d.op==='upgrade','Thao tác không hợp lệ.')
 check(typeof d.key==='string'&&Object.hasOwn(upgrades,d.key),'Chọn hạng mục nâng cấp.')
 const price=upgrades[d.key][3][g.up[d.key]]
 check(price,'Hạng mục này đã tối đa.')
 pay(price);g.up[d.key]++
 return 'Đã nâng cấp '+upgrades[d.key][1].toLowerCase()+'.'
}
// Bảo dưỡng cho một cơ sở, trả về lúc hết tác dụng. Làm thêm thì cộng dồn tới 12 giờ.
export function serve(g,key,until,now){
 const end=Math.max(now,until||0)+careTime(g)
 check(end<=now+careRoom,'Máy móc ở đây còn rất tốt, lúc khác bảo dưỡng nhé.')
 use(g,cares[key][2])
 g.xp+=5
 return end
}
