import * as T from 'three'
import {sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {layout,colors,nearest,lift,level,gust} from './rules.mjs'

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
 const {map:id,rain,night,wind}=level(initial.id)
 const lawn=[0x87c956,0x4cb7aa,0xc0e5fc,0x7aa4ae,0xb1c3f0][id-1]
 const wall=[0x258e99,0xde6956,0x5780c6,0x24607d,0x9163ac][id-1]
 const ink=0x213452,cream=0xfff0c6,yellow=0xffb421,red=0xff5137,wood=0xbb7043
 scene.background=new T.Color(lawn)
 if(night||rain){light.intensity=night?.5:1.35;scene.background.multiplyScalar(night?.3:.75)}
 scene.add(light,new T.HemisphereLight(night?0x9db4ff:0xfffaff,night?0x4a4a78:0xffdec4,night?.62:rain?1.45:1.78))
 // Đêm: đèn đội đầu theo người chơi và đèn sàn xe.
 const lamps=night?[new T.PointLight(0xffdf9c,26,8,1.6),new T.PointLight(0xffc46a,30,8,1.6)]:[]
 lamps.forEach((l,i)=>{l.position.set(i?6:-3,3.2,0);scene.add(l)})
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
 const terrain=group()
 for(let i=0;i<3;i++){
  const bush=group(terrain,-7.49+i*3.24,0,-4.5)
  tube(bush,wood,0,.37,0,.19,.6)
  for(let j=0;j<4;j++)ball(bush,j%2?0x379756:0x8bc94b,Math.sin(j*1.8)*.18,.88,Math.cos(j*1.8)*.15,.32,.67,.32)
 }
 box(terrain,lawn,0,-.31,0,60,.52,50)
 box(terrain,0x536477,9,-.015,0,7,.05,38)
 for(let j=-7;j<=7;j++)box(terrain,cream,10,.02,j*2,.14,.02,1)
 box(terrain,0xd8d9c4,4.99,-.02,0,.94,.09,32)
 for(let j=-10;j<=10;j++)box(terrain,0x94a297,4.99,.03,j,.94,.01,.024)
 for(let i=0;i<8;i++)box(terrain,0xe7ddbe,1.57+i%4*.83,-.01,Math.floor(i/4)*1.25-.64,.79,.08,1.18,.04)
 let seed=19*id
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<30;i++){
  const x=i<10?-9.35-rand()*2:-9+rand()*13,z=i<10?rand()*15-7:(i%2?1:-1)*(6.3+rand()*1.7)
  box(terrain,wood,x,.64,z,.27,1.3,.28)
  for(let j=0;j<3;j++)ball(terrain,[0x28855f,0x41a75a,id===3?0xf4ffff:0x81bf41][j],x+j*.18,1+j*.43,z,1.8-j*.26,1.5,1.7-j*.22)
 }
 for(let i=0;i<46;i++){
  const x=1.4+rand()*2.85,z=(i%2?1:-1)*(1.7+rand()*3.3)
  ball(terrain,[cream,red,yellow,0x37995e][i%4],x,.02,z,.13,.18,.13)
 }
 box(terrain,wood,-3.5,0,0,9,.09,10)
 for(let j=0;j<20;j++){
  box(terrain,[0xf5c887,0xeeb477,0xffd59a][j%3],-3.5,.046,j*.5-4.75,9,.024,.483)
  for(let i=0;i<2;i++)box(terrain,0xc98d63,-7+i*4+j%3,.061,j*.5-4.75,.018,.008,.49)
 }
 for(const [x,z,w,d,c] of [[-5.7,-.5,3.75,4.8,wall],[-1.42,3.23,2.9,2.55,0xf47659]]){
  box(terrain,c,x,.07,z,w,.02,d)
  box(terrain,cream,x,.084,z,w-.22,.012,d-.22)
  box(terrain,c,x,.095,z,w-.32,.012,d-.32)
 }
 for(const [i,b] of layout(id).entries()){
  if([5,7,8,9].includes(i))continue
  const h=i===6?1.74:i===7?.32:i===3?.64:1.04
  if(i===6){b.x=-3.5;b.w=9}
  box(terrain,wall,b.x,h/2,b.z,b.w,h,b.d)
  box(terrain,i===3?yellow:cream,b.x,h,b.z,b.w+.075,.11,b.d+.08,.035)
  if(i===3)for(const z of [2.33,4.07])box(terrain,wall,1,1,z,.15,.84,.14)
 }
 for(const x of [-6.5,-4,-1.45]){
  box(terrain,cream,x,1.02,-4.94,1.77,1.13,.12)
  for(const s of [-1,1])box(terrain,0x6fcbed,x+s*.396,1.06,-4.85,.72,.91,.08)
  box(terrain,wood,x,.47,-4.78,1.91,.13,.46)
 }
 for(let j=0;j<17;j++)box(terrain,cream,-7.88+j*.53,.16,5.12,.49,.32,.17,.04)
 // Open flatbed, hazard stripes, cabin and a powered tail lift.
 const truck=group(),bed=group(truck)
 for(const z of [-1.93,1.93]){
  for(const x of [5.91,8.25])tube(truck,ink,x,.37,z,.46,.32).rotation.x=Math.PI/2
  box(truck,red,6.55,.52,z,3.15,.68,.19,.06)
  box(truck,cream,6.55,.75,z,3.12,.11,.21)
 }
 box(truck,ink,6.55,.11,0,3,.26,3.7)
 box(truck,red,8.38,.77,0,1.83,1.52,3.58,.22)
 box(truck,ink,8.77,1.42,0,.84,.45,3.32,.12)
 box(truck,red,8.12,1.68,0,1.31,.21,3.45,.1)
 for(const z of [-1.34,1.34])box(truck,cream,9.27,.87,z,.11,.39,.54,.06)
 box(bed,0x365166,6.17,.265,0,2.72,.13,3.62)
 for(let j=0;j<12;j++)box(bed,j%2?yellow:ink,4.92,.35,-1.65+j*.3,.32,.055,.3)
 for(const s of [-1,1])box(bed,yellow,5.66,.36,.22*s,.74,.05,.16).rotation.y=s*.7
 for(let i=0;i<12;i++){
  const x=1.4+i*.26
  box(terrain,cream,x,.24,-5.08,.18,.55,.15,.03)
  box(terrain,cream,x,.24,5.08,.18,.55,.15,.03)
 }
 for(const z of [-5.08,5.08])box(terrain,cream,2.8,.24,z,3.06,.12,.1)
 if(id===2){
  box(terrain,0x54c6ee,-11.4,-.013,0,5.2,.05,24)
  for(let i=0;i<35;i++)box(terrain,0x97f2fd,-9-rand()*3,.025,rand()*14-7,.34+rand(),.01,.045)
 }
 if(id===5)for(let i=0;i<18;i++)ball(terrain,0xf6f7ff,-10-rand()*2,rand(),rand()*13-6,1.65,1.4,2)
 const belt=[]
 if(id===3)box(terrain,0x85dcff,2.87,.043,0,3.35,.03,9.96)
 if(id===4){
  box(terrain,ink,3,.058,0,3.75,.08,2)
  for(let i=0;i<10;i++)belt.push(box(terrain,0x8296a3,1.3,.11,0,.29,.06,1.86))
 }
 function cargo(k){
  const o=group()
  if(k===0){
   box(o,0xdb893f,0,.48,0,.94,.94,.94,.045)
   box(o,0xffda8f,0,.48,0,.24,.96,.96)
   box(o,cream,.25,.97,.16,.28,.02,.41)
   box(o,ink,.24,.99,.16,.14,.02,.23)
  }else if(k===1){
   box(o,0xc43246,0,.29,0,3,.44,1,.12)
   box(o,0xf34d55,0,.73,-.4,2.98,.93,.31,.13)
   for(const x of [-.63,.63])box(o,0xff7168,x,.57,.1,1.23,.27,.76,.08)
   for(const x of [-1.36,1.36])box(o,0xe2384b,x,.64,.02,.3,.71,1,.12)
   box(o,yellow,-.84,.88,-.09,.48,.55,.24,.085).rotation.z=.29
  }else if(k===2){
   ball(o,0x168de3,0,.43,0,.72,.88,.72);tube(o,cream,0,.82,0,.16,.31);tube(o,0x168de3,0,1,0,.22,.1)
   tube(o,cream,0,.46,0,.37,.12)
  }else if(k===3){
   box(o,ink,0,.1,0,.84,.14,.5,.05)
   box(o,0x162334,0,.64,0,1.55,1,.25,.06)
   box(o,0x41c6d8,0,.64,.14,1.41,.83,.03)
  }else if(k===4){
   box(o,wood,0,.81,0,2.45,.17,1.28,.08)
   for(const x of [-1,1])for(const z of [-.49,.49])box(o,ink,x,.4,z,.13,.8,.13)
  }else if(k===5){
   tube(o,red,0,.33,0,.34,.65)
   for(let i=-1;i<=1;i++)ball(o,0x269763,i*.23,.95,0,.4,1,.45).rotation.z=-i*.56
  }else{
   tube(o,ink,0,.05,0,.29,.1);tube(o,wood,0,.52,0,.065,.96);tube(o,yellow,0,1,0,.33,.48)
  }
  if([2,3,6].includes(k)){
   const badge=group(o,0,1.26,0)
   box(badge,0xd72c43,0,0,0,.35,.1,.35,.045).rotation.y=.78
   box(badge,cream,0,.06,-.04,.052,.04,.16)
   box(badge,cream,0,.06,.107,.055,.04,.055)
  }
  const crack=group(o,0,1.34,0)
  for(const s of [-1,1])box(crack,red,0,0,0,.68,.09,.13).rotation.y=s*.78
  return {o,crack,raised:0}
 }
 const objects=initial.items.map(b=>cargo(b.k))
 const crew=initial.people.map((p,i)=>{
  const o=group(),model=group(o),c=colors[i],hands=[],legs=[]
  box(model,c,0,.66,0,.63,.66,.42,.14)
  box(model,ink,0,.44,0,.59,.25,.43,.07)
  ball(model,0xffc58b,0,1.13,0,.75,.76,.72)
  ball(model,c,0,1.36,-.04,.83,.47,.82)
  box(model,c,0,1.34,.31,.83,.09,.4,.045)
  for(const s of [-1,1]){
   ball(model,ink,s*.145,1.16,.324,.071,.119,.071)
   hands.push(ball(model,0xffc58b,s*.39,.6,.08,.24,.36,.26))
   legs.push(box(model,ink,s*.172,.22,.06,.27,.39,.39,.085))
  }
  const pointer=mesh('pointer',()=>new T.ConeGeometry(.18,.39,4),0xfff38b,0,.17,.76,model)
  pointer.rotation.x=Math.PI/2
  const mark=ring(o,i===me?0xffee44:c,.62)
  mark.position.y=.14
  const arrow=mesh('arrow',()=>new T.ConeGeometry(.17,.36,4),i===me?yellow:c,0,1.99,0,o)
  arrow.rotation.z=Math.PI
  return {o,model,hands,legs,arrow}
 })
 const sparks=Array.from({length:18},(_,i)=>box(scene,[yellow,cream,red,wall][i%4],0,0,0,.11,.16,.06))
 const drops=rain?Array.from({length:120},()=>{const o=box(scene,0xd8efff,0,0,0,.025,.62,.025);o.castShadow=false;return {o,x:Math.random()*22-11,z:Math.random()*15-7.5,s:Math.random()}}):[]
 const streaks=wind?Array.from({length:22},()=>{const o=box(scene,0xffffff,0,0,0,.035,.03,.95);o.castShadow=false;return {o,x:1.2+Math.random()*3.6,y:.5+Math.random()*1.9,z:Math.random()*10}}):[]
 let previousCount=0,celebrate=-5
 const target=ring(scene,0xffed32,1)
 const startTime=performance.now()
 let last=0,lastHeight=0
 function draw(g){
  if(!sharp(performance.now()))return
  const {width:w,height:h}=sharp
  if(w!==last||h!==lastHeight){
   last=w;lastHeight=h
   const portrait=h>w
   cam.position.set(...(portrait?[-17,22,0]:[1.6,21,18]))
   cam.lookAt(0,.42,0)
   const width=portrait?Math.max(11,16.6*w/h):Math.max(19.7,10.6*w/h),height=width*h/w
   Object.assign(cam,{left:-width/2,right:width/2,top:height/2,bottom:-height/2})
   cam.updateProjectionMatrix()
  }
  const t=(performance.now()-startTime)/1000,p=g.people[me],selected=p&&p.hold<0?nearest(g,p):-1
  const count=g.items.filter(b=>b.loaded).length
  if(count>previousCount)celebrate=t
  previousCount=count
  sparks.forEach((o,i)=>{
   const age=t-celebrate
   o.visible=age<.8
   if(o.visible){
    o.position.set(5.8+Math.cos(i*2.4)*age*2,.48+age*(6+i%4)-10*age*age,Math.sin(i*2.4)*age*3)
    o.rotation.set(i+age*4,age*7,i)
   }
  })
  target.visible=selected>=0
  bed.position.y=id===5?lift(g.time-g.begin):0
  belt.forEach((m,i)=>m.position.x=1.28+((i*.35+t*1.7)%3.5))
  for(const d of drops)d.o.position.set(d.x,calm?3*d.s:7-(t*13+d.s*7)%7,d.z)
  const blow=gust(g,{x:3})
  for(const d of streaks){
   if(!calm)d.z=((d.z+blow*.16)%10+10)%10
   d.o.position.set(d.x,d.y,d.z-5);d.o.visible=Math.abs(blow)>.35
  }
  if(lamps[0]&&p)lamps[0].position.set(p.x,3.1,p.z)
  g.items.forEach((b,i)=>{
   const {o,crack}=objects[i]
   if(b.loaded){
    o.position.set(6.38+i%2*.6,.38+bed.position.y,-1.35+Math.floor(i/2)*.83)
    o.scale.setScalar(.56/Math.max(b.w,b.d));o.rotation.y=0
   }else{
    const held=g.people.some(q=>q.hold===i)
    objects[i].raised=held?Math.min(.78,objects[i].raised+.14):b.y>.97?0:Math.max(0,objects[i].raised-.18)
    o.position.set(b.x,.115+b.y+objects[i].raised,b.z);o.rotation.y=-b.a
    if(selected===i){target.position.set(b.x,.15,b.z);target.scale.set(b.w*.62+.18,b.d*.62+.18,1);target.rotation.order='YXZ';target.rotation.y=-b.a}
   }
   crack.visible=b.damage
  })
  g.people.forEach((p,i)=>{
   const {o,model,hands,legs,arrow}=crew[i]
   const walking=Math.min(1,Math.hypot(p.v,p.u)/2),s=Math.sin(t*15)*walking
   o.visible=!p.gone
   o.position.set(p.x,.11,p.z);model.rotation.y=Math.PI/2-p.face
   model.rotation.z=p.down>g.time?1.33:0
   model.position.y=Math.abs(s)*.08
   arrow.position.y=(p.hold<0?2.02:3.1)+Math.sin(t*4)*.065
   legs.forEach((leg,j)=>{leg.rotation.x=(j?1:-1)*s*.67;hands[j].position.y=p.hold<0?.7+s*.12:1.37})
  })
  renderer.render(scene,cam)
 }
 return {draw,size:sharp,dispose(){sharp.dispose();geo.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());light.shadow?.dispose();renderer.dispose()}}
}
