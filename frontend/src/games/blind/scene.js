import {neighbor} from './rules.mjs'
import * as T from 'three'
import {sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'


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

 scene.background=new T.Color(0x111932)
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


 const palettes=[[0x9fd568,0x246957,0x65b749],[0x91ded3,0x23638c,0x4896c1],[0xe7ae7c,0x61375a,0x9f4d49]]
 const [ground,edge,top]=palettes[initial.mode]
 const cells=new Map()
 const trail=Array.from({length:5},()=>ring(group(),0xffe442,.25))
 const pawn=group()
 ring(pawn,white,.46)
 for(const x of [-.12,.12]){
  box(pawn,ink,x,.17,0,.19,.24,.28,.04)
  ball(pawn,yellow,x*2,.45,0,.18,.28,.21)
 }
 box(pawn,red,0,.43,0,.45,.41,.33,.08)
 ball(pawn,0xffc28c,0,.8,0,.58)
 tube(pawn,ink,0,.84,0,.309,.15)
 ball(pawn,red,0,1.01,0,.64,.34,.6)
 ball(pawn,yellow,0,1.21,0,.16)
 function tile(x,z,kind){
  const o=group(scene,x,0,z)
  box(o,edge,0,-.25,0,.985,.42,.985,.06)
  box(o,ground,0,-.045,0,.976,.095,.976,.04)
  const prop=group(o)
  if(kind===1){
   box(prop,edge,0,.36,0,.91,.78,.91,.09)
   box(prop,top,0,.77,0,.94,.22,.94,.07)
   for(let i=-1;i<=1;i++)box(prop,edge,i*.22,.89,0,.055,.015,.48)
  }else if(kind===2){
   box(prop,red,0,.04,0,.9,.08,.9)
   for(const a of [-.2,.2])for(const b of [-.2,.2])mesh('spike',()=>new T.ConeGeometry(.19,.52,5),0xffe1c4,a,.29,b,prop)
  }else if(kind===3){
   ring(o,white,.38)
   mesh('gem',()=>new T.OctahedronGeometry(.37),0x8844ff,0,0,0,prop)
   ball(prop,white,.11,.12,.12,.09)
  }else if(kind===4){
   box(prop,ink,0,.04,0,.93,.08,.93)
   tube(prop,white,-.29,.69,0,.04,1.3)
   box(prop,yellow,.04,1.1,0,.64,.44,.07)
   for(let i=0;i<6;i++)box(prop,i%2?ink:white,(i%3)*.21-.17,.99+.22*Math.floor(i/3),.045,.21,.22,.02)
  }
  return {o,prop,kind}
 }
 let w,h,n,previous=-1,stepAt=0,fromX=0,fromZ=0
 function draw(g){
  sharp(performance.now())
  const t=calm?0:performance.now()*.001
  if(w!==canvas.clientWidth||h!==canvas.clientHeight||n!==g.n){
   w=canvas.clientWidth;h=canvas.clientHeight;n=g.n
   if(!w||!h)return
   renderer.setSize(w,h,false)
   const c=(n-1)/2
   cam.position.set(c,20,c+12);cam.lookAt(c,.31,c)
   const width=Math.max(n+.48,(n*.87+1.3)*w/h)
   cam.left=-width/2;cam.right=width/2;cam.top=width*h/w/2;cam.bottom=-cam.top
   cam.updateProjectionMatrix()
   previous=-1
  }
  cells.forEach(v=>v.o.visible=false)
  for(const {x,z,kind} of g.tiles){
   const key=x+':'+z+':'+kind
   if(!cells.has(key))cells.set(key,tile(x,z,kind))
   const v=cells.get(key)
   v.o.visible=true
   if(kind===3){v.prop.rotation.y=t*2;v.prop.position.y=.55+.08*Math.sin(t*4)}
  }
  let hop=g.at
  trail.forEach((dot,i)=>{
   dot.visible=false
   if(!g.guide||i>=g.queue.length||hop<0)return
   hop=neighbor(hop,g.queue[i],n)
   if(hop<0||g.tiles[hop].kind===1){hop=-1;return}
   dot.visible=true;dot.position.set(hop%n,.15,Math.floor(hop/n))
  })
  const x=g.at%n,z=Math.floor(g.at/n)
  if(previous!==g.steps){
   fromX=previous<0?x:n===3?x-[0,1,0,-1][g.last]*.32:pawn.position.x
   fromZ=previous<0?z:n===3?z-[-1,0,1,0][g.last]*.32:pawn.position.z
   previous=g.steps;stepAt=t
  }
  const u=calm?1:Math.min(1,(t-stepAt)*6)
  pawn.position.set(fromX+(x-fromX)*u,.06+Math.sin(u*Math.PI)*.22,fromZ+(z-fromZ)*u)
  pawn.rotation.y=[Math.PI,Math.PI/2,0,-Math.PI/2][g.last]||0
  renderer.render(scene,cam)
 }
 return {draw,dispose(){geo.forEach(o=>o.dispose());mats.forEach(o=>o.dispose());light.shadow?.dispose();renderer.dispose()}}
}
