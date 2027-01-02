import * as T from 'three'
import {baker,sizer} from '../../three-kit.mjs'
import {lightMode} from '../../quality'
import {hide} from './rules.mjs'

export function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:!lightMode()})
 const sharp=sizer(renderer,canvas,1.6)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,5,-5,.1,80)
 const sun=new T.DirectionalLight(0xffefd8,2.1)
 sun.position.set(-5,10,4)
 scene.add(sun,new T.HemisphereLight(0xfffaff,0xd0d9ff,1.85))
 const kit=baker(),cube=new T.BoxGeometry(),ball=new T.DodecahedronGeometry(.5),drum=new T.CylinderGeometry(.5,.45,1,12)
 const materials=new Map()
 function part(parent,color,x,y,z,w,h,d,shape=cube){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}))
  const m=new T.Mesh(shape,materials.get(color))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
 }
 const models=Array.from({length:6},(_,i)=>{
  const a=new T.Group(),add=(...args)=>part(a,...args)
  add(0x384457,.05,.012,.04,.79,.02,.66,drum)
  if(i===0){
   add(0xc65037,0,.2,0,.48,.4,.48,drum)
   add(0xff9857,0,.37,0,.55,.13,.55,drum)
   for(const j of [-1,1,0])add(j===0?0xa1da43:0x20965b,j*.17,j?.55:.73,0,.38,.55,.36,ball)
  }else if(i===1){
   add(0xb36438,0,.33,0,.68,.65,.68)
   for(const j of [-1,1]){
    add(0xffbc67,0,.33+j*.27,0,.72,.1,.72)
    add(0xffbc67,j*.29,.33,0,.09,.7,.71)
   }
   add(0xffcd84,0,.7,0,.1,.048,.78).rotation.y=.78
  }else if(i===2){
   for(const j of [-1,1])for(const k of [-1,1])add(0x813b2e,j*.2,.24,k*.2,.1,.48,.1)
   add(0xf34b48,0,.5,0,.65,.16,.65)
   add(0xff8670,0,.59,0,.52,.03,.52)
  }else if(i===3){
   add(0x2488bc,0,.37,0,.62,.74,.62,drum)
   for(const y of [.1,.53,.72])add(0x93e2ff,0,y,0,.66,.055,.66,drum)
   add(0x264960,.12,.77,0,.13,.04,.13,drum)
  }else if(i===4){
   add(0xb24ccb,0,.3,0,.61,.6,.61)
   add(0xe780e7,0,.56,0,.68,.14,.68)
   add(0xffdc57,0,.33,0,.13,.64,.7)
   add(0xffdc57,0,.64,0,.68,.04,.13)
   for(const j of [-1,1])add(0xffae29,.1*j,.73,0,.23,.18,.2,ball)
  }else{
   add(0x245ad9,0,.4,0,.52,.62,.4)
   for(const j of [-1,1])add(0x192547,.16*j,.12,.06,.22,.2,.38)
   add(0xffbd82,0,.81,0,.61,.53,.51)
   add(0x152145,0,.86,.25,.55,.22,.08)
   for(const j of [-1,1])add(0x6ffaff,j*.13,.86,.3,.09,.12,.03)
   add(0x227aff,0,1.1,0,.72,.21,.63)
   add(0xffd340,0,1.15,.33,.19,.18,.05)
  }
  return kit.bake(a)
 })
 const board=new T.Group(),pieces=new T.Group(),marks=new T.Group()
 scene.add(board,pieces,marks)
 let ready=false,last='',w,h
 function build(map){
  const [bg,base,tile,alt,edge]=[
   [0x236b67,0x85553b,0xa3cf73,0xb3dc83,0xf7d69a],
   [0x2377a1,0x303e56,0xcda077,0xe7bc8a,0x425672],
   [0x272044,0x58385c,0x8677b5,0x9a88c4,0xff9868]
  ][map]
  scene.background=new T.Color(bg)
  part(board,base,5,-.33,4,11.5,.55,9.5)
  for(let x=0;x<11;x++)for(let y=0;y<9;y++)
   part(board,(x+y)%2?tile:alt,x,-.055,y,.975,.11,.975)
  for(const z of [-.62,8.62]){
   part(board,edge,5,.08,z,11.5,.16,.18)
   for(let x=-.5;x<11;x++){
    part(board,edge,x,.2,z,.18,.4,.2)
    if(z<0&&x%2===.5)part(board,map===2?0xff534d:map?0xffd55b:0x289657,x,.5,z,.5,.5,.5,ball)
   }
  }
  kit.bake(board);ready=true
 }
 const ring=new T.RingGeometry(.44,.51,32)
 function mark(p,color){
  const m=part(marks,color,p.x,.044,p.y,1,1,1,ring)
  m.rotation.x=-Math.PI/2
 }
 function paint(g){
  sharp(performance.now())
  if(!ready)build(g.map)
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height)return
  if(width!==w||height!==h){
   w=width;h=height
   renderer.setSize(w,h,false)
   const pad=matchMedia('(pointer:coarse), (hover:none)').matches&&h>330?90:0
   const scale=Math.min(w/12.1,(h-pad)/9.1)
   cam.left=-w/scale/2;cam.right=-cam.left
   cam.top=(h-pad)/scale/2;cam.bottom=cam.top-h/scale
   cam.position.set(5,16,14);cam.lookAt(5,0,4);cam.updateProjectionMatrix()
   last=''
  }
  const key=g.tick+'-'+g.phase
  if(last===key)return
  last=key
  const me=g.players[g.me]
  pieces.clear();marks.clear()
  function put(p,i){
   const a=models[i].clone()
   a.position.set(p.x,0,p.y);pieces.add(a)
  }
  if(me.team||g.tick>=hide){
   for(const o of g.objects)put(o,o.form)
   for(const p of g.players){
    if(p.out||p.x==null)continue
    put(p,p.team?p.form:5)
    if(p.i===g.me||p.team&&me.team)mark(p,p.i===g.me?0xffffff:0x00be91)
    if(p.scan&&g.tick-p.scan.t<12)
     for(const [x,y] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])
      part(marks,p.scan.hits?0x24ffb4:0xff674e,p.scan.x+x,.027,p.scan.y+y,.97,.01,.97)
   }
   if(!me.out){
    part(marks,0xffffff,me.x,1.55,me.y,.25,.25,.25).rotation.z=.785
    if(!me.team)for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])
     mark({x:me.x+x,y:me.y+y},me.cool>g.tick?0x617594:0x4bcdff)
   }
   if(g.hint&&g.tick-g.hint.t<80)
    for(let x=g.hint.x;x<Math.min(11,g.hint.x+3);x++)for(let y=g.hint.y;y<g.hint.y+3;y++)
     part(marks,0xffd92e,x,.016,y,.96,.01,.96)
  }
  renderer.render(scene,cam)
 }
 return {paint,dispose(){
  kit.dispose()
  for(const item of [cube,ball,drum,ring,...materials.values()])item.dispose()
  renderer.dispose()
 }}
}
