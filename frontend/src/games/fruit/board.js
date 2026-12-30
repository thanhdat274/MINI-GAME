import {cut,step} from './rules.mjs'
const tau=Math.PI*2
const skins={
  0:['#a4f45e','#118352','#ff415b'],1:['#ffe771','#ff7115','#ffb021'],
  2:['#ff8190','#d41642','#fff3c5'],3:['#d9ff6b','#59951d','#bdf563'],
  4:['#dc9cff','#6523a2','#ffaacf'],gold:['#fffda0','#ff9e00','#fff05c'],bomb:['#6d6082','#161125','#ff512c']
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
  if(f.kind==='gold'){c.shadowColor='#ffca28';c.shadowBlur=18}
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
    else{
      c.save();c.translate(0,-r+4);c.rotate(-.5)
      oval(c,10,0,15,7,'#236939');oval(c,10,-2,13,5,'#a7ec49');c.restore()
    }
    c.rotate(.55);oval(c,-r*.53,-r*.24,4,10,'#ffffff99')
  }
  c.restore()
}
export function mount(canvas,g,notify,sound){
  const c=canvas.getContext('2d')
  let w=600,id,last=performance.now(),pointer=null,prev,trail=[],effects=[],hud=''
  const resize=()=>{
    const scale=Math.min(devicePixelRatio||1,2)
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height)return
    const next=600*width/height
    for(const f of g.items){f.x*=next/w;f.vx*=next/w}
    w=next;canvas.width=width*scale;canvas.height=height*scale
    c.setTransform(canvas.width/w,0,0,canvas.height/600,0,0)
    paint()
  }
  const observer=new ResizeObserver(resize)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  function emit(f,type,text,angle){
    sound(type==='slice'?'match':'miss')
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
    for(let i=1;i<trail.length;i++){
      const p=trail[i],q=trail[i-1]
      c.beginPath();c.moveTo(q.x,q.y);c.lineTo(p.x,p.y)
      c.strokeStyle='#62f9ff99';c.lineWidth=15*i/trail.length;c.stroke()
      c.strokeStyle='white';c.lineWidth=6*i/trail.length;c.stroke()
    }
  }
  function frame(now){
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now
    step(g,w,dt,emit)
    for(const e of effects){
      e.life-=dt;e.x+=dt*e.vx;e.y+=dt*e.vy
      if(!e.text)e.vy+=dt*860
      if(e.side)e.angle+=dt*e.spin
    }
    effects=effects.filter(e=>e.life>0)
    trail=trail.filter(p=>g.time-p.t<.13)
    paint()
    const key=[g.score,g.lives,Math.ceil(g.limit-g.time),g.end].join('/')
    if(hud!==key){hud=key;notify(g)}
    if(!g.end)id=requestAnimationFrame(frame)
  }
  function move(e){
    if(pointer!==e.pointerId||g.end)return
    const rect=canvas.getBoundingClientRect()
    const point={x:(e.clientX-rect.left)*w/rect.width,y:(e.clientY-rect.top)*600/rect.height,t:g.time}
    if(prev)cut(g,prev,point,emit)
    trail.push(point);prev=point
  }
  canvas.onpointerdown=e=>{
    if(pointer!==null||e.button!==0)return
    canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;trail=[];prev=null;g.combo=0;move(e)
  }
  canvas.onpointermove=move
  canvas.onpointerup=move
  canvas.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=null}
  resize();observer.observe(canvas);id=requestAnimationFrame(frame)
  return ()=>{
    observer.disconnect();cancelAnimationFrame(id)
    canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onlostpointercapture=null
  }
}
