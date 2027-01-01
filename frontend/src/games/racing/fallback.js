import {track,trackOf,cars,lapOf,spots} from './rules.mjs'
// Lightweight perspective view for browsers without WebGL.
export function fallback(canvas,g,seat){
 const lap=lapOf(g.id),marks=spots(g.id),c=canvas.getContext('2d')
 function draw(game){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const me=game.drivers[seat],map=trackOf(g.id),pos=track(g.id,me.d,me.x)
  c.fillStyle=map[2];c.fillRect(0,0,w,h)
  c.fillStyle=map[3];c.fillRect(0,h*.32,w,h)
  function project(d,x){
   const q=track(game.id,d,x),dx=q.x-pos.x,dz=q.z-pos.z
   const s=h/Math.max(1,dx*pos.dx+dz*pos.dz+10)
   return [w/2+s*(dz*pos.dx-dx*pos.dz),h*.32+5*s,s]
  }
  for(let j=46;j>=-2;j--){
   const d=Math.floor(me.d/2)*2+j*2
   const a=project(d,-8),b=project(d,8),e=project(d+2,8),f=project(d+2,-8)
   c.beginPath();c.moveTo(a[0],a[1]);for(const v of [b,e,f])c.lineTo(v[0],v[1])
   c.closePath();c.fillStyle=j%2?'#494857':'#555669';c.fill()
   for(const v of [a,b]){c.fillStyle=map[4];c.fillRect(v[0],v[1],v[2]*.4,-v[2])}
  }
  function sprite(d,x,color,car){
   const diff=((d-me.d+lap+5)%lap)-5
   if(diff< -4||diff>80)return
   const [u,v,s]=project(d,x)
   c.fillStyle=color;c.fillRect(u-s,v-s*1.4,s*2,s*1.4)
   if(car){c.fillStyle='#17223a';c.fillRect(u-.75*s,v-s*1.3,s*1.5,.55*s)}
  }
  for(const m of marks){
   const diff=m.d-((me.d%lap)+lap)%lap
   if(diff< -2||diff>70)continue
   c.beginPath();for(const [a,b] of [[-3,-2.3],[-3,2.3],[3,2.3],[3,-2.3]]){const v=project(m.d+a,m.x+b);c.lineTo(v[0],v[1])}
   c.closePath();c.fillStyle=['#43f2ff','#7a5230','#ff5a1f','#8d8378','#9fc4e8'][m.kind];c.fill()
  }
  for(const b of game.boxes)if(!b.cool)sprite(b.d,b.x,'#ffda52')
  for(const o of game.oil)sprite(o.d,o.x,'#191533')
  if(game.ghost)sprite(game.ghost.d,game.ghost.x,'#ffffff88',true)
  for(const p of game.drivers)if(!p.left)sprite(p.d,p.x,cars[p.car][1],true)
 }
 return {draw,dispose(){}}
}
