import * as T from 'three'
import {sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {colors,hp} from './rules.mjs'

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

 scene.background=new T.Color(0x0b1126)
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


 const accent=[0x33e7ff,0xff733f,0xbba3ff][initial.id-1]
 const base=[0x233052,0x522934,0x365070][initial.id-1]
 const floor=group()
 box(floor,ink,0,-.42,0,16.8,.72,10.8,.22)
 box(floor,base,0,-.08,0,16.3,.15,10.3)
 for(let i=-7;i<=7;i++)box(floor,0x51638a,i,0,0,.018,.01,10)
 for(let i=-4;i<=4;i++)box(floor,0x51638a,0,0,i,16,.01,.018)
 for(const d of [-1,1]){
  box(floor,accent,8*d,.04,0,.1,.08,10.1)
  box(floor,accent,0,.04,5*d,16,.08,.1)
  for(let i=-7;i<=7;i+=2){
   box(floor,ink,i,.09,5.23*d,1.75,.32,.32,.05)
   box(floor,accent,i,.26,5.23*d,.74,.03,.09)
  }
  for(let i=-4;i<=4;i+=2)box(floor,ink,8.23*d,.09,i,.32,.32,1.72,.05)
 }
 const zone=ring(floor,accent,1.1)
 const med=group()
 box(med,0x14d988,0,0,0,.79,.5,.79,.1)
 for(const a of [0,1])box(med,white,0,.26,0,a?.17:.58,.04,a?.58:.17)
 for(const w of initial.walls){
  const o=group(floor,w.x,0,w.z)
  tube(o,ink,0,.57,0,.88,1.14)
  for(const y of [.15,.96])tube(o,accent,0,y,0,.9,.08)
  tube(o,base,0,1.19,0,.74,.15)
  for(let i=-1;i<=1;i++)box(o,ink,0,1.28,i*.24,.86,.05,.11)
 }
 const units=initial.people.map((p,i)=>{
  const o=group(),body=group(o),c=colors[i],turret=group(body,0,.62,0)
  const width=[1,.82,1.14][p.frame]
  body.scale.set(width,1,width)
  for(const d of [-1,1]){
   box(body,ink,d*.39,.25,0,.27,.43,.96,.09)
   for(let j=-1;j<=1;j++)box(body,0x48536d,d*.39,.46,j*.29,.26,.06,.13)
   box(body,c,d*.42,.6,0,.27,.24,.69,.055)
   if(p.frame===1)box(body,yellow,d*.38,.52,-.51,.16,.17,.37)
   if(p.frame===2)box(body,c,d*.52,.46,0,.21,.45,.8,.05)
  }
  box(body,c,0,.43,0,.62,.45,.88,.1)
  box(turret,c,0,.24,0,.73,.55,.7,.12)
  box(turret,ink,0,.28,.33,.55,.22,.13,.045)
  box(turret,white,0,.29,.406,.35,.07,.02)
  box(turret,ink,0,.53,0,.39,.05,.45)
  for(let j=0;j<=p.gun;j++)box(turret,white,(j-p.gun/2)*.1,.56,0,.052,.025,.26)
  for(const d of p.gun===2?[-1,0,1]:[0]){
   const gun=group(turret,d*.18,0,.4)
   gun.rotation.y=d*.21
   box(gun,ink,0,0,.31,p.gun===1?.31:.14,.19,.7,.035)
   box(gun,p.gun===1?yellow:accent,0,0,.64,p.gun===1?.33:.16,.21,.11)
  }
  const bubble=ring(o,0x59ecff,.94)
  const marker=ring(o,i===me?white:c,i===me?.79:.63)
  const bar=group(o,0,1.55,0)
  box(bar,ink,0,0,0,1.28,.14,.06)
  const health=box(bar,c,0,0,.04,1.2,.096,.04)
  const flash=group(o)
  for(let j=0;j<8;j++)box(flash,j%2?yellow:red,Math.cos(j*.785),0,Math.sin(j*.785),.19,.19,.19)
  return {o,body,bar,health,marker,bubble,flash}
 })
 const shots=[]
 let w,h,portrait
 function draw(g){
  if(!sharp(performance.now()))return
  if(w!==sharp.width||h!==sharp.height){
   w=sharp.width;h=sharp.height
   portrait=h>w
   cam.position.set(...(portrait?[-16,24,0]:[0,24,16]))
   cam.lookAt(0,.45,0)
   const width=portrait?Math.max(11.4,15.8*w/h):Math.max(17.5,11.1*w/h)
   cam.left=-width/2;cam.right=width/2;cam.top=width*h/w/2;cam.bottom=-cam.top
   cam.updateProjectionMatrix()
  }
  const t=calm?0:g.time*.001
  zone.rotation.z=t
  med.visible=g.time>=g.heal;med.position.y=.49+.11*Math.sin(4*t);med.rotation.y=t
  g.people.forEach((p,i)=>{
   const {o,body,bar,health,marker,bubble,flash}=units[i]
   o.position.set(p.x,0,p.z)
   body.visible=bar.visible=marker.visible=!p.down
   body.rotation.y=Math.PI/2-p.face
   body.position.y=p.hit&&g.time-p.hit<100?.15:0
   bubble.visible=!p.down&&p.shield>g.time
   bubble.position.y=.35+.18*Math.sin(9*t)
   bar.quaternion.copy(cam.quaternion)
   health.scale.x=p.hp/hp[p.frame]
   health.position.x=(health.scale.x-1)*.6
   flash.visible=p.down>g.time+1540
   if(flash.visible){
    const u=1-(p.down-g.time-1540)/460
    flash.scale.setScalar(u*1.35);flash.position.y=.3+Math.sin(u*3.14)
   }
  })
  while(shots.length<g.shots.length){
   const o=group()
   ball(o,white,0,0,0,.25)
   box(o,yellow,0,0,-.21,.12,.12,.38)
   shots.push(o)
  }
  shots.forEach((o,i)=>{
   const b=g.shots[i]
   o.visible=!!b
   if(!b)return
   o.position.set(b.x,.64,b.z);o.rotation.y=Math.atan2(b.dx,b.dz)
   o.scale.setScalar(b.damage>30?1.7:1)
  })
  renderer.render(scene,cam)
 }
 return {draw,size:sharp,dispose(){sharp.dispose();geo.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());light.shadow?.dispose();renderer.dispose()}}
}
