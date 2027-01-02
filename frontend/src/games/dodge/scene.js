import * as T from 'three'
import {sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {colors,target} from './rules.mjs'

export function mount(canvas,initial,me){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-9,9,6,-6,.1,90)
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode()})
 const sharp=sizer(renderer,canvas,1.65)
 renderer.shadowMap.enabled=!lightMode()
 renderer.shadowMap.type=T.PCFShadowMap
 cam.position.set(0,24,13);cam.lookAt(0,.36,0)
 const light=new T.DirectionalLight(0xfff2dc,2.1)
 light.position.set(-6,14,6);light.castShadow=true
 Object.assign(light.shadow.camera,{left:-12,right:12,top:10,bottom:-10,near:.1,far:40})
 light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.026

 scene.background=new T.Color(0x192c40)
 scene.add(light,new T.HemisphereLight(0xbfeaff,0xffc9b3,1.6))
 const ink=0x1b2941,white=0xf8ffff,yellow=0xffc126,red=0xec352e
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 const geo=new Map(),mats=new Map()
 function group(parent=scene,x=0,y=0,z=0){
  const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
 }
 function mesh(key,create,c,x,y,z,parent){
  if(!geo.has(key))geo.set(key,create())
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.78}))
  const o=new T.Mesh(geo.get(key),mats.get(c))
  o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
 }
 function box(p,c,x,y,z,w,h,d,r=0){
  return mesh([w,h,d,r].join(),()=>r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),c,x,y,z,p)
 }
 function ball(p,c,x,y,z,w,h=w,d=w){
  const o=mesh('ball',()=>new T.SphereGeometry(.5,12,9),c,x,y,z,p)
  o.scale.set(w,h,d);return o
 }
 function tube(p,c,x,y,z,r,h){
  const o=mesh('tube',()=>new T.CylinderGeometry(1,1,1,16),c,x,y,z,p)
  o.scale.set(r,h,r);return o
 }
 function ring(p,c,r){
  const o=mesh('ring',()=>new T.RingGeometry(.88,1,40),c,0,.055,0,p)
  o.rotation.x=-Math.PI/2;o.scale.setScalar(r);o.castShadow=false;return o
 }



 const court=group(),night=initial.id===2,ice=initial.id===3
 const trim=night?0xa475ff:ice?0x81e4ff:0x35a98c
 if(night)light.color.set(0xcbbfff)
 box(court,ink,0,-.44,0,35,.5,25)
 box(court,trim,0,-.19,0,20,.24,12,.1)
 for(const d of [-1,1]){
  const blue=d<0
  const paint=blue?(night?0x304780:ice?0x78bedd:0x398dc5):(night?0x8b3961:ice?0xe69a83:0xe57548)
  box(court,paint,4*d,-.05,0,8,.1,9)
  for(let j=0;j<4;j++)box(court,paint,(j*2+.5)*d,.008,0,.99,.01,9).receiveShadow=false
  box(court,white,d*8,.02,0,.08,.035,9)
  box(court,white,0,.02,d*4.45,16,.035,.08)
  box(court,white,d*6,.02,0,.055,.026,8.9)
  for(let j=-5;j<=5;j++){
   const bench=group(court,j*1.54,0,d*5.5)
   box(bench,ink,0,.24,0,1.5,.54,.82,.08)
   box(bench,j%2?white:trim,0,.55,0,1.38,.09,.66)
   if(night||ice)box(bench,j%2?0x76faff:0xff71c8,0,.29,-d*.42,1.32,.14,.04)
   else{
    ball(bench,0xffc391,0,1.14,0,.43)
    box(bench,j%2?yellow:red,0,.79,0,.47,.44,.34,.07)
    tube(bench,ink,0,1.31,0,.235,.12)
   }
  }
  for(let k=-3;k<=3;k++){
   box(court,ink,d*9,.18,k*1.36,.6,.47,1.32,.07)
   box(court,blue?0x4fdfff:0xffb037,d*9,.44,k*1.36,.31,.09,1.04)
  }
 }
 box(court,white,0,.02,0,.105,.04,9)
 const circle=mesh('circle',()=>new T.RingGeometry(1.52,1.6,48),white,0,.035,0,court)
 circle.rotation.x=-Math.PI/2
 const players=initial.people.map((p,i)=>{
  const root=group(),body=group(root),c=colors[i],skin=[0xf4b388,0xc67a52,0xffcca0][i%3]
  const legs=[],arms=[]
  for(const d of [-1,1]){
   const leg=group(body,d*.135,.55,0)
   box(leg,skin,0,-.21,0,.19,.46,.22,.08)
   box(leg,white,0,-.44,.05,.22,.14,.34,.06)
   legs.push(leg)
   const arm=group(body,d*.31,1,0)
   box(arm,skin,0,-.25,0,.18,.58,.2,.085)
   ball(arm,skin,0,-.54,0,.21)
   arms.push(arm)
  }
  box(body,ink,0,.58,0,.52,.26,.4,.07)
  box(body,c,0,.91,0,.56,.54,.42,.12)
  ball(body,skin,0,1.41,0,.63,.61,.6)
  for(const x of [-.115,.115])ball(body,ink,x,1.43,.279,.066)
  ball(body,0x502d27,0,1.6,-.045,.66,.38,.62)
  tube(body,c,0,1.59,0,.355,.105)
  box(body,c,0,1.58,.32,.52,.06,.31,.025)
  if(i===me){ring(root,white,.68);ring(root,ink,.57)}
  else ring(root,c,.48)

  const held=ball(body,yellow,-.38,.92,.4,.49)
  const shield=ring(root,0x47ffe2,.86)
  const aim=ring(root,yellow,.79)
  return {root,body,legs,arms,held,shield,aim}
 })
 const pool=[]
 let w,h
 function draw(g){
  if(!sharp(performance.now()))return
  if(w!==sharp.width||h!==sharp.height){
   w=sharp.width;h=sharp.height
   const portrait=h>w
   cam.position.set(...(portrait?[-16,24,0]:[1.5,24,17]))
   cam.lookAt(0,.66,0)
   const width=portrait?Math.max(11.4,18.7*w/h):Math.max(18.1,11.6*w/h)
   cam.left=-width/2;cam.right=width/2;cam.top=width*h/w/2;cam.bottom=-cam.top
   cam.updateProjectionMatrix()
  }

  const t=calm?0:g.time*.001
  const selected=me>=0&&!g.people[me].out?target(g,me):-1
  players.forEach(({root,body,arms,legs,held,shield,aim},i)=>{
   const p=g.people[i],moving=Math.min(1,Math.hypot(p.vx,p.vz)/4)
   root.visible=!p.out||g.time-p.out<360
   root.position.set(p.x,.04,p.z)
   root.scale.setScalar(p.out?Math.max(.01,1-(g.time-p.out)/360):1)
   const q=g.people[target(g,i)]
   body.rotation.y=q?Math.atan2(q.x-p.x,q.z-p.z):0
   body.rotation.z=p.dash>g.time?.55:0
   body.position.y=moving*Math.abs(Math.sin(12*t))*.07
   legs.forEach((leg,j)=>leg.rotation.x=moving*Math.sin(12*t+j*Math.PI)*.66)
   arms.forEach((arm,j)=>arm.rotation.x=p.grip>g.time?-1.65:!j&&p.swing>g.time?-2.15:j?-.26:-1.07)
   held.visible=p.throwAt<=g.time&&p.grip<=g.time
   shield.visible=p.grip>g.time||p.shield>g.time||p.dash>g.time
   shield.position.y=.59+.15*Math.sin(t*9)
   aim.visible=selected===i
   aim.scale.setScalar(.8+.055*Math.sin(t*7))
  })
  while(pool.length<g.balls.length){
   const o=group()
   ball(o,yellow,0,0,0,.57)
   tube(o,red,0,0,0,.29,.14)
   for(let i=1;i<=4;i++)ball(o,i%2?white:yellow,0,0,-i*.25,.24-.04*i)
   pool.push(o)
  }
  pool.forEach((o,i)=>{
   const b=g.balls[i]
   o.visible=!!b
   if(!b)return
   o.position.set(b.x,.99+.29*Math.sin((g.time-b.born)*.002),b.z)
   o.rotation.y=Math.atan2(b.dx,b.dz)
  })
  renderer.render(scene,cam)
 }
 return {draw,size:sharp,dispose(){sharp.dispose();geo.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());light.shadow?.dispose();renderer.dispose()}}
}
