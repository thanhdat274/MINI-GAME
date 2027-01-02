import {greet} from '../airport/visit.mjs'
import {isClothes,isGreen} from '../tailor/clothes.mjs'
export const businesses={
 farm:['Nông trại','nong-trai-vui-ve','🌾',4],
 factory:['Nhà máy','quan-ly-nha-may-che-bien','🏭',8],
 freight:['Vận tải','van-chuyen-hang-hoa','🚚',3],
 bistro:['Nhà hàng','nha-hang-hanh-phuc','🍜',4],
 market:['Siêu thị','quan-ly-sieu-thi','🛒',5],
 port:['Cảng biển','quan-ly-cang-bien','⚓',6],
 tailor:['Xưởng may','xuong-may-hanh-phuc','🧵',5],
 recycle:['Tái chế','nha-may-tai-che','♻️',5],
 energy:['Năng lượng','de-che-nang-luong','⚡',5],
 build:['Xây dựng','cong-ty-xay-dung','🏗️',6],
 garage:['Gara','gara-o-to','🚗',5],
 airport:['Sân bay','quan-ly-san-bay','✈️',6],
 furniture:['Nội thất','xuong-noi-that','🪑',6]
}
// Công trình thưởng: mỗi loại một cái, đặt miễn phí, không mua được.
export const gifts={
 blossom:['Cổng hoa anh đào',0,'🌸','Quà Hội hoa xuân · Đẹp phố +5'],
 parasol:['Góc biển mùa hè',0,'⛱️','Quà Lễ hội mùa hè · Đẹp phố +5'],
 moonlamp:['Đèn trăng rằm',0,'🏮','Quà Hội trăng rằm · Đẹp phố +5'],
 snowman:['Người tuyết',0,'⛄','Quà Lễ hội mùa đông · Đẹp phố +5'],
 goldgate:['Cổng vàng',0,'👑','Quà sáu chương nhiệm vụ · Đẹp phố +5']
}
export const buildings={
 road:['Đường',5,'🛣️','Mở lối xây dựng'],
 house:['Nhà dân',40,'🏡','Thêm 6 chỗ ở, nâng được lên biệt thự'],
 flat:['Chung cư',145,'🏢','Thêm 20 chỗ ở, nâng được lên cao tầng'],
 park:['Công viên',50,'🌳','Phục vụ 18 dân'],
 school:['Trường học',100,'🏫','30 học viên · 4 việc'],
 clinic:['Bệnh viện',120,'🏥','40 bệnh nhân · 6 việc'],
 office:['Văn phòng',110,'🏦','Thêm 16 việc làm'],
 fountain:['Đài phun nước',60,'⛲','Đẹp phố +4'],
 statue:['Tượng đài',45,'🗽','Đẹp phố +3'],
 lamp:['Đèn đường',20,'💡','Đẹp phố +2, sáng đèn ban đêm'],
 bench:['Ghế đá',15,'🪑','Đẹp phố +1'],
 ...gifts
}
export const beauty={fountain:4,statue:3,lamp:2,bench:1,...Object.fromEntries(Object.keys(gifts).map(k=>[k,5]))}
// Mỗi cấp nhà: tên, số chỗ ở, tiền nâng lên cấp kế tiếp.
export const homes={
 house:[['Nhà cấp 4',6,60],['Nhà phố',10,140],['Biệt thự',16,0]],
 flat:[['Chung cư',20,160],['Chung cư cao tầng',36,380],['Tháp căn hộ',60,0]]
}
// Bốn khu do hai đường trung tâm chia ra. Xây đúng khu thì cư dân vui hơn.
export const zones=[
 ['Khu công nghiệp','🏭',['farm','factory','tailor','recycle','energy'],'#a8c48a'],
 ['Khu thương mại','🛍️',['market','bistro','build','furniture','office'],'#c9cf82'],
 ['Khu cảng biển','⚓',['port','freight','garage','airport'],'#9ccbb0'],
 ['Khu dân cư','🏡',['house','flat','park','school','clinic'],'#a0d15e']
]
export const titles=['Làng quê','Thị trấn','Thành phố','Đại đô thị']
// Mỗi hàng dành sẵn 20 mã ô. Thị trấn lập trước bản 2.0 dùng 11 mã mỗi hàng, xem upgrade.
const row=20
export const tile=(x,y)=>row*y+x
export const spot=p=>[p%row,Math.floor(p/row)]
export const inside=(p,n)=>Number.isInteger(p)&&p>=0&&p%row<n&&Math.floor(p/row)<n
export const around=(p,n)=>[p-1,p+1,p-row,p+row].filter(q=>inside(q,n)&&Math.abs(q%row-p%row)<=1)
export const area=p=>{const [x,y]=spot(p);return y<=3?(x<=3?0:1):x<=3?2:3}
export const expansion=n=>({7:240,9:640,11:1400,13:2800})[n]||0
export const center=tile(3,3)
export const minute=60000
export function fresh(name,now){
 const land={}
 for(let k=0;k<7;k++)land[tile(3,k)]=land[tile(k,3)]='road'
 for(const [x,y,b] of [[2,1,'farm'],[1,2,'factory'],[2,0,'tailor'],[0,2,'recycle'],[2,2,'energy'],[5,2,'market'],[4,1,'bistro'],[4,0,'build'],[2,5,'port'],[1,4,'freight'],[0,4,'garage'],[2,6,'airport'],[6,2,'furniture'],[4,5,'house'],[5,4,'house'],[4,4,'park']])land[tile(x,y)]=b
 return {v:2,name,n:7,land,lv:{},pop:8,coins:180,rev:0,tick:0,at:now,food:18,goods:10,rate:1,tax:0,rent:0,events:0,delivered:0}
}
// Thị trấn cũ giữ nguyên vị trí mọi công trình, chỉ đổi cách đánh số ô để mở được đất rộng hơn.
export function upgrade(g){
 if(g.v===2)return false
 g.land=Object.fromEntries(Object.entries(g.land).map(([p,b])=>[tile(p%11,Math.floor(p/11)),b]))
 g.lv={};g.v=2;g.rev++
 return true
}
// Thị trấn lập trước khi có cảng, xưởng may, nhà máy tái chế, đế chế năng lượng, công ty xây dựng, gara, sân bay hoặc xưởng nội thất: đặt cơ sở vào ô trống sát đường đầu tiên.
export const addMissing=g=>['port','tailor','recycle','energy','build','garage','airport','furniture'].map(kind=>addShop(g,kind)).some(Boolean)
export function addShop(g,kind){
 if(Object.values(g.land).includes(kind))return false
 for(let k=g.n*g.n-1;k>=0;k--){
  const p=tile(k%g.n,Math.floor(k/g.n))
  if(!g.land[p]&&around(p,g.n).some(q=>g.land[q]==='road')){g.land[p]=kind;return true}
 }
 return false
}
export const climate=t=>['Nắng','Mây','Mưa','Nắng','Mây','Nắng'][Math.floor(t/2)%6]
export const festival=t=>t%10===9
// Lễ hội định kỳ hoặc lễ hội mùa do thị trưởng tổ chức.
export const festive=g=>festival(g.tick)||g.tick<(g.party||0)
export const night=t=>t%6>=4
export const zone=pop=>pop>=90?3:pop>=40?2:pop>=15?1:0
export const demand=pop=>Math.min(3,Math.floor((pop||0)/15)+Number(pop>0))
export const home=(g,p)=>homes[g.land[p]]?.[g.lv[p]||0]
export function stats(g){
 const counts={}
 let cap=0,luxury=0,placed=0,zoned=0,charm=0
 for(const [p,k] of Object.entries(g.land)){
  counts[k]=(counts[k]||0)+1
  charm+=beauty[k]||0
  if(homes[k]){cap+=home(g,p)[1];luxury+=g.lv[p]||0}
  if(k!=='road'&&!beauty[k]){zoned++;if(zones[area(Number(p))][2].includes(k))placed++}
 }
 const jobs=Object.values(businesses).reduce((v,b)=>v+b[3],0)+16*(counts.office||0)+4*(counts.school||0)+6*(counts.clinic||0)
 const food=Math.max(1,Math.ceil(g.pop/15)),goods=Math.max(1,Math.ceil(g.pop/25))
 const services=[18*(counts.park||0),30*(counts.school||0),40*(counts.clinic||0)]
 const order=zoned?Math.round(6*placed/zoned):0
 charm=Math.min(10,charm)
 const happy=Math.max(0,Math.min(100,45+services.reduce((s,n)=>s+Math.round(10*Math.min(1,n/Math.max(1,g.pop))),0)
  +order+charm+(g.food>=food?10:-18)+(g.goods>=goods?8:-8)-(g.rate-1)*10
  -Math.round(25*Math.max(0,g.pop-jobs)/Math.max(1,g.pop))+(festive(g)?15:0)+(g.green>g.tick?6:0)+(g.power>g.tick?5:0)+2*(g.wing||0)+(g.care>g.tick?4:0)-(climate(g.tick)==='Mưa'?5:0)))
 return {cap,jobs,food,goods,happy,services,luxury,order,charm,rent:Math.ceil(g.pop/6)+luxury}
}
// Tổng tiền đã bỏ ra cho công trình đang đứng trên đất.
export const worth=g=>Object.entries(g.land).reduce((sum,[p,k])=>
 sum+(buildings[k]?.[1]||0)+(homes[k]||[]).slice(0,g.lv[p]||0).reduce((s,v)=>s+v[2],0),0)
export function advance(g,now){
 upgrade(g)
 const diff=Math.floor((now-g.at)/minute)
 if(diff<=0)return false
 g.at+=diff*minute
 const steps=Math.min(480,diff)
 g.tick+=diff-steps
 for(let k=0;k<steps;k++){
  const {cap,jobs,food,goods,happy,rent}=stats(g)
  g.tax+=Math.ceil(Math.min(jobs,g.pop)*g.rate/4)*(festive(g)?2:1)
  g.rent+=rent
  if(festive(g))g.events++
  if(happy>=55)g.pop=Math.min(cap,g.pop+(happy>=80?3:1))
  else if(happy<30)g.pop=Math.max(2,g.pop-1)
  g.food=Math.max(0,g.food-food)
  g.goods=Math.max(0,g.goods-goods)
  g.tick++
 }
 return true
}
export function deliver(g,source,i,count){
 if(!Number.isInteger(count)||count<1||i===9)throw Error('Chỉ nhận thực phẩm.')
 const kind=isClothes(i)||isGreen(i)||source==='factory'?'goods':'food'
 g[kind]+=count*(isClothes(i)?12:isGreen(i)?8:6)
 g.delivered+=count
 g.rev++
}
// Đường đi ngắn nhất trên mặt đường giữa hai công trình, gồm cả ô đầu và ô cuối.
export function drive(land,n,from,to){
 if(from===to)return [from]
 const prev=new Map([[from,null]])
 for(const p of prev.keys())for(const q of around(p,n)){
  if(prev.has(q)||q!==to&&land[q]!=='road')continue
  prev.set(q,p)
  if(q===to){
   const path=[]
   for(let v=q;v!==null;v=prev.get(v))path.unshift(v)
   return path
  }
 }
 return null
}
function check(ok,msg){if(!ok)throw Error(msg)}
function validate(land,n){
 const seen=new Set([center])
 for(const p of seen)for(const q of around(p,n))if(land[q]==='road')seen.add(q)
 for(const [key,b] of Object.entries(land)){
  const p=Number(key)
  check(b==='road'?seen.has(p):around(p,n).some(v=>seen.has(v)),'Cần nối đường đến mọi công trình.')
 }
}
export function act(g,{op,p,kind,from,rate,title,amount,on}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 if(op==='collect'){
  const income=g.tax+g.rent
  check(income>0,'Chưa đến kỳ thu.')
  const tour=greet(g,'town')
  g.coins+=income+tour;g.tax=0;g.rent=0
  return 'Đã thu '+(income+tour)+' xu vào ví chung.'+(tour?' ✈️ Khách du lịch góp '+tour+' xu.':'')
 }
 if(op==='rate'){
  check([1,2,3].includes(rate),'Mức thuế không hợp lệ.')
  g.rate=rate
  return 'Đã đổi thuế cho kỳ tới.'
 }
 if(op==='goal'){
  if(amount===0){delete g.goal;return 'Đã bỏ mục tiêu tiết kiệm.'}
  check(Number.isInteger(amount)&&amount>=100&&amount<=10000000,'Mục tiêu từ 100 đến 10.000.000 xu.')
  g.goal={name:(typeof title==='string'?title.trim().slice(0,24):'')||'Để dành',amount}
  return 'Đã đặt mục tiêu '+amount.toLocaleString('vi')+' xu.'
 }
 if(op==='hide'){
  g.hidden=on===true
  return g.hidden?'Đã ẩn tên bạn trên bảng xếp hạng.':'Đã hiện tên bạn trên bảng xếp hạng.'
 }
 if(op==='expand'){
  const cost=expansion(g.n)
  check(cost,'Đã mở toàn bộ bản đồ.')
  pay(cost);g.n+=2
  return 'Đã mở rộng đất.'
 }
 check(inside(p,g.n),'Ngoài khu đất.')
 if(op==='improve'){
  const now=home(g,p)
  check(now,'Chọn nhà ở để nâng cấp.')
  check(now[2],now[0]+' đã là cấp cao nhất.')
  pay(now[2]);g.lv[p]=(g.lv[p]||0)+1
  return 'Đã nâng lên '+home(g,p)[0].toLowerCase()+'.'
 }
 const land={...g.land},lv={...g.lv}
 let cost=0
 if(op==='remove'){
  check(land[p]&&Object.hasOwn(buildings,land[p])&&p!==center,'Không thể dỡ ô này.')
  delete land[p];delete lv[p]
  check(stats({...g,land,lv}).cap>=Math.min(g.pop,stats(g).cap),'Hãy xây đủ chỗ ở cho cư dân trước.')
 }else{
  check(!land[p],'Ô này đã có công trình.')
  if(op==='move'){
   check(inside(from,g.n)&&land[from]&&land[from]!=='road','Chọn tòa nhà để dời.')
   land[p]=land[from];delete land[from]
   if(lv[from]){lv[p]=lv[from];delete lv[from]}
  }else{
   check(op==='build'&&typeof kind==='string'&&Object.hasOwn(buildings,kind),'Chọn công trình.')
   check(!gifts[kind]||g.gifts?.includes(kind)&&!Object.values(land).includes(kind),'Chưa có hoặc đã đặt món quà này.')
   cost=buildings[kind][1];land[p]=kind
  }
 }
 validate(land,g.n)
 pay(cost);g.land=land;g.lv=lv
 return op==='remove'?'Đã dỡ công trình.':op==='move'?'Đã chuyển vị trí.':'Đã xây '+buildings[kind][0].toLowerCase()+'.'
}
