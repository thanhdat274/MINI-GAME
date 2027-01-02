import * as T from 'three'
import {W,H,colors} from './rules.mjs'
import {lightMode} from '../../quality'

const themes=[
 ['#fff0c9','#b87849','#f9b443'],['#dbf3b4','#2b8555','#76c549'],
 ['#dfecff','#486382','#a4bada'],['#d9d8e6','#454663','#ffae27']
]
export function mount(canvas,g,state,input){
 const [tile,wall,top]=themes[g.map]
 const sheet=document.createElement('canvas')
 sheet.width=1024;sheet.height=768
 const ctx=sheet.getContext('2d')
 function paint(grid){
  grid.forEach((v,i)=>{
   const x=i%W*32,y=Math.floor(i/W)*32
   ctx.fillStyle=v<0?tile:colors[v]
   ctx.fillRect(x,y,32,32)
   ctx.fillStyle='#182a4920'
   ctx.fillRect(x,y,32,1);ctx.fillRect(x,y,1,32)
   if(v>=0){
    ctx.fillStyle='#ffffff28'
    ctx.beginPath();ctx.arc(x+7+i%16,y+7+i*7%18,2+i%5,0,7);ctx.fill()
   }
  })
 }
 const gl=canvas.getContext('webgl2',{antialias:!lightMode(),alpha:false})
 if(!gl){
  // Compatibility view for browsers without hardware acceleration.
  canvas.width=1024;canvas.height=768
  const c=canvas.getContext('2d')
  const timer=setInterval(()=>{
   const s=state.current
   if(!s?.grid)return
   paint(s.grid);c.drawImage(sheet,0,0)
   c.fillStyle=wall
   for(const [x,z,w,h] of g.boxes)c.fillRect(x*32,z*32,w*32,h*32)
   s.players.forEach((p,i)=>{
    c.fillStyle=colors[p.side];c.strokeStyle=i===s.me?'white':'#20253a';c.lineWidth=6
    c.beginPath();c.arc(p.x*32,p.z*32,23,0,7);c.fill();c.stroke()
    c.beginPath();c.moveTo(p.x*32,p.z*32);c.lineTo(p.x*32+36*Math.cos(p.a),p.z*32+36*Math.sin(p.a));c.stroke()
   })
  },80)
  return ()=>clearInterval(timer)
 }
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:!lightMode()})
 // Chế độ tiết kiệm vẽ ít hơn một nửa số điểm ảnh.
 renderer.setSize(...lightMode()?[768,576]:[1152,864],false)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-17.6,17.6,12.9,-12.9,.1,100)
 camera.position.set(16,42,28);camera.lookAt(16,0,12)
 scene.background=new T.Color('#172446')
 scene.add(new T.HemisphereLight(0xfffaff,0xb5ccff,2))
 const sun=new T.DirectionalLight(0xfff4dc,2)
 sun.position.set(-10,24,8);scene.add(sun)
 const texture=new T.CanvasTexture(sheet)
 texture.colorSpace=T.SRGBColorSpace
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,16,12)
 const materials=new Map()
 function part(parent,c,x,y,z,w,h,d,geo=cube){
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c}))
  const m=new T.Mesh(geo,materials.get(c))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
 }
 const floor=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map:texture}))
 floor.rotation.x=-Math.PI/2;floor.position.set(16,0,12);scene.add(floor)
 part(scene,'#62759d',16,-.38,12,32.5,.7,24.5)
 for(const [x,z,w,h] of g.boxes){
  const a=x+w/2,b=z+h/2
  part(scene,wall,a,.55,b,w,1.1,h)
  part(scene,top,a,1.13,b,w+.06,.17,h+.06)
  if(g.map===1){
   part(scene,'#885333',a,1.5,b,.4,1,.4)
   part(scene,'#38ad66',a,2,b,2,1.8,2,ball)
   part(scene,'#92de4a',a-.4,2.4,b,1.3,1,1.3,ball)
  }else if(g.map===0){
   part(scene,'#e9fcff',a,1.25,b,1,.1,.8)
   part(scene,'#ff6059',a+.25,1.34,b,.14,.1,1).rotation.y=.45
  }else{
   for(let k=-2;k<=2;k++)part(scene,wall,a+k*.18,1.25,b,.09,.09,.74).rotation.y=g.map===3?.4:0
  }
 }
 const ring=new T.TorusGeometry(1,.08,8,36)
 const actors=g.players.map((p,i)=>{
  const root=new T.Group(),body=new T.Group(),c=colors[p.side]
  scene.add(root);root.add(body)
  root.position.set(p.x,0,p.z)
  const rim=part(root,i===g.me?'white':'#25294a',0,.04,0,.93,.93,.93,ring)
  rim.rotation.x=Math.PI/2
  part(body,'#202746',0,.45,0,1,.9,1,ball)
  part(body,c,0,1,0,1.43,1.35,1.43,ball)
  part(body,'#121931',.45,1.26,0,.66,.52,1.2,ball)
  for(const z of [-.23,.23])part(body,'white',.68,1.41,z,.14,.2,.11,ball)
  const hat=new T.Group();body.add(hat)
  for(const z of [-.36,.36])part(hat,'#ffdf42',0,1.61,z,.42,.62,.4,ball)
  const gun=part(body,'#27344f',.94,.68,0,1.1,.38,.42)
  const tip=part(body,c,1.45,.68,0,.25,.52,.52)
  const fx=part(scene,c,0,0,0,1,1,1,ring)
  fx.rotation.x=Math.PI/2
  const trace=part(scene,c,0,0,0,1,.17,.17)
  return {root,body,hat,gun,tip,fx,trace}
 })
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let frame,last=-1
 function draw(){
  frame=requestAnimationFrame(draw)
  const s=state.current
  if(!s?.players)return
  if(last!==s.t){paint(s.grid);texture.needsUpdate=true;last=s.t}
  actors.forEach(({root,body,hat,gun,tip,fx,trace},i)=>{
   const p=s.players[i]
   if(!p)return
   const h=p.hit
   root.position.x+=(p.x-root.position.x)*(reduce?1:.36)
   root.position.z+=(p.z-root.position.z)*(reduce?1:.36)
   body.rotation.y=-(i===s.me?input.current.a:p.a)
   hat.visible=!!p.skin
   gun.scale.x=p.weapon===1?.65:1.1
   tip.scale.z=p.weapon===2?2.45:p.weapon===1?.85:.52
   body.position.y=p.slow?-.24:0
   fx.visible=!!h&&s.t-h.t<3&&!reduce
   trace.visible=fx.visible&&p.weapon===0
   if(fx.visible){
    const r=h.r*(.6+.21*(s.t-h.t))
    fx.position.set(h.u,.14,h.v);fx.scale.set(r,r,1)
    fx.material=materials.get(p.skin===2?'#ffdf42':colors[p.side])
    trace.position.set((p.x+h.u)/2,.52,(p.z+h.v)/2)
    trace.scale.x=Math.hypot(h.u-p.x,h.v-p.z)
    trace.rotation.y=-Math.atan2(h.v-p.z,h.u-p.x)
   }
  })
  renderer.render(scene,camera)
 }
 draw()
 return ()=>{
  cancelAnimationFrame(frame)
  for(const m of materials.values())m.dispose()
  for(const obj of [cube,ball,ring,floor.geometry,floor.material,texture,renderer])obj.dispose()
 }
}
