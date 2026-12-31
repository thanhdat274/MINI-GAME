import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import {cut,robot,step,strike} from './rules.mjs'
const tau=Math.PI*2
const skins={
  0:['#a4f45e','#118352','#ff415b'],1:['#ffe771','#ff7115','#ffb021'],
  2:['#ff8190','#d41642','#fff3c5'],3:['#d9ff6b','#59951d','#bdf563'],
  4:['#dc9cff','#6523a2','#ffaacf'],gold:['#fffda0','#ff9e00','#fff05c'],
  ice:['#e0fbff','#0ea5e9','#99f6ff'],double:['#ffd6ff','#c026d3','#ff85e4'],
  bomb:['#6d6082','#161125','#ff512c']
}
function oval(c,x,y,r,h,fill){
  c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=fill;c.fill()
}
function label(c,text,x,y,size,fill){
  c.font='900 '+size+'px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#241534'
  c.strokeText(text,x,y);c.fillStyle=fill;c.fillText(text,x,y)
}
function fruit(c,f){
  c.save();c.translate(f.x,f.y);c.rotate(f.angle)
  const [light,dark,inner]=skins[f.kind],r=f.r
  if(f.side){
    c.beginPath();c.rect(-r-3,f.side>0?0:-r-3,2*r+6,r+3);c.clip()
  }
  const grad=c.createRadialGradient(-r*.4,-r*.5,0,0,0,r)
  grad.addColorStop(0,light);grad.addColorStop(.86,dark);grad.addColorStop(1,'#321731')
  if(f.kind==='gold'||f.kind==='ice'||f.kind==='double'){c.shadowColor=f.kind==='ice'?'#38bdf8':f.kind==='double'?'#e879f9':'#ffca28';c.shadowBlur=18}
  oval(c,0,0,r,r,grad);c.shadowBlur=0
  if(f.side){
    oval(c,0,0,r*.9,r*.9,'#fff3c3');oval(c,0,0,r*.81,r*.81,inner)
    for(let i=0;i<10;i++){
      c.rotate(tau/10)
      if(f.kind===1)oval(c,0,r*.4,1,r*.4,'#fff4ad')
      else oval(c,0,r*.56,2,3,'#54203a')
    }
  }else if(f.kind==='bomb'){
    c.strokeStyle='#ffd755';c.lineWidth=5;c.beginPath();c.moveTo(0,-r+3);c.quadraticCurveTo(1,-r-24,16,-r-13);c.stroke()
    oval(c,16,-r-13,6,6,'#ff5823')
    label(c,'×',0,12,42,'#ff605a')
  }else{
    if(f.kind===0){
      c.strokeStyle='#11492b77';c.lineWidth=6
      for(const x of [-42,0,42]){
        c.beginPath();c.moveTo(x*.22,-r+3);c.quadraticCurveTo(x*1.2,0,x*.22,r-3);c.stroke()
      }
    }else if(f.kind==='gold')label(c,'★',0,11,34,'#fff596')
    else if(f.kind==='ice')label(c,'❄',0,11,32,'#e0f7ff')
    else if(f.kind==='double')label(c,'×2',0,10,28,'#fff0ff')
    else{
      c.save();c.translate(0,-r+4);c.rotate(-.5)
      oval(c,10,0,15,7,'#236939');oval(c,10,-2,13,5,'#a7ec49');c.restore()
    }
    c.rotate(.55);oval(c,-r*.53,-r*.24,4,10,'#ffffff99')
  }
  c.restore()
}
// auto: sân do máy chơi, chỉ để xem.
export function mount(canvas,g,notify,sound,auto=false){
  const c=canvas.getContext('2d')
  let w=600,id,last=performance.now(),effects=[],hud=''
  const pointers=new Map() // pointerId -> { prev, trail, sliced, lastX, lastY }
  const resize=()=>{
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height)return
    const scale=pixelRatio(width,height,devicePixelRatio||1,lightMode())
    const next=600*width/height
    for(const f of g.items){f.x*=next/w;f.vx*=next/w}
    w=next;canvas.width=width*scale;canvas.height=height*scale
    c.setTransform(canvas.width/w,0,0,canvas.height/600,0,0)
    paint()
  }
  const observer=new ResizeObserver(resize)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  function emit(f,type,text,angle){
    if(!auto)sound(type==='slice'?'match':'miss')
    if(type==='slice')for(const side of [-1,1]){
      effects.push({...f,angle,side,vx:f.vx*.25-Math.sin(angle)*side*160,vy:-180+Math.cos(angle)*side*120,spin:side*3,life:.65})
    }
    if(type!=='miss')for(let i=0;i<(reduced?3:15);i++){
      effects.push({x:f.x,y:f.y,vx:Math.random()*480-240,vy:Math.random()*440-360,life:.38,r:2+Math.random()*5,color:skins[f.kind][2]})
    }
    effects.push({text,x:Math.min(w-56,Math.max(56,f.x)),y:Math.min(565,f.y),vx:0,vy:-88,life:.65})
  }
  function paint(){
    c.clearRect(0,0,w,600)
    for(const f of g.items)if(!f.dead)fruit(c,f)
    for(const e of effects){
      c.globalAlpha=Math.min(1,e.life*5)
      if(e.text)label(c,e.text,e.x,e.y,23,'#fff38b')
      else if(e.side)fruit(c,e)
      else oval(c,e.x,e.y,e.r,e.r,e.color)
    }
    c.globalAlpha=1;c.lineCap='round'
    for(const st of pointers.values()){
      const tr=st.trail
      for(let i=1;i<tr.length;i++){
        const p=tr[i],q=tr[i-1]
        c.beginPath();c.moveTo(q.x,q.y);c.lineTo(p.x,p.y)
        c.strokeStyle=g.slow>0?'#38bdf8aa':'#62f9ff99';c.lineWidth=15*i/tr.length;c.stroke()
        c.strokeStyle='white';c.lineWidth=6*i/tr.length;c.stroke()
      }
    }
  }
  function frame(now){
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now
    step(g,w,dt,emit)
    if(auto)robot(g,emit)
    for(const e of effects){
      e.life-=dt;e.x+=dt*e.vx;e.y+=dt*e.vy
      if(!e.text)e.vy+=dt*860
      if(e.side)e.angle+=dt*e.spin
    }
    effects=effects.filter(e=>e.life>0)
    for(const [pid,st] of pointers){
      st.trail=st.trail.filter(p=>g.time-p.t<.13)
      if(st.ended&&!st.trail.length)pointers.delete(pid)
    }
    paint()
    const key=[g.score,g.lives,Math.ceil(g.limit-g.time),g.end,Math.ceil(g.slow),Math.ceil(g.double),g.gift].join('/')
    if(hud!==key){hud=key;notify(g)}
    if(!g.end)id=requestAnimationFrame(frame)
  }
  function move(e){
    const st=pointers.get(e.pointerId)
    if(!st||st.ended||g.end)return
    const rect=canvas.getBoundingClientRect()
    // Sân người chơi 2 trên điện thoại dọc được xoay ngược lại.
    const turned=getComputedStyle(canvas).rotate==='180deg'
    const px=(e.clientX-rect.left)/rect.width,py=(e.clientY-rect.top)/rect.height
    const point={x:(turned?1-px:px)*w,y:(turned?1-py:py)*600,t:g.time}
    if(st.prev){
      const n=cut(g,st.prev,point,emit)
      if(n){st.sliced+=n;st.lastX=point.x;st.lastY=point.y}
    }
    st.trail.push(point);st.prev=point
  }
  function endPointer(e){
    const st=pointers.get(e.pointerId)
    if(!st||st.ended)return
    move(e)
    const bonus=strike(g,st.sliced)
    if(bonus){
      effects.push({text:`LIÊN CHÉM ×${st.sliced} +${bonus}`,x:Math.min(w-90,Math.max(90,st.lastX)),y:Math.min(540,Math.max(60,st.lastY-24)),vx:0,vy:-75,life:.9})
      sound('win')
    }
    st.ended=true
  }
  if(!auto)canvas.onpointerdown=e=>{
    if(e.pointerType==='mouse'&&e.button!==0||g.end)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{prev:null,trail:[],sliced:0,ended:false,lastX:w/2,lastY:300})
    move(e)
  }
  canvas.onpointermove=move
  canvas.onpointerup=endPointer
  canvas.onlostpointercapture=endPointer
  resize();observer.observe(canvas);id=requestAnimationFrame(frame)
  return ()=>{
    observer.disconnect();cancelAnimationFrame(id)
    canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onlostpointercapture=null
  }
}
