import * as T from 'three'
import {baker,sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {floors,x,z,dirs,gate,lockers} from './rules.mjs'

const unit=3
export function school(canvas,first){
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode()})
 const sharp=sizer(renderer,canvas,1.5)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(75,1,.04,45)
 scene.background=new T.Color(0x0b1425)
 scene.fog=new T.FogExp2(0x101932,.078)
 const kit=baker(),walls=new T.Group(),materials=new Map()
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,14,10),skirt=new T.CylinderGeometry(.27,.57,1.42,14)
 function piece(parent,c,a,b,d,w,h,l,lit=false,geo=cube){
  const key=c+':'+lit
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:c,emissive:lit?c:0,emissiveIntensity:lit?1.4:0}))
  const obj=new T.Mesh(geo,materials.get(key))
  obj.position.set(a,b,d);obj.scale.set(w,h,l);parent.add(obj)
  return obj
 }
 const signs=[],plane=new T.PlaneGeometry()
 function sign(parent,label,px,py,pz,w,h,ink,bg){
  const c=document.createElement('canvas');c.width=384;c.height=128
  const ctx=c.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(0,0,384,128);ctx.fillStyle=ink
  ctx.font='bold 69px Arial';ctx.textAlign='center';ctx.fillText(label,192,87,352)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshBasicMaterial({map:tex})
  const mesh=new T.Mesh(plane,mat);mesh.position.set(px,py,pz);mesh.scale.set(w,h,1)
  parent.add(mesh);signs.push(mat,tex)
 }
 const grid=floors[first.map]
 const wallColor=[0x28747a,0x70476c,0x315781][first.map]
 grid.forEach((tile,id)=>{
  if(tile==='.') {
   const room=new T.Group()
   room.position.set(x(id)*unit,0,z(id)*unit);walls.add(room)
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)
    piece(room,(a+b+id)%2?0x738088:0x525f72,a,-.065,b,.986,.12,.986)
   piece(room,0x455067,0,3.27,0,3,.15,3)
   if(id%3===0){
    piece(room,0x293648,0,3.12,0,1.74,.15,.46)
    for(const j of [-1,1])piece(room,id%9===0?0x793336:0x76d6d3,0,3.03,j*.12,1.53,.045,.055,true)
   }
   dirs.forEach((dir,i)=>{
    if(grid[id+dir]!== '#')return
    const face=new T.Group();face.rotation.y=-i*Math.PI/2;room.add(face)
    const box=(...args)=>piece(face,...args)
    box(0xb7bbaf,0,1.6,-1.55,3.04,3.3,.1)
    box(wallColor,0,.58,-1.48,3,1.16,.08)
    for(const h of [.09,1.17,3.1])box(0x223949,0,h,-1.4,3,.09,.08)
    if(id===gate&&i===0){
     box(0x135749,0,1.27,-1.34,2,2.55,.16)
     for(const j of [-1,1]){
      box(0x41ffc1,j*.94,1.28,-1.22,.05,2.52,.08,true)
      box(0x041c28,j*.43,1.75,-1.23,.65,.78,.08)
      box(0xb8ffe0,j*.14,1,-1.19,.16,.07,.08,true)
     }
    }else if(lockers.includes(id)){
     for(const j of [-1,0,1]){
      box(0x473663,j*.67,1.22,-1.19,.66,2.42,.53)
      box(0x8c69ac,j*.67,1.23,-.91,.61,2.31,.055)
      for(let k=0;k<4;k++)box(0x241b40,j*.67,2.16-k*.09,-.87,.38,.04,.035)
      box(0xc494ff,j*.67+.19,1.09,-.84,.06,.23,.05,true)
     }
    }else if((id+i)%4===0||x(id)===1||x(id)===15){
     box(0x163348,0,1.96,-1.4,2.42,1.64,.09)
     for(const j of [-1,0,1])for(const k of [-1,1])
      box(0x265081,j*.76,1.97+k*.37,-1.34,.69,.67,.04,true)
     box(0x7f939b,0,1.12,-1.29,2.6,.09,.34)
    }else if((id+i)%3===1){
     box(0x945f35,0,1.93,-1.39,2.46,1.33,.1)
     box(0x123e36,0,1.93,-1.32,2.34,1.2,.06)
     for(let j=0;j<4;j++)box(0xa6b6aa,-.49,2.29-j*.17,-1.278,.5+j*.14,.027,.02)
     for(let j=0;j<3;j++)box(0xc99799,.44+j*.12,1.81,-1.27,.035,.62,.02).rotation.z=.21
     box(0x996438,0,.84,-.93,1.78,.12,.72)
     for(const j of [-1,1])box(0x303742,.74*j,.4,-.93,.08,.8,.54)
     box(0x66423a,.34,.97,-.95,.56,.14,.36)
    }else{
     box(0x4d302c,0,1.27,-1.37,1.54,2.55,.2)
     box(0x875039,0,1.21,-1.24,1.35,2.42,.07)
     box(0x162c3b,0,1.79,-1.19,.97,.55,.04)
     box(0xd6a053,.51,1.05,-1.14,.15,.06,.1)
    }
   })
  }
 })
 kit.bake(walls);scene.add(walls)
 for(const id of [gate,...lockers]){
  const label=new T.Group(),angle=dirs.findIndex(d=>grid[id+d]==='#')
  label.position.set(x(id)*3,0,z(id)*3);label.rotation.y=-angle*Math.PI/2
  sign(label,id===gate?'EXIT  ↑':'TỦ  •  E',0,2.75,-1.29,1.38,.38,id===gate?'#affece':'#ebccff',id===gate?'#08624e':'#442460')
  scene.add(label)
 }
 for(const id of [25,93,195,86,100]){
  const light=new T.PointLight(id===93?0xff5555:0x7bbfff,9,10)
  light.position.set(x(id)*3,2.75,z(id)*3);scene.add(light)
 }
 const torch=new T.SpotLight(0xffe5ae,68,15,.57,.65,1.4)
 torch.position.set(.13,-.17,0);torch.target.position.set(0,-.38,-6)
 cam.add(torch,torch.target);scene.add(cam,new T.HemisphereLight(0xaccaff,0x8479b2,.86))
 const charms=first.seals.map(id=>{
  const group=new T.Group()
  piece(group,0xffb52b,0,0,0,.46,.72,.09,true)
  for(let j=-1;j<=1;j++)piece(group,0x982d22,0,j*.14,.055,.25,.06,.035)
  const lamp=new T.PointLight(0xffaa32,4,4);group.add(lamp)
  group.position.set(x(id)*3,1.33,z(id)*3);scene.add(group)
  return {group,id}
 })
 function actor(ghost,i){
  const a=new T.Group(),body=(...args)=>piece(a,...args)
  if(ghost){
   body(0xbad7da,0,1,0,1,1,1,false,skirt)
   body(0x141428,0,1.94,-.08,.97,1.22,.85,false,ball)
   body(0xe3e9dd,0,1.88,.17,.68,.87,.58,false,ball)
   for(const j of [-1,1]){
    body(0x111426,j*.36,1.63,.24,.19,1.45,.24).rotation.z=j*.07
    body(0xff2736,j*.145,1.94,.445,.098,.058,.035,true)
    body(0x9eb8bc,j*.48,1.33,.2,.14,.17,1).rotation.x=.22
   }
   body(0x20152a,0,1.7,.427,.12,.19,.05,false,ball)
   const glow=new T.PointLight(0xf23848,6,5);a.add(glow);glow.position.y=1.55
  }else{
   body(0x344260,0,.89,0,.61,.85,.38)
   body(0xe5af86,0,1.52,0,.53,.55,.48)
   body(0x281e29,0,1.79,0,.57,.21,.51)
   body(0x51f3da,0,1.19,.21,.59,.065,.04,true)
   for(const j of [-1,1]){
    body(0x14203b,j*.16,.32,0,.23,.64,.24)
    body(0x161526,j*.12,1.55,.25,.055,.08,.02)
   }
   sign(a,String(i+1),0,2.15,0,.47,.36,'#ffffff','#196c6e')
  }
  scene.add(a);return a
 }
 const friends=first.players.map((_,i)=>actor(false,i)),ghosts=first.ghosts.map(()=>actor(true))
 let w,h,last=0,angle=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function paint(g,time){
  sharp(performance.now())
  if(!canvas.clientWidth||!canvas.clientHeight)return
  if(w!==canvas.clientWidth||h!==canvas.clientHeight){
   w=canvas.clientWidth;h=canvas.clientHeight;renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
   renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
  }
  const k=!last||reduced?1:1-Math.exp(-Math.min(120,time-last)/75)
  last=time
  const p=g.players[g.me]
  const place=(obj,id,y)=>{obj.position.x+=(x(id)*unit-obj.position.x)*k;obj.position.y=y;obj.position.z+=(z(id)*unit-obj.position.z)*k}
  place(cam,p.id,p.down ? .7 : 1.55)
  const delta=-p.dir*Math.PI/2-angle
  angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*k
  cam.rotation.set(-.06,angle,0,'YXZ')
  torch.visible=p.light&&!p.down&&!p.hidden
  charms.forEach(({group,id})=>{
   group.visible=g.seals.includes(id);group.rotation.y=angle
   if(!reduced)group.position.y=1.35+.09*Math.sin(time*.003)
  })
  function draw(obj,q,ghost){
   obj.visible=q!==p&&!q.hidden&&q.id!==p.id
   place(obj,q.id,ghost&&!reduced ? .11*Math.sin(time*.003) : 0)
   obj.rotation.y=Math.atan2(cam.position.x-obj.position.x,cam.position.z-obj.position.z)
   obj.scale.y=q.down ? .45 : 1
  }
  friends.forEach((obj,i)=>draw(obj,g.players[i],false))
  ghosts.forEach((obj,i)=>draw(obj,g.ghosts[i],true))
  renderer.render(scene,cam)
 }
 return {paint,dispose(){kit.dispose();for(const obj of [cube,ball,skirt,plane,...materials.values(),...signs])obj.dispose();renderer.dispose()}}
}
