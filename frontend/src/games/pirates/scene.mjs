import * as T from 'three'
import {sizer,baker} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {islands,side,storm,weather,radius} from './rules.mjs'
export function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode()})
 const fit=sizer(renderer,canvas,1.5),baked=baker(),{bake}=baked
 const world=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.2,185)
 const sun=new T.DirectionalLight(0xfff2ce,2.3)
 sun.position.set(-28,58,30)
 world.add(sun,new T.HemisphereLight(0xd7ffff,0xaca3c6,1.9))
 world.background=new T.Color(0x93deed)
 world.fog=new T.Fog(0xb4e4ec,56,112)
 const materials=new Map(),geos=new Map()
 function group(parent=world){
  const o=new T.Group();parent.add(o);return o
 }
 function part(parent,kind,c,x,y,z,w,h,d){
  if(!geos.has(kind))geos.set(kind,kind==='ball'?new T.SphereGeometry(.5,10,7):kind==='cone'?new T.ConeGeometry(.5,1,8):kind==='ring'?new T.TorusGeometry(.5,.022,5,40):kind==='disk'?new T.CylinderGeometry(.42,.5,1,12):new T.BoxGeometry())
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.83}))
  const m=new T.Mesh(geos.get(kind),materials.get(c))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
 }
 const sea=new T.PlaneGeometry(340,340,124,124)
 sea.rotateX(-Math.PI/2)
 // Sóng tính trên card màn hình: mặt biển có hơn 15.000 điểm, để máy tính bằng JS thì giật.
 const wave={phase:{value:new T.Vector3()},swell:{value:.18}}
 const surface=new T.MeshStandardMaterial({flatShading:true,roughness:.56})
 surface.onBeforeCompile=s=>{
  Object.assign(s.uniforms,wave)
  s.vertexShader='uniform vec3 phase;uniform float swell;varying vec3 vSea;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   float v=sin(position.x*.3+position.z*.26+phase.x)+cos(position.z*.55-position.x*.14+phase.y)*.6+sin(position.x*.84-position.z*.61+phase.z)*.36;
   vec3 transformed=vec3(position.x,v*swell,position.z);
   vSea=vec3(.014,.28+v*.052,.47+v*.06);`)
  s.fragmentShader='varying vec3 vSea;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vSea;')
 }
 const water=new T.Mesh(sea,surface)
 water.frustumCulled=false;water.position.set(90,0,90);world.add(water)
 const land=group()
 islands.forEach(({x,y,r},i)=>{
  part(land,'disk',0x64e9d6,x,-.39,y,2.85*r,1,2.85*r)
  part(land,'disk',0xffd891,x,.1,y,2.33*r,1.6,2.33*r)
  part(land,'disk',0x7ac65b,x,.88,y,1.75*r,1,1.75*r)
  for(let j=0;j<3;j++){
   const a=j*2.1+i,X=x+Math.cos(a)*r*.52,Z=y+Math.sin(a)*r*.52
   part(land,'disk',0x98532c,X,2.8,Z,.58,4,.58).rotation.z=.13
   for(let k=0;k<5;k++){
    const l=k*1.26
    part(land,'ball',k%2?0x258559:0x38aa61,X+Math.cos(l)*1.16,4.72,Z+Math.sin(l)*1.16,3.5,.65,1.24).rotation.set(0,-l,-.25)
   }
  }
  if(i<3){
   part(land,'box',0x97522f,x+r,.65,y,9,.6,3)
   part(land,'box',0xf9e4ac,x,3,y,5,4,4)
   part(land,'cone',0xde4c35,x,6,y,8,3,7)
   part(land,'disk',0x45252a,x+r+2,3,y-1,.3,5,.3)
   part(land,'box',0xff5f3f,x+r+3.2,5,y-1,2.5,1.4,.2)
  }else part(land,'cone',0x65737e,x,2.9,y,r,6,r)
 })
 bake(land)
 function boat(p,c){
  const root=group(),o=group(root)
  root.flash=part(root,'ball',0xffda43,3.6,1.65,0,1.7,1.7,1.7)
  part(o,'disk',0x512f27,0,.57,0,7,1.6,3.4).rotation.z=Math.PI
  part(o,'box',0xcb8544,0,1.36,0,5.4,.26,2.5)
  part(o,'box',0xffc559,2.8,1.28,0,2,.23,.29)
  for(const z of [-1,1])part(o,'box',0x263549,.8,1.7,z,2.2,.55,.55)
  for(let j=0;j<(p.type===0?1:2);j++){
   const x=j?-1.85:.55
   part(o,'disk',0x542925,x,3,0,.25,j?4:6,.25)
   part(o,'box',c,x,j?3:3.8,0,.32,j?1.9:3.15,j?2.4:3.65).rotation.set(0,.6,-.13)
   part(o,'box',0xfff3d2,x+.03,j?3:3.8,0,.36,.46,j?2.45:3.72).rotation.y=.6
  }
  part(o,'box',0x17243e,-.24,5.82,0,1.8,.85,.16)
  bake(o)
  root.scale.setScalar(.87+p.type*.1)
  return root
 }
 function boss(map){
  const o=group()
  if(map){
   part(o,'ball',0x436083,0,1,0,15,5.6,6)
   part(o,'ball',0xfefcf1,1,.15,0,13,4,6.1)
   part(o,'cone',0xd74a49,-1,4,0,4,6,1.1).rotation.z=.4
   part(o,'cone',0x456693,-7,1,0,4,7,2).rotation.z=.4
   for(const z of [-1,1])part(o,'ball',0x243246,5,2,z*2,.8,.8,.8)
  }else{
   part(o,'ball',0xa255cc,0,2,0,10,10,10)
   for(let i=0;i<8;i++){
    const a=i*.785
    part(o,'ball',0x8c44bc,Math.cos(a)*5,.65,Math.sin(a)*5,8,2,2).rotation.y=-a
   }
   for(const z of [-2,2]){
    part(o,'ball',0xffeeb4,4,3,z,2,2,2)
    part(o,'ball',0x201c38,4.8,3,z,1,1,1)
   }
  }
  return bake(o)
 }
 const ships=[],loot=[],shots=[],tornado=group()
 const drop=part(world,'ball',0x87deda,0,0,0,1,.07,.18)
 drop.removeFromParent();drop.rotation.y=-.21
 const foam=new T.InstancedMesh(drop.geometry,drop.material,210)
 foam.frustumCulled=false;world.add(foam)
 for(let i=0;i<210;i++){
  drop.position.set((i*i*1.13+i*37.37)%180,.21,(i*67.43)%180);drop.scale.x=1+(i%7)*.27
  drop.updateMatrix();foam.setMatrixAt(i,drop.matrix)
 }
 for(let j=0;j<9;j++)part(tornado,'ring',0xc4eeff,.8*Math.sin(j),j*1.25,0,3+j,3+j,6).rotation.x=1.42
 bake(tornado)
 const circle=part(world,'ring',0xff7260,90,.45,90,1,1,4)
 circle.rotation.x=Math.PI/2
 let beast
 function paint(g,now){
  const p=g.players[g.me],t=now/1000,w=weather(g)
  if(!fit(now))return
  const aspect=canvas.width/canvas.height
  if(Math.abs(camera.aspect-aspect)>1e-4){camera.aspect=aspect;camera.updateProjectionMatrix()}
  const k=camera.aspect<1?1.24:1
  camera.position.set(p.x,32*k,p.y+28*k);camera.lookAt(p.x,0,p.y-4)
  world.fog.near=w===2?38:57;world.fog.far=w===2?59:115
  sun.intensity=w===1?.88:2.3
  // Giờ máy là số rất lớn, card màn hình chỉ giữ số 32 bit nên gửi góc đã bỏ các vòng tròn đủ.
  const turn=Math.PI*2
  wave.phase.value.set(t*1.85%turn,t*1.36%turn,t*3%turn);wave.swell.value=w===1?.43:.18
  for(let i=0;i<210;i++)foam.instanceMatrix.array[i*16+13]=.21+Math.sin(i+t*1.75)*.18
  foam.instanceMatrix.needsUpdate=true
  g.players.forEach((q,i)=>{
   const o=ships[i]??=boat(q,i===g.me?0xffbc32:side(g,i)===side(g,g.me)?0x36e1e3:0xff5544)
   o.flash.visible=g.tick-q.fired<4
   o.visible=!!q.hp;o.position.set(q.x,Math.sin(t*3+i)*.16,q.y);o.rotation.set(.07*Math.sin(t*2),-q.a,.055*Math.cos(t*3)+(g.tick-q.hurt<5?.19:0))
  })
  g.loot.forEach((q,i)=>{
   if(!loot[i]){
    const o=loot[i]=group()
    part(o,'box',0xa75424,0,.7,0,2.6,1.7,1.8)
    for(const x of [-.9,.9])part(o,'box',0xffdb2a,x,.72,0,.4,1.85,2)
    part(o,'cone',0xffdd27,0,3,0,1.3,1.6,1.3).rotation.x=Math.PI
    bake(o)
   }
   loot[i].position.set(q.x,.28*Math.sin(t*3+i),q.y)
  })
  shots.forEach(o=>o.visible=false)
  g.shots.forEach((s,i)=>{
   const c=[0xfff4a9,0xff5b24,0x192634,0xcb69ff][s.kind]
   if(!materials.has(c))materials.set(c,new T.MeshBasicMaterial({color:c}))
   const o=shots[i]??=part(world,'ball',c,0,0,0,1,1,1)
   o.visible=true;o.material=materials.get(c);o.scale.setScalar(s.kind?1.5:1);o.position.set(s.x,1,s.y)
  })
  if(g.boss){
   beast??=boss(g.map)
   beast.position.set(g.boss.x,Math.sin(t*3)*.44,g.boss.y);beast.rotation.y=-g.boss.a
  }
  const v=storm(g)
  tornado.position.set(v.x,0,v.y);tornado.rotation.y=t*4
  circle.visible=g.mode===2;circle.scale.set(radius(g)*2,radius(g)*2,4)
  renderer.render(world,camera)
 }
 function dispose(){
  for(const m of [...materials.values(),...geos.values(),sea,water.material,foam,baked])m.dispose()
  renderer.dispose()
 }
 return {paint,dispose}
}
