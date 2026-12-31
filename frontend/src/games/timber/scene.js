import * as T from 'three'
import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as C from 'cannon-es'
import {choices,friction,margin,color} from './rules.mjs'

function grain(id){
 const c=document.createElement('canvas')
 c.width=384;c.height=80
 const ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,384,80)
 ctx.strokeStyle='#72390830'
 for(let i=0;i<28;i++){
  const y=i*3
  ctx.beginPath();ctx.moveTo(0,y)
  ctx.bezierCurveTo(135,y+12*Math.sin(id+i),241,y-9,384,y+3);ctx.stroke()
 }
 ctx.fillStyle='#483025';ctx.font='bold 46px sans-serif';ctx.textAlign='center'
 ctx.fillText(id+1,192,56)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}
export function mount(canvas,ref){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,120)
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode(),alpha:true})
 const controls=new OrbitControls(cam,canvas)
 controls.minDistance=6;controls.maxDistance=52;controls.maxPolarAngle=Math.PI*.53
 controls.enablePan=false
 cam.position.set(12,11,14);controls.target.set(0,4,0);controls.update()
 const key=new T.DirectionalLight(0xfff2de,2.35)
 key.position.set(4,9,5)
 scene.add(key,new T.HemisphereLight(0xfffaff,0xc5cdfc,1.7))
 const base=new T.Mesh(new T.CylinderGeometry(4.2,4, .36,80),new T.MeshStandardMaterial({color:0x24515e}))
 base.position.y=-.18;scene.add(base)
 const rim=new T.Mesh(new T.TorusGeometry(3.87,.035,8,96),new T.MeshBasicMaterial({color:0x61e4d2}))
 rim.rotation.x=Math.PI/2;scene.add(rim)
 const geometry=new RoundedBoxGeometry(2.98,.55,.98,2,.045)
 // Crop the grain on the short ends so the printed numbers keep their proportions.
 const uv=geometry.attributes.uv
 for(const group of geometry.groups.slice(0,2)){
  for(let i=group.start;i<group.start+group.count;i++)uv.setX(i,.5+(uv.getX(i)-.5)/3)
 }
 const blocks=Array.from({length:63},(_,id)=>{
  const m=new T.Mesh(geometry,new T.MeshStandardMaterial({map:grain(id)}))
  m.userData.id=id;scene.add(m);return m
 })
 const ray=new T.Raycaster()
 let drag=null,world,stamp='',balance=1,last=performance.now(),fallAt,frame,height=0
 function fit(){
  const h=ref.current.g.rows.length*.56
  controls.target.y=h/2
  const d=Math.max(h*2.12,8.4/cam.aspect)
  cam.position.sub(controls.target).setLength(d).add(controls.target)
  controls.update()
 }
 const resize=new ResizeObserver(()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(pixelRatio(w,h,devicePixelRatio,lightMode()));renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();fit()
 })
 resize.observe(canvas)
 function collapse(){
  world=new C.World({gravity:new C.Vec3(0,-18,0)})
  world.defaultContactMaterial.friction=.43
  world.defaultContactMaterial.restitution=.13
  const floor=new C.Body({shape:new C.Plane()})
  floor.quaternion.setFromEuler(-Math.PI/2,0,0);world.addBody(floor)
  const box=new C.Box(new C.Vec3(1.49,.275,.49))
  for(const m of blocks)if(m.visible){
   const b=new C.Body({mass:1,shape:box})
   b.position.copy(m.position);b.quaternion.copy(m.quaternion)
   b.velocity.set(m.position.y*.42,0,Math.sin(m.userData.id)*.45)
   b.angularVelocity.z=-.45
   b.addEventListener('collide',e=>{
    const speed=Math.abs(e.contact.getImpactVelocityAlongNormal())
    if(speed>1)ref.current.sound(speed)
   })
   world.addBody(b);m.userData.body=b
  }
  fallAt=performance.now()
 }
 function layout(g,skin){
  world=null;balance=margin(g.rows)
  for(const m of blocks)m.visible=false
  const legal=choices(g)
  g.rows.forEach((row,h)=>row.forEach((id,j)=>{
   if(id===null)return
   const m=blocks[id],mat=m.material
   m.visible=true;m.userData.h=h
   m.rotation.set(0,h%2?Math.PI/2:0,0)
   m.position.set(h%2?j-1:0,h*.56+.28,h%2?0:j-1)
   m.userData.rest=m.position.clone()
   mat.color.set(g.mode===5?['#ff6862','#ffd553','#52ceff'][color(id)]:
    [['#f5ae66','#ffd293','#dc8f4f'],['#9bf0ff','#80c2ff','#c5fffc'],['#e6bdff','#c09afa','#ffbddd'],['#ff7167','#ffbd53','#f8eb75','#78e7b1','#64baff','#bb99ff']][skin][id%(skin===3?6:3)])
   mat.roughness=skin===0?.78:.18;mat.metalness=skin===2?.32:0
   if(!legal.includes(id))mat.color.multiplyScalar(.48)
  }))
  if(g.phase!=='play'&&['Tháp đổ','Lệch trọng tâm'].includes(g.reason))collapse()
 }
 function down(e){
  const {g,act,select}=ref.current
  if(drag){cancel();return}
  if(!act||g.held!==null)return
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
  const m=ray.intersectObjects(blocks.filter(m=>m.visible),false)[0]?.object
  if(!m||!choices(g).includes(m.userData.id))return
  controls.enabled=false;canvas.setPointerCapture(e.pointerId)
  const axis=new T.Vector3(1,0,0).applyQuaternion(m.quaternion)
  const a=m.position.clone().project(cam),b=m.position.clone().addScaledVector(axis,3).project(cam)
  const x=(b.x-a.x)*r.width/2,y=(a.y-b.y)*r.height/2
  drag={m,axis,x,y,len:Math.max(42,Math.hypot(x,y)),px:e.clientX,py:e.clientY,t:performance.now(),amount:0,pointer:e.pointerId,rev:g.rev}
  select(m.userData.id)
 }
 function move(e){
  if(!drag||drag.pointer!==e.pointerId)return
  const {x,y,len,m,axis,px,py}=drag
  const id=m.userData.id
  drag.amount=T.MathUtils.clamp(((e.clientX-px)*x+(e.clientY-py)*y)/len/Math.max(10,Math.hypot(x,y))/(1+.4*friction(ref.current.g,id)),-1,1)
  m.position.copy(m.userData.rest).addScaledVector(axis,3*drag.amount)
 }
 function cancel(){
  if(drag)drag.m.position.copy(drag.m.userData.rest)
  drag=null;controls.enabled=true
 }
 function up(e){
  if(!drag||drag.pointer!==e.pointerId)return
  const {amount,m,t,rev}=drag
  cancel()
  if(Math.abs(amount)>.68&&rev===ref.current.g.rev)ref.current.pull(m.userData.id,Math.min(1,110/(performance.now()-t)))
 }
 const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:cancel}
 for(const [k,v] of Object.entries(events))canvas.addEventListener(k,v,true)
 function draw(t){
  const {g,skin,selected,probe}=ref.current
  const tag=[g.match,g.rev,g.seed,skin].join('/')
  if(tag!==stamp){
   if(drag)cancel()
   layout(g,skin)
   if(stamp&&g.phase==='play')ref.current.sound(g.held===null?3:1)
   stamp=tag
   const newHeight=g.rows.length*.28
   if(height&&height!==newHeight){
    cam.position.sub(controls.target).multiplyScalar(newHeight/height)
    controls.target.y=newHeight;cam.position.add(controls.target)
   }
   height=newHeight
  }
  if(world&&t-fallAt<5600){
   world.step(1/60,Math.min(.08,(t-last)/1000)*(t-fallAt<2200?.48:1),6)
   for(const m of blocks)if(m.visible){
    m.position.copy(m.userData.body.position);m.quaternion.copy(m.userData.body.quaternion)
   }
  }else if(!world){
   for(const m of blocks)if(m.visible){
    const id=m.userData.id,on=id===selected
    m.material.emissive.setHex(on?0x117f70:0)
    if(drag?.m===m)continue
    m.position.copy(m.userData.rest)
    if(balance<.5)m.position.x+=Math.sin(t*.009)*m.position.y*.008*(1-balance)
    if(on&&t<probe)m.position[m.userData.h%2?'z':'x']+=Math.sin((probe-t)*.015)*.34*(1-friction(g,id))
   }
  }
  last=t;controls.update();renderer.render(scene,cam);frame=requestAnimationFrame(draw)
 }
 frame=requestAnimationFrame(draw)
 return ()=>{
  cancelAnimationFrame(frame);resize.disconnect();controls.dispose()
  for(const [k,v] of Object.entries(events))canvas.removeEventListener(k,v,true)
  for(const m of [...blocks,base,rim]){m.material.map?.dispose();m.material.dispose();m.geometry.dispose()}
  renderer.dispose()
 }
}
