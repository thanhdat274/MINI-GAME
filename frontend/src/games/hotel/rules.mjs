// Luật Quản lý khách sạn. Mọi thứ tính theo nhịp 250ms và số ngẫu nhiên lưu trong ván,
// nên máy chủ và trình duyệt tính tiếp từ cùng một trạng thái sẽ ra cùng kết quả.
export const STEP=250,PER=1000/STEP,SLOTS=20,LOBBY=6,HEARTS=5,VIPS=6
export const modes=[
 ['Khởi nghiệp','10 màn · Từ nhà nghỉ đến 5 sao','Hoàn thành mục tiêu trước khi hết giờ'],
 ['Đấu máy','Đua doanh thu với đối thủ','Kiếm nhiều doanh thu hơn khách sạn đối thủ'],
 ['Sinh tồn','Khách ngày càng đông','Để lỡ 5 lượt khách là hết ván, trụ 5 phút là thắng'],
 ['Đấu đội','2 đấu 2','Đội có doanh thu cao hơn khi hết giờ thắng'],
 ['Săn khách VIP','4 khách sạn tranh khách','Phục vụ xong 6 khách VIP trước mọi đối thủ'],
 ['Đoàn khách lớn','Cả nhóm hợp sức','Phục vụ đủ đoàn khách trước khi hết giờ'],
 ['Tự do','Xây thoải mái, có lưu','Xây khách sạn mơ ước, không giới hạn thời gian']
]
export const online=[2,3,4,5]
export const levels=['Dễ','Vừa','Khó']
export const groups=[['Đoàn du lịch','Đông, ở nhanh'],['Đoàn làm phim','Cần phòng Cao cấp, hay gọi phục vụ']]
export const tiers=[null,['Tiêu chuẩn',20],['Cao cấp',45],['Hoàng gia',90]]
// Tên, hạng phòng cần, hệ số kiên nhẫn, hệ số giá, số lần gọi phục vụ
export const types=[
 ['Khách ba lô',1,1.25,1,1],['Cặp đôi',1,1,1.2,1],['Gia đình',2,1,1,2],['Doanh nhân',2,.75,1.4,1],['Khách VIP',3,.85,1.6,2],
 ['Ngôi sao ca nhạc',2,.8,2,2],['Thanh tra ẩn danh',1,1,1,1]
]
// Mùa chỉ bật khi ván có chọn mùa; Tự do thì cứ 2 phút đổi một mùa.
export const seasons=[['🌸','Mùa xuân','Danh tiếng tăng nhanh hơn 25%'],['☀️','Mùa hạ','Khách đông hơn, Hồ bơi có tác dụng gấp đôi'],['🍂','Mùa thu','Doanh nhân đi công tác, giá phòng +10%'],['❄️','Mùa đông','Khách kém kiên nhẫn, giá phòng +25%']]
export const season=g=>g.mode===6?Math.floor(g.tick/(PER*120))%4:g.season??-1
// Tên, biểu tượng, số nhịp cần để làm
export const asks=[['Nước uống','🧃',4],['Khăn sạch','🧻',6],['Bữa ăn','🍜',8],['Sửa điện nước','🔧',12]]
export const CLEAN=12
export const staff=[
 ['Lễ tân','🛎️','Tự nhận khách vào phòng',110],['Buồng phòng','🧹','Tự dọn phòng bẩn',120],['Phục vụ','🤵','Tự đáp ứng yêu cầu của khách',140]
]
export const extras=[
 ['Nhà hàng','🍽️','+15% tiền phòng mỗi cấp',120],['Hồ bơi','🏊','Khách kiên nhẫn hơn 15% mỗi cấp',100],['Khu vườn','🌳','Tăng danh tiếng nhanh hơn',90]
]
export const events=[['Lễ hội','🎉','Giá phòng +50%'],['Mưa lớn','🌧️','Khách đến dồn dập'],['Mất điện','🕯️','Mọi việc làm chậm hơn'],['Thanh tra','📋','Danh tiếng thay đổi gấp đôi'],['Tiệc cưới','💍','Khách nào cũng vui thêm một bậc khi trả phòng'],['Giờ vàng','✨','Dọn phòng và phục vụ nhanh gấp đôi']]
// Tên, giây, tiền đầu, hạng từng phòng, [loại mục tiêu, số cần đạt]
export const stages=[
 ['Nhà nghỉ đầu tiên',90,40,[1,1,1],['served',6]],
 ['Thêm giường, thêm khách',110,60,[1,1,1],['rooms',6]],
 ['Tiếng lành đồn xa',120,60,[1,1,1,1],['stars',2]],
 ['Phòng Cao cấp',130,90,[1,1,1,1],['earned',380]],
 ['Mùa du lịch',140,110,[1,1,1,1,2],['served',16]],
 ['Mở tầng mới',150,130,[1,1,1,1,2],['rooms',9]],
 ['Khách sạn 3 sao',150,150,[1,1,1,2,2],['stars',3]],
 ['Đón khách VIP',180,230,[1,1,2,2,3],['vip',3]],
 ['Doanh thu kỷ lục',190,220,[1,1,2,2,2,2],['earned',1700]],
 ['Biểu tượng 5 sao',220,260,[1,2,2,2,2,3],['stars',5]]
]
export const goalNames={served:'khách hài lòng ra về',rooms:'phòng',stars:'sao',earned:'xu doanh thu',vip:'khách VIP'}

export const whole=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
export const side=(g,i)=>g.seats[i].hotel
export const stars=h=>Math.min(5,1+Math.floor(h.rep/20))
export const built=h=>h.rooms.filter(Boolean).length
export const roomPrice=h=>30+built(h)*12
export const upPrice=r=>[0,70,170][r.tier]||0
export const hirePrice=(h,i)=>staff[i][3]*(h.staff[i]+1)
export const extraPrice=(h,i)=>extras[i][3]*(h.extras[i]+1)
export const event=g=>g.tick>=160&&g.tick%160<56?(n=>((g.seed0+Math.floor(g.tick/160)*7)%n+n)%n)(season(g)<0?4:events.length):-1
export const lossesOf=h=>h.lost+h.missed
export function goal(g,h=g.hotels[0]){
 if(g.mode===0){
  const [kind,need]=stages[g.stage][4]
  return [kind==='rooms'?built(h):kind==='stars'?stars(h):h[kind],need,goalNames[kind]]
 }
 if(g.mode===4)return [h.vip,VIPS,'khách VIP']
 if(g.mode===5)return [h.served,g.need,'khách trong đoàn']
 return null
}
export const medals=(g,h=g.hotels[0])=>g.winner!==0?0:lossesOf(h)===0?3:lossesOf(h)<=2?2:1

function random(g,n){
 g.seed=(Math.imul(g.seed,1103515245)+12345)&0x7fffffff
 return (g.seed>>>8)%n
}
const room=tier=>({tier,state:'free',guest:null,job:null})
function hotel(cash,list){
 return {cash,earned:0,rep:10,served:0,lost:0,missed:0,vip:0,rooms:Array.from({length:SLOTS},(_,i)=>list[i]?room(list[i]):null),
  queue:[],staff:[0,0,0],extras:[0,0,0],staffAt:[0,0,0],next:4}
}
// seats: khách sạn của từng ghế, bots: các ghế do máy giữ
export function start({mode,level=1,stage=0,group=0,bots=[],players=1,now=0,match=1,seed=1,pace,season:when}){
 const n=mode===1?2:mode===3||mode===4?4:players
 // Máy cùng đội làm chậm để người chơi vẫn là người quyết định.
 pace??=mode===2||mode===5?9:[9,5,3][level]
 const g={...(when===undefined?{}:{season:when}),mode,level,stage,group,match,pace,phase:'play',tick:0,begin:now+2500,at:now+2500,seed,seed0:seed%997,serial:0,bots:mode===1?[1]:[...bots],
  limit:[stages[stage]?.[1]*PER,240*PER,0,240*PER,300*PER,(240-20*level)*PER,0][mode],hotels:[],seats:[],street:null,nextVip:24}
 for(let i=0;i<n;i++)g.seats.push({hotel:mode===3?i%2:mode===1||mode===4?i:0,free:0,think:8+i,done:0})
 const count=Math.max(...g.seats.map(s=>s.hotel))+1
 const [cash,list]=mode===0?[stages[stage][2],stages[stage][3]]:mode===4?[120,[1,1,2,2]]:mode===5?[100+60*n,group?[1,2,2,2]:[1,1,1,1,2]]:[100,[1,1,1,1]]
 for(let i=0;i<count;i++)g.hotels.push(hotel(cash,list))
 if(mode===5)g.need=Math.round((group?20:30)*(1+.5*(n-1))*(.8+.2*level))
 return g
}
export const canStay=(guest,r)=>!!r&&r.state==='free'&&!r.job&&r.tier>=guest.want
export function bestRoom(h,want){
 let best=-1
 h.rooms.forEach((r,i)=>{if(r&&r.state==='free'&&!r.job&&r.tier>=want&&(best<0||r.tier<h.rooms[best].tier))best=i})
 return best
}
// Sinh tồn: mức càng dễ thì khách càng kiên nhẫn.
const easy=g=>g.mode===2?[1.5,1.2,.95][g.level]:1
function arrive(g,h){
 // Khách chỉ tìm hạng phòng mà khách sạn đang có.
 const list=h.rooms.filter(Boolean),top=list[random(g,list.length)].tier
 let type=random(g,100)
 type=top===3&&type<45?4:top>=2&&type<75?2+random(g,2):random(g,2)
 if(g.mode===5)type=g.group?(top>=2&&type!==4?2+random(g,2):type):type===4?4:random(g,3)>1&&top>1?2:random(g,2)
 const s=season(g)
 if(s===2&&type!==4&&top>1&&random(g,5)===0)type=3
 // Có mùa thì thỉnh thoảng có khách đặc biệt.
 if(s>=0&&type!==4&&random(g,10)===0)type=top>1&&random(g,2)?5:6
 const [,want,calm,,calls]=types[type]
 const ramp=g.mode===2?easy(g)*Math.max(.55,1-g.tick/(PER*700)):1
 const patience=Math.round(PER*24*calm*ramp*(1+.15*h.extras[1]*(s===1?2:1))*(s===3?.88:1)*(g.mode===0?1.1:1))
 h.queue.push({id:++g.serial,type,want,at:g.tick,until:g.tick+patience,patience,mood:3,calls:calls+(g.mode===5&&g.group?1:0)})
}
function rep(g,h,d){
 if(d>0)d*=1+.35*h.extras[2]
 if(event(g)===3)d*=2
 if(d>0&&season(g)===0)d*=1.25
 h.rep=Math.max(0,Math.min(99,h.rep+d))
}
function settle(g,h,r){
 const guest=r.guest,wait=guest.late,s=season(g)
 if(event(g)===4)guest.mood=Math.min(3,guest.mood+1)
 h.served++
 if(guest.type===4)h.vip++
 const amount=Math.round(tiers[guest.want][1]*types[guest.type][3]*(1+.1*(stars(h)-1))*(1+.15*h.extras[0])*(event(g)===0?1.5:1)*(1+.08*guest.mood)*(wait?.85:1)*(s===2?1.1:s===3?1.25:1))
 h.cash+=amount;h.earned+=amount
 rep(g,h,[-3,0,1.5,3][guest.mood]*(guest.type===6?3:1))
 r.guest=null;r.state='dirty';r.paid=[amount,g.tick]
 return amount
}
function checkIn(g,h,index,k){
 const r=h.rooms[k],guest=h.queue[index]
 h.queue.splice(index,1)
 if(g.tick-guest.at>guest.patience*.6)guest.mood--
 seat(g,r,guest)
}
function seat(g,r,guest){
 if(r.tier>guest.want)guest.mood=Math.min(3,guest.mood+1)
 r.state='stay';r.guest=guest
 guest.leave=g.tick+PER*(9+random(g,5)+guest.type)
 guest.nextCall=g.tick+PER*(2+random(g,3))
}
function work(g,r,by,kind,from,length){
 const e=event(g),slow=e===2?1.5:e===5?.5:1
 r.job={by,kind,start:from,end:from+Math.ceil(length*slow)}
 return r.job.end
}
// Lệnh của một ghế. Trả về chuỗi rỗng khi hợp lệ, nếu không là lời nhắc cho người chơi.
export function act(g,i,d){
 const me=g.seats[i]
 if(g.phase!=='play'||!me)return 'Ván đã kết thúc.'
 const h=g.hotels[me.hotel],r=whole(d.room,SLOTS)?h.rooms[d.room]:undefined
 if(d.op==='check'){
  const k=h.queue.findIndex(q=>q.id===d.guest)
  if(k<0)return 'Khách này không còn ở sảnh.'
  if(!canStay(h.queue[k],r))return r?.state==='free'?'Khách cần phòng '+tiers[h.queue[k].want][0]+'.':'Phòng này chưa sẵn sàng.'
  checkIn(g,h,k,d.room)
 }else if(d.op==='work'){
  if(!r)return 'Chưa có phòng ở đây.'
  if(r.job)return 'Phòng này đang có người làm.'
  if(r.state==='pay')settle(g,h,r)
  else{
   const call=r.state==='stay'&&r.guest.call!=null
   if(r.state!=='dirty'&&!call)return 'Phòng này chưa cần gì.'
   const from=Math.max(g.tick,me.free)
   if(from-g.tick>PER*6)return 'Bạn đang bận, đợi một chút nhé.'
   me.free=work(g,r,i,call?'call':'clean',from,call?asks[r.guest.call][2]:CLEAN)
  }
 }else if(d.op==='build'){
  if(r!==null)return 'Không xây được ở đây.'
  if(d.room!==h.rooms.indexOf(null))return 'Hãy xây lần lượt từng phòng.'
  if(h.cash<roomPrice(h))return 'Chưa đủ tiền xây phòng.'
  h.cash-=roomPrice(h);h.rooms[d.room]=room(1)
 }else if(d.op==='up'){
  if(!r||r.tier>=3)return 'Phòng đã ở hạng cao nhất.'
  if(r.state!=='free'||r.job)return 'Chỉ nâng được phòng đang trống.'
  if(h.cash<upPrice(r))return 'Chưa đủ tiền nâng phòng.'
  h.cash-=upPrice(r);r.tier++
 }else if(d.op==='hire'||d.op==='extra'){
  const hire=d.op==='hire'
  if(!whole(d.item,3))return 'Không có lựa chọn này.'
  const own=hire?h.staff:h.extras,cost=hire?hirePrice(h,d.item):extraPrice(h,d.item)
  if(own[d.item]>=3)return 'Đã đạt cấp cao nhất.'
  if(h.cash<cost)return 'Chưa đủ tiền.'
  h.cash-=cost;own[d.item]++
 }else if(d.op==='invite'){
  if(!g.street)return 'Khách VIP đã đi nơi khác.'
  const k=bestRoom(h,g.street.want)
  if(k<0)return 'Cần một phòng '+tiers[g.street.want][0]+' đang trống.'
  seat(g,h.rooms[k],{id:++g.serial,type:4,want:g.street.want,mood:3,calls:2})
  g.street=null;g.nextVip=g.tick+PER*(4+random(g,4))
 }else return 'Lệnh không hợp lệ.'
 me.done++
 return ''
}
// Việc nên làm tiếp theo của máy
export function decide(g,i){
 const me=g.seats[i],h=g.hotels[me.hotel],find=test=>h.rooms.findIndex(r=>r&&!r.job&&test(r))
 let k=find(r=>r.state==='pay')
 if(k>=0)return {op:'work',room:k}
 if(g.street&&bestRoom(h,g.street.want)>=0)return {op:'invite'}
 for(const guest of h.queue){
  // Ở Săn khách VIP, giữ lại một phòng hạng cao để đón khách VIP.
  k=bestRoom(h,guest.want)
  if(k>=0&&!(g.mode===4&&h.rooms[k].tier>1&&h.rooms.filter(r=>r?.state==='free'&&r.tier>1).length<2))return {op:'check',guest:guest.id,room:k}
 }
 if(me.free<=g.tick){
  k=find(r=>r.state==='stay'&&r.guest.call!=null)
  if(k<0)k=find(r=>r.state==='dirty')
  if(k>=0)return {op:'work',room:k}
 }
 const n=built(h),spare=h.cash
 const want=g.mode===0?stages[g.stage][4][0]:''
 const up=tier=>h.rooms.findIndex(r=>r&&r.tier===tier&&r.state==='free'&&!r.job)
 if(want==='rooms')return spare>=roomPrice(h)?{op:'build',room:h.rooms.indexOf(null)}:null
 if(want==='vip'||g.mode===4){
  k=up(2);if(k>=0&&h.rooms.filter(r=>r?.tier===3).length<3)return spare>=170?{op:'up',room:k}:null
 }
 for(const s of [1,2,0])if(!h.staff[s]&&n>=5+s&&spare>=hirePrice(h,s))return {op:'hire',item:s}
 if(n<8&&spare>=roomPrice(h)+20)return {op:'build',room:h.rooms.indexOf(null)}
 if(n>=6){
  k=up(1);if(k>=0&&spare>=90)return {op:'up',room:k}
  k=up(2);if(k>=0&&spare>=200)return {op:'up',room:k}
  for(const s of [1,2,0])if(h.staff[s]<2&&spare>=hirePrice(h,s)+60)return {op:'hire',item:s}
  for(const s of [2,0,1])if(h.extras[s]<2&&spare>=extraPrice(h,s)+100)return {op:'extra',item:s}
  if(n<SLOTS&&spare>=roomPrice(h)+150)return {op:'build',room:h.rooms.indexOf(null)}
 }
 return null
}
function crew(g,h){
 // Nhân viên thuê: cấp càng cao làm càng nhanh.
 h.staff.forEach((lv,s)=>{
  if(!lv||g.tick<h.staffAt[s])return
  if(s===0){
   const k=h.queue.findIndex(q=>bestRoom(h,q.want)>=0)
   if(k<0)return
   checkIn(g,h,k,bestRoom(h,h.queue[k].want));h.staffAt[s]=g.tick+Math.round(20/lv)
   return
  }
  const r=h.rooms.find(r=>r&&!r.job&&(s===1?r.state==='dirty':r.state==='stay'&&r.guest.call!=null))
  if(r)h.staffAt[s]=work(g,r,-1,s===1?'clean':'call',g.tick,(s===1?CLEAN:asks[r.guest.call][2])*[0,2.2,1.5,1][lv])
 })
}
function run(g,h){
 const t=g.tick
 h.queue=h.queue.filter(q=>{
  if(q.until>t)return true
  h.lost++;rep(g,h,-4);return false
 })
 for(const r of h.rooms){
  if(!r)continue
  if(r.job&&t>=r.job.end){
   if(r.job.kind==='clean')r.state='free'
   else if(r.guest){r.guest.call=null;r.guest.nextCall=t+PER*4}
   r.job=null
  }
  const q=r.guest
  if(!q)continue
  if(r.state==='stay'){
   if(q.call!=null){
    if(!r.job&&t>=q.callEnd){h.missed++;q.mood=Math.max(0,q.mood-2);q.call=null;rep(g,h,-2);q.nextCall=t+PER*4}
   }else if(q.calls>0&&t>=q.nextCall){
    q.calls--;q.call=random(g,asks.length);q.callAt=t;q.callEnd=t+Math.round(PER*15*easy(g)*types[q.type][2]*(1+.15*h.extras[1]))
   }else if(!q.calls&&t>=q.leave){r.state='pay';q.payEnd=t+PER*8}
  }else if(r.state==='pay'&&t>=q.payEnd){q.late=true;settle(g,h,r)}
 }
 crew(g,h)
 if(t>=h.next){
  if(h.queue.length<LOBBY)arrive(g,h)
  const crowd=g.seats.filter(s=>g.hotels[s.hotel]===h).length
  let gap=PER*(7.6-.45*stars(h)-Math.min(2.6,built(h)*.2))/(1+(g.mode===2?.8:.45)*(crowd-1))
  if(g.mode===2)gap*=Math.max(.28,1.05-t/(PER*330))*(1.06-.06*g.level)
  if(g.mode===5)gap*=.72
  if(event(g)===1)gap*=.6
  if(season(g)===1)gap*=.85
  h.next=t+Math.max(3,Math.round(gap*(.75+random(g,50)/100)))
 }
}
function think(g,i){
 const me=g.seats[i]
 if(g.tick<me.think)return
 me.think=g.tick+g.pace+random(g,3)
 const d=decide(g,i)
 if(d&&!(d.op==='invite'&&random(g,[5,3,2][g.level])))act(g,i,d)
}
export function step(g){
 g.tick++
 const [first]=g.hotels,t=g.tick
 for(const h of g.hotels)run(g,h)
 if(g.mode===4){
  if(g.street&&t>=g.street.until){g.street=null;g.nextVip=t+PER*4}
  if(!g.street&&t>=g.nextVip)g.street={id:++g.serial,want:t>PER*120?2+random(g,2):2,until:t+PER*12}
 }
 // Đổi thứ tự mỗi nhịp để không ghế máy nào luôn được đi trước.
 for(let k=0;k<g.bots.length;k++)think(g,g.bots[(k+t)%g.bots.length])
 const over=g.limit&&t>=g.limit
 if(g.mode===0||g.mode===5){
  const [have,need]=goal(g)
  if(have>=need)g.winner=0
  else if(over)g.winner=99
 }else if(g.mode===2){
  if(lossesOf(first)>=HEARTS)g.winner=t>=300*PER?0:99
  else if(t>=1200*PER)g.winner=0
 }else if(g.mode===4&&g.hotels.some(h=>h.vip>=VIPS)||over){
  const value=h=>g.mode===4?h.vip*1e7+h.earned:h.earned
  const best=Math.max(...g.hotels.map(value)),lead=g.hotels.filter(h=>value(h)===best)
  g.winner=lead.length>1?-1:g.hotels.indexOf(lead[0])
 }
 if(g.winner!==undefined)g.phase='end'
}
// Tính tiếp ván tới giờ `now`. Bỏ trống quá một phút thì chỉ tính một phút.
export function advance(g,now){
 if(g.phase!=='play'||now<g.at+STEP)return false
 if(now-g.at>60000)g.at=now-60000
 while(g.phase==='play'&&g.at+STEP<=now){g.at+=STEP;step(g)}
 return true
}
