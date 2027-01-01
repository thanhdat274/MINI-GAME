import {trace,hill,level} from './rules.mjs'
const colors=['#176ce2','#e63945']
export function mount(canvas){
 const c=canvas.getContext('2d')
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 function poly(pts,color){
  c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=color;c.fill()
 }
 function line(x,y,u,v,width,color){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const rand=i=>Math.abs(Math.sin(i*981.53)*328.24)%1
 let cache,shot
 function draw(g,aim,now){
  const w=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2)),h=Math.round(canvas.clientHeight*Math.min(devicePixelRatio,2))
  if(!w||!h)return
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const a=g.last,elapsed=a?now-a.at:1e6
  if(a&&cache!==g.rev){cache=g.rev;shot=trace({...g,turn:a.turn,wind:a.wind,blocks:a.before},a)}
  const flying=a&&now<g.ready,frame=Math.max(0,Math.floor(elapsed/22))
  const t=reduced?0:now/1000,s=flying?a.turn%2:g.turn%2
  const {look,rain,snow,glass,night,moon}=level(g.id),dark=look===3
  const [top,low,far,near,grass,rock]=[
   ['#4698e5','#ffefbc','#71b6c4','#449993','#84bf42','#955639'],
   ['#654582','#ffb361','#cc7064','#913e55','#ffb02d','#834043'],
   ['#405bb1','#cef7ff','#94bbe1','#4c779d','#f2fbff','#475685'],
   moon?['#0b1030','#39406e','#5b6284','#454b6b','#c9cbd6','#6d7086']:['#101a44','#4a4f8f','#3c4a80','#25386a','#3f7a5b','#3d3250']][look]
  const sky=c.createLinearGradient(0,0,0,h*.83)
  sky.addColorStop(0,top);sky.addColorStop(1,low)
  c.setTransform(1,0,0,1,0,0);rect(0,0,w,h,sky)
  const scale=Math.min(w/100,h/36),floor=h*.83
  c.setTransform(scale,0,0,-scale,w/2-scale*50,floor)
  const maxY=floor/scale
  const Y=y=>y<15?y:15+(maxY-16)*(1-Math.exp((15-y)/(maxY-16)))
  if(dark)for(let i=0;i<46;i++)circle(rand(i)*130-15,(.35+rand(i+7)*.62)*maxY,.1+rand(i+3)*.14,'#ffffffcc')
  circle(69,maxY*.71,5,moon?'#7fc0ff41':'#fff6b641');circle(69,maxY*.71,3.4,moon?'#63a8e8':dark?'#f3f1da':'#fff3b3')
  if(!moon)for(let i=0;i<13;i++){
   const x=(i*29+t*.38)%132-16,y=(.48+rand(i)*.4)*maxY
   for(let j=0;j<5;j++)circle(x+j*1.56,y+Math.sin(j*.8),1.18+rand(j)*.6,dark?'#ffffff1c':'#ffffff3d')
  }
  for(let i=-4;i<15;i++){
   const x=i*10,y=7+rand(i)*maxY*.37
   poly([[x-16,-2],[x,y],[x+17,-2]],far)
   poly([[x,y],[x+17,-2],[x+5,-2]],'#27447a30')
   poly([[x-3.2,y-(y+2)*.2],[x,y],[x+3.4,y-(y+2)*.2],[x+1,y*.9],[x-.4,y*.8]],'#fff9efad')
  }
  for(let i=-3;i<13;i++)circle(i*12,-10,13+rand(i)*5,near)
  if(!moon)for(let i=-16;i<110;i++){
   const x=i*1.2,y=rand(i)*4
   for(let j=0;j<3;j++)poly([[x-1.4+j*.23,y+j-.7],[x,y+j+1.9],[x+1.4-j*.23,y+j-.7]],j===2&&look===2?grass:'#16465583')
  }
  rect(-100,-90,300,90,rock)
  for(let i=-18;i<120;i++)rect(i*1.25,-3-rand(i)*6,1.26,3+rand(i)*6,'#27173527')
  rect(-100,-1.3,300,1.3,grass)
  const m=g.height/.8
  poly([[50-m,0],[50,g.height],[50+m,0]],rock)
  for(const k of [-1,1])line(50,g.height-.26,50+k*m,-.26,.68,grass)
  for(let i=0;i<54;i++){
   const x=rand(i)*100
   if(x>23&&x<76)circle(x,hill(g,x)+.06,rand(i)*.24+.07,i%2?grass:'#fff2a2')
  }
  const blocks=flying?a.before:g.blocks
  const crash=shot?(frame-shot.frames.length)*.022:0
  function brick(x,y,shade){
   if(glass){
    rect(x-1.28,y-1.17,2.56,2.34,'#4c86b5');rect(x-1.16,y-1.05,2.32,2.1,shade==='#b6a39a'?'#9fdcf3':'#c6f0ff')
    poly([[x-1,y-.9],[x-.5,y-.9],[x+.7,y+.9],[x+.2,y+.9]],'#ffffff99');return
   }
   rect(x-1.28,y-1.17,2.56,2.34,'#463e51')
   rect(x-1.19,y-1.04,2.37,2.14,shade)
   rect(x-1.16,y+.76,2.31,.31,'#fff9dc')
   rect(x+.84,y-1,.33,1.82,'#805b5266')
   rect(x-.85,y-.37,.33,.24,'#7e675d66')
  }
  for(let k=0;k<=1;k++){
   const cx=k?90:10,shade=colors[k]
   for(const b of blocks.filter(o=>o.s===k)){
    const destroyed=flying&&a.shattered.some(o=>o.x===b.x&&o.y===b.y)
    if(destroyed&&crash>=0)continue
    const below=flying?a.shattered.filter(o=>o.x===b.x&&o.y<b.y).length:0
    const y=b.y-Math.min(below*2.4,Math.max(0,crash)**2*47)
    brick(b.x,y,b.col%2?'#b6a39a':'#efce9b')
    if(!blocks.some(o=>o.x===b.x&&o.y>b.y)){
     const roof=y+1.2
     rect(b.x-1.45,roof,2.9,.48,'#44384b')
     if(b.col%2===0){
      poly([[b.x-1.6,roof+.44],[b.x,roof+3],[b.x+1.6,roof+.44]],shade)
      poly([[b.x,roof+.44],[b.x,roof+3],[b.x+1.6,roof+.44]],'#18224958')
      circle(b.x,y,.44,dark?'#ffd56b':'#413549');rect(b.x-.44,y-.69,.88,.68,dark?'#ffd56b':'#413549')
     }
     if(b.col===2){
      line(cx,roof+2.65,cx,roof+6,.17,'#593b39')
      const dir=(flying?a.wind:g.wind)<0?-1:1
      poly([[cx,roof+6],[cx+dir*3.4,roof+5+Math.sin(t*6)*.4],[cx,roof+4]],shade)
     }
    }
   }
   const x=k?82:18,dir=k?-1:1
   rect(x-2.7,.64,5.4,.77,'#57392d')
   for(const j of [-1,1]){
    line(x+j*1.62,1,x,2.9,.49,'#995026')
    circle(x+j*1.65,.8,.83,'#332435');circle(x+j*1.65,.8,.51,'#c4853a');circle(x+j*1.65,.8,.19,shade)
   }
   const r=k===s&&flying?Math.min(1,elapsed/180):0
   line(x+dir,2,x-dir*(2.2-2.2*r),3.7+r*.7,.52,'#512834')
   circle(x,2.83,.48,'#fabc32')
   if(k!==s||!flying)circle(x-dir*2.2,4.04,.65,'#31384e')
  }
  if(rain||snow)for(let i=0;i<90;i++){
   const x=rand(i)*140-20,y=maxY-((t*(snow?5:46)+rand(i+9)*maxY)%maxY)
   if(snow)circle(x+Math.sin(t+i),y,.16+rand(i+2)*.14,'#ffffffd0')
   else line(x,y,x-g.wind*.07,y+1.5,.09,'#d6ecff99')
  }
  if(!flying&&g.phase==='play'){
   const {frames}=trace(g,aim,true)
   frames.forEach(([p],i)=>{if(i%2===0){circle(p[0],Y(p[1]),.29,'#284867');circle(p[0],Y(p[1]),.2,'white')}})
  }
  if(flying){
   const tint=['#313449','#ffc22e','#ac4af4','#69eaff'][a.type]
   for(let f=Math.max(0,frame-10);f<=frame;f++){
    for(const [x,y] of shot.frames[f]||[]){
     circle(x,Y(y),f===frame?.81:.12+(f-frame+10)*.032,f===frame?tint:'#fff4cdbb')
     if(f===frame)circle(x-.17,Y(y)+.23,.19,'white')
    }
   }
   for(const hit of shot.hits){
    const age=(frame-hit.at)*.022
    if(age<0||age>.7)continue
    c.globalAlpha=1-age/.7
    for(let i=0;i<26;i++)circle(hit.x+(rand(i)-.5)*age*21,hit.y+age*(rand(i+3)*18-4)-age*age*15,.18+rand(i)*.46,i%3?'#fff2ad':tint)
    c.globalAlpha=1
   }
   if(!reduced&&crash>=0)a.shattered.forEach((b,i)=>{
    const y=b.y+crash*rand(i)*7-crash*crash*42
    if(y<0)return
    c.save();c.translate(b.x+crash*(rand(i+4)-.5)*16,y);c.rotate(crash*(i%2?-6:6));brick(0,0,'#dfb27f');c.restore()
   })
  }
 }
 return draw
}
