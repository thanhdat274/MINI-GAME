export const loot={
  nugget:['Vàng nhỏ',18,100,185],
  gold:['Vàng lớn',32,300,94],
  gem:['Kim cương',16,450,240],
  rock:['Đá',26,20,70],
  bag:['Túi bí ẩn',21,0,140],
  mouse:['Chuột',14,50,260],
  thief:['Chuột ôm kim cương',15,500,220],
  tnt:['Thùng thuốc nổ',22,0,520]
}
export const shop={
  motor:['Tời siêu tốc',220,'Kéo nhanh hơn 50% ở màn tới'],
  time:['Đồng hồ',180,'Thêm 10 giây ở màn tới'],
  luck:['Cỏ may mắn',120,'Túi bí ẩn màn tới có ít nhất 250'],
  book:['Sổ tay sưu tầm đá',70,'Đá màn tới có giá gấp 5'],
  bomb:['Thuốc nổ',60,'Phá vật đang kéo, dùng một lần']
}
export const total=8
export const goal=n=>n<=total?600+n*150:1800+(n-total)*200
export const regions=['Mỏ đất','Hang băng','Lòng núi lửa']
export const region=g=>Math.floor((g.level-1)/3)%3
export function create(endless=false){
  return {endless,luck:false,book:false,level:0,total:0,cash:0,bomb:1,motor:false,time:false,phase:'shop'}
}
export function buy(g,key){
  if(g.phase!=='shop'||!Object.hasOwn(shop,key)||g.cash<shop[key][1]||(key!=='bomb'&&g[key]))return false
  g.cash-=shop[key][1]
  if(key==='bomb')g.bomb++
  else g[key]=true
  return true
}
export function start(g){
  if(g.phase!=='shop'||!g.endless&&g.level>=total)return
  g.level++
  const pool=['gold','gold','gold','gold','nugget','nugget','nugget','nugget','gem','gem','bag','bag','rock','rock','rock','rock','rock','rock','rock']
  if(g.level>1)pool.splice(12,2,'mouse','mouse')
  if(g.level>2)pool[14]='tnt'
  if(g.level>3)pool.splice(12,1,'thief')
  if(g.level>5)pool[15]='tnt'
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[pool[i],pool[j]]=[pool[j],pool[i]]
  }
  pool.splice(2,0,'gold')
  g.items=pool.map((kind,i)=>({
    kind,id:i,x:52+i%5*94+(i===2?0:Math.random()*26-13),
    y:157+Math.floor(i/5)*89+Math.random()*16,
    value:kind==='bag'?(g.luck?250:50)+50*Math.floor(Math.random()*(g.luck?5:7)):loot[kind][2]*(g.book&&kind==='rock'?5:1),
    ...(kind==='mouse'||kind==='thief')&&{vx:(Math.random()<.5?-1:1)*(34+5*Math.min(8,g.level))}
  }))
  Object.assign(g,{phase:'play',target:goal(g.level),earned:0,left:50+(g.time?10:0),
    hook:'swing',length:38,angle:0,clock:0,held:null,notice:null})
}
export function tip(g){
  return {x:240+Math.sin(g.angle)*g.length,y:62+Math.cos(g.angle)*g.length}
}
export function fire(g){
  if(g.phase!=='play'||g.hook!=='swing')return false
  g.hook='out'
  return true
}
export function destroy(g){
  if(!g.held||!g.bomb||g.phase!=='play')return false
  g.bomb--;g.held=null
  g.notice={...tip(g),text:'BÙM!',life:.7}
  return true
}
// Hết giờ mới xét mục tiêu, vật đang kéo dở không được tính.
function close(g){
  if(g.earned<g.target){g.phase='loss';return 'miss'}
  g.phase=g.level===total&&!g.endless?'won':'shop'
  g.motor=g.time=g.luck=g.book=false
  return 'win'
}
export function skip(g){
  if(g.phase!=='play'||g.earned<g.target)return false
  g.left=0;close(g)
  return true
}
export function tick(g,dt){
  if(g.phase!=='play')return
  g.left=Math.max(0,g.left-dt)
  if(g.left===0)return close(g)
  if(g.notice)g.notice.life-=dt
  if(g.shake>0)g.shake=Math.max(0,g.shake-dt)
  for(const o of g.items)if(o.vx){
    o.x+=o.vx*dt
    if(o.x<24||o.x>456){o.x=Math.max(24,Math.min(456,o.x));o.vx*=-1}
  }
  if(g.hook==='swing'){
    g.clock+=dt
    g.angle=1.19*Math.sin(g.clock*Math.min(3.1,1.48+.075*g.level))
  }else if(g.hook==='out'){
    g.length+=450*dt
    const {x,y}=tip(g)
    const i=g.items.findIndex(o=>Math.hypot(o.x-x,o.y-y)<=loot[o.kind][1]+5)
    if(i>=0){
      if(g.items[i].kind==='tnt'){
        // Nổ dây chuyền các thùng TNT trong tầm ảnh hưởng và phá mọi vật gần đó.
        const blasts=[g.items[i]],seen=new Set([g.items[i]])
        for(let b=0;b<blasts.length;b++){
          const {x:bx,y:by}=blasts[b]
          for(const o of g.items)if(o.kind==='tnt'&&!seen.has(o)&&Math.hypot(o.x-bx,o.y-by)<=105){seen.add(o);blasts.push(o)}
        }
        g.items=g.items.filter(o=>blasts.every(b=>Math.hypot(o.x-b.x,o.y-b.y)>105))
        g.notice={x:blasts[0].x,y:blasts[0].y,text:blasts.length>1?'BÙM ×'+blasts.length+'!':'BÙM!',life:.8};g.shake=.38;g.hook='back'
        return 'miss'
      }
      g.held=g.items[i]
      g.items=g.items.filter(o=>o!==g.held)
      g.hook='back'
      return 'flip'
    }
    if(x<=9||x>=471||y>=470)g.hook='back'
  }else{
    const speed=g.held?loot[g.held.kind][3]*(g.motor?1.5:1):520
    g.length=Math.max(38,g.length-speed*dt)
    if(g.length>38)return
    g.hook='swing'
    if(!g.held)return
    const n=g.held.value
    g.held=null;g.total+=n;g.cash+=n;g.earned+=n
    g.notice={x:240,y:142,text:'+'+n,life:.85}
    if(!g.items.length)return close(g)
    return 'match'
  }
}

