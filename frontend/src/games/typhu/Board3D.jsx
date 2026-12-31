import {calmMode} from '../../feedback.mjs'
import React,{useEffect,useRef} from 'react'
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import {cellRect,cellAt,bandOf,stand} from './grid.mjs'
import {SIDES,FACE,surroundings,park,town,figure,buildings,station,looks} from './scenery.mjs'

const SIZE=12,TOP=.0,FOV=30
const calm=()=>calmMode()
const solid=()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,flatShading:true})
function texture(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'))
  const t=new THREE.CanvasTexture(canvas)
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8
  return t
}
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}
function makeDie(extra){
  const faces=SIDES.map(v=>new THREE.MeshStandardMaterial({roughness:.3,map:texture(128,128,c=>{
    c.fillStyle=extra?'#ff875f':'#fff';c.fillRect(0,0,128,128);c.fillStyle=v===1&&!extra?'#d8402f':'#171932'
    if(extra){c.font='900 84px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(v>3?'»':v,64,v>3?58:70)}
    else for(const p of PIPS[v]){c.beginPath();c.arc(30+p%3*34,30+Math.floor(p/3)*34,v===1?19:13,0,7);c.fill()}
  })}))
  const die=new THREE.Mesh(new RoundedBoxGeometry(.62,.62,.62,4,.1),faces)
  die.castShadow=true
  return die
}
const badge=(n,color)=>texture(96,96,c=>{
  c.beginPath();c.arc(48,48,41,0,7);c.fillStyle=color;c.fill();c.lineWidth=7;c.strokeStyle='#141934';c.stroke()
  c.fillStyle='#141934';c.font='900 '+(n>9?46:56)+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(n,48,52)
})

// Vẽ mặt bàn lên một tấm ảnh. Chữ xoay theo góc nhìn để luôn đọc được.
function paint(c,px,p){
  const {map,side,cells,view,bands,icons,colors}=p,size=side+2,look=looks[p.theme]||looks.viet
  c.setTransform(px/size,0,0,px/size,0,0)
  c.fillStyle=look.line;c.fillRect(0,0,size,size)
  c.textAlign='center';c.textBaseline='middle'
  const write=(text,y,big,wide,weight=700)=>{
    c.font=weight+' 20px Arial'
    const k=Math.min(big/20,wide/Math.max(1,c.measureText(text).width))
    c.save();c.translate(0,y);c.scale(k,k);c.fillText(text,0,0);c.restore()
  }
  map.forEach((a,i)=>{
    const r=cellRect(i,side),edge=Math.floor(i/side),corner=i%side===0,own=cells[i],gap=.025
    c.fillStyle=look.cell;c.fillRect(r.x+gap,r.y+gap,r.w-gap*2,r.h-gap*2)
    if(own.owner!==undefined){c.globalAlpha=own.loan?.25:.62;c.fillStyle=own.loan?'#5b6070':colors[own.owner];c.fillRect(r.x+gap,r.y+gap,r.w-gap*2,r.h-gap*2);c.globalAlpha=1}
    const band=a.type==='Đất',d=.34,ox=[0,-1,0,1][edge],oy=[1,0,-1,0][edge]
    if(band){
      c.fillStyle=bands[a.group]
      if(oy)c.fillRect(r.x+gap,oy>0?r.y+gap:r.y+r.h-d,r.w-gap*2,d-gap)
      else c.fillRect(ox>0?r.x+gap:r.x+r.w-d,r.y+gap,d-gap,r.h-gap*2)
    }
    const shift=band||a.type==='Ga'?.17:0,turn=view==='top'?0:corner?-Math.PI/4:ox?-Math.PI/2:0
    c.save()
    c.translate(r.x+r.w/2+ox*shift,r.y+r.h/2+oy*shift);c.rotate(turn)
    c.fillStyle='#17243a'
    const flat=view==='top'&&ox,w=corner?1.25:flat?1.08:.9
    if(corner){write(icons[a.type],-.14,.62,1);write(a.name,.38,.2,w,800)}
    else{
      const words=a.name.split(' '),cut=Math.ceil(words.length/2),lines=words.length>1&&a.name.length>7?[words.slice(0,cut).join(' '),words.slice(cut).join(' ')]:[a.name]
      const y=flat?-.3:-.42
      lines.forEach((l,k)=>write(l,y+k*.19,.19,w))
      if(!band)write(icons[a.type],flat?.12:.1,flat?.3:.38,.6)
      c.save();if(own.owner!==undefined&&!flat)c.translate(.03,0);write(String(own.price),flat?.36:.44,own.owner!==undefined&&!flat?.2:.23,own.owner!==undefined&&!flat?.6:w,800);c.restore()
      // Số của chủ đất, trùng số trên quân cờ và bảng người chơi.
      if(own.owner!==undefined){
        const bx=flat?-.5:-.36,by=flat?.36:.44
        c.beginPath();c.arc(bx,by,.115,0,7);c.fillStyle=colors[own.owner];c.fill();c.lineWidth=.03;c.strokeStyle='#141934';c.stroke()
        c.fillStyle='#141934';c.save();c.translate(bx,by+.008);c.scale(.0085,.0085);c.font='900 20px Arial';c.fillText(own.owner+1,0,0);c.restore()
        c.fillStyle='#17243a'
      }
    }
    c.restore()
    if(own.buildable){c.beginPath();c.arc(r.x+r.w-.14,r.y+.14,.08,0,7);c.fillStyle='#1ec961';c.fill();c.lineWidth=.03;c.strokeStyle='#fff';c.stroke()}
  })
}

function free(root){
  root.traverse(o=>{
    o.geometry?.dispose()
    for(const m of [o.material].flat())if(m){m.map?.dispose();m.dispose()}
  })
}

function build(host,props,onFail){
  const light=lightMode()
  let renderer
  try{renderer=new THREE.WebGLRenderer({antialias:!light})}catch{onFail();return}
  const canvas=renderer.domElement,{side}=props.current,size=side+2,s=SIZE/size,half=SIZE/2-1.5*s
  host.append(canvas)
  renderer.shadowMap.enabled=!light
  renderer.shadowMap.type=THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new THREE.Scene(),{theme}=props.current,look=looks[theme]||looks.viet
  scene.background=new THREE.Color(look.sky)
  scene.fog=new THREE.Fog(look.sky,42,78)
  scene.add(new THREE.HemisphereLight('#fffdf2','#8d9c8a',1.55))
  const sun=new THREE.DirectionalLight('#fff0cf',2.3)
  sun.position.set(9,20,-5);sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.04;sun.shadow.bias=-.0004
  Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,far:50})
  scene.add(sun)

  const material=solid()
  const streets=surroundings(theme).mesh(material)
  streets.position.y=-.36
  scene.add(streets)
  const slab=new THREE.Mesh(new RoundedBoxGeometry(SIZE+.3,.42,SIZE+.3,3,.12),new THREE.MeshStandardMaterial({color:look.slab,roughness:.6}))
  slab.position.y=-.235;slab.castShadow=slab.receiveShadow=true
  scene.add(slab)
  const px=innerWidth<900||light?2048:3072
  const face=texture(px,px,()=>{}),ctx=face.image.getContext('2d')
  face.anisotropy=renderer.capabilities.getMaxAnisotropy()
  const top=new THREE.Mesh(new THREE.PlaneGeometry(SIZE,SIZE),new THREE.MeshStandardMaterial({map:face,roughness:.7}))
  top.rotation.x=-Math.PI/2;top.position.y=TOP;top.receiveShadow=true
  scene.add(top)

  const {map,bands,colors}=props.current
  const near=(x,z)=>{
    const k=(SIZE/2-.7*s)/Math.max(Math.abs(x),Math.abs(z)),i=cellAt((x*k+SIZE/2)/s,(z*k+SIZE/2)/s,side)
    for(let d=0;d<4;d++)for(const j of [i+d,i-d]){const a=map[(j+map.length)%map.length];if(a.type==='Đất')return bands[a.group]}
    return '#d9b08c'
  }
  const middle={tilt:new THREE.Group(),top:new THREE.Group()}
  middle.tilt.add(park(half,theme).mesh(material));middle.top.add(town(half,near).mesh(material))
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(4.6,.72),new THREE.MeshBasicMaterial({transparent:true,map:texture(1024,160,c=>{
    c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='900 124px Arial';c.fillText('CỜ TỶ PHÚ',512,88,980)})}))
  const front=new THREE.Group()
  front.rotation.y=Math.PI/4
  sign.rotation.x=-Math.PI/2;sign.position.set(0,.345,-.75);front.add(sign)
  // Hai chồng thẻ nằm hai bên xúc xắc.
  ;[['Cơ hội','❓','#ff9d3c',-1],['Khí vận','🎁','#6fd3ae',1]].forEach(([name,icon,color,d])=>{
    const deck=new THREE.Group(),white=new THREE.MeshStandardMaterial({color:'#fffaf0',roughness:.7})
    for(let k=0;k<4;k++){const card=new THREE.Mesh(new RoundedBoxGeometry(1.5,.06,1,2,.03),k?white.clone():white);card.position.set((k%2)*.03,.05+k*.065,(k%3)*.02);card.castShadow=card.receiveShadow=true;deck.add(card)}
    const face=new THREE.Mesh(new THREE.PlaneGeometry(1.36,.86),new THREE.MeshStandardMaterial({roughness:.6,map:texture(384,244,c=>{
      c.fillStyle=color;c.fillRect(0,0,384,244);c.fillStyle='#22182e';c.textAlign='center';c.textBaseline='middle';c.font='104px Arial';c.fillText(icon,192,94);c.font='900 52px Arial';c.fillText(name,192,196)})}))
    face.rotation.x=-Math.PI/2;face.position.set(.03,.28,0);deck.add(face)
    deck.position.set(d*2.35,0,1.75);deck.rotation.y=-d*.14;front.add(deck)
  })
  middle.tilt.add(front)
  scene.add(middle.tilt,middle.top)

  // Mọi thứ đứng trên ô dùng tọa độ của bàn, gốc ở góc trên trái.
  const ring=new THREE.Group()
  ring.scale.setScalar(s);ring.position.set(-SIZE/2,TOP,-SIZE/2)
  scene.add(ring)
  map.forEach((a,i)=>{
    if(a.type!=='Ga')return
    const b=bandOf(i,side),t=station(b.along,theme).mesh(material)
    t.position.set(b.x,0,b.y);ring.add(t)
  })
  const mark=new THREE.Group(),yellow=new THREE.MeshBasicMaterial({color:'#ffd21f'})
  for(let k=0;k<4;k++)mark.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),yellow))
  ring.add(mark)
  const pawns=props.current.colors.slice(0,props.current.at.length).map((color,j)=>{
    const g=new THREE.Group(),tag=new THREE.Sprite(new THREE.SpriteMaterial({map:badge(j+1,color),depthTest:false}))
    tag.scale.setScalar(.3);tag.position.y=.92;tag.renderOrder=3
    g.add(figure(j,color).mesh(material),tag)
    ring.add(g)
    return {g,at:null,from:new THREE.Vector3(),to:new THREE.Vector3(),t:1,ms:1,arc:0,size:1}
  })
  const halo=new THREE.Mesh(new THREE.RingGeometry(.34,.44,32),new THREE.MeshBasicMaterial({color:'#fff',side:THREE.DoubleSide}))
  halo.rotation.x=-Math.PI/2;ring.add(halo)
  const dice=[makeDie(),makeDie(),makeDie(true)]
  scene.add(...dice)
  const houses=new Map(),grow=1.5*Math.sqrt(size/SIZE)

  const camera=new THREE.PerspectiveCamera(FOV,1,1,140)
  const now={yaw:0,pitch:.8,dist:30,x:0,z:0},goal={...now}
  let yaw=0,pan={x:0,z:0},fresh=true,frame=0,last=0,dead=false,roll=null,drawn='',boxes=''
  const wake=()=>{if(!frame&&!dead){last=0;frame=requestAnimationFrame(tick)}}
  function place(v){
    const flat=Math.cos(v.pitch)*v.dist
    camera.up.set(-Math.sin(v.yaw),v.pitch>1.4?0:1,-Math.cos(v.yaw)).normalize()
    if(v.pitch<=1.4)camera.up.set(0,1,0)
    camera.position.set(v.x+Math.sin(v.yaw)*flat,Math.sin(v.pitch)*v.dist,v.z+Math.cos(v.yaw)*flat)
    camera.lookAt(v.x,0,v.z)
    camera.updateMatrixWorld()
  }
  // Tìm khoảng cách gần nhất mà vẫn thấy trọn bàn.
  const probe=new THREE.Vector3(),edge=SIZE/2+.2
  function fit(v){
    v.x=v.z=0
    for(let turn=0;turn<4;turn++){
      let lo=8,hi=90,up=0,down=0
      for(let k=0;k<16;k++){
        v.dist=(lo+hi)/2;place(v)
        let most=0;up=-9;down=9
        for(const x of [-edge,edge])for(const z of [-edge,edge]){
          probe.set(x,.1,z).project(camera)
          most=Math.max(most,Math.abs(probe.x)/.97,Math.abs(probe.y)/.96);up=Math.max(up,probe.y);down=Math.min(down,probe.y)
        }
        if(most>1)lo=v.dist;else hi=v.dist
      }
      v.dist=hi
      const move=(up+down)/2*hi*Math.tan(FOV*Math.PI/360)/Math.sin(v.pitch)
      v.x-=Math.sin(v.yaw)*move;v.z-=Math.cos(v.yaw)*move
    }
  }
  function aim(){
    const {view,zoom,focus}=props.current
    goal.yaw=view==='top'?0:Math.PI/4+yaw;goal.pitch=view==='top'?Math.PI/2-.001:.86
    fit(goal)
    if(zoom){
      const r=cellRect(focus,side)
      goal.x=(r.x+r.w/2)*s-SIZE/2+pan.x;goal.z=(r.y+r.h/2)*s-SIZE/2+pan.z
      const wide=Math.min(5.2*s,goal.dist)
      goal.dist=Math.min(goal.dist,Math.max(6,wide/Math.tan(FOV*Math.PI/360)/Math.min(1,camera.aspect)*(view==='top'?.72:.8)))
    }
    if(fresh){Object.assign(now,goal);fresh=false}
    wake()
  }
  const spin=new THREE.Quaternion(),axis=new THREE.Vector3()
  function rest(k,count){
    const d=(k-(count-1)/2)*(props.current.view==='top'?.68:.95)
    return props.current.view==='top'?[d*(count>2?.8:1),.36,0]:[(d+1.95)*Math.SQRT1_2,.31,(1.95-d)*Math.SQRT1_2]
  }
  function tick(time){
    const dt=last?Math.min((time-last)/1000,.05):.016,still=calm()
    last=time
    let busy=false,moved=false
    const ease=still?1:1-Math.exp(-dt*7)
    for(const k in goal){
      const d=goal[k]-now[k]
      if(Math.abs(d)<.0015||still)now[k]=goal[k]
      else{now[k]+=d*ease;busy=true}
    }
    place(now)
    for(const p of pawns)if(p.t<1){
      p.t=still?1:Math.min(1,p.t+dt*1000/p.ms)
      p.g.position.lerpVectors(p.from,p.to,p.t);p.g.position.y+=Math.sin(p.t*Math.PI)*p.arc
      busy=busy||p.t<1;moved=true
    }
    const on=pawns[props.current.on]
    if(on){halo.position.set(on.g.position.x,.03,on.g.position.z);halo.scale.setScalar(on.size)}
    if(roll){
      roll.start??=time
      const p=still?1:Math.min(1,(time-roll.start)/roll.ms),left=(1-p)**2,values=roll.values
      dice.forEach((d,k)=>{
        if(k>=values.length)return
        const [x,y,z]=rest(k,values.length)
        axis.set(.7,.3+k*.3,.6-k*.5).normalize()
        d.quaternion.copy(FACE[values[k]]).premultiply(spin.setFromAxisAngle(axis,left*Math.PI*(5+k)))
        d.position.set(x+left*(2+k),y+Math.abs(Math.cos(p*Math.PI*2.5))*left*2.6,z-left*(1.5-k))
      })
      moved=true
      if(p===1)roll=null;else busy=true
    }
    if(moved)renderer.shadowMap.needsUpdate=true
    renderer.render(scene,camera)
    frame=busy?requestAnimationFrame(tick):0
  }

  const api={
    sync(){
      const p=props.current,{cells,at,on,picked,view,dice:values}=p
      const sign=view+JSON.stringify(cells)
      if(sign!==drawn){drawn=sign;paint(ctx,px,p);face.needsUpdate=true}
      const levels=cells.map(c=>c.owner+'-'+c.level).join()
      if(levels!==boxes){
        boxes=levels
        cells.forEach((c,i)=>{
          const old=houses.get(i),level=c.level||0,key=c.owner===undefined||map[i].type!=='Đất'?'':c.owner+'-'+level
          if((old?.key||'')===key)return
          if(old){ring.remove(old.mesh);old.mesh.geometry.dispose();houses.delete(i)}
          if(!key)return
          const b=bandOf(i,side),mesh=buildings(level,b.along,colors[c.owner]).mesh(material)
          mesh.position.set(b.x,0,b.y);ring.add(mesh);houses.set(i,{mesh,key})
        })
      }
      const r=cellRect(picked,side),w=.07
      ;[[r.x+r.w/2,r.y,r.w+w,w],[r.x+r.w/2,r.y+r.h,r.w+w,w],[r.x,r.y+r.h/2,w,r.h+w],[r.x+r.w,r.y+r.h/2,w,r.h+w]].forEach(([x,z,a,b],k)=>{mark.children[k].position.set(x,.02,z);mark.children[k].scale.set(a,.05,b)})
      pawns.forEach((q,j)=>{
        const i=at[j]
        q.g.visible=i>=0
        if(i<0)return
        const mates=at.flatMap((c,k)=>c===i?[k]:[]),spot=stand(i,side,mates.indexOf(j),mates.length)
        q.size=spot.scale*grow;q.g.scale.setScalar(q.size)
        if(q.to.x===spot.x&&q.to.z===spot.y&&q.at!==null)return
        q.to.set(spot.x,0,spot.y)
        if(q.at===null){q.g.position.copy(q.to);q.at=i;return}
        const hop=q.at!==i
        q.from.copy(q.g.position);q.from.y=0;q.at=i;q.t=0
        q.ms=hop?Math.max(60,p.step||60):180;q.arc=hop?.4:0
      })
      halo.visible=at[on]>=0
      middle.tilt.visible=view!=='top';middle.top.visible=view==='top'
      dice.forEach((d,k)=>{d.visible=k<(values.length||2)})
      if(!roll)(values.length?values:[1,6]).forEach((v,k,all)=>{dice[k].position.set(...rest(k,all.length));dice[k].quaternion.copy(FACE[v])})
      renderer.shadowMap.needsUpdate=true
      wake()
    },
    aim(reset){if(reset){yaw=0;pan={x:0,z:0}}aim()},
    roll(ms){roll={values:props.current.dice,ms};wake()},
    destroy(){
      dead=true;cancelAnimationFrame(frame);watch.disconnect()
      removeEventListener('pointermove',onMove);removeEventListener('pointerup',onUp);removeEventListener('pointercancel',onCancel)
      free(scene);sun.shadow.map?.dispose();renderer.dispose();canvas.remove()
    }
  }
  const ray=new THREE.Raycaster(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),-TOP),hit=new THREE.Vector3(),mouse=new THREE.Vector2()
  function cell(e){
    const b=canvas.getBoundingClientRect()
    ray.setFromCamera(mouse.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera)
    return ray.ray.intersectPlane(ground,hit)?cellAt((hit.x+SIZE/2)/s,(hit.z+SIZE/2)/s,side):-1
  }
  let drag=null
  const onDown=e=>{if(e.button===0)drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}}
  const onMove=e=>{
    if(!drag){if(e.target===canvas)canvas.style.cursor=cell(e)>=0?'pointer':'grab';return}
    if(e.pointerId!==drag.id)return
    if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<7)return
    drag.moved=true
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,p=props.current
    drag.x=e.clientX;drag.y=e.clientY
    if(p.zoom){
      const k=2*now.dist*Math.tan(FOV*Math.PI/360)/canvas.clientHeight,c=Math.cos(goal.yaw),n=Math.sin(goal.yaw),v=dy/Math.sin(goal.pitch)
      const limit=v=>Math.max(-SIZE,Math.min(SIZE,v))
      pan={x:limit(pan.x-(dx*c+v*n)*k),z:limit(pan.z-(v*c-dx*n)*k)}
    }else if(p.view!=='top')yaw=Math.max(-.7,Math.min(.7,yaw-dx*.006))
    aim()
  }
  const onUp=e=>{
    if(!drag||e.pointerId!==drag.id)return
    const {moved}=drag
    drag=null
    if(moved||e.target!==canvas)return
    const i=cell(e)
    if(i>=0)props.current.inspect(i)
  }
  const onCancel=()=>{drag=null}
  canvas.addEventListener('pointerdown',onDown)
  addEventListener('pointermove',onMove);addEventListener('pointerup',onUp);addEventListener('pointercancel',onCancel)
  canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;wake()})
  const watch=new ResizeObserver(()=>{
    const w=host.clientWidth,h=host.clientHeight
    if(!w||!h)return
    camera.aspect=w/h;camera.updateProjectionMatrix()
    renderer.setPixelRatio(pixelRatio(w,h,devicePixelRatio,light));renderer.setSize(w,h)
    fresh=true;aim()
  })
  watch.observe(host)
  return api
}

// Bàn cờ nổi khối. view: 'tilt' nhìn chéo, 'top' nhìn thẳng từ trên xuống.
export default function Board3D(p){
  const host=useRef(null),world=useRef(null),props=useRef(p),seen=useRef(p.rolls)
  props.current=p
  const {theme,side,cells,at,on,picked,view,zoom,focus,dice,rolls,rollMs,onFail}=p
  useEffect(()=>{
    world.current=build(host.current,props,onFail)
    return ()=>{world.current?.destroy();world.current=null}
  },[side,theme])
  useEffect(()=>world.current?.sync(),[side,theme,cells,at.join(),on,picked,view,dice.join()])
  useEffect(()=>world.current?.aim(true),[side,theme,view,zoom,zoom&&focus])
  useEffect(()=>{
    if(seen.current===rolls)return
    seen.current=rolls
    if(dice.length)world.current?.roll(Math.max(220,rollMs))
  },[rolls])
  return <div className={'tc-canvas'+(zoom?' zoom':'')} ref={host} role="img" aria-label={'Bàn cờ tỷ phú '+cells.length+' ô, '+(view==='top'?'nhìn từ trên xuống':'nhìn chéo')}/>
}
