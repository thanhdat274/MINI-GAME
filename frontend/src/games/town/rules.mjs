import {isClothes} from '../tailor/clothes.mjs'
export const businesses={
 farm:['Nông trại','nong-trai-vui-ve','🌾',4],
 factory:['Nhà máy','quan-ly-nha-may-che-bien','🏭',8],
 freight:['Vận tải','van-chuyen-hang-hoa','🚚',3],
 bistro:['Nhà hàng','nha-hang-hanh-phuc','🍜',4],
 market:['Siêu thị','quan-ly-sieu-thi','🛒',5],
 port:['Cảng biển','quan-ly-cang-bien','⚓',6],
 tailor:['Xưởng may','xuong-may-hanh-phuc','🧵',5]
}
export const buildings={
 road:['Đường',5,'🛣️','Mở lối xây dựng'],
 house:['Nhà dân',40,'🏡','Thêm 6 chỗ ở'],
 flat:['Chung cư',145,'🏢','Thêm 20 chỗ ở'],
 park:['Công viên',50,'🌳','Phục vụ 18 dân'],
 school:['Trường học',100,'🏫','30 học viên · 4 việc'],
 clinic:['Bệnh viện',120,'🏥','40 bệnh nhân · 6 việc'],
 office:['Văn phòng',110,'🏦','Thêm 16 việc làm']
}
export const titles=['Làng quê','Thị trấn','Thành phố','Đại đô thị']
export const tile=(x,y)=>11*y+x
export const inside=(p,n)=>Number.isInteger(p)&&p>=0&&p%11<n&&Math.floor(p/11)<n
export const around=(p,n)=>[p-1,p+1,p-11,p+11].filter(q=>inside(q,n)&&Math.abs(q%11-p%11)<=1)
export const expansion=n=>n===7?240:n===9?640:0
export const minute=60000
export function fresh(name,now){
 const land={}
 for(let k=0;k<7;k++)land[tile(3,k)]=land[tile(k,3)]='road'
 for(const [x,y,b] of [[2,1,'farm'],[4,0,'factory'],[5,2,'market'],[5,4,'bistro'],[0,4,'freight'],[2,5,'house'],[4,5,'house'],[1,2,'park'],[6,4,'port'],[2,0,'tailor']])land[tile(x,y)]=b
 return {name,n:7,land,pop:8,coins:180,rev:0,tick:0,at:now,food:18,goods:10,rate:1,tax:0,rent:0,events:0,delivered:0}
}
// Thị trấn lập trước khi có cảng hoặc xưởng may: đặt cơ sở vào ô trống sát đường đầu tiên.
export const addMissing=g=>['port','tailor'].map(kind=>addShop(g,kind)).some(Boolean)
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
export const night=t=>t%6>=4
export const zone=pop=>pop>=90?3:pop>=40?2:pop>=15?1:0
export const demand=pop=>Math.min(3,Math.floor((pop||0)/15)+Number(pop>0))
export function stats(g){
 const counts={}
 for(const k of Object.values(g.land))counts[k]=(counts[k]||0)+1
 const cap=6*(counts.house||0)+20*(counts.flat||0)
 const jobs=Object.values(businesses).reduce((v,b)=>v+b[3],0)+16*(counts.office||0)+4*(counts.school||0)+6*(counts.clinic||0)
 const food=Math.max(1,Math.ceil(g.pop/15)),goods=Math.max(1,Math.ceil(g.pop/25))
 const services=[18*(counts.park||0),30*(counts.school||0),40*(counts.clinic||0)]
 const happy=Math.max(0,Math.min(100,45+services.reduce((s,n)=>s+Math.round(10*Math.min(1,n/Math.max(1,g.pop))),0)
  +(g.food>=food?10:-18)+(g.goods>=goods?8:-8)-(g.rate-1)*10
  -Math.round(25*Math.max(0,g.pop-jobs)/Math.max(1,g.pop))+(festival(g.tick)?15:0)-(climate(g.tick)==='Mưa'?5:0)))
 return {cap,jobs,food,goods,happy,services}
}
export function advance(g,now){
 const diff=Math.floor((now-g.at)/minute)
 if(diff<=0)return false
 g.at+=diff*minute
 const steps=Math.min(480,diff)
 g.tick+=diff-steps
 for(let k=0;k<steps;k++){
  const {cap,jobs,food,goods,happy}=stats(g)
  g.tax+=Math.ceil(Math.min(jobs,g.pop)*g.rate/4)*(festival(g.tick)?2:1)
  g.rent+=Math.ceil(g.pop/6)
  if(festival(g.tick))g.events++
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
 const kind=isClothes(i)||source==='factory'?'goods':'food'
 g[kind]+=count*(isClothes(i)?12:6)
 g.delivered+=count
 g.rev++
}
function check(ok,msg){if(!ok)throw Error(msg)}
function validate(land,n){
 const seen=new Set([tile(3,3)])
 for(const p of seen)for(const q of around(p,n))if(land[q]==='road')seen.add(q)
 for(const [key,b] of Object.entries(land)){
  const p=Number(key)
  check(b==='road'?seen.has(p):around(p,n).some(v=>seen.has(v)),'Cần nối đường đến mọi công trình.')
 }
}
export function act(g,{op,p,kind,from,rate}){
 const pay=n=>{check(g.coins>=n,'Ví chung chưa đủ xu.');g.coins-=n}
 if(op==='collect'){
  const income=g.tax+g.rent
  check(income>0,'Chưa đến kỳ thu.')
  g.coins+=income;g.tax=0;g.rent=0
  return 'Đã thu '+income+' xu vào ví chung.'
 }
 if(op==='rate'){
  check([1,2,3].includes(rate),'Mức thuế không hợp lệ.')
  g.rate=rate
  return 'Đã đổi thuế cho kỳ tới.'
 }
 if(op==='expand'){
  const cost=expansion(g.n)
  check(cost,'Đã mở toàn bộ bản đồ.')
  pay(cost);g.n+=2
  return 'Đã mở rộng đất.'
 }
 check(inside(p,g.n),'Ngoài khu đất.')
 const land={...g.land}
 let cost=0
 if(op==='remove'){
  check(land[p]&&Object.hasOwn(buildings,land[p])&&p!==tile(3,3),'Không thể dỡ ô này.')
  delete land[p]
  check(stats({...g,land}).cap>=g.pop,'Hãy xây đủ chỗ ở cho cư dân trước.')
 }else{
  check(!land[p],'Ô này đã có công trình.')
  if(op==='move'){
   check(inside(from,g.n)&&land[from]&&land[from]!=='road','Chọn tòa nhà để dời.')
   land[p]=land[from];delete land[from]
  }else{
   check(op==='build'&&typeof kind==='string'&&Object.hasOwn(buildings,kind),'Chọn công trình.')
   cost=buildings[kind][1];land[p]=kind
  }
 }
 validate(land,g.n)
 pay(cost);g.land=land
 return op==='remove'?'Đã dỡ công trình.':op==='move'?'Đã chuyển vị trí.':'Đã xây '+buildings[kind][0]+'.'
}
