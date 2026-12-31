export const modes=['Đồng đội','Chạy đua thời gian','Đua hai đội','Thử thách một mạng']
export const goals=['Cùng lên đỉnh, giữ dây khi bạn trượt.','Đưa cả đội về đích trước khi hết giờ.','Đội đầu tiên đưa đủ thành viên lên đỉnh thắng.','Cả đội chỉ có một mạng. Đừng để ai rơi sâu!']
export const maps=['Đồi Thông','Hẻm Đá Đỏ','Đỉnh Băng','Vách Núi Lửa','Thác Mây','Hang Pha Lê']
export const colors=['#ffba32','#29bcff','#ff6874','#9f7aff','#82ed67','#ff97d5','#43ecd6','#ff843e']
export const valid=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
export const side=(g,i)=>g.mode===2?i%2:0
export const stride=g=>g.mode===2?2:1
export const rope=7.1
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export const routes=maps.map((_,m)=>Array.from({length:13+(m===5?12:m*4)},(_,i)=>{
 const flag=i%4===0
 return {i,x:[0,0,2.5,3.5,1,-2,-4,-2][i%8],y:i*1.75,z:-i*4.25,w:flag?8:Math.max(3.1,5-m*.4),d:flag?4.6:3.5,flag,ice:m===2&&!flag,moving:m>0&&i%4===3,pulse:m===5&&i%4===1}
}))
export const ledge=(g,i)=>{
 const l=routes[g.map][i]
 // Bệ pha lê co lại rồi nở ra.
 if(l?.pulse)return {...l,w:l.w*(.78+.22*Math.sin(g.tick*.05+i))}
 return l?.moving?{...l,x:l.x+Math.sin(g.tick*.045+i)*1.25}:l
}
export const wind=g=>g.map>=2&&g.map!==5&&g.tick%240>155?Math.sin(g.tick*.04)*2.2:0
export function rock(g,i){
 if(!g.map||i<0||i%4!==2)return Infinity
 return (g.tick+13*i)%135
}
export const top=g=>routes[g.map].length-1
const inside=(l,p)=>Math.abs(l.x-p.x)<l.w/2+.12&&Math.abs(l.z-p.z)<l.d/2+.12
function lane(g,p,l){
 const n=g.players.length,cols=Math.min(4,n)
 const step=Math.min(l.flag?2.6:1.9,(l.w-1.4)/Math.max(cols-1,1))
 return {x:(p.i%cols-(cols-1)/2)*step,z:n>4?(p.i<4?-.53:.53):0}
}
function place(g,p,n){
 const l=ledge(g,n)
 p.air=0
 Object.assign(p,{x:l.x+lane(g,p,l).x,y:l.y,z:l.z+lane(g,p,l).z,vx:0,vy:0,vz:0,ground:n,best:n,keys:0,anchor:false,jump:false,ready:g.tick+6})
}
export function start(n,mode,map,bots,now,match=1){
 const g={mode,map,bots,at:now+1800,begin:now+1800,match,tick:0,phase:'play',players:[],flags:[0,0],falls:[0,0],limit:mode===1?(60+map*20)*30:mode===2?5400:0}
 g.players=Array.from({length:n},(_,i)=>({i,rescues:0}))
 for(const p of g.players)place(g,p,0)
 return g
}
export function input(g,i,k){
 const p=g.players[i]
 if(g.phase!=='play'||!p||!valid(k,64)||g.bots.includes(i)||p.keys===k)return false
 if(k&16&&!(p.keys&16))p.jump=true
 p.keys=k
 return true
}
function bot(g,p,team){
 const last=top(g),human=team.filter(q=>!g.bots.includes(q.i))
 const ahead=human.length?Math.max(...human.map(q=>q.best)):last
 const stuck=team.some(q=>q.ground<0&&q.y<p.y-1.3&&Math.abs(q.i-p.i)===stride(g))
 if(p.ground>=0&&(stuck||rock(g,p.ground)<38))return 32
 if(p.ground>=0&&p.ground<Math.min(last,ahead)&&g.tick>=p.ready&&team.every(q=>q.best>=p.ground-1))p.jump=true
 return 0
}
function move(g,p,team){
 const k=g.bots.includes(p.i)?bot(g,p,team):p.keys
 let x=Number(!!(k&2))-Number(!!(k&1)),z=Number(!!(k&8))-Number(!!(k&4))
 const floor=ledge(g,p.ground)
 p.anchor=!!floor&&!!(k&32)
 if(floor?.moving)p.x+=floor.x-ledge({...g,tick:g.tick-1},p.ground).x
 if(floor&&p.jump&&!p.anchor){
  p.vy=10.7;p.ground=-1
  // On the last three maps, aim at where a moving ledge will be on landing (about 25 ticks later).
  const to=ledge(g.map>=2?{...g,tick:g.tick+25}:g,Math.min(top(g),floor.i+1))
  if(!x&&!z&&to!==floor){
   const offset=lane(g,p,to)
   p.vx=(to.x+offset.x-p.x)/.85;p.vz=(to.z+offset.z-p.z)/.85
  }else{
   const d=Math.hypot(x,z)||1;p.vx=x*6.6/d;p.vz=z*6.6/d
  }
 }
 p.jump=false
 if(!p.anchor&&rock(g,p.ground)===36){p.ground=-1;p.vy=1;p.vz=9;p.vx=0;p.hit=g.tick}
 if(p.anchor){p.vx=p.vy=p.vz=0;return}
 const len=Math.max(1,Math.hypot(x,z))
 const f=p.ground>=0?(floor.ice?.09:.56):(x||z)?.18:0
 p.vx+=(x*6.6/len-p.vx)*f;p.vz+=(z*6.6/len-p.vz)*f
 if(p.ground<0)p.vx+=wind(g)/30
 p.x+=p.vx/30;p.z+=p.vz/30
 if(p.ground>=0&&!inside(floor,p))p.ground=-1
 if(p.ground<0){p.vy=Math.max(-21,p.vy-20/30);p.y+=p.vy/30}
}
// Enforce the distance between harnesses and remove velocity along a taut link.
function constrain(a,b){
 const d=distance(a,b),length=a.anchor||b.anchor?2.25:rope
 if(d<=length)return
 const wa=a.anchor?0:a.ground>=0?.16:1,wb=b.anchor?0:b.ground>=0?.16:1
 if(!wa&&!wb)return
 const dx=(b.x-a.x)/d,dy=(b.y-a.y)/d,dz=(b.z-a.z)/d
 const speed=Math.max(0,(b.vx-a.vx)*dx+(b.vy-a.vy)*dy+(b.vz-a.vz)*dz)
 for(const [p,w] of [[a,wa],[b,-wb]]){
  const f=w/(wa+wb)
  p.x+=dx*f*(d-length);p.z+=dz*f*(d-length)
  if(p.ground<0||dy*f>0)p.y+=dy*f*(d-length)
  p.vx+=dx*f*speed;p.vy+=dy*f*speed;p.vz+=dz*f*speed
 }
}
function climb(g,team,id){
 const before=team.map(p=>p.y)
 for(const p of team)move(g,p,team)
 for(let j=0;j<6;j++)for(let i=1;i<team.length;i++)constrain(team[i-1],team[i])
 for(let i=0;i<team.length;i++){
  const p=team[i],l=ledge(g,p.ground)
  if(l&&(!inside(l,p)||p.y>l.y+.04))p.ground=-1
  if(p.ground<0){
   const helper=team.find(q=>q.anchor&&Math.abs(q.i-p.i)===stride(g)&&distance(q,p)<2.6&&q.y>p.y+.3)
   if(helper){
    const h=ledge(g,helper.ground)
    p.x=(helper.x+h.x)/2;p.z=(helper.z+h.z)/2;p.y=h.y;p.vx=p.vy=p.vz=0
    p.ground=h.i;p.ready=g.tick+15;helper.rescues++
   }else if(p.vy<=0){
    for(let j=top(g);j>=0;j--){
     const f=ledge(g,j)
     if(before[i]>=f.y&&p.y<=f.y&&inside(f,p)){
      p.ground=j;p.y=f.y;p.vy=0;p.ready=g.tick+12+p.i%3
      const keep=f.ice?.5:0
      p.vx*=keep;p.vz*=keep
      break
     }
    }
   }
  }
  if(p.ground>=0)p.best=Math.max(p.best,p.ground)
 }
 const low=Math.min(...team.map(p=>p.best))
 g.flags[id]=Math.max(g.flags[id],4*Math.floor(low/4))
 const high=Math.max(...team.map(p=>p.y))
 for(const p of team)p.air=p.ground<0?(p.air||0)+1:0
 if(team.some(p=>p.air>150||p.y<g.flags[id]*1.75-8||p.y<high-13||p.y<p.best*1.75-11)){
  g.falls[id]++
  if(g.mode===3){g.winner=99;g.phase='end';return}
  for(const p of team)place(g,p,g.flags[id])
 }
 if(team.every(p=>p.ground===top(g))){g.winner=id;g.phase='end'}
}
export function advance(g,now){
 if(g.phase!=='play'||now<g.at+1000/30)return false
 const stop=Math.min(now,g.at+5000)
 while(g.phase==='play'&&g.at+1000/30<=stop){
  g.tick++;g.at+=1000/30
  for(let i=0;i<stride(g)&&g.phase==='play';i++)climb(g,g.players.filter(p=>side(g,p.i)===i),i)
  if(g.limit&&g.tick>=g.limit&&g.phase==='play'){g.phase='end';g.winner=g.mode===2?-1:99}
 }
 if(now-g.at>100)g.at=now
 return true
}
