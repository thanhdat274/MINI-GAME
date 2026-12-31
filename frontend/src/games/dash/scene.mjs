import * as T from 'three'
import {obstacles,courseOf,length,skins,roll,spin,tile,tilt} from './rules.mjs'

export function scene(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
 const world=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.1,155)
 const sky=['#78d5ff','#ffc6e5','#a398ff','#7fe6dc','#ffd9e8','#ffdf9e','#3b3f86']
 const floors=['#5689e5','#9954d5','#595fcb','#2a8fa8','#d0608f','#c9803a','#6a49b8']
 const sun=new T.DirectionalLight(0xfff1cb,2.1)
 sun.position.set(6,12,4)
 world.add(new T.HemisphereLight(0xffffff,0xaba9ff,2.05),sun)
 const mat=new T.MeshStandardMaterial({roughness:.73})
 const box=new T.InstancedMesh(new T.BoxGeometry(),mat,900)
 const orb=new T.InstancedMesh(new T.SphereGeometry(.5,14,10),mat,950)
 const obj=new T.Object3D(),color=new T.Color()
 for(const mesh of [box,orb]){mesh.frustumCulled=false;world.add(mesh)}
 function draw(mesh,c,x,y,z,w,h,d,az=0,ay=0,ax=0){
  obj.position.set(x,y,-z);obj.rotation.set(ax,ay,az);obj.scale.set(w,h,d)
  obj.updateMatrix()
  mesh.setMatrixAt(mesh.count,obj.matrix)
  mesh.setColorAt(mesh.count++,color.set(c))
 }
 const cube=(...a)=>draw(box,...a),ball=(...a)=>draw(orb,...a)
 const white='#fff9ef',ink='#26305a',pink='#ff4275',gold='#ffcb23'
 function person(b,t,type,focus,bridge){
  const c=skins[type][1],x=b.x,z=b.z
  const step=b.y>0?1:Math.sin(t*16+b.i)
  const ground=bridge&&Math.abs(z-bridge.z)<5?Math.tan(tilt(bridge,t))*x:0
  const y=ground+b.y+.04*Math.abs(step)+(b.stun?-.7:0)
  ball('#5271ac',x,ground+.013,z,1.03,.025,.67)
  ball(c,x,y+.67,z,.91,1.04,.77)
  ball(c,x,y+1.31,z,1.1,.99,.98)
  ball(white,x,y+1.31,z+.36,.85,.63,.32)
  for(const side of [-1,1]){
   ball(ink,x+side*.17,y+1.32,z+.51,.085,.155,.065)
   ball(ink,x+side*.205,y+.2,z+side*step*.22,.34,.38,.43)
   ball(c,x+side*.485,y+.72,z-side*step*.21,.27,.61,.3,side*(b.y?1.18:.35),0,step*.48)
   if(type===0||type===1)ball(c,x+side*.32,y+1.74,z,.32,type===1?.83:.32,.27,-side*.15)
   if(type===2)cube(c,x+side*.3,y+1.72,z,.33,.33,.25,Math.PI/4)
   if(type===5)cube(gold,x+side*.27,y+1.91,z,.18,.38,.18)
  }
  if(type===3||type===4)for(let i=0;i<3;i++)cube(type===3?gold:ink,x,y+1.75-i*.32,z-.18-i*.13,.14,.37,.37,0,0,.65)
  if(type===5){cube(gold,x,y+1.77,z,.83,.21,.62);cube(gold,x,y+1.96,z,.18,.42,.18)}
  cube(focus?gold:white,x,y+.94,z-.38,.7,.15,.13)
  if(focus){
   cube(ink,x,y+2.54,z,.46,.46,.13,.785)
   cube(gold,x,y+2.54,z-.08,.35,.35,.14,.785)
  }
 }
 let old=-1,cz=null,cx=0
 function paint(g,focus){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio())){
   renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  const r=courseOf(g),t=g.time,end=length(r)
  if(old!==r){
   old=r;cz=null;world.background=new T.Color(sky[r]);world.fog=new T.Fog(sky[r],34,96)
  }
  cz=cz===null?focus.z:T.MathUtils.lerp(cz,focus.z,.22)
  cx=T.MathUtils.lerp(cx,focus.x,.17)
  camera.position.set(cx*.82,6.3,-cz+(w/h<1?10:8))
  camera.lookAt(cx*.78,.7,-cz-4.3)
  box.count=orb.count=0
  const floor=floors[r]
  function road(from,to){
   cube(floor,0,-.56,(from+to)/2,12,1.1,to-from)
   for(const sign of [-1,1])cube(white,sign*5.85,.02,(from+to)/2,.28,.08,to-from)
   for(let j=from+1;j<to;j+=3){
    for(let i=-1.5;i<=1.5;i++)cube('#9de5ff',i*2.4,.007,j,.07,.02,1.25)
    for(const d of [-1,1])cube(gold,d*6,-.32,j,.26,.55,1.38)
   }
  }
  let from=-11
  for(const o of obstacles[r]){
   const {kind,z}=o
   if(kind==='bridge'||kind==='tiles'){
    const half=kind==='bridge'?5:2.6
    road(from,z-half);from=z+half
   }
   if(kind==='bridge'){
    const a=tilt(o,t)
    cube('#1acfa9',0,-.17,z,7.2,.34,10,a)
    for(const j of [-3,-1.5,0,1.5,3])cube(white,0,.01,z+j,7.22,.04,.13,a)
    for(const side of [-1,1])cube(gold,side*3.44*Math.cos(a),side*3.44*Math.sin(a),z,.27,.22,10,a)
   }else if(kind==='tiles'){
    for(let lane=-2;lane<=2;lane++){
     const u=tile(o,t,lane)
     if(u>2.25)continue
     cube(u>1.58?pink:'#2be4c1',lane*2.4,-.22,z,2.34,.44,5.2)
     cube(white,lane*2.4,.01,z,1.63,.03,.15)
    }
   }else if(kind==='hammer'){
    const a=spin(o,t)
    cube(pink,0,.66,z,11.1,.54,.54,0,a)
    ball(gold,0,.73,z,1.33,1.43,1.33)
    for(const side of [-1,1]){
     const x=side*Math.cos(a),d=side*Math.sin(a)
     cube('#e21860',x*5.15,.68,z+d*5.15,1.08,1.24,1.45,0,a)
     for(let j=1;j<5;j++)cube(white,x*j,.66,z+d*j,.27,.57,.57,0,a)
    }
   }else{
    const x=roll(o,t)
    ball(pink,x,1.62,z,3.24,3.24,3.24)
    ball(white,x,1.62,z,3.27,.62,3.27,-x*.62)
    ball(gold,x,1.62,z,.6,3.28,3.28,-x*.62)
   }
   for(const sign of [-1,1]){
    cube(white,sign*6,.88,z-7,.1,1.8,.1)
    cube(gold,sign*6.4,1.52,z-7,.8,.54,.08)
   }
  }
  road(from,end+9)
  for(let i=0;i<16;i++)for(let j=0;j<2;j++)cube((i+j)%2?ink:white,i*.75-5.625,.03,end+j*.75,.75,.06,.75)
  for(const sign of [-1,1])cube(pink,sign*5.9,3,end,.55,6,.55)
  cube(gold,0,6,end,12.4,.85,.72)
  for(let j=0;j<32;j++){
   const x=(j%2?1:-1)*(12+j*7%19),z=j*6
   ball(white,x,-4+j%5,z,10,4,6)
   ball(white,x+3,-3+j%5,z,6,4,5)
   if(j%3===0){
    const y=6+Math.sin(t+j)*.7
    ball(j%2?pink:gold,x,y,z,4.5,5.6,4.5)
    cube('#a86754',x,y-3.4,z,1.5,1.3,1.5)
   }
  }
  for(const b of g.runners){
   const behind=focus.z-b.z
   if(b!==focus&&(b.done||behind>4||behind>0&&Math.abs(b.x-focus.x)<1||Math.hypot(behind,b.x-focus.x)<.75))continue
   const bridge=obstacles[r].find(o=>o.kind==='bridge'&&Math.abs(o.z-b.z)<5)
   person(b,t,g.skins[b.i]??0,b===focus,bridge)
  }
  for(const mesh of [box,orb]){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  renderer.render(world,camera)
 }
 return {paint,dispose(){
  for(const mesh of [box,orb]){mesh.geometry.dispose();mesh.dispose()}
  mat.dispose();renderer.dispose()
 }}
}
