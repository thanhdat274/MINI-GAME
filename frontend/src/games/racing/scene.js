import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {lightMode} from '../../quality'
import {sizer} from '../../three-kit.mjs'
import {track,trackOf,themeOf,cars,lapOf,spots,away} from './rules.mjs'

const yaw=p=>Math.atan2(p.dx,p.dz)
function batch(){
 const parts=[]
 function add(geo,color,x,y,z,angle=0){
  const v=new T.Color(color),rgb=[]
  geo.rotateY(angle);geo.translate(x,y,z)
  const g=geo.index?geo.toNonIndexed():geo
  g.deleteAttribute('uv')
  for(let j=0;j<g.attributes.position.count;j++)rgb.push(v.r,v.g,v.b)
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));parts.push(g)
 }
 const box=(x,y,z,w,h,l,color,a)=>add(new T.BoxGeometry(w,h,l),color,x,y,z,a)
 const cone=(x,y,z,r,h,color,top=0)=>add(new T.CylinderGeometry(top,r,h,8),color,x,y,z)
 function mesh(){
  return new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide}))
 }
 return {add,box,cone,mesh}
}
function environment(id){
 const look=trackOf(id)[5]??themeOf(id),{box,cone,add,mesh}=batch(),accent=trackOf(id)[4],lap=lapOf(id)
 function band(d,e,l,r,h,color){
  const a=track(id,d,l),b=track(id,d,r),c=track(id,e,l),f=track(id,e,r)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([a.x,h,a.z,c.x,h,c.z,b.x,h,b.z,b.x,h,b.z,c.x,h,c.z,f.x,h,f.z],3))
  geo.computeVertexNormals();add(geo,color,0,0,0)
 }
 // Máy bay đỗ: thân, cánh, đuôi và hàng cửa sổ sáng.
 function plane(x,z,a){
  const put=(side,y,along,w,h,l,color)=>box(x+Math.cos(a)*side+Math.sin(a)*along,y,z-Math.sin(a)*side+Math.cos(a)*along,w,h,l,color,a)
  put(0,2.6,0,2.4,2.4,15,'#eef3fb');put(0,2.9,.4,2.5,.4,11,'#ffd98a')
  put(0,2.2,.5,17,.35,3,'#b9c6dd');put(0,4.6,-6.6,.4,3.2,2.2,accent);put(0,3.2,-6.8,6,.3,1.6,'#b9c6dd')
  for(const s of [-1,1]){put(s*4.6,1.6,1.4,1.1,1.1,2.4,'#56637f');put(s*1,.6,0,.3,1.6,.5,'#333')}
 }
 if(look===7&&away(id,-15,-45)>14){
  // Đài không lưu nằm giữa sân.
  cone(-15,9,-45,2.2,20,'#c9d3e6',1.7);cone(-15,20,-45,3.4,3,'#ffd98a',4.4);cone(-15,22,-45,4.6,.8,'#3c4a68',3.6)
 }
 for(let d=0;d<lap;d+=4){
  band(d,d+4,-8,8,0,look===2?'#657e96':look===7?'#2c3142':'#454459')
  for(const s of [-1,1]){
   band(d,d+4,s*7.35,s*8,.04,d%8?'#fff3d7':'#f2495e')
   band(d,d+4,s*6.87,s*7,.045,'#fffaf2')
   if(d%12===0)band(d,d+4,s*2.42,s*2.55,.04,'#dfe2e3')
   const p=track(id,d,8.45*s)
   if(d%12===0){
    box(p.x,.6,p.z,.26,1.2,.26,'#273450')
    box(p.x,1.24,p.z,.38,.32,.38,accent)
   }
   // Đèo núi có hộ lan hai bên, sân bay có đèn đường băng xanh trắng.
   if(look===6)box(p.x,.75,p.z,.22,.34,4.2,d%8?'#e9edf2':'#d8433b',yaw(p))
   if(look===7){const q=track(id,d,s*9.4);box(q.x,.16,q.z,.5,.32,.5,d%8?'#fff6c9':'#4d8dff')}
   if(d%8)continue
   const n=(d*7+(s+1)*11)%39
   const o=track(id,d,s*(15+n%15)),x=o.x,z=o.z
   if(away(id,x,z)<(look===0||look===1?14.5:12))continue
   if(look===0){
    const h=7+n*.8
    box(x,h/2-1,z,8,h,7,n%2?'#37366a':'#292b50',yaw(o))
    for(let j=2;j<h-1;j+=3)box(x,j,z,8.1,.5,7.1,n%3?'#61e8ef':'#ed89ff',yaw(o))
    if(!n)cone(x,h+2,z,.5,8,'#ffdb66')
   }else if(look===1){
    if(n%3){
     box(x,1,z,.65,4,.65,'#36946c')
     box(x+.8,1.45,z,1.6,.5,.5,'#2d8057')
     box(x+1.5,2,z,.48,1.55,.48,'#2d8057')
    }else{
     cone(x,2,z,5,7,'#b3563c',3.5);cone(x,6,z,3.6,2,'#ef935c',3.1)
    }
   }else if(look===2){
    box(x,.6,z,.65,3,.65,'#66586b')
    cone(x,3,z,2.7,5,'#266672');cone(x,4,z,2.4,4.4,'#f9ffff')
    cone(x,5,z,1.9,4.4,'#419998');cone(x,5.7,z,1.6,3.8,'white')
   }else if(look===4){
    box(x,1,z,.7,4,.7,'#5a4330')
    cone(x,4,z,3.2,6,n%2?'#1f7a45':'#2c8f4c');cone(x,6.4,z,2.3,4.6,n%3?'#39a85a':'#258049')
    if(n%4===0)cone(x+3,.4,z+1,1.3,1.4,'#58b25c',.5)
   }else if(look===5){
    if(n%3){
     box(x,2.2,z,.5,6,.5,'#a8743f')
     for(let j=0;j<5;j++)box(x+Math.cos(j*1.26)*1.5,5.3,z+Math.sin(j*1.26)*1.5,3.2,.22,.8,j%2?'#2fae62':'#47c877',-j*1.26)
    }else{
     cone(x,2.8,z,2.6,1.2,n%2?'#ff5f87':'#ffd24a');box(x,1.2,z,.18,3,.18,'#fff')
     box(x+2.4,-.1,z,1.2,.3,2.4,'#5fd4ff',.4)
    }
   }else if(look===6){
    if(n%4===0){cone(x,1.6,z,3.6,5+n*.12,'#7d7468',1.1);cone(x+2.6,.3,z+1.4,1.6,2.2,'#948a7c',.7)}
    else{
     box(x,1,z,.6,3.4,.6,'#5a4330')
     cone(x,3.6,z,2.7,4.8,n%2?'#2d5f3f':'#3a7549');cone(x,5.9,z,2,4,'#4a8a55')
    }
   }else if(look===7){
    if(n%13===0&&away(id,x,z)>19)plane(x,z,yaw(o))
    else if(n%5===0){box(x,2,z,9,5,6,'#3c4a68',yaw(o));box(x,3.1,z,9.1,.9,6.1,'#ffd98a',yaw(o));box(x,4.7,z,9.6,.4,6.6,'#5b6b8f',yaw(o))}
    else if(n%3===0){box(x,4.5,z,.3,10,.3,'#8b97b3');box(x,9.6,z,2.6,.5,.7,'#fff3c4',yaw(o))}
    else box(x,.1,z,2.4,1.2,1.3,n%2?'#ffb02e':'#dfe6f2',yaw(o))
   }else{
    cone(x,n*.1,z,2+n*.08,4+n*.3,'#382439',.65)
    cone(x,n*.1+2+n*.15,z,.74,.8,'#ff7828',.46)
    if(n%3===0)band(d,d+7,s*10,s*13,-.36,'#ff6d27')
   }
  }
 }
 for(let i=0;i<30;i++){
  const x=Math.cos(i*2.4)*230,z=Math.sin(i*2.4)*230,h=18+i%7*8
  cone(x,h/2-1,z,43,h,['#2d3260','#bf6147','#8db2cf','#502e41','#3b7d5b','#4fb3d9','#6d5a5e','#18233f'][look],look===3?11:0)
  if(look===2||look===6&&h>38)cone(x,h*.85,z,14,h*.33,'#fff')
  if(look===3)cone(x,h-1,z,11,3,'#ff6128',9)
 }
 for(const m of spots(id)){
  if(m.kind===4){
   for(const q of [-2,0,2])for(const x of [-5.5,-1.8,1.8,5.5])band(m.d+q-.3,m.d+q+.3,x-1.3,x+1.3,.055,'#bfe0ff')
   continue
  }
  band(m.d-3,m.d+3,m.x-2.3,m.x+2.3,.05,['#0c6d8a','#7a5230','#ff5a1f','#6b6156'][m.kind])
  if(m.kind===3)for(const [a,b,r] of [[-1.4,-1,.9],[.6,.9,1.1],[1.8,-.9,.7],[-.2,.1,.6]]){const q=track(id,m.d+a,m.x+b);cone(q.x,r*.6,q.z,r,r*1.4,'#8d8378',r*.5)}
  if(!m.kind)for(const q of [-2,0,2])band(m.d+q-.5,m.d+q+.5,m.x-1.6,m.x+1.6,.06,'#43f2ff')
  if(m.kind===1)band(m.d-1.8,m.d+1.6,m.x-1.2,m.x+1.4,.06,'#5d3c22')
  if(m.kind===2)band(m.d-1.7,m.d+1.7,m.x-1.3,m.x+1.3,.06,'#ffc13d')
 }
 for(let j=0;j<2;j++)for(let i=0;i<20;i++)band(j*.75,(j+1)*.75,-7.5+i*.75,-6.75+i*.75,.07,(i+j)%2?'white':'#15132a')
 const p=track(id,0)
 for(const s of [-1,1]){
  const q=track(id,0,s*8.5)
  box(q.x,3,q.z,.6,6,.65,accent,yaw(q))
 }
 box(p.x,6,p.z,17.8,.8,.65,'#26233f',yaw(p))
 for(let i=-8;i<=8;i++){
  const q=track(id,0,i)
  box(q.x,6,q.z,.86,.55,.75,i%2?'#ffffff':accent,yaw(q))
 }
 return mesh()
}
function vehicle(id){
 const {box,mesh,add}=batch(),paint=cars[id][1]
 const dark='#192238',glass='#294369'
 const w=id%2?2.12:2.28,h=id%3===1?1.42:1.25
 box(0,.48,0,w,.56,3.85,paint)
 box(0,.25,0,w+.04,.2,3.6,dark)
 box(0,.83,.08,w*.89,.34,3.25,paint)
 box(0,1.05,-.2,w*.8,h-.78,1.94,glass)
 box(0,h,-.22,w*.84,.15,1.7,paint)
 box(0,h+.085,-.22,.34,.025,1.73,'#f7f5e1')
 box(0,1.02,1.37,.34,.04,.7,'white')
 for(const side of [-1,1]){
  box(side*.72,.64,-1.95,.55,.22,.09,'#ff3445')
  box(side*.71,.62,1.95,.59,.22,.09,'#fff4bb')
  box(side*.54,.26,-1.9,.38,.25,.28,'#424961')
  box(side*.81,1,-1.58,.12,.56,.1,dark)
  box(side*1.07,1,.55,.34,.14,.26,paint)
  for(const z of [-1.16,1.15]){
   add(new T.CylinderGeometry(.39,.39,.37,12).rotateZ(Math.PI/2),dark,side*1.01,.38,z)
   add(new T.CylinderGeometry(.22,.22,.39,10).rotateZ(Math.PI/2),'#bfcbd6',side*1.02,.38,z)
  }
 }
 box(0,1.28,-1.63,w+.16,.14,.42,id%2?paint:dark)
 if(id===1||id===4){
  for(const side of [-1,1])box(side*.9,h+.1,-.22,.11,.18,1.56,dark)
 }
 if(id===2||id===5){
  for(const side of [-1,1])box(side*1.14,1.28,-1.63,.1,.39,.62,paint)
  box(0,.21,1.94,2.5,.13,.3,dark)
 }
 if(id===3)box(0,h+.14,-.1,1.42,.22,.55,dark)
 box(0,.55,-1.97,.52,.24,.04,'white')
 return mesh()
}
export function scene(canvas,g,seat){
 const low=lightMode(),renderer=new T.WebGLRenderer({canvas,antialias:!low,alpha:false})
 const fit=sizer(renderer,canvas,1.5)
 const world=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.12,380)
 const lap=lapOf(g.id),[, ,sky,ground]=trackOf(g.id)
 world.background=new T.Color(sky);world.fog=new T.Fog(sky,48,215)
 const sun=new T.DirectionalLight(0xfff1d9,2.15)
 sun.position.set(-45,95,55)
 world.add(new T.HemisphereLight(0xffffff,0xb6b9eb,1.85),sun,environment(g.id))
 const base=new T.Mesh(new T.PlaneGeometry(950,950),new T.MeshBasicMaterial({color:ground}))
 base.rotation.x=-Math.PI/2;base.position.y=-.45;world.add(base)
 function object(geo,color,opacity=1){
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:opacity<1,opacity}))
  world.add(m);return m
 }
 const fleet=g.drivers.map(p=>{
  const car=vehicle(p.car);world.add(car)
  const shield=object(new T.SphereGeometry(2.55,14,10),'#49eaff',.32)
  const shadow=object(new T.CircleGeometry(1,14),'#090b1b',.5)
  shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.47,2.35,1)
  const trails=[-1,1].map(s=>{
   const jet=object(new T.ConeGeometry(.22,2.1,7),'#62fcff')
   jet.rotation.x=-Math.PI/2;jet.position.set(s*.55,.35,-2.95);car.add(jet)
   const smoke=object(new T.SphereGeometry(.43,6,5),'#eaffff',.5)
   smoke.position.set(s*1.04,.24,-2.1);car.add(smoke)
   return {jet,smoke}
  })
  return {car,shield,shadow,trails}
 })
 const ghost=g.trial&&vehicle(g.drivers[0].car)
 if(ghost){ghost.material.transparent=true;ghost.material.opacity=.38;ghost.visible=false;world.add(ghost)}
 const boxes=g.boxes.map(o=>{
  const p=track(g.id,o.d,o.x)
  const cube=object(new T.BoxGeometry(1.7,1.7,1.7),'#ffcc27')
  cube.position.set(p.x,1.45,p.z)
  cube.add(new T.LineSegments(new T.EdgesGeometry(cube.geometry),new T.LineBasicMaterial({color:'#fff'})))
  return cube
 })
 const oil=Array.from({length:16},()=>object(new T.CylinderGeometry(1.65,1.65,.05,12),'#191128'))
 const rockets=Array.from({length:12},()=>object(new T.SphereGeometry(.52,8,6),'#ff4422'))
 function draw(game){
  if(!fit(performance.now()))return
  const aspect=canvas.width/canvas.height
  if(Math.abs(camera.aspect-aspect)>1e-4){
   camera.aspect=aspect;camera.fov=aspect<1?74:58;camera.updateProjectionMatrix()
  }
  const me=game.drivers[seat],eye=track(game.id,me.d-9,me.x*.88),look=track(game.id,me.d+9,me.x*.56)
  camera.position.set(eye.x,5.2,eye.z);camera.lookAt(look.x,.8,look.z)
  game.drivers.forEach((p,i)=>{
   const {car,shield,shadow,trails}=fleet[i],q=track(game.id,p.d,p.x)
   const behind=((me.d-p.d)%lap+lap)%lap
   car.visible=shadow.visible=!p.left&&(!p.done||i===seat)&&!(behind>3.8&&behind<14)
   car.position.set(q.x,.07,q.z)
   car.rotation.y=yaw(q)-p.side*(p.drift?.038:.012)+p.spin*8
   car.rotation.z=p.side*.007
   shadow.position.set(q.x,.09,q.z);shadow.rotation.order='YXZ';shadow.rotation.y=yaw(q)
   shield.position.set(q.x,.9,q.z);shield.visible=car.visible&&p.shield>0
   for(const {jet,smoke} of trails){
    jet.visible=p.boost>0;jet.scale.y=1+Math.sin(game.time*44)*.22
    smoke.visible=p.drift;smoke.scale.setScalar(1+.4*Math.cos(game.time*42))
   }
  })
  if(ghost){
   ghost.visible=!!game.ghost
   if(game.ghost){const q=track(game.id,game.ghost.d,game.ghost.x);ghost.position.set(q.x,.07,q.z);ghost.rotation.y=yaw(q)}
  }
  boxes.forEach((m,i)=>{m.visible=!game.boxes[i].cool;m.rotation.set(.45,game.time*2,.55)})
  for(const [objects,entries,y] of [[oil,game.oil,.1],[rockets,game.missiles,1]]){
   objects.forEach((m,i)=>{const e=entries[i];m.visible=!!e;if(e){const q=track(game.id,e.d,e.x);m.position.set(q.x,y,q.z)}})
  }
  renderer.render(world,camera)
 }
 return {draw,dispose(){fit.dispose();world.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});renderer.dispose()}}
}
