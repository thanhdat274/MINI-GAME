import * as T from 'three'
import {sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {colors,locationOf} from './rules.mjs'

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

 scene.background=new T.Color([0x056885,0x153354,0x277195,0x101832][initial.id-1])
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


 const hull=group(),aqua=0x36e6dc,metal=0x365470
 const deck=[0x497596,0x60667d,0x5989a9,0x504878][initial.id-1]
 // Cutaway hull and twin brass rails
 box(hull,ink,0,-.58,0,13.6,1.05,6.5,.5)
 box(hull,deck,0,-.12,0,12.85,.23,6.1,.1)
 for(const d of [-1,1]){
  ball(hull,yellow,6.38*d,-.63,0,3.6,2.04,6.32)
  box(hull,yellow,0,.03,d*3.15,13.12,.48,.34,.12)
  box(hull,metal,d*6.33,.08,0,.2,.42,5.94)
  for(let j=-5;j<=5;j+=2){
   box(hull,ink,j,.19,d*3.15,.84,.31,.37,.1)
   box(hull,aqua,j,.36,d*3.15,.6,.04,.2)
  }
  for(const z of [-1.2,0,1.2]){
   tube(hull,ink,d*(z?6.98:7.35),.29,z,.34,.16)
   tube(hull,aqua,d*(z?6.98:7.35),.38,z,.24,.06)
  }
  for(let j=-2;j<=2;j++)box(hull,metal,j*3,.012,d*1.73,.045,.018,2.45)
  box(hull,0xbbe3e6,0,.014,d*.61,12.4,.02,.055)
 }
 for(let i=-8;i<=8;i++)box(hull,metal,i*.7,.02,0,.4,.04,.62,.02)
 const prop=group(scene,-8.45,-.42,0)
 box(prop,ink,0,0,0,1.25,.44,.44,.1)
 for(let i=0;i<3;i++){
  const a=i*2*Math.PI/3
  ball(prop,yellow,0,Math.sin(a)*.69,Math.cos(a)*.69,.27,.35,1.38).rotation.x=-a
 }
 const flood=box(scene,0x20bfff,0,0,0,12.45,.05,5.95)
 flood.material.transparent=true;flood.material.opacity=.43;flood.castShadow=false
 const stations=Array.from({length:8},(_,k)=>{
  const {x,z}=locationOf(k),d=k<4?-1:1
  const o=group(hull,x,0,z+d*.43)
  box(o,ink,0,.23,0,2.22,.46,1.2,.12)
  box(o,metal,0,.52,0,2.12,.2,1.1,.09)
  const alert=box(o,red,0,.66,-d*.48,1.92,.12,.13,.05)
  const motor=group(o,0,.68,0)
  if(k===2||k===3){
   tube(motor,ink,0,.04,0,.53,.12)
   tube(motor,k===2?0x17b691:yellow,0,.11,0,.45,.07)
   box(motor,white,0,.17,.2,.061,.035,.42)
   if(k===3)for(let j=0;j<3;j++)box(motor,ink,0,.2,0,1.24,.07,.08).rotation.y=j*1.047
  }else if(k===6||k===0){
   for(let j=-1;j<=1;j++){
    tube(motor,k===6?aqua:yellow,j*.54,.28,0,.231,.64)
    tube(motor,white,j*.54,.62,0,.14,.1)
   }
  }else{
   box(motor,ink,0,.11,0,1.58,.27,.68,.08)
   for(let j=0;j<4;j++)box(motor,[yellow,aqua,white,0x77e981][j],(j-1.5)*.36,.27,0,.21,.07,.42,.03)
  }
  const beacon=ball(o,red,.9,1.15,0,.33)
  return {alert,beacon,motor}
 })
 const crew=initial.people.map((p,i)=>{
  const root=group(),body=group(root),c=colors[i]
  ring(root,i===me?white:c,i===me?.57:.39)
  if(i===me)ring(root,yellow,.46)
  for(const d of [-1,1]){
   box(body,ink,.13*d,.19,0,.21,.32,.29,.07)
   ball(body,c,d*.28,.53,.05,.22,.38,.26)
  }
  box(body,c,0,.53,0,.51,.53,.42,.13)
  ball(body,c,0,.98,0,.75,.71,.71)
  box(body,ink,0,1,.27,.6,.34,.24,.11)
  box(body,aqua,.03,1.05,.39,.38,.095,.04,.02)
  box(body,yellow,0,1.32,0,.14,.065,.45,.03)
  return {root,body}
 })
 const life=Array.from({length:26},(_,i)=>{
  const o=group()
  if(i<9){
   const c=[0xff9273,0x64deeb,0x94d2ff,0xbc83fa][initial.id-1]
   ball(o,c,0,0,0,1.05,.42,.46)
   box(o,c,.56,0,0,.29,.08,.5,.04).rotation.y=.76
   ball(o,ink,-.28,.15,.08,.085)
  }else ball(o,0x73c9df,0,0,0,.09+(i%4)*.04)
  return o
 })
 const scenery=group()
 for(let i=0;i<16;i++){
  const patch=group(scenery,0,-1.1,(i%2?1:-1)*(4.25+i%4*.42))
  const c=[0xff936d,0x415875,0xc6f5ff,0x803ece][initial.id-1]
  if(initial.id===1){
   for(let j=-1;j<=1;j++){
    const branch=group(patch,j*.17,0,0)
    branch.rotation.z=-j*.45
    tube(branch,c,0,.34,0,.094,.75)
    ball(branch,0xffd387,0,.75,0,.21)
   }
  }else{
   const rock=mesh('stone',()=>new T.DodecahedronGeometry(.76),c,0,0,0,patch)
   rock.rotation.set(i,i*3,i*.12)
   rock.scale.set(1,.55,.68)
  }
 }
 const danger=group()
 ball(danger,0xcd4974,0,0,0,1.5,1.3,1.72)
 for(let i=-2;i<=2;i++)ball(danger,0xe26986,-1,0,i*.36,1.6,.24,.22).rotation.y=-i*.17
 for(const d of [-1,1])ball(danger,ink,-.26,.63,d*.32,.22)
 let w,h,portrait
 function draw(g){
  if(!sharp(performance.now()))return
  if(w!==sharp.width||h!==sharp.height){
   w=sharp.width;h=sharp.height
   portrait=h>w
   cam.position.set(...(portrait?[-13,25,0]:[0,25,14]))
   cam.lookAt(0,.36,0)
   const width=portrait?Math.max(8.8,17.2*w/h):Math.max(18.8,8.65*w/h)
   cam.left=-width/2;cam.right=width/2;cam.top=width*h/w/2;cam.bottom=-cam.top
   cam.updateProjectionMatrix()
  }
  const t=calm?0:(g.time-g.begin)/1000
  const dive=(g.hazard?.dir||0)*Math.min(1,Math.max(0,(g.time-(g.turnAt??g.time))/850))*Math.min(1,Math.max(0,((g.hazard?.at??g.time)-g.time)/700))
  const shift=calm?0:dive*.44
  hull.position.z=shift
  prop.position.z=shift
  flood.position.z=shift
  scenery.children.forEach((o,i)=>{o.position.x=15-((i*7.81+(calm?0:g.distance)*.16)%30)})
  prop.rotation.x=g.distance*.6
  flood.visible=g.water>1;flood.position.y=.03+g.water*.006+.022*Math.sin(t*3)
  stations.forEach(({alert,beacon,motor},k)=>{
   alert.visible=beacon.visible=!!g.faults[k]
   beacon.position.y=1.1+.17*Math.sin(t*6)
   if(k===2&&!g.faults[k])motor.rotation.y=t*2
   if(k===3)motor.rotation.y=(g.hazard?.dir||0)*.6
  })
  crew.forEach(({root,body},i)=>{
   const p=g.people[i],working=p.work>=0
   const group=g.people.filter(q=>q.work===p.work)
   const offset=working?(group.indexOf(p)-(group.length-1)/2)*.52:0
   root.position.set(p.x+offset,.09,shift+p.z+(working?(p.work<4?.76:-1.02):0))
   body.rotation.y=working?(p.work<4?Math.PI:0):portrait?-Math.PI/2:0
   body.position.y=p.target>=0?.072*Math.abs(Math.sin(t*8)):0
   body.rotation.x=working?.17+.14*Math.sin(t*6):0
  })
  life.forEach((o,i)=>{
   const x=12-(i*7.53+(calm?0:g.distance)*.22)%24
   o.position.set(x,-1.25,(i%2?1:-1)*(3.95+i%5*.61)+Math.sin(i+t)*.43)
  })
  danger.visible=!!g.hazard&&g.id===4
  danger.position.set(6,-.6,-4.25+Math.sin(t)*.35)
  renderer.render(scene,cam)
 }
 return {draw,size:sharp,dispose(){sharp.dispose();geo.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());light.shadow?.dispose();renderer.dispose()}}
}
