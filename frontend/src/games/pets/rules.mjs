export const species=['Mầm Mây','Cáo Than','Rái Sóng','Miêu Chớp','Sóc Chồi','Thỏ Tro','Hải Lam','Cú Tia','Hươu Ngọc','Long Hỏa','Kình Sương','Lân Sấm']
export const zones=['Rừng Ban Mai','Đồi Hổ Phách','Vịnh Trăng','Đỉnh Bão','Hang Pha Lê','Đền Cổ Đại']
export const elements=['Lá','Lửa','Nước','Điện']
export const skills=['Quất dây','Hỏa vũ','Sóng trào','Lôi kích']
export const moves=['Tấn công','Kỹ năng','Thủ thế','Hồi máu']
export const valid=id=>Number.isInteger(id)&&id>=0&&id<species.length
export const title=p=>['','Siêu ','Vương '][p.form]+species[p.id]
export const level=p=>Math.min(20,1+Math.floor(p.xp/30))
export const advantage=(a,b)=>[3,0,1,2][a%4]===b%4
export function fighter(id,lv=1,form=0){
 const max=64+lv*7+form*16+id%3*4
 return {id,lv,form,max,hp:max,power:11+lv*2+form*4+id%2,energy:1}
}
export function fresh(id){
 return {team:[{id,xp:0,form:0}],active:0,coins:60,seals:6,stars:0,wins:0,cups:0,log:'Đã kết bạn với '+species[id]+'.'}
}
export const habitat=z=>[0,1,2].map(k=>(z+k)%4)
export function encounter(s,z,kind){
 if(s.battle||!Number.isInteger(z)||z<0||z>Math.min(zones.length-1,s.stars))return
 const p=s.team[s.active],boss=kind==='boss',arena=kind==='arena'
 const id=boss?8+(z%4):arena?Math.floor(Math.random()*12):4*Math.floor(Math.random()*2)+habitat(z)[Math.floor(Math.random()*3)]
 const lv=arena?level(p):1+z*3+(boss?2:0)
 s.battle={kind,z,round:1,you:fighter(p.id,level(p),p.form),foe:fighter(id,lv,boss?(z>=4?2:1):arena?p.form:0)}
 s.log=boss?'Thủ lĩnh xuất hiện!':arena?'Trận đấu luyện bắt đầu.':'Một bạn thú hoang xuất hiện!'
}
export function chance(b){return Math.min(95,Math.round(18+80*(1-b.foe.hp/b.foe.max)))}
function buff(p,k){
 if(k===3)p.hp=Math.min(p.max,p.hp+Math.ceil(p.max*.32))
 p.energy=Math.min(4,p.energy+([1,-2,1,-2][k]??0))
}
const legal=(p,k)=>Number.isInteger(k)&&k>=0&&k<4&&(!(k%2)||p.energy>=2)
function damage(a,b,k,guard){
 if(k!==0&&k!==1)return 0
 return Math.ceil(a.power*(k?2.05:1)*(advantage(a.id,b.id)?1.35:advantage(b.id,a.id)?.86:1)*(guard?.24:1))
}
function reward(s,b,caught){
 const p=s.team[s.active],boss=b.kind==='boss',arena=b.kind==='arena'
 const xp=boss?65:arena?38:24,coins=boss?60:arena?30:16
 p.xp+=xp;s.coins+=coins;s.wins++;s.seals+=caught?0:1
 if(arena)s.cups++
 if(boss&&s.stars===b.z)s.stars++
 const other=s.team.find(o=>o.id===b.foe.id)
 if(boss||caught){
  if(other)other.xp+=30
  else s.team.push({id:b.foe.id,xp:(b.foe.lv-1)*30,form:0})
 }
 s.log=(boss||caught?(other?species[other.id]+' nhận thêm 30 XP':species[b.foe.id]+' đã gia nhập đội'):'Chiến thắng')+'! +'+xp+' XP · +'+coins+' xu'+(caught?'':' · +1 ấn')
 s.battle=null
}
export function action(s,k){
 const b=s.battle
 if(!b)return
 if(k===5){s.battle=null;s.log='Đã trở về trại.';return}
 const a=b.you,f=b.foe,enemy=f.energy>=2&&b.round%3===0?1:0
 if(k===4){
  if(!s.seals||b.kind!=='wild')return
  s.seals--
  if(Math.random()*100<chance(b))return reward(s,b,true)
 }else if(!legal(a,k))return
 buff(a,k);buff(f,enemy)
 const dealt=damage(a,f,k,false)
 f.hp=Math.max(0,f.hp-dealt)
 if(!f.hp)return reward(s,b,false)
 const lost=damage(f,a,enemy,k===2)
 a.hp=Math.max(0,a.hp-lost)
 b.round++
 s.log=(k===4?'Thú thoát khỏi ấn':'Gây '+dealt+' sát thương')+' · Mất '+lost+' HP.'
 if(!a.hp){s.battle=null;s.log='Thú đã kiệt sức và được hồi phục tại trại.'}
}
export function camp(s,op,i){
 if(s.battle)return
 const p=s.team[s.active]
 if(op==='pick'&&s.team[i])s.active=i
 if(op==='train'&&s.coins>=15&&level(p)<20){s.coins-=15;p.xp+=30;s.log='Huấn luyện thành công! +30 XP'}
 if(op==='evolve'&&p.form<2&&level(p)>=[4,9][p.form]&&s.coins>=40){p.form++;s.coins-=40;s.log='Tiến hóa thành '+title(p)+'!'}
 if(op==='buy'&&s.coins>=10){s.coins-=10;s.seals+=3;s.log='Đã mua 3 ấn thu phục.'}
}
export function start(ids,raid,t,match=1){
 const players=ids.map(id=>fighter(id,6,1))
 const boss=raid?fighter(8+Math.floor(Math.random()*4),7,2):null
 if(boss)boss.hp=boss.max=105*players.length
 return {match,players,boss,raid,round:1,until:t+20000,phase:'play',orders:ids.map(()=>null),log:'Chọn chiêu trong 20 giây.'}
}
export function hit(g,i,d){
 if(g.phase!=='play'||g.match!==d.match||g.round!==d.round||!g.players[i]?.hp||g.orders[i]!==null||!legal(g.players[i],d.kind))return false
 g.orders[i]=d.kind
 return true
}
export function advance(g,t){
 if(g.phase!=='play'||t<g.until&&g.players.some((p,i)=>p.hp&&g.orders[i]===null))return false
 const ks=g.orders.map(k=>k??0)
 g.players.forEach((p,i)=>{if(p.hp)buff(p,ks[i])})
 if(g.raid){
  const b=g.boss
  const total=g.players.reduce((sum,p,i)=>sum+(p.hp?damage(p,b,ks[i],false):0),0)
  b.hp=Math.max(0,b.hp-total)
  if(b.hp)g.players.forEach((p,i)=>{p.hp=Math.max(0,p.hp-damage(b,p,g.round%3?0:1,ks[i]===2))})
  g.log='Cả đội gây '+total+' sát thương.'
  if(!b.hp||!g.players.some(p=>p.hp))g.winner=b.hp?-2:0
 }else{
  const [a,b]=g.players
  const x=damage(a,b,ks[0],ks[1]===2),y=damage(b,a,ks[1],ks[0]===2)
  a.hp=Math.max(0,a.hp-y);b.hp=Math.max(0,b.hp-x)
  g.log='Hai bên gây '+x+' và '+y+' sát thương.'
  if(!a.hp||!b.hp||g.round>=20)g.winner=a.hp===b.hp?-1:a.hp>b.hp?0:1
 }
 if(g.winner!==undefined)g.phase='end'
 else{g.round++;g.until=t+20000;g.orders.fill(null)}
 return true
}
