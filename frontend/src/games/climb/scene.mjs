import * as T from 'three'
import {sizer,baker} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {routes,colors,ledge,rock,top,stride,side,distance,rope} from './rules.mjs'

const palettes=[
 [0x8bd5ef,0x72978a,0x56676a,0x89cb69,0x2d805a],
 [0xffc888,0xbf705b,0x994c3a,0xf7be68,0x528257],
 [0x9bbcf4,0x647ba8,0x395279,0xe7fbff,0x236878],
 [0x592622,0x8a3324,0x421a16,0xff7b36,0x2b1210],
 [0xc8e7f5,0x6d9fb8,0x41708a,0xeef9ff,0x2b6e7d],
 [0x1b1440,0x3d2f78,0x2c2358,0x8f7bff,0x46e0e8]
]
export function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode()})
 const fit=sizer(renderer,canvas,1.65),baked=baker(),{bake}=baked
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.1,170)
 const sun=new T.DirectionalLight(0xffebcc,2.25)
 sun.position.set(-10,16,8);scene.add(sun,new T.HemisphereLight(0xfffeff,0xb9c1f0,1.65))
 const geo={
  stone:new T.DodecahedronGeometry(.5),box:new T.BoxGeometry(),round:new T.SphereGeometry(.5,12,9),
  peak:new T.ConeGeometry(.5,1,7),rod:new T.CylinderGeometry(.5,.5,1,8),
  rim:new T.TorusGeometry(.5,.045,6,32)
 }
 const mats=new Map(),up=new T.Vector3(0,1,0)
 function group(parent,x=0,y=0,z=0){
  const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
 }
 function mesh(parent,type,color,x,y,z,w,h,d){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,flatShading:type==='peak'||type==='stone'}))
  const o=new T.Mesh(geo[type],mats.get(color))
  parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d)
  return o
 }
 function segment(obj,a,b,width){
  const v=b.clone().sub(a),len=v.length()
  obj.visible=len>.001
  if(!obj.visible)return
  obj.position.copy(a).lerp(b,.5)
  obj.scale.set(width,len,width)
  obj.quaternion.setFromUnitVectors(up,v.normalize())
 }
 const ledges=[],people=[],links=[],clouds=[]
 function terrain(g){
  const [sky,hill,stone,grass,leaf]=palettes[g.map]
  scene.background=new T.Color(sky);scene.fog=new T.Fog(sky,17,67)
  const cave=g.map===5,hills=group(scene)
  if(cave)for(let i=0;i<90;i++){ // Vách hang và pha lê phát sáng hai bên.
   const s=i%2?1:-1,z=12-i*1.5,y=-z*.41,x=s*(9+i*37%13),tone=[0x46e0e8,0xd57bff,0x7f8dff,0xff8ad1][i%4]
   mesh(hills,'peak',i%3?hill:stone,x+s*7,y-14,z,13,34+i%5*4,13)
   const c=mesh(hills,'peak',tone,x,y-3+i%4,z,1.2+i%3*.6,5+i%5*1.6,1.2+i%3*.6)
   c.rotation.z=-s*(.15+i%4*.12)
   mats.get(tone).emissive.set(tone);mats.get(tone).emissiveIntensity=.55
   if(i%3===0){const d=mesh(hills,'peak',hill,x*.8,y+17+i%5,z,3.4,10+i%6,3.4);d.rotation.x=Math.PI}
  }
  else for(let i=0;i<60;i++){
   const x=(i%2?1:-1)*(15+(i*73%32)),z=12-i*2.25,y=-z*.39+4+i*53%15
   const span=15+i%7
   mesh(hills,'peak',hill,x,y-21,z,span,42,span)
   mesh(hills,'peak',0xfff6ee,x,y-4.3,z,span*.21,8.8,span*.21)
   if(i%3===0){
    const c=group(scene,x*.74,y-14,z)
    for(let j=0;j<5;j++)mesh(c,'round',0xffffff,j*1.65-3,Math.sin(j),0,6,2+j%3,4)
    clouds.push(bake(c))
   }
  }
  bake(hills)
  for(const l of routes[g.map]){
   const spot=group(scene,l.x,l.y,l.z),o=group(spot),w=l.w,d=l.d
   mesh(o,'box',stone,0,-2.1,0,w-.12,3.72,d-.12)
   mesh(o,'box',l.moving?0xffab45:l.pulse?0x46e0e8:grass,0,-.16,0,w,.32,d)
   for(let j=0;j<6;j++){
    const dx=(j%3-1)*w*.29
    mesh(o,'stone',j%2?hill:stone,dx,-3.7-j%3*.7,(j<3?-1:1)*d*.24,w*.58,5.5,d*.65)
   }
   for(let j=0;j<4;j++)mesh(o,'box',l.ice?0xaeeaff:hill,(j-1.5)*w*.21,-.68-j%2*.4,d*.5,.46,.22,.09)
   if(l.flag){
    const end=l.i===top(g)
    mesh(o,'rod',0x554339,-3.35,1.65,-1.45,.12,3.3,.12)
    mesh(o,'box',end?0xffcd25:0xff4b38,-2.61,2.8,-1.45,1.46,.93,.1)
    mesh(o,'rod',0x774a32,3.42,1,-1.54,.32,2,.32)
    for(let j=0;j<3;j++)mesh(o,'peak',j===2&&g.map===2?0xf4ffff:leaf,3.42,1.7+j*.72,-1.54,2.3-j*.48,2.2,2.3-j*.48)
   }
   bake(o)
   const boulder=mesh(spot,'stone',0x69493d,0,4,0,1.85,1.8,1.85)
   const warning=mesh(spot,'rim',0xf83b23,0,.04,0,2,2,2)
   warning.rotation.x=Math.PI/2
   const mark=mesh(spot,'rim',0xfff59a,0,.045,0,1.4,1.4,1.4)
   mark.rotation.x=Math.PI/2
   ledges.push({o:spot,boulder,warning,mark})
  }
 }
 function climber(i,me){
  const root=group(scene),o=group(root),c=colors[i],dark=0x172741
  mesh(o,'round',c,0,.92,0,.82,.98,.54)
  mesh(o,'rod',dark,0,.65,0,.76,.15,.55)
  mesh(o,'round',0xffc18e,0,1.54,0,.75,.74,.72)
  mesh(o,'round',c,0,1.76,0,.93,.68,.92)
  mesh(o,'rod',c,0,1.66,-.08,.97,.11,.99)
  mesh(o,'box',dark,0,1.53,-.32,.63,.24,.12)
  mesh(o,'box',0x335476,0,.99,.31,.6,.76,.35)
  mesh(o,'box',0xffda80,0,1.08,.505,.45,.12,.05)
  const limbs=[]
  for(const s of [-1,1]){
   const leg=group(root,s*.18,.63,0),arm=group(root,s*.4,1.22,0)
   mesh(leg,'rod',dark,0,-.25,0,.23,.55,.23)
   mesh(leg,'box',0x56332a,0,-.52,-.06,.29,.22,.42)
   mesh(arm,'rod',c,0,-.23,0,.24,.49,.24)
   mesh(arm,'round',dark,0,-.49,0,.27,.29,.28)
   limbs.push({leg:bake(leg),arm:bake(arm),s})
  }
  if(i===me)mesh(o,'peak',0xffe451,0,2.55,0,.55,.55,.55).rotation.x=Math.PI
  bake(o)
  const shadow=mesh(scene,'round',0x436169,0,0,0,1.24,.04,.76)
  const ring=mesh(root,'rim',0xffdf33,0,.07,0,1.65,1.65,1.65)
  ring.rotation.x=Math.PI/2
  return {o:root,limbs,shadow,ring}
 }
 let initial=true
 function paint(g,now){
  if(!fit(now))return
  const aspect=canvas.width/canvas.height
  if(!ledges.length)terrain(g)
  const t=now/1000,p=g.players[g.me],ally=g.pair?g.players[1]:p
  const focus=new T.Vector3((p.x+ally.x)*.37,(p.y+ally.y)*.5+1.4,(p.z+ally.z)*.5-2)
  const k=Math.max(1,.85/aspect,g.pair?distance(p,ally)/7:1)
  const dest=focus.clone().add(new T.Vector3(2.6,8.7,11.8).multiplyScalar(k))
  if(Math.abs(camera.aspect-aspect)>1e-4){camera.aspect=aspect;camera.updateProjectionMatrix()}
  camera.position.lerp(dest,initial?1:.14);initial=false
  camera.lookAt(camera.position.clone().sub(dest).add(focus))
  clouds.forEach((c,i)=>c.position.y=Math.sin(t*.45+i)*.5-c.position.z*.39-5)
  ledges.forEach(({o,boulder,warning,mark},i)=>{
   const l=ledge(g,i),r=rock(g,i)
   o.position.x=l.x
   if(l.pulse)o.scale.x=l.w/routes[g.map][i].w
   mark.visible=i===(p.ground>=0?p.ground:p.best)+1
   mark.scale.setScalar(1.45+Math.sin(t*5)*.18)
   boulder.visible=r<39;warning.visible=r<37
   if(boulder.visible){boulder.position.y=10-r*.255;boulder.rotation.x=t*4}
  })
  g.players.forEach((q,i)=>{
   const {o,limbs,ring,shadow}=people[i]??=climber(i,g.me)
   const placed=0
   o.position.lerp(new T.Vector3(q.x+placed,q.y,q.z),o.userData.seen ? .55 : 1)
   o.userData.seen=true
   if(Math.hypot(q.vx,q.vz)>.2)o.rotation.y=Math.atan2(-q.vx,-q.vz)
   const floor=ledge(g,q.ground)
   shadow.visible=!!floor;shadow.position.set(q.x,q.y+.026,q.z)
   ring.visible=q.anchor
   for(const {leg,arm,s} of limbs){
    const swing=Math.sin(13*t)*s*.62
    leg.rotation.x=!floor?s*.48:Math.hypot(q.vx,q.vz)>.3?swing:0
    arm.rotation.x=q.anchor?1.24:!floor?2.2:-leg.rotation.x
   }
   const prev=g.players[i-stride(g)]
   if(!prev)return
   const segments=links[i]??=Array.from({length:7},()=>mesh(scene,'rod',side(g,i)?0xff673e:0xffda34,0,0,0,.1,1,.1))
   const a=people[prev.i].o.position.clone(),b=o.position.clone()
   a.y+=.91;b.y+=.91
   const sag=Math.min(.65,Math.max(0,(rope-distance(q,prev))*.18))
   let last=a
   segments.forEach((obj,j)=>{
    const u=(j+1)/7,pt=a.clone().lerp(b,u)
    pt.y-=sag*Math.sin(Math.PI*u);pt.z+=.3*Math.sin(Math.PI*u);segment(obj,last,pt,.13);last=pt
   })
  })
  renderer.render(scene,camera)
 }
 return {paint,dispose(){for(const x of [...mats.values(),...Object.values(geo)])x.dispose();baked.dispose();renderer.dispose()}}
}
