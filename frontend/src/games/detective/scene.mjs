import * as T from 'three'
import {baker} from '../../three-kit.mjs'
import {calmMode} from '../../feedback.mjs'
import {places,col,row} from './rules.mjs'

export function room(canvas,g,markers,actors){
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-7,7,6,-6,.1,80)
 camera.position.set(5.5,15,15.4);camera.lookAt(5.5,.55,4)
 scene.background=new T.Color(0x122231)
 const kit=baker(),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,12,8),cylinder=new T.CylinderGeometry(.5,.5,1,12)
 const materials=new Map()
 function part(root,color,x,y,z,w,h,d,shape=cube,glow=false){
  const key=color+'-'+glow
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,emissive:glow?color:0,flatShading:true}))
  const obj=new T.Mesh(shape,materials.get(key))
  obj.position.set(x,y,z);obj.scale.set(w,h,d);root.add(obj)
  return obj
 }
 const set=new T.Group(),box=(...args)=>part(set,...args)
 const wood=0x724232,brass=0xd6a34c,cream=0xffe3aa,dark=0x1b283a
 const wall=[0x2c676f,0x7a3545,0x4a5286][g.map],rug=[0x9d3843,0x255671,0x983966][g.map]
 box(dark,5.5,-.27,4,12.4,.45,9.4)
 for(let x=0;x<12;x++)for(let z=0;z<9;z++)
  box(g.map===1?((x+z)%2?0x7694a1:0xe0ceb8):[0xb8784c,0xb17652,0xc1895d][(x+z*2)%3],x,-.05,z,.993,.1,.99)
 box(wall,5.5,1.45,-.61,12.4,3,.22)
 for(const x of [-.61,11.61]){
  box(wall,x,.7,4,.22,1.42,9.3)
  box(brass,x,1.42,4,.25,.08,9.3)
 }
 for(const h of [.12,1,2.94])box(brass,5.5,h,-.47,12,.09,.12)
 for(let x=0;x<12;x++)box(wood,x,.5,-.45,.07,.94,.09)
 for(const x of [2,5.5,9]){
  if(g.map===0&&x!==5.5){
   box(wood,x,1.53,-.31,2.54,2.88,.31)
   for(let shelf=0;shelf<4;shelf++){
    for(let k=0;k<12;k++){
     const height=.35+(shelf*k+3*k)%5*.045
     box([0x254054,0xab4545,0xe4b46c,0x3d7974,0x55364b][(k+shelf*2)%5],x-1.09+k*.197,.35+shelf*.65+height/2,-.09,.175,height,.26)
     box(brass,x-1.09+k*.197,.45+shelf*.65,.05,.15,.024,.025)
    }
    box(wood,x,.3+shelf*.65,-.09,2.45,.08,.39)
   }
   continue
  }
  if(g.map===1){
   box(brass,x,1.91,-.33,2.55,1.87,.13)
   box([0x327478,0x454980,0x3460a1][Math.floor(x/3.1)],x,1.91,-.24,2.33,1.68,.06)
   box(0xffc670,x+.35,2.18,-.16,.74,.74,.05,ball)
   for(let j=0;j<3;j++)box(j===1?0x286461:0x142f47,x+(j-1)*.65,1.42,-.12+j*.02,.87,.87,.02).rotation.z=.78
   continue
  }
  box(wood,x,1.94,-.39,2.47,1.75,.12)
  box(0x163359,x,1.94,-.29,2.26,1.54,.05,cube,true)
  for(let i=0;i<8;i++){
   const h=.3+((i*13)%6)*.13
   box(0x101f38,x-.94+i*.27,1.2+h/2,-.25,.25,h,.02)
   for(let j=0;j<3;j++)if(j*.19+.21<h)box(0xecaa4f,x-.94+i*.27,1.36+j*.19,-.23,.069,.069,.01,cube,true)
  }
  for(const k of [-.78,0,.78])box(dark,x+k,1.94,-.24,.06,1.57,.06)
  box(dark,x,2.11,-.22,2.25,.06,.06)
  for(const k of [-1,1])box(rug,x+1.18*k,1.9,-.1,.31,2.1,.27)
 }
 for(const [w,d,c,y] of [[4.7,3.3,rug,.015],[4.35,3,brass,.032],[4.2,2.86,rug,.05]])box(c,5.5,y,4,w,.02,d)
 for(let i=0;i<3;i++)box(i===1?rug:brass,5.5,.07+i*.013,4,1.55-i*.23,.012,1.55-i*.23).rotation.y=.785
 function desk(x,z){
  for(const a of [-1,1])for(const b of [-1,1])box(wood,x+a*.56,.4,z+b*.27,.11,.8,.11)
  box(wood,x,.83,z,1.45,.16,.85);box(brass,x,.92,z,1.41,.035,.81)
 }
 for(const x of [3,8]){
  if(g.map===1){
   box(cream,x,.62,3.5,.84,1.24,.87)
   box(brass,x,1.28,3.5,1,.12,1)
   box(0x3fbfba,x,1.72,3.5,.64,.73,.64,ball)
   box(cream,x,.25,4.15,.85,.5,.52)
  }else{
   box(rug,x,.29,3.5,.96,.58,1.95)
   box(rug,x+(x===3?-.41:.41),.74,3.5,.25,.86,2)
   for(const z of [3,4])box(g.map===2?cream:0xd77052,x,.61,z,.79,.17,.92)
  }
 }
 desk(1,1);desk(5,6)
 box(0x75adb7,1,1.03,1,.64,.13,.42).rotation.y=.33
 for(let i=0;i<2;i++)box(dark,5+i*.35,.045,.8+i*.34,.19,.04,.34,cylinder).rotation.y=.48
 box(dark,10,.76,1,.95,1.5,.8)
 box(0x39a7ad,10,1,1.42,.72,.53,.05,cube,true)
 for(let k=0;k<3;k++)box(brass,10,.25+k*.13,1.42,.52,.04,.03)
 box(cream,5,.96,6,.72,.04,.47).rotation.y=-.27
 box(0xad3132,5,1,6,.17,.06,.17,cylinder)
 for(const x of [0,11]){
  box(0xb25a38,x,.38,4,.64,.75,.64,cylinder)
  for(let i=0;i<5;i++)box(i%2?0x539f63:0x297757,x+.27*Math.cos(i*1.27),1.03,4+.24*Math.sin(i*1.27),.44,.95,.47,ball).rotation.z=i*.54
 }
 for(const x of [3.7,7.2]){
  box(brass,x,1.03,0,.09,2.06,.09)
  box(0xffbd62,x,2.08,0,.62,.59,.62,cylinder,true)
  const lamp=new T.PointLight(0xff993f,6,5)
  lamp.position.set(x,1.9,.55);scene.add(lamp)
 }
 function person(color,hat){
  const a=new T.Group(),add=(...args)=>part(a,...args)
  for(const j of [-1,1]){
   add(dark,j*.115,.2,0,.18,.4,.24)
   add(color,j*.29,.61,0,.16,.49,.24)
  }
  add(color,0,.61,0,.48,.66,.38)
  add(cream,0,.82,.195,.09,.23,.03)
  add(0xe7a779,0,1.09,0,.53,.55,.49,ball)
  add(0x402933,0,1.24,-.045,.56,.34,.5,ball)
  for(const j of [-1,1])add(dark,j*.1,1.12,.225,.057,.08,.045)
  if(hat){
   add(color,0,1.32,0,.76,.08,.76,cylinder)
   add(color,0,1.44,0,.51,.22,.51,cylinder)
   add(dark,0,1.37,0,.53,.08,.53,cylinder)
  }
  kit.bake(a);scene.add(a);return a
 }
 for(const [i,id] of places.slice(3,5).entries()){
  const a=person(i?0x56468a:0xbe4949,false)
  a.position.set(col(id),0,row(id))
 }
 kit.bake(set);scene.add(set)
 const sun=new T.DirectionalLight(0xffecd6,2.15);sun.position.set(-4,10,5)
 scene.add(sun,new T.HemisphereLight(0xe2efff,0xaca6c1,1.75))
 const models=g.players.map((_,i)=>person(i===g.me?0xffb42c:0x31b9c5,true))
 const pointer=new T.Vector2(),ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0)
 const vec=new T.Vector3(),reduced=calmMode()
 let w,h,last
 function label(el,x,y,z){
  if(!el)return
  vec.set(x,y,z).project(camera)
  el.style.left=(vec.x+1)*50+'%'
  el.style.top=(1-vec.y)*50+'%'
 }
 function paint(s,t){
  const cw=canvas.clientWidth,ch=canvas.clientHeight
  if(!cw||!ch)return
  if(cw!==w||ch!==h){
   w=cw;h=ch
   renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false)
   const unit=Math.min(w/13.4,h/10.3)
   Object.assign(camera,{left:-w/unit/2,right:w/unit/2,top:h/unit/2,bottom:-h/unit/2})
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   places.forEach((id,i)=>label(markers[i],col(id)+(col(id)>7?-.85:.85),i===1 ? .52 : 1.68,row(id)))
  }
  const k=last&&!reduced?1-Math.exp(-(t-last)/66):1;last=t
  s.players.forEach((p,i)=>{
   const a=models[i],same=s.players.filter(q=>q.id===p.id)
   const shift=(same.indexOf(p)-(same.length-1)/2)*.35
   const dx=col(p.id)+shift-a.position.x,dz=row(p.id)-a.position.z
   a.position.x+=dx*k;a.position.z+=dz*k
   const moving=Math.abs(dx)+Math.abs(dz)>.05
   a.position.y=moving&&!reduced?Math.abs(Math.sin(t/87))*.1:0
   a.rotation.y=moving?Math.atan2(dx,dz):0
   label(actors[i],a.position.x,1.85,a.position.z)
  })
  renderer.render(scene,camera)
 }
 function cell(e){
  const rect=canvas.getBoundingClientRect()
  pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
  ray.setFromCamera(pointer,camera);ray.ray.intersectPlane(ground,vec)
  const x=Math.round(vec.x),z=Math.round(vec.z)
  return x>=0&&x<12&&z>=0&&z<9?x+z*12:-1
 }
 return {paint,cell,dispose(){kit.dispose();for(const r of [cube,ball,cylinder,...materials.values()])r.dispose();renderer.dispose()}}
}
