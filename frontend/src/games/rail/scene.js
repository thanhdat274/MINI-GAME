import * as T from 'three'
import {baker,sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {colors,stage,known} from './rules.mjs'

const smooth=t=>t*t*(3-2*t)
export function track(x,lane,branch,dest){
 if(x<0)return (lane?3:-3)*(1-smooth(Math.min(1,Math.max(0,(x+7)/3))))
 const side=branch?3:-3
 return x<5?side*smooth(x/5):side+(dest%2?2:-2)*smooth(Math.min(1,(x-5)/4))
}
export function mount(canvas,id){
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode()})
 const sharp=sizer(renderer,canvas,2)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-13,13,8,-8,.1,100)
 camera.position.set(0,32,24);camera.lookAt(0,0,0)
 const {look,rain,snow,fog}=stage(id),night=look===3,fall=look===2,white=look===4
 scene.background=new T.Color(night?'#192946':fall?'#ffcca4':white?'#d5e6f2':rain||fog?'#9fbccb':'#a2e2fa')
 scene.add(new T.HemisphereLight(night?0xc7dfff:0xffffff,0xffdebd,night?1.15:rain||fog?1.6:1.95))
 const sun=new T.DirectionalLight(fall?0xffb368:0xfff4db,night?.65:2.05)
 sun.position.set(-9,18,7);scene.add(sun)
 renderer.shadowMap.enabled=!lightMode()
 renderer.shadowMap.type=T.PCFShadowMap
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:14,bottom:-14,near:.1,far:50})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.035
 sun.shadow.bias=-.0004
 const kit=baker(),land=new T.Group(),cube=new T.BoxGeometry(),cone=new T.ConeGeometry(1,1,7),mats=new Map()
 function part(group,c,x,y,z,w,h,d,geo=cube){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:true}))
  const mesh=new T.Mesh(geo,mats.get(c))
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh);return mesh
 }
 const put=(...a)=>part(land,...a)
 const grass=night?0x47867a:fall?0xd6a34c:white?0xeaf3fa:0x82c957
 put(0x338fb5,0,-.65,0,26,.5,17)
 let seed=21
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 for(let i=0;i<55;i++)put(0x7cdeec,-2.7+rand()*2,-.39,rand()*16-8,.08,.02,.15+rand()*.7)
 for(const [x,w] of [[-8,9],[6,14]]){
  put(0x985f44,x,-.51,0,w,.8,17)
  put(grass,x,-.14,0,w,.26,17)
 }
 for(let i=0;i<16;i++){
  const x=-12+i*1.55,h=1.4+rand()*3
  if(Math.abs(x+2)<1.6)continue
  put(0x608392,x,h/2,-7.8,2,h,1.6,cone)
  put(0xf4fafa,x,h*.87,-7.8,.56,h*.28,.46,cone)
 }
 for(let i=0;i<185;i++){
  const x=rand()*24-12,z=rand()*15-7.5
  if(Math.abs(x+2.2)<1.6||Math.abs(z)<(x<0?4.4:x<6?4.7:6.4))continue
  const h=.45+rand()*.85
  if(night&&i%3===0){
   put(0x384968,x,h,z,.87,h*2,.78)
   for(let j=0;j<3;j++)put(0xffcd60,x,h*(.6+j*.5),z+.4,.56,.11,.03)
  }else{
   put(0x517945,x+.12,0,z-.1,h*.68,.018,h*.6)
   put(0x86462f,x,.25,z,.14,.5,.14)
   for(let j=0;j<2;j++)put(fall?[0xe76328,0xffb72b][j]:white?[0x2f7868,0xf4fafd][j]:[0x15785c,0x2ca46a][j],x,h*(.6+j*.38),z,h*(.46-j*.11),h,h*(.46-j*.11),cone)
  }
 }
 put(0xa83326,-2.26,.01,0,3,.19,1.36)
 for(const z of [-.65,.65]){
  put(0xf55732,-2.26,.43,z,3,.1,.1)
  for(let i=0;i<7;i++)put(0xeb4628,-3.7+i*.48,.23,z,.08,.42,.08)
 }
 const routes=[]
 function rails(a,b,l,r,d,k,v){
  const line=new T.Group()
  for(let i=0;i<(b-a)*5;i++){
   const x=a+i/5,z=track(x,l,r,d),dz=track(x+.2,l,r,d)-z,angle=-Math.atan2(dz,.2),w=Math.hypot(.2,dz)+.025
   function span(g,c,y,width,off=0,len=w){
    part(g,c,x+.1+off*Math.sin(angle),y,z+dz/2+off*Math.cos(angle),len,.055,width).rotation.y=angle
   }
   span(land,0x635e59,.105,.88)
   if(i%2===0)span(land,0x50322a,.16,.84,0,.13)
   for(const s of [-.25,.25])span(land,0xced4df,.21,.069,s)
   if(k!=null)span(line,0xffcf23,.24,.125)
  }
  if(k!=null){kit.bake(line);scene.add(line);routes.push({line,k,v})}
 }
 for(let i=0;i<2;i++){
  rails(-11,-4,i);rails(0,5,0,i,0,2,i)
  for(let j=0;j<2;j++)rails(5,10,0,i,i*2+j,3+i,j)
  const z=i?3:-3
  put(0x535762,-11.75,.44,z,1.6,1,2.3)
  for(const side of [-1,1])put(0xd9c5a1,-11.15,.66,z+side*.87,1.35,1.35,.42)
  put(0x986054,-11.5,1.46,z,2,.33,2.4)
  put(0xfbc63a,-10.48,1.45,z,.08,.19,.75)
  put(0x202738,-10.93,.45,i?3:-3,.06,1,1.25)
 }
 rails(-4,0,0)
 colors.forEach((c,i)=>{
  const at=[-5,-1,1,5][i]
  put(0xe2bd88,11,.1,at,2,.3,1.85)
  put(0xfff2ce,11,.66,at,1.38,1,1.38)
  for(const sign of [-1,1])put(c,11,1.31,at+sign*.4,1.75,.16,.98).rotation.x=sign*.43
  put(0x2a4050,10.29,.6,at,.07,.85,.83)
  put(0xffba44,11,.75,at+.71,.78,.47,.04)
 })
 // Flower meadows and a small rail-side village
 for(let i=0;i<110;i++){
  const x=rand()*24-12,z=(rand()>.5?1:-1)*(5+rand()*3)
  if(Math.abs(x+2)<1.8||x>5)continue
  put(i%2?0xffda45:0xfff2cc,x,.08,z,.12,.13,.12)
 }
 for(const [x,z] of [[-9,6],[-6.9,6.5],[2,6],[4,6.5],[-6,-5.8]]){
  put(0xf8dfae,x,.46,z,1.32,.9,1.06)
  for(const side of [-1,1]){
   put(fall?0x475779:0xc84530,x,1.08,z+side*.33,1.6,.15,.85).rotation.x=side*.54
   put(night?0xffce68:0x31677e,x+side*.32,.51,z+.54,.33,.36,.04)
  }
  put(0x845745,x+.43,1.34,z-.17,.22,.59,.24)
 }
 kit.bake(land);land.children.forEach(m=>{m.castShadow=m.receiveShadow=true});scene.add(land)
 // Mưa và tuyết rơi trước cảnh, sương là các dải mờ trên nhánh vào.
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 const fall3=rain||snow?new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:snow?0xffffff:0xbfe3ff}),snow?130:150):null
 const flakes=fall3?Array.from({length:fall3.count},()=>[rand()*26-13,rand()*9,rand()*17-8.5]):[],mat4=new T.Matrix4()
 if(fall3)scene.add(fall3)
 const mist=fog?Array.from({length:7},(_,i)=>{
  const m=new T.Mesh(new T.CircleGeometry(1.9+i%3*.5,28),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,depthWrite:false}))
  m.rotation.x=-Math.PI/2;m.scale.x=1.7;m.position.set(-11+i%3*1.9,2+i*.05,-5+i*1.6);scene.add(m);return m
 }):[]
 function weather(){
  const t=calm?0:performance.now()/1000
  if(fall3){
   flakes.forEach(([x,y,z],i)=>{
    const h=9-(t*(snow?1.5:12)+y)%9
    mat4.makeScale(snow?.11:.035,snow?.11:.6,snow?.11:.035).setPosition(x+(snow?Math.sin(t+i)*.4:0),h,z);fall3.setMatrixAt(i,mat4)
   })
   fall3.instanceMatrix.needsUpdate=true
  }
  mist.forEach((m,i)=>{m.position.x=-11+i%3*1.9+Math.sin(t*.3+i)*.8})
 }
 const trains=new Map()
 function train(t,hidden){
  const body=new T.Group(),c=hidden?'#8795a1':colors[t.target]
  const add=(...a)=>part(body,...a)
  add(0x212e3f,0,.34,0,1.62,.2,.68)
  add(c,0,.63,0,1.56,.5,.7)
  add(0xfff6d6,0,.55,0,1.58,.1,.72)
  add(0x20374b,.5,.89,0,.48,.33,.65)
  add(c,.5,1.08,0,.57,.09,.74)
  add(0xffdc64,.8,.72,0,.05,.15,.49)
  for(let i=0;i<3;i++)add(t.kind===0?0x643723:0xa7eaff,-.6+i*.32,.91,0,.23,.11,.56)
  if(t.glass!=null){add(0xe9fbff,-.25,1.12,0,.75,.34,.5);add(0xe2356b,-.25,1.3,0,.8,.05,.12)}
  if(t.express){add(0xffe14d,0,.32,.36,1.64,.1,.04);add(0xffe14d,.9,.5,0,.2,.34,.5)}
  kit.bake(body);body.children.forEach(m=>{m.castShadow=true});scene.add(body);return body
 }
 // Reuse each model throughout long shifts.
 function draw(g){
  sharp(performance.now())
  for(const {line,k,v} of routes)line.visible=g.bits[k]===v
  for(const m of trains.values())m.visible=false
  const counts={}
  for(const t of g.trains){
   const hidden=!known(g,t),key=(hidden?'x':t.target)+'-'+t.kind+(t.glass!=null?'g':t.express?'e':'')
   const slot=key+'-'+(counts[key]=(counts[key]||0)+1)
   if(!trains.has(slot))trains.set(slot,train(t,hidden))
   const m=trains.get(slot),z=x=>track(x,t.lane,t.branch,t.dest)
   m.visible=true;m.position.set(t.x-.5,0,z(t.x-.5))
   m.rotation.y=-Math.atan2(z(t.x)-z(t.x-1),1)
  }
  weather()
  renderer.render(scene,camera)
 }
 const resize=new ResizeObserver(()=>{renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);renderer.render(scene,camera)})
 resize.observe(canvas)
 return {draw,dispose(){resize.disconnect();fall3?.material.dispose();fall3?.dispose();mist.forEach(m=>{m.geometry.dispose();m.material.dispose()});kit.dispose();cube.dispose();cone.dispose();for(const m of mats.values())m.dispose();sun.shadow.dispose();renderer.dispose()}}
}
