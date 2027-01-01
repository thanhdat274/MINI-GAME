export const modes=['Sự nghiệp','Tự do','Thử thách','Hợp tác','Đối đầu']
export const goals=['15 ngày · Đón 1.000 khách, đạt 85% hài lòng và có 5 loại công trình.','Không giới hạn ngày và ngân sách xây dựng.','7 ngày · Tích lũy 3.000 xu tiền mặt.','Chung công viên · Đón 650 khách và đạt 80% hài lòng sau 10 ngày.','10 ngày · Mỗi người quản lý một công viên. Điểm cao nhất thắng.']
// name, cost, appeal, daily capacity, sales per visitor, upkeep
export const catalog=[
 ['Vòng quay',320,22,30,0,26],
 ['Đu ngựa',200,13,23,0,15],
 ['Tàu lượn',620,45,48,0,60],
 ['Tháp rơi',450,32,32,0,44],
 ['Thuyền nước',380,26,36,0,35],
 ['Xe điện',260,18,26,0,24],
 ['Quầy kem',150,4,0,3,14],
 ['Bánh mì',210,6,0,4,20],
 ['Vườn hoa',110,6,0,0,5],
 ['Rạp xiếc',500,34,42,0,48]
]
export const events=['Nắng đẹp','Đoàn học sinh','Mưa rào','Ngày hội','Nắng nóng','Cuối tuần']
// Mùa đổi sau mỗi 5 ngày. Công trình hợp mùa hút khách hơn 35%, quầy hợp mùa bán thêm 1 xu mỗi khách.
export const seasons=[['🌸','Mùa xuân',[1,8]],['☀️','Mùa hạ',[4,6]],['🍂','Mùa thu',[0,5]],['❄️','Mùa đông',[7,9]]]
export const season=g=>g.season===undefined?-1:(g.season+Math.floor((g.day-1)/5))%4
// Khách đặc biệt ghé cách ngày, có công trình họ thích thì đông thêm và được thưởng.
export const guests=[['🎬','Đoàn làm phim',2,160],['👑','Hoàng tử nhí',1,110],['📸','Nhóm chụp ảnh',0,120],['🍨','Hội mê kem',6,90],['🤡','Gánh xiếc bạn',9,150],['🧑‍🚀','Phi hành gia',3,140],['🌷','Câu lạc bộ hoa',8,80]]
export const guest=g=>g.season===undefined||g.day%2?null:guests[(g.day/2-1+g.season*3)%guests.length]
export const limits=[15,0,7,10,10]
const valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n
export const shared=g=>g.mode===3
export const owner=(g,i)=>shared(g)?0:i
export const count=p=>new Set(p.lots.filter(Boolean).map(x=>x.id)).size
export const score=p=>Math.round(p.cash+p.total*3+p.rating*8+p.lots.reduce((a,b)=>a+(b?catalog[b.id][1]*b.lv*.7:0),0))
export const cost=(b,op)=>op==='fix'?Math.ceil((100-b.health)*.8):op==='remove'?Math.floor(catalog[b.id][1]*b.lv*.35):Math.ceil(catalog[b.id][1]*b.lv*.65)
export function start(n,mode,now=0,match=1,season){
 if(!valid(mode,5)||!valid(n-1,4))throw Error('Cấu hình không hợp lệ')
 const parks=Array.from({length:mode===3?1:n},()=>({
  cash:mode===2?750:950,price:9,total:0,rating:75,staff:1,promo:false,area:8,
  lots:Array(12).fill(null),report:null
 }))
 return {...(season===undefined?{}:{season}),match,mode,day:1,phase:'play',parks,ready:Array(n).fill(false),rev:parks.map(()=>0),until:now+90000}
}
export const event=g=>[0,1,2,0,4,5,3][(g.day-1)%7]
export function forecast(g,p){
 const e=event(g),hot=seasons[season(g)]?.[2]||[],star=guest(g)
 let met=false
 let capacity=0,appeal=0,sales=0,upkeep=p.staff*26,green=0,active=0,synergy=0
 const adj=i=>[i%4?i-1:-1,i%4<3?i+1:-1,i-4,i+4].filter(j=>j>=0&&j<p.lots.length)
 for(let i=0;i<p.lots.length;i++){
  const b=p.lots[i]
  if(!b||b.health<=0)continue
  const [, ,a,c,s,u]=catalog[b.id],scale=1+(b.lv-1)*.55
  const rain=e===2&&![5,9].includes(b.id)?.72:1
  const fit=hot.includes(b.id)
  if(star?.[2]===b.id)met=true
  capacity+=c*scale;appeal+=a*scale*rain*(fit?1.35:1)
  if(c)active++
  if(b.id===8){
   green+=b.lv
   const nearRides=adj(i).filter(j=>p.lots[j]&&p.lots[j].health>0&&catalog[p.lots[j].id][3]>0).length
   if(nearRides){appeal+=nearRides*3*b.lv;synergy+=nearRides}
  }
  if(s){
   const nearRides=adj(i).filter(j=>p.lots[j]&&p.lots[j].health>0&&catalog[p.lots[j].id][3]>0).length
   sales+=Math.round(s*scale)*(e===4&&b.id===6?2:1)+(nearRides?1:0)+(fit?1:0)
   if(nearRides)synergy+=nearRides
  }
  upkeep+=Math.round(u*scale)
 }
 if(met)appeal+=14
 const demand=Math.max(0,Math.floor((10+appeal+p.rating*.28+count(p)*3)*(1.45-p.price*.056)*[1,1.22,1,1.35,.93,1.27][e]+(p.promo?35:0)))
 const visitors=Math.min(Math.floor(capacity),demand)
 const rating=Math.max(0,Math.min(100,Math.round(77+green*6+Math.min(3,sales)*2+count(p)*2-Math.max(0,visitors-p.staff*45)*.45-Math.max(0,p.price-10)*3-Math.min(15,(demand-visitors)*.28)-(active?0:40))))
 const tickets=visitors*p.price,food=visitors*Math.min(9,sales),gift=met&&visitors?star[3]:0
 return {demand,capacity:Math.floor(capacity),visitors,rating,tickets,food,upkeep,gift,profit:tickets+food+gift-upkeep,synergy}
}
function finishDay(g,t){
 for(const p of g.parks){
  const report=forecast(g,p)
  p.report=report;p.cash+=report.profit;p.rating=report.rating;p.total+=report.visitors;p.promo=false
  for(const b of p.lots)if(b)b.health=Math.max(0,b.health-Math.max(5,20+2*b.lv-3*p.staff))
 }
 const p=g.parks[0]
 if(g.day===limits[g.mode]){
  g.phase='end'
  const ok=[p.total>=1000&&p.rating>=85&&count(p)>=5,true,p.cash>=3000,p.total>=650&&p.rating>=80][g.mode]
  const best=Math.max(...g.parks.map(score))
  g.winners=g.ready.flatMap((_,i)=>(g.mode===4?score(g.parks[i])===best:ok)?[i]:[])
 }else{
  g.day++;g.ready.fill(false);g.until=t+90000
 }
}
export function advance(g,t){
 if(g.phase!=='play'||g.mode<3||t<g.until)return false
 finishDay(g,t);return true
}
export function act(g,i,d,t=0){
 const j=owner(g,i),p=g.parks[j]
 if(g.phase!=='play'||!valid(i,g.ready.length)||d.match!==g.match||g.day!==d.day||g.ready[i]||!p)return false
 if(d.op==='open'){
  g.ready[i]=true
  if(g.ready.every(Boolean))finishDay(g,t)
  return true
 }
 if(d.rev!==g.rev[j])return false
 const {op,slot,id}=d,free=g.mode===1,b=p.lots[slot]
 const spend=n=>{if(free)return true;if(p.cash<n)return false;p.cash-=n;return true}
 switch(op){
 case 'build':
  if(!valid(slot,p.area)||b||!valid(id,catalog.length)||!spend(catalog[id][1]))return false
  p.lots[slot]={id,lv:1,health:100};break
 case 'remove':
  if(!valid(slot,p.area)||!b)return false
  if(!free)p.cash+=cost(b,op)
  p.lots[slot]=null;break
 case 'upgrade':
  if(!valid(slot,p.area)||!b||b.lv>=3||!spend(cost(b,op)))return false
  b.lv++;b.health=100;break
 case 'fix':
  if(!valid(slot,p.area)||!b||b.health===100||!spend(cost(b,op)))return false
  b.health=100;break
 case 'price':
  if(!Number.isInteger(id)||id<4||id>20)return false
  p.price=id;break
 case 'staff':
  if(!Number.isInteger(id)||id<1||id>10)return false
  p.staff=id;break
 case 'promo':
  if(p.promo||!spend(90))return false
  p.promo=true;break
 case 'expand':
  if(p.area>=12||!spend(700))return false
  p.area=12;break
 case 'aid':
  if(p.cash>=200||free||p.aid===g.day)return false
  p.aid=g.day;p.cash=250;p.rating=Math.max(0,p.rating-20);break
 default:return false
 }
 g.rev[j]++
 return true
}
