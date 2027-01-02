// Lễ hội mùa, chuỗi nhiệm vụ và hợp đồng lớn. Trạng thái nằm trong `quest` của thị trấn nên thưởng và tiến độ luôn lưu cùng lúc.
import {crops,stock,cropId,animalId,level,day,season,seasons} from '../farm/rules.mjs'
import {advance as runMill,formulas} from '../factory/rules.mjs'
import {level as skill,clothes,firstWare} from '../tailor/rules.mjs'
import {recipes as makes,level as green,firstGreen} from '../recycle/rules.mjs'
import {wares} from '../tailor/clothes.mjs'
import {advance,zone,gifts} from './rules.mjs'
import {held,take} from './stores.mjs'
import {works,events,scale,goals,feast,taskPay,eventPay,hours,chapters,chapterPay,stepPay,buyers} from './tales.mjs'

const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const week=now=>Math.floor(day(now)/7)
// Món hợp mùa tính gấp đôi trong lễ hội.
const tally=(got,hot=[])=>Object.entries(got||{}).reduce((a,[i,n])=>a+n*(hot.includes(Number(i))?2:1),0)
const counts={
 farm:(s,k)=>tally(s.farm?.got,k===undefined?[]:seasons[k][2]),
 factory:(s,k)=>tally(s.factory?.got,k===undefined?[]:events[k][2]),
 freight:s=>s.freight?.done||0,bistro:s=>s.bistro?.served||0,market:s=>s.market?.customers||0,
 port:s=>s.port?.sent||0,tailor:s=>s.tailor?.sewn||0,recycle:s=>s.recycle?.loads||0,energy:s=>s.energy?.lit||0,build:s=>s.build?.built||0,garage:s=>s.garage?.fixed||0,airport:s=>s.airport?.flown||0,furniture:s=>s.furniture?.crafted||0,town:s=>s.town.delivered||0
}
const keys=Object.keys(goals)
const since=(s,key,base,k)=>Math.max(0,counts[key](s,k)-(base||0))
const loop=n=>Math.min(5,1+Math.floor(n/chapters.length))
const step=q=>{const [key,n]=chapters[q.story.n%chapters.length][3][q.story.step];return [key,n*loop(q.story.n)]}

// Ba hợp đồng mỗi ngày, chỉ hỏi món chủ làm được.
function offers(s,size,random){
 const pick=list=>list[Math.floor(random()*list.length)]
 const f=s.farm,pools=[
  f?[...crops.flatMap((c,i)=>level(f)>=c[5]?[cropId(i)]:[]),...stock.flatMap((_,i)=>f.pens[i]?[animalId(i)]:[])]:[],
  s.factory?[...new Set(formulas.map(r=>r.out))]:[],
  s.tailor?clothes.flatMap((c,i)=>skill(s.tailor)>=c[5]?[firstWare+i]:[]):[],
  s.recycle?makes.flatMap((r,k)=>green(s.recycle)>=r[2]?[firstGreen+k]:[]):[]
 ].filter(v=>v.length)
 const first=Math.floor(random()*buyers.length)
 return pools.length?[0,1,2].map(k=>{
  const names=new Set(pools.map(pick))
  names.add(pick(pools[k%pools.length]))
  const items=[...names].map(i=>[i,Math.max(1,Math.min(40,Math.round(80*scale[size]*(.7+random()*.6)/wares[i][2])))])
  return {who:(first+k*3)%buyers.length,items,pay:Math.ceil(items.reduce((a,[i,n])=>a+n*wares[i][2],0)*.3)*5}
 }):[]
}
// Mở lễ hội tuần này, chương đầu và hợp đồng ngày mới. Tiến độ tính từ lúc mở.
export function open(s,now,random=Math.random){
 const g=s.town
 advance(g,now)
 if(s.factory)runMill(s.factory,now)
 const q=g.quest??={rev:0},size=zone(g.pop)
 if(q.event?.week!==week(now)){
  const k=season(now)
  q.event={week:week(now),season:k,size,base:Object.fromEntries(keys.map(v=>[v,counts[v](s,k)])),got:[]}
 }
 // Trò mới thêm giữa tuần cũng chỉ đếm từ lúc mở.
 for(const v of keys)q.event.base[v]??=counts[v](s,q.event.season)
 if(!q.story)q.story={n:0,step:0,base:counts[chapters[0][3][0][0]](s)}
 q.deals??={day:-1,list:[],on:null}
 if(q.deals.day!==day(now)){
  const list=offers(s,size,random)
  // Chưa mở cơ sở nào làm ra hàng thì chờ, không tính là đã hết hợp đồng hôm nay.
  Object.assign(q.deals,{day:list.length?day(now):-1,list})
 }
 const on=q.deals.on
 if(on&&on.until<=now)return settle(g,'Hợp đồng đã hết hạn.')
 return ''
}
// Hợp đồng dở dang vẫn được trả tiền phần đã giao theo giá thường.
function settle(g,text){
 const {on}=g.quest.deals,pay=on.items.reduce((a,[i],k)=>a+on.given[k]*wares[i][2],0)
 g.coins+=pay;g.quest.deals.on=null
 return text+(pay?' Nhận '+pay+' xu cho phần đã giao.':'')
}
export function view(s,now){
 const g=s.town,{event:e,story,deals,rev}=g.quest,n=scale[e.size],ch=chapters[story.n%chapters.length]
 const tasks=keys.map(key=>({key,goal:goals[key]*n,have:Math.min(goals[key]*n,since(s,key,e.base[key],e.season)),got:e.got.includes(key)}))
 const ready=tasks.every(t=>t.have>=t.goal),[key,goal]=step(g.quest),have=Math.min(goal,since(s,key,story.base))
 const party={cost:feast*n,food:g.food,goods:g.goods,ready,got:e.got.includes('town'),pay:eventPay*n*(g.gifts?.includes(events[e.season][3])?2:1)}
 const able=party.ready&&!party.got&&g.food>=party.cost&&g.goods>=party.cost
 const on=deals.on&&{...deals.on,have:deals.on.items.map(([i,n],k)=>Math.min(n-deals.on.given[k],held(s,i)))}
 return {
  rev,gifts:g.gifts||[],hat:g.hat??-1,
  event:{season:e.season,hot:[...seasons[e.season][2],...events[e.season][2]],ends:((e.week+1)*7*24-7)*3600000,pay:taskPay*n,tasks,party},
  story:{n:story.n,step:story.step,key,goal,have,pay:stepPay*loop(story.n),prize:chapterPay(story.n)*loop(story.n),steps:ch[3].map(([k,v])=>[k,v*loop(story.n)])},
  deals:{idle:deals.day<0,list:deals.list.map(d=>({...d,have:d.items.map(([i,n])=>Math.min(n,held(s,i)))})),on},
  // Số phần thưởng đang chờ, để báo trên thanh chọn.
  waiting:tasks.filter(t=>t.have>=t.goal&&!t.got).length+Number(able)+Number(have>=goal)+Number(!!on?.have.some(Boolean))
 }
}
function gift(g,key){
 if(g.gifts?.includes(key))return ''
 ;(g.gifts??=[]).push(key)
 return ' Bạn có '+gifts[key][0].toLowerCase()+' trong mục Xây!'
}
export function act(s,{op,key,value},now){
 const g=s.town,q=g.quest,v=view(s,now),n=scale[q.event.size]
 if(op==='claim'){
  const t=v.event.tasks.find(t=>t.key===key)
  check(t,'Chọn nhiệm vụ.')
  check(!t.got,'Đã nhận thưởng này.')
  check(t.have>=t.goal,'Nhiệm vụ chưa xong.')
  q.event.got.push(key);g.coins+=v.event.pay
  return 'Nhận '+v.event.pay+' xu: '+works[key].toLowerCase()+'.'
 }
 if(op==='party'){
  const p=v.event.party,[,name,,prize]=events[q.event.season]
  check(!p.got,'Tuần này đã tổ chức rồi.')
  check(p.ready,'Hãy làm xong mười ba nhiệm vụ trước.')
  check(g.food>=p.cost&&g.goods>=p.cost,'Cần '+p.cost+' suất lương thực và '+p.cost+' suất hàng chế biến.')
  g.food-=p.cost;g.goods-=p.cost;g.coins+=p.pay;g.party=g.tick+10
  q.event.got.push('town')
  g.hat=q.event.season
  return name+' bắt đầu! Nhận '+p.pay+' xu.'+gift(g,prize)
 }
 if(op==='step'){
  const st=q.story,{pay,prize,have,goal}=v.story
  check(have>=goal,'Bước này chưa xong.')
  st.step++
  let text='Nhận '+pay+' xu. Bước tiếp theo đã mở.'
  g.coins+=pay
  if(st.step>=chapters[st.n%chapters.length][3].length){
   const name=chapters[st.n%chapters.length][1]
   g.coins+=prize;st.n++;st.step=0
   text='Xong chương '+name+'! Nhận '+(pay+prize)+' xu.'+(st.n>=chapters.length?gift(g,'goldgate'):'')
  }
  st.base=counts[step(q)[0]](s)
  return text
 }
 if(op==='wear'){
  check(value===-1||Number.isInteger(value)&&events[value]&&g.gifts?.includes(events[value][3]),'Chưa có bộ này.')
  g.hat=value
  return value<0?'Cư dân mặc như thường ngày.':'Cư dân đã đội '+events[value][4].toLowerCase()+'.'
 }
 const d=q.deals
 if(op==='take'){
  check(!d.on,'Hãy làm xong hợp đồng đang nhận.')
  check(Number.isInteger(value)&&d.list[value],'Chọn hợp đồng.')
  const [deal]=d.list.splice(value,1)
  d.on={...deal,given:deal.items.map(()=>0),until:now+hours*3600000}
  return 'Đã nhận hợp đồng. Bạn có 24 giờ để giao.'
 }
 check(d.on,'Chưa nhận hợp đồng nào.')
 if(op==='drop')return settle(g,'Đã dừng hợp đồng.')
 check(op==='give','Thao tác không hợp lệ.')
 check(v.deals.on.have.some(Boolean),'Kho chưa có món nào cần giao.')
 d.on.items.forEach(([i],k)=>{
  take(s,i,v.deals.on.have[k])
  d.on.given[k]+=v.deals.on.have[k]
 })
 if(d.on.items.some(([,n],k)=>d.on.given[k]<n))return 'Đã giao phần hàng đang có.'
 const {pay}=d.on
 g.coins+=pay;d.on=null;g.deals=(g.deals||0)+1
 return 'Hoàn thành hợp đồng, nhận '+pay+' xu!'
}
