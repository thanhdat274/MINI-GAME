import * as T from 'three'
import {city,colors,exits} from './rules.mjs'

const districts=[
 ['#91e0fb','#28bace','#76ca72','#ffbf5f','#e56b57','#79b0dd','#f3e3ca'],
 ['#342945','#206092','#329586','#6861b5','#ac5187','#4c71a0','#615981'],
 ['#ffce93','#42b6bb','#d6bd62','#a9515a','#d58c51','#659ba0','#ffbf75'],
 ['#f5d7b5','#5b8f7a','#87b86f','#d99b52','#b85d43','#7e8e99','#efe0c9'],
 ['#b8c9d4','#456270','#6d9973','#d99c38','#788591','#5e7382','#d8e0e5'],
 ['#101a38','#0b2f55','#3a4a63','#d8543c','#2f7fc4','#e0a12f','#3f9a6b'],
 ['#ffe9d2','#c9b79c','#8fc98a','#ff7f9f','#5bb8d8','#ffb648','#a78bdc']
]
export function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 const world=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.1,190)
 const material=new T.MeshStandardMaterial({roughness:.85})
 const bricks=new T.InstancedMesh(new T.BoxGeometry(),material,4800)
 const balls=new T.InstancedMesh(new T.SphereGeometry(.5,12,9),material,750)
 const rings=new T.InstancedMesh(new T.TorusGeometry(1,.065,6,32),material,80)
 const pieces=[bricks,balls,rings]
 const lamp=new T.DirectionalLight(0xfff3da,2.05)
 lamp.position.set(-14,24,8)
 world.add(new T.HemisphereLight(0xffffff,0xb4a3c6,1.9),lamp)
 for(const mesh of pieces){mesh.frustumCulled=false;world.add(mesh)}
 const obj=new T.Object3D(),color=new T.Color()
 function draw(mesh,c,x,y,z,w,h,d,ay=0,ax=0,az=0){
  obj.position.set(x,y,z);obj.rotation.set(ax,ay,az,'YXZ');obj.scale.set(w,h,d)
  obj.updateMatrix();mesh.setMatrixAt(mesh.count,obj.matrix);mesh.setColorAt(mesh.count++,color.set(c))
 }
 const box=(...a)=>draw(bricks,...a),ball=(...a)=>draw(balls,...a)
 function circle(c,x,y,z,r){draw(rings,c,x,y,z,r,r,r,0,Math.PI/2)}
 const white='#fff9ea',dark='#171f36',gold='#ffce21',mint='#26ff9c'
 let cx,cz
 const seen=new Map()
 function paint(g,now){
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height)return
  const ratio=renderer.getPixelRatio()
  if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio)){
   renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix()
  }
  const me=g.players[g.me],palette=districts[g.map],t=now/1000
  cx=T.MathUtils.lerp(cx??me.x,me.x,.24);cz=T.MathUtils.lerp(cz??me.y,me.y,.24)
  const zoom=width<height?1.17:1
  camera.position.set(cx,23*zoom,cz+16*zoom);camera.lookAt(cx,0,cz-2)
  for(const mesh of pieces)mesh.count=0
  world.background=color.set(palette[0]).clone()
  world.fog=new T.Fog(palette[0],50,117)
  box(palette[1],50,-2,50,300,1,300)
  const mall=g.map===6,port=g.map===5
  box(mall?'#efe3d0':port?'#2a3350':'#36425b',50,-.55,50,109,1.1,109)
  if(mall)for(let i=0;i<=100;i+=20)for(let j=0;j<=100;j+=4)if(!(Math.abs(cx-i)>44&&Math.abs(cz-j)>42)){
   box('#d9c4a4',i,.012,j,2,.02,2);box('#d9c4a4',j,.012,i,2,.02,2)
  }
  if(!mall)for(let i=0;i<=100;i+=20){
   for(let j=2;j<100;j+=4){
    if(j%20===2||j%20===18)continue
    box('#ffda75',i,.012,j,.11,.02,2)
    box('#ffda75',j,.012,i,2,.02,.11)
   }
   for(let j=0;j<=100;j+=20)for(let k=-2;k<=2;k++){
    if(j<100)box(white,i+k,.018,j+3,.55,.02,1)
    if(i<100)box(white,i+3,.018,j+k,1,.02,.55)
   }
  }
  for(let i=0;i<25;i++){
   const {x,y:z,park}=city[g.map][i]
   if(Math.abs(cx-x)>40||Math.abs(cz-z)>38)continue
   box('#bdc9cf',x,.08,z,13.5,.16,13.5)
   if(park){
    box(palette[2],x,.14,z,12.8,.16,12.8)
    box('#ffe0a1',x,.23,z,2.4,.04,12.8)
    box('#ffe0a1',x,.23,z,12.8,.04,2.4)
    for(const dx of [-4,4])for(const dz of [-4,4]){
     box('#734332',x+dx,1,z+dz,.44,2,.44)
     ball(g.map===2?'#ff9131':'#24885e',x+dx,2.35,z+dz,2.5,3,2.5)
     ball(g.map===2?gold:'#78c951',x+dx,3.25,z+dz,1.9,2,1.9)
    }
    continue
   }
   if(port){ // Bãi container, cứ vài khối có một cần cẩu.
    const high=Math.abs(cx-x)<7.5&&z>cz&&z-cz<16?1:3
    for(let r=0;r<3;r++)for(let j=0;j<Math.min(high,1+(i*5+r*2)%3);j++){
     const cz1=z-4.1+r*4.1,tone=palette[3+(i*3+r*2+j)%4]
     box(tone,x,1.35+j*2.6,cz1,11.6,2.5,3.6)
     for(const dx of [-4.4,-2.2,0,2.2,4.4])box('#0d1530',x+dx,1.35+j*2.6,cz1+1.82,.14,2.2,.05)
    }
    if(i%6===1&&high>1){
     for(const dx of [-5,5])box('#ffb02e',x+dx,5.5,z,.6,11,.6)
     box('#ffb02e',x,11,z,15,.7,.9);box('#ffb02e',x+2,9.6,z,.14,2.6,.14)
    }
    for(const dx of [-6.2,6.2]){box('#5c6a86',x+dx,2.6,z+6.2,.18,5.2,.18);ball('#fff2a8',x+dx,5.3,z+6.2,.9,.7,.9)}
    continue
   }
   if(mall){ // Cửa hàng thấp, mái hiên màu và tủ kính sáng.
    const tone=palette[3+(i*7)%4]
    box('#fff8ec',x,1.5,z,12,3,12);box(tone,x,3.15,z,12.5,.5,12.5);box('#fffdf6',x,3.5,z,10.6,.25,10.6)
    for(const dx of [-4,0,4])for(const s of [-1,1]){
     box('#9fe3f2',x+dx,1.4,z+6.03*s,3,1.9,.07);box('#9fe3f2',x+6.03*s,1.4,z+dx,.07,1.9,3)
     box(dx?tone:white,x+dx,2.62,z+6.5*s,3.6,.16,1);box(dx?tone:white,x+6.5*s,2.62,z+dx,1,.16,3.6)
    }
    box(tone,x,4.2,z,5.4,1.1,.5);box(white,x,4.2,z+.28,4.2,.34,.05)
    continue
   }
   const close=Math.abs(cx-x)<7.5&&z>cz&&z-cz<16
   const levels=close?1:2+(i*7+g.map)%4,h=levels*2.65
   box(palette[3+(i*7+g.map)%4],x,h/2,z,12,h,12)
   box('#f6ead4',x,h,z,12.3,.35,12.3)
   box('#8190a2',x,h+.2,z,11.2,.1,11.2)
   box('#bdccd8',x-2,h+.58,z,3,.82,2)
   box('#566477',x-2,h+1,z,2.3,.06,1.3)
   for(let j=0;j<levels;j++){
    const glass=g.map===1?(j%2?'#69e4f4':'#ffbc56'):'#34536f'
    for(const dx of [-4.5,-1.5,1.5,4.5]){
     box(glass,x+dx,1.42+j*2.65,z+6.02,1.95,1.32,.06)
     box(glass,x+Math.sign(cx-x)*6.02,1.42+j*2.65,z+dx,.07,1.32,1.95)
    }
   }
   box(g.map===1?'#fc58a7':gold,x,2.45,z+6.25,7,.28,.87)
   box(dark,x,1.2,z+6.06,2.2,2.4,.15)
  }
  for(const e of exits){
   const c=g.loot>=g.need?mint:gold
   circle(c,e.x,.1,e.y,2.85)
   for(const i of [-1,1])box(c,e.x+2.8*i,1.9,e.y,.34,3.8,.34)
   for(let i=0;i<8;i++)box(i%2?c:dark,e.x-2.45+i*.7,3.8,e.y,.71,.62,.55)
  }
  if(g.loot<g.need)for(const b of g.bags)if(!b.taken){
   const h=1+Math.sin(t*4+b.i)*.21
   circle(gold,b.x,.07,b.y,1.8)
   ball(gold,b.x,h,b.y,1.75,1.7,1.5)
   box('#965220',b.x,h+.62,b.y,.74,.2,.73)
   box(gold,b.x,h+.97,b.y,.88,.5,.8,0,0,.24)
   box('#966210',b.x,h,b.y+.73,.22,.88,.14)
  }
  for(const p of g.players){
   const a=seen.get(p.i)||{x:p.x,z:p.y}
   a.x+=(p.x-a.x)*.42;a.z+=(p.y-a.z)*.42;seen.set(p.i,a)
   const {x,z}=a,angle=Math.atan2(p.dx,p.dy),c=colors[p.team]
   const pace=p.moving?Math.sin(t*16+p.i):0
   const h=.12+Math.abs(pace)*.12
   function part(mesh,col,dx,dy,dz,w,y,d,rx=0){
    draw(mesh,col,x+dx*Math.cos(angle)+dz*Math.sin(angle),h+dy,z+dz*Math.cos(angle)-dx*Math.sin(angle),w,y,d,angle,rx)
   }
   ball('#19273b',x,.05,z,1.7,.09,1.32)
   circle(p.i===g.me?white:c,x,.12,z,1.1)
   if(p.safe>g.tick||p.boost>g.tick)circle(mint,x,.14,z,1.37)
   part(bricks,c,0,1,0,1,.96,.69)
   part(balls,'#ffc48b',0,1.95,0,1.14,1.17,1.1)
   part(bricks,p.team?dark:c,0,2.42,0,1.2,.44,1.18)
   part(bricks,dark,0,p.team?2.01:2.22,.48,1.06,.23,.44)
   if(!p.team)part(bricks,gold,0,2.47,.6,.32,.25,.08)
   else part(bricks,'#bd6537',0,1,-.44,.76,.85,.42)
   for(const i of [-1,1]){
    part(bricks,dark,.25*i,.4,pace*i*.28,.36,.72,.42,pace*i*.66)
    part(bricks,c,.63*i,1,-pace*i*.29,.27,.8,.36,-pace*i*.82)
   }
   if(p.i===g.me)box(white,x,3.5+Math.sin(t*4)*.12,z,.62,.62,.62,0,0,.785)
   if(p.jail){
    circle(gold,x,3,z,1.3)
    for(let j=0;j<8;j++)box('#aebed4',x+1.3*Math.sin(j*.785),1.5,z+1.3*Math.cos(j*.785),.13,3,.13)
   }
  }
  for(const mesh of pieces){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  renderer.render(world,camera)
 }
 return {paint,dispose(){
  for(const mesh of pieces){mesh.geometry.dispose();mesh.dispose()}
  material.dispose();renderer.dispose()
 }}
}
