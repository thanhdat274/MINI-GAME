import * as T from 'three'
import {sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {colors,pos} from './rules.mjs'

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

 const floor=group(scene,-6,0,-4)
 const accent=[0x368799,0x489753,0x6773c2,0xc37035,0x96578a,0x387aaa][initial.id-1]
 box(floor,ink,6,-.32,4,13.7,.52,9.7,.15)
 for(let k=0;k<117;k++){
  const {x,z}=pos(k)
  box(floor,(x+z)%2?0xa6bdc6:0xb3cad0,x,-.06,z,.985,.12,.985)
  if(initial.walls.includes(k)){
   box(floor,accent,x,.38,z,.98,.76,.98,.05)
   box(floor,0x36506a,x,.8,z,.97,.1,.97,.03)
   box(floor,accent,x,.86,z,.71,.025,.71)
  }
 }
 for(const x of [-.59,12.59])box(floor,accent,x,.13,4,.17,.36,9.3)
 for(const z of [-.59,8.59])box(floor,accent,6,.13,z,13.2,.36,.17)
 box(floor,0x049976,6,.02,8,3,.05,1.15,.02)
 for(const x of [5,6,7])for(const a of [0,1])box(floor,white,x,.055,8,a?.23:.88,.03,a?.88:.23)
 const truck=group(floor,6,0,9.44)
 box(truck,red,0,.42,0,3,.72,1,.09)
 box(truck,ink,1,.82,0,.85,.34,.96,.07)
 box(truck,red,1,1,0,.92,.12,1)
 for(const d of [-1,1]){
  box(truck,0x36bfff,1,1.13,d*.29,.23,.16,.32)
  box(truck,white,-.46,.85,d*.24,1.86,.1,.08)
  for(const x of [-1,1])tube(truck,ink,x,.27,d*.48,.26,.16).rotation.x=1.57
 }
 for(let i=0;i<6;i++)box(truck,white,-1.2+i*.3,.85,0,.07,.08,.52)
 function person(c,responder){
  const o=group(floor)
  const legs=[-.13,.13].map(x=>box(o,ink,x,.15,0,.18,.3,.24,.04))
  box(o,c,0,.43,0,.49,.43,.35,.07)
  ball(o,0xffc592,0,.79,0,.52,.53,.5)
  for(const x of [-.1,.1])ball(o,ink,x,.8,.23,.065)
  if(responder){
   tube(o,c,0,.98,0,.37,.1)
   ball(o,c,0,1,0,.58,.4,.58)
   box(o,yellow,0,1.12,0,.1,.15,.51,.04)
   box(o,yellow,0,.39,0,.51,.09,.37)
   tube(o,ink,0,.43,-.24,.13,.46)
   box(o,ink,.23,.54,.28,.14,.15,.46)
  }else{
   ball(o,0x673728,0,.95,-.03,.57,.32,.56)
   ring(o,yellow,.48)
  }
  return {o,legs}
 }
 const crew=initial.people.map((p,i)=>{
  const unit=person(colors[i],true)
  const marker=ring(unit.o,i===me?white:colors[i],i===me?.59:.36)
  if(i===me)ring(unit.o,0x00dbff,.5)
  const jet=Array.from({length:13},(_,j)=>ball(floor,j%3?0x00baff:0xdfffff,0,0,0,.14))
  return {...unit,jet,marker}
 })
 const guests=initial.victims.map(()=>{
  const {o}=person(0xdb64ce,false)
  const mark=group(o,0,1.36,0)
  ball(mark,red,0,0,0,.16)
  box(mark,red,0,.34,0,.15,.35,.15,.05)
  return {o,mark}
 })
 const flames=new Map()
 function flame(k){
  const {x,z}=pos(k),o=group(floor,x,0,z)
  for(let j=0;j<3;j++){
   const f=mesh('cone',()=>new T.ConeGeometry(.34,1.17,7),j===1?0xffab00:0xff4609,(j-1)*.2,.59,j===1?.13:0,o)
   f.rotation.z=(j-1)*.26
  }
  ball(o,0xffec55,0,.3,.24,.44,.62,.44)
  const smoke=ball(o,0x637080,0,1.4,0,.38)
  flames.set(k,{o,smoke})
 }
 let w,h,portrait
 function draw(g){
  if(!sharp(performance.now()))return
  if(w!==sharp.width||h!==sharp.height){
   w=sharp.width;h=sharp.height
   portrait=h>w
   cam.position.set(...(portrait?[-14,24,0]:[0,24,14]))
   cam.lookAt(0,.4,.36)
   const width=portrait?Math.max(11.5,13.3*w/h):Math.max(14,10.6*w/h)
   cam.left=-width/2;cam.right=width/2;cam.top=width*h/w/2;cam.bottom=-cam.top
   cam.updateProjectionMatrix()
  }
  const t=calm?0:g.time*.001
  for(const k of Object.keys(g.fire))if(!flames.has(k))flame(k)
  flames.forEach(({o,smoke},k)=>{
   o.visible=!!g.fire[k]
   if(!o.visible)return
   o.scale.y=(.56+g.fire[k]*.18)*(1+.12*Math.sin(9*t+Number(k)))
   smoke.position.set(.16*Math.sin(4*t+k*2),1.28+(t+k*2.3)%.67,-.08)
  })
  g.people.forEach((p,i)=>{
   const {o,legs,jet,marker}=crew[i],q=pos(p.jet)
   o.position.set(p.x,.07,p.z)
   if(p.jet>=0)o.rotation.y=Math.atan2(q.x-p.x,q.z-p.z)
   else if(p.dx||p.dz)o.rotation.y=Math.atan2(p.dx,p.dz)
   else if(!t||g.time-g.begin<500)o.rotation.y=portrait?-1.57:0
   legs.forEach((l,j)=>l.rotation.x=(p.dx||p.dz)?Math.sin(t*15+j*Math.PI)*.6:0)
   if(i===me)marker.scale.setScalar(.62+.055*Math.sin(t*6))
   jet.forEach((b,j)=>{
    b.visible=p.jet>=0
    const u=(j+t*20)%13/13
    b.position.set(p.x+(q.x-p.x)*u,.64+Math.sin(u*Math.PI)*.54,p.z+(q.z-p.z)*u)
   })
  })
  g.victims.forEach((v,i)=>{
   const {o,mark}=guests[i],p=g.people[v.by]||pos(v.k)
   o.visible=v.by!==-2;mark.visible=v.by===-1
   o.rotation.y=portrait?-1.57:0
   o.position.set(p.x,v.by>=0?1.17:.06,p.z)
   mark.rotation.x=-.92;mark.position.y=1.46+.11*Math.sin(t*5)
  })
  renderer.render(scene,cam)
 }
 return {draw,size:sharp,dispose(){sharp.dispose();geo.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());light.shadow?.dispose();renderer.dispose()}}
}
