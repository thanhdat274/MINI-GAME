import * as T from 'three'
import {sizer,baker} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {toys,clamp,dropMs} from './rules.mjs'
const palettes=[
 [0xffc8ce,0xff6388,0xffe5d0,0x993c69],
 [0x9de5f1,0x08aac4,0xd0f5ff,0x156b99],
 [0x544882,0x9775ec,0xb3b6ea,0x313458]
]
const ink=0x302442,cream=0xfff4d9
const smooth=x=>{const u=clamp(x,0,1);return u*u*(3-2*u)}
export function mount(canvas,ref){
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode()})
 const fit=sizer(renderer,canvas,1.7),baked=baker(),{bake}=baked
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-7,7,6,-6,.1,80)
 const [sky,trim,floor,dark]=palettes[ref.current.g.theme]
 scene.background=new T.Color(sky)
 const lamp=new T.DirectionalLight(0xfff0d3,2.2)
 lamp.position.set(-4,10,7);scene.add(lamp,new T.HemisphereLight(0xfffaff,0xffe4ed,1.95))
 const geo={ball:new T.SphereGeometry(.5,16,11),cube:new T.BoxGeometry(),rod:new T.CylinderGeometry(.5,.5,1,18),ear:new T.ConeGeometry(.5,1,6),ring:new T.TorusGeometry(.5,.029,7,44)}
 const mats=new Map()
 function group(parent=scene){const o=new T.Group();parent.add(o);return o}
 function part(parent,type,c,x,y,z,w,h=w,d=w){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.71}))
  const m=new T.Mesh(geo[type],mats.get(c))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
 }
 const ball=(...args)=>part(args[0],'ball',...args.slice(1))
 function ring(parent,c,x,y,z,r){
  const m=part(parent,'ring',c,x,y,z,r)
  m.rotation.x=Math.PI/2;return m
 }
 const dolls=new Map()
 function plush(id){
  if(!dolls.has(id)){const o=doll(id);o.removeFromParent();dolls.set(id,bake(o))}
  const o=dolls.get(id).clone();scene.add(o);return o
 }
 function doll(id){
  const a=toys[id],c=a.color,k=a.animal,o=group(),head=group(o)
  head.position.y=1.05;head.rotation.x=-.38
  ball(o,c,0,.53,0,1.05,1,.86)
  ball(o,cream,0,.51,.26,.68,.7,.43)
  ball(head,c,0,0,0,1.39,1.13,1.14)
  for(const s of [-1,1]){
   ball(o,c,s*.45,.26,.29,.41,.45,.56)
   ball(o,c,s*.53,.64,.1,.38,.5,.36).rotation.z=s*.65
   if(k===0||k===5){
    ball(head,c,s*.47,.4,0,.51,.53,.42)
    ball(head,k===5?0xff7163:cream,s*.49,.42,.15,.28,.3,.16)
   }
   if(k===1)ball(head,c,s*.29,.61,-.1,.39,.93,.38).rotation.z=-s*.24
   if(k===2||k===6)part(head,'ear',k===6?ink:c,s*.42,.52,0,.59,.69,.59).rotation.z=-s*.28
   if(k===3)ball(head,c,s*.35,.41,.08,.53)
   if(k===4)ball(head,0x824735,s*.635,.04,.09,.42,.9,.41).rotation.z=s*.3
   const ey=k===3?.41:.08,ez=k===3?.32:.524
   ball(head,ink,s*.246,ey,ez,.138,.176,.085)
   ball(head,0xffffff,s*.246-.019,ey+.036,ez+.04,.047)
   ball(head,0xff7d84,s*.39,-.055,.464,.21,.093,.066)
  }
  if(k===7)for(let i=-1;i<=1;i++)ball(head,0xff613e,i*.135,.53,0,.17,.33,.24)
  ball(head,k===7?0xff8b21:k===5?0xff8898:cream,0,-.108,.536,k===5?.45:.37,.246,.18)
  if(k===5)for(const s of [-1,1])ball(head,ink,s*.09,-.1,.62,.055,.09,.032)
  else if(k!==7)ball(head,ink,0,-.052,.628,.133,.085,.06)
  if(a.tier>=2){
   ball(o,0xff4a67,0,.65,.55,.19)
   for(const s of [-1,1])ball(o,0xd72a62,s*.16,.65,.51,.3,.25,.16)
  }
  if(a.tier===4)for(const s of [-1,0,1])part(head,'ear',0xff9700,s*.15,.625,.13,.26,s?.3:.43,.25)
  return o
 }
 const cabinet=group()
 part(cabinet,'cube',dark,0,-.51,0,11.92,.65,7.95)
 part(cabinet,'cube',floor,0,-.13,0,11.72,.26,7.72)
 part(cabinet,'cube',trim,0,2.3,-3.92,11.94,5.1,.27)
 part(cabinet,'cube',dark,0,4.95,-3.9,12.05,.27,.48)
 for(const s of [-1,1]){
  part(cabinet,'cube',trim,s*5.85,.27,0,.26,.65,7.9)
  part(cabinet,'rod',dark,s*5.82,2.4,-3.75,.25,5,.25)
  part(cabinet,'cube',cream,s*5.82,4.96,0,.155,.155,7.8)
 }
 for(let i=-5;i<=5;i++){
  ball(cabinet,i%2?cream:0xffdd66,i,4.44,-3.69,.28)
  part(cabinet,'cube',i%2?dark:floor,i,2.24,-3.73,.68,.68,.09).rotation.z=Math.PI/4
 }
 part(cabinet,'cube',trim,0,-.04,3.85,11.95,.49,.2)
 const chute={x:-4.16,z:3.32}
 part(cabinet,'cube',dark,chute.x,.03,chute.z,2.45,.12,1.03)
 part(cabinet,'cube',ink,chute.x,.105,chute.z,2.22,.09,.9)
 bake(cabinet)
 const crane=group(),claw=group(crane),arms=[]
 const cable=part(crane,'rod',ink,0,4,0,.105,1,.105)
 const rail=part(scene,'cube',dark,0,5,0,11.8,.13,.13)
 const cart=group(crane),hub=group(claw)
 part(cart,'cube',dark,0,5,0,1.15,.38,.73)
 part(cart,'cube',trim,0,4.93,0,1.04,.4,.82)
 part(hub,'rod',0x54637b,0,0,0,.78,.42,.78)
 part(hub,'rod',0xffb22e,0,.05,0,.8,.22,.8)
 bake(cart);bake(hub)
 for(let i=0;i<3;i++){
  const root=group(claw),arm=group(root)
  root.rotation.y=Math.PI*2*i/3+Math.PI/2
  arm.position.x=.24
  part(arm,'rod',ink,.36,-.36,0,.111,1.04,.111).rotation.z=.785
  ball(arm,0xffb333,.72,-.72,0,.21)
  part(arm,'rod',0x596687,.57,-1.08,0,.14,.8,.14).rotation.z=-.39
  ball(arm,ink,.405,-1.45,0,.195)
  arms.push(bake(arm))
 }
 const target=group(),cursor=ring(target,0xff303f,0,0,0,1.64)
 const beam=part(target,'rod',0xe32a53,0,1,0,.039,2,.039)
 const markers=[],models=[]
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-1.05)
 function aim(e){
  if(e.type==='pointerdown')canvas.setPointerCapture(e.pointerId)
  if(!canvas.hasPointerCapture(e.pointerId))return
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
  const point=ray.ray.intersectPlane(plane,new T.Vector3())
  if(point)ref.current.aim(point.x,point.z)
 }
 canvas.addEventListener('pointerdown',aim);canvas.addEventListener('pointermove',aim)
 let frame,lastX=0,lastZ=0
 function paint(now=performance.now()){
  frame=requestAnimationFrame(paint)
  const {g,over,pos,clock}=ref.current
  if(!fit(now))return
  const w=canvas.width,h=canvas.height
  const top=over&&g.phase==='aim'
  const half=Math.max(6.45*h/w,top?4.5:5.22)
  cam.left=-half*w/h;cam.right=-cam.left;cam.top=half;cam.bottom=-half
  cam.position.set(0,top?24:14,top?.01:16);cam.lookAt(0,top?0:1.99,0);cam.updateProjectionMatrix()
  const drop=g.phase==='drop',u=drop?clamp((clock()-g.at)/dropMs,0,1):0
  const lower=smooth(u/.28)-smooth((u-.38)/.24),travel=g.drop?.win?smooth((u-.61)/.23):0
  // Lượt của máy hoặc người khác: móc trượt tới chỗ thả thay vì nhảy tới.
  const x=drop?lastX+(g.x-lastX)*.25:pos.x,z=drop?lastZ+(g.z-lastZ)*.25:pos.z
  lastX=x;lastZ=z
  crane.visible=!top;rail.visible=!top
  crane.position.set(x+(chute.x-x)*travel,0,z+(chute.z-z)*travel)
  rail.position.z=crane.position.z
  claw.position.y=4.38-2.38*lower
  cable.scale.y=5-claw.position.y;cable.position.y=(5+claw.position.y)/2
  const grip=smooth((u-.27)/.11)-smooth((u-.84)/.065)
  arms.forEach(m=>m.rotation.z=.43-.4*grip)
  target.visible=!drop&&g.phase!=='end'
  target.position.set(x,1.05,z);beam.visible=!top
  cursor.position.y=top?1.48:0
  beam.scale.y=1.96;beam.position.y=1.23
  g.board.forEach((q,i)=>{
   if(models[i]?.userData.ref!==q.id){
    if(models[i])scene.remove(models[i])
    models[i]=plush(q.id);models[i].userData.ref=q.id
   }
   const obj=models[i],d=g.drop
   const base=markers[i]??=part(scene,'rod',dark,q.x,.02,q.z,1.41,.028,1.23)
   base.position.set(q.x,.02,q.z)
   obj.position.set(q.x,0,q.z);obj.rotation.z=0
   obj.rotation.x=top?-.55:0
   if(drop&&d.slot===i&&(d.win||d.slip)){
    const pull=smooth((u-.28)/.12)
    const fall=d.win?clamp((u-.86)/.14,0,1):clamp((u-.48)/.16,0,1)
    const blend=pull*(d.win?1:1-fall)
    obj.position.x+=(crane.position.x-q.x)*blend
    obj.position.z+=(crane.position.z-q.z)*blend
    obj.position.y=d.win?2.38*(1-lower)*pull-4.6*fall*fall:2.38*smooth((Math.min(u,.48)-.38)/.24)*(1-fall*fall)
    obj.rotation.z=.12*Math.sin(u*24)*blend
   }
  })
  renderer.render(scene,cam)
 }
 paint()
 return ()=>{
  cancelAnimationFrame(frame)
  canvas.removeEventListener('pointerdown',aim);canvas.removeEventListener('pointermove',aim)
  for(const o of [...Object.values(geo),...mats.values()])o.dispose()
  baked.dispose();renderer.dispose()
 }
}
