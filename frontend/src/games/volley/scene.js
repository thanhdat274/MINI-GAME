import * as T from 'three'
import {sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {colors,height} from './rules.mjs'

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


 const beach=group(),night=initial.id===3
 const sand=[0xffd896,0xffb880,0xbca5bc][initial.id-1]
 const sea=[0x16baca,0x4478aa,0x163966][initial.id-1]
 if(night){light.color.set(0x9bcbff);light.intensity=1.35}
 if(initial.id===2)light.color.set(0xffbe86)
 box(beach,sea,0,-.58,0,80,.42,70)
 box(beach,night?0x3678ac:0x64ded9,0,-.44,0,23.5,.32,14.7,.15)
 box(beach,white,0,-.31,0,22.4,.16,13.65,.08)
 box(beach,sand,0,-.25,0,22,.48,13.3,.22)
 for(let i=0;i<90;i++){
  const x=Math.sin(i*3.7)*18,z=Math.cos(i*7.88)*11
  if(Math.abs(x)>11.8||Math.abs(z)>7.4)box(beach,0x91e7ef,x,-.36,z,.6,.025,.055)
 }
 for(const d of [-1,1]){
  box(beach,white,d*8,.01,0,.09,.03,8.1)
  box(beach,white,0,.01,d*4,16,.03,.09)
  box(beach,white,d*3,.01,0,.05,.02,8)
  tube(beach,ink,0,1.17,d*4.34,.075,2.36)
  tube(beach,yellow,0,.68,d*4.34,.15,1.4)
  ball(beach,white,0,2.37,d*4.34,.22)
  const shade=group(beach,d*9.6,0,-d*5.1)
  tube(shade,white,0,.83,0,.045,1.66)
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4
   const panel=mesh('panel',()=>new T.ConeGeometry(1.18,.59,1+2,1,true,0,Math.PI/4),j%2?white:d>0?red:0x3e8ffd,0,1.68,0,shade)
   panel.rotation.y=a
  }
  box(shade,d>0?red:0x3e8ffd,-d*1.57,.03,0,.86,.06,1.84,.025)
  const palm=group(beach,d*9.85,0,d*4.75)
  for(let j=0;j<7;j++)tube(palm,j%2?0xb57443:0x965737,d*j*.045,.18+j*.34,0,.17,.38)
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4,o=group(palm,d*.3,2.5,0)
   o.rotation.y=a
   ball(o,j%2?0x40a963:0x80c541,0,-.12,.8,.59,.21,1.96).rotation.x=.28
  }
  for(let j=-3;j<=3;j++){
   const flag=group(beach,j*1.34,0,d*6.23)
   box(flag,j%2?0xf06050:0x2685d7,0,.26,0,1.27,.52,.12)
   box(flag,white,0,.29,d*-.07,.59,.09,.025)
   if(night)ball(flag,yellow,0,.62,0,.2)
  }
 }
 for(let i=0;i<=24;i++)box(beach,ink,0,1.63,(i-12)*.34,.015,1.17,.018)
 for(let j=0;j<5;j++)box(beach,ink,0,1.05+j*.27,0,.018,.02,8.24)
 box(beach,white,0,2.22,0,.085,.105,8.68)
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
  return {root,body,legs,arms}
 })
 const orb=group()
 ball(orb,yellow,0,0,0,.55)
 for(const d of [-1,1])tube(orb,d<0?0x185cb7:white,0,d*.085,0,.263,.117)
 const shadow=tube(scene,0x946a54,0,.026,0,.24,.013)
 const goal=group()
 ring(goal,0x7a2d62,.77);ring(goal,white,.665)
 let w,h
 function draw(g){
  if(!sharp(performance.now()))return
  if(w!==sharp.width||h!==sharp.height){
   w=sharp.width;h=sharp.height
   const portrait=h>w
   cam.position.set(...(portrait?[-16,24,0]:[1.5,24,17]))
   cam.lookAt(0,1,0)
   const width=portrait?Math.max(11.4,17*w/h):Math.max(18.1,10.8*w/h)
   cam.left=-width/2;cam.right=width/2;cam.top=width*h/w/2;cam.bottom=-cam.top
   cam.updateProjectionMatrix()
  }
  const t=calm?0:g.time*.001,b=g.ball
  orb.position.set(b.x,b.y,b.z);orb.rotation.set(t*5,t*3,t*4)
  shadow.position.set(b.x,.04,b.z)
  goal.visible=!!g.target
  if(g.target){
   goal.position.set(g.target.x,.015,g.target.z)
   goal.scale.setScalar(1+Math.sin(t*9)*.08)
  }
  players.forEach(({root,body,arms,legs},i)=>{
   const p=g.people[i],jump=height(p,g.time)
   root.position.set(p.x,0,p.z);body.position.y=jump
   body.rotation.y=Math.atan2(b.x-p.x,b.z-p.z)
   const running=Math.min(1,Math.hypot(p.dx,p.dz))
   legs.forEach((l,j)=>l.rotation.x=jump?.52:running*Math.sin(t*15+j*Math.PI)*.65)
   arms.forEach((a,j)=>{
    a.rotation.x=jump>.12?(j||Math.abs(p.x)<1.5?-2.9:-1.4):p.arm>g.time||p.pass>g.time?-1.58:-.28
    a.rotation.z=(j?1:-1)*.16
   })
  })
  renderer.render(scene,cam)
 }
 return {draw,size:sharp,dispose(){sharp.dispose();geo.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());light.shadow?.dispose();renderer.dispose()}}
}
