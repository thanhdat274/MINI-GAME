export const waters=[
 ['Ao làng','Bờ tre và hoa súng','#b2e6ec','#ffe7a4','#50bfa6','#176876'],
 ['Sông chiều','Bến đò lúc hoàng hôn','#967bd0','#ffbf83','#b27fa9','#483e7c'],
 ['Biển xanh','Vịnh san hô','#67c7fc','#c4ffff','#14cfce','#1155a0'],
 ['Đảo bí ẩn','Ánh trăng và đom đóm','#151844','#785fa9','#397cb0','#122751']
]
// Tên, hệ số chờ cá, thêm cơ hội cá hiếm, thêm thời gian giật, hệ số cân nặng
export const skies=[
 ['☀️ Nắng đẹp',1,0,0,1],
 ['🌧️ Mưa rào',.6,0,0,1],
 ['🌫️ Sương mù',1.1,.12,-250,1],
 ['💨 Gió lớn',1.25,.03,0,1.3]
]
// Thời tiết đổi mỗi 90 giây, mỗi vùng nước một kiểu.
export const skyAt=(now,water)=>{const n=(Math.floor(now/90000)+water*7)%64;return (n*n+n*3>>1)%4}
export const need=[0,4,9,14]
const jobs=[
 ['Câu 8 con cá',8,45,()=>1],['Câu 3 con cá hiếm trở lên',3,70,f=>tier(f.id)?1:0],
 ['Giật chuẩn 5 lần',5,60,f=>f.perfect?1:0],['Câu tổng cộng 25 kg cá',25,65,f=>f.weight],
 ['Câu 2 con ở Ao làng',2,30,f=>f.id<6?1:0],['Câu 4 con nặng trên 3 kg',4,60,f=>f.weight>3?1:0]
]
// Ba nhiệm vụ mỗi ngày, chọn theo ngày.
export function quests(data,day){
 if(data.quest?.day!==day)data.quest={day,done:[0,0,0]}
 const n=[...day].reduce((s,c)=>s*31+c.charCodeAt(0)>>>0,0)
 return [0,2,4].map((k,i)=>{const [name,target,coins,gain]=jobs[k+(n>>i)%2];return {name,target,coins,gain,have:data.quest.done[i]}})
}
export const today=()=>new Date().toLocaleDateString('sv')
export const tiers=['Thường','Hiếm','Huyền thoại']
export const fish=[
 ['Cá rô',.4,'#91c35f'],['Cá chép',2,'#eb9042'],['Cá trê',1.4,'#9d91bd'],['Chép koi',3,'#ff7161'],['Cá lóc',4,'#43c5a4'],['Chép hoàng kim',8,'#ffcf36'],
 ['Cá diếc',.6,'#b6cfeb'],['Cá mè',3,'#80b8df'],['Cá trắm',5,'#87ca7d'],['Cá lăng',9,'#fbb850'],['Cá bông lau',12,'#af91f6'],['Cá hô khổng lồ',60,'#e56593'],
 ['Cá nục',.7,'#57bfea'],['Cá thu',4,'#889de0'],['Cá hề',.2,'#ff823e'],['Cá ngừ',21,'#4986ed'],['Cá kiếm',36,'#60dfcf'],['Cá mặt trăng',92,'#c2d5ff'],
 ['Cá đèn',.5,'#9b8bff'],['Cá pha lê',1,'#72f7f1'],['Cá cầu vồng',2,'#ff7eae'],['Cá thiên thần',3,'#ffcf66'],['Cá rồng tím',6,'#cb8df4'],['Long ngư tinh tú',20,'#ffe274']
]
export const tier=id=>id%6<3?0:id%6<5?1:2
export const levels=[
 ['Cần tre','Cần sợi thủy tinh','Cần carbon','Cần bạc','Cần hoàng kim'],
 ['Giun đất','Tôm nhỏ','Mồi thơm','Mồi ngọc','Mồi ánh sao']
]
export const cost=n=>[60,130,250,420][n]
export const profile=()=>({coins:0,gear:[0,0],album:{},tank:[],paid:[]})
export function buy(data,index){
 const price=cost(data.gear[index])
 if(!price||data.coins<price)return false
 data.coins-=price;data.gear[index]++
 return true
}
export function collect(data,f,token,day=today()){
 if(token&&data.paid.includes(token))return false
 if(token)data.paid=[token,...data.paid.slice(0,199)]
 const old=data.album[f.id]
 data.album[f.id]={count:(old?.count||0)+1,weight:Math.max(old?.weight||0,f.weight)}
 data.coins+=f.coins
 if(!old&&data.tank.length<8)data.tank.push(f.id)
 quests(data,day).forEach((q,i)=>{
  if(q.have>=q.target)return
  const v=Math.min(q.target,Math.round((q.have+q.gain(f))*100)/100)
  data.quest.done[i]=v
  if(v>=q.target)data.coins+=q.coins
 })
 return true
}
export const angler=name=>({name,phase:'idle',seq:0,score:0,log:[]})
export function tick(p,now){
 if(p.phase==='wait'&&now>=p.bite)p.phase='bite'
 if(p.phase==='bite'&&now>=p.until)p.phase='miss'
}
export function play(p,cmd,now,water,gear,random=Math.random,sky=0){
 const [,wait,luck,extra,heavy]=skies[sky]
 tick(p,now)
 if(cmd==='cast'&&!['wait','bite'].includes(p.phase)){
  p.seq++;p.phase='wait';p.bite=now+Math.floor((1700+Math.floor(random()*3200))*wait)
  p.until=p.bite+1650+gear[0]*280+extra
  return true
 }
 if(cmd!=='pull')return false
 if(p.phase==='wait'){p.phase='early';return true}
 if(p.phase!=='bite')return false
 const perfect=now-p.bite<650
 const roll=random()
 const slot=roll<.04+.025*gear[1]?5:roll<.28+.07*gear[1]+luck?3+Math.floor(random()*2):Math.floor(random()*3)
 const id=water*6+slot,t=tier(id)
 const weight=Math.round(fish[id][1]*(.6+.9*random())*heavy*100)/100
 const coins=[12,30,90][t]+(perfect?5:0)
 const points=[10,24,55][t]+Math.round(weight/fish[id][1]*6)+(perfect?8:0)
 const f={id,weight,coins,points,perfect,seq:p.seq}
 p.phase='caught';p.score+=points;p.log.push(f)
 return true
}
// Câu tự do: cá hiếm trở lên phải kéo dây. Giữ để thu, thả khi dây căng.
export function hook(p){
 const f=p.log.at(-1)
 if(p.phase!=='caught'||!tier(f.id))return false
 p.log=p.log.slice(0,-1);p.score-=f.points
 Object.assign(p,{phase:'fight',catch:f,line:28,tension:25,clock:0})
 return true
}
export const surging=p=>Math.sin(p.clock*2.3)+Math.sin(p.clock*1.1+1)*.6>.75
export function reel(p,hold,dt,rod=0){
 if(p.phase!=='fight')return
 const hard=tier(p.catch.id),run=surging(p)
 p.clock+=dt
 p.tension=Math.max(0,p.tension+(hold?(run?72:26)*(hard===2?1.25:1)*(1-rod*.07):-62)*dt)
 p.line+=(hold?run?9:27-hard*3:run?-12:-6)*dt
 if(p.tension>=100)p.phase='snap'
 else if(p.line<=0)p.phase='away'
 else if(p.line>=100){p.phase='caught';p.log=[...p.log,p.catch];p.score+=p.catch.points}
}
export const ranking=players=>players.filter(p=>!p.left).sort((a,b)=>b.score-a.score||b.count-a.count)
