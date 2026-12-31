import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import {edible,floesOf,maps,species} from './rules.mjs'
const tau=Math.PI*2
function ellipse(c,x,y,w,h,color){
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill()
}
// Nét vẽ và dải màu của cá dùng lại qua các khung hình.
const shapes=new Map(),scales=new Map()
function path(c,d,color){
 if(!shapes.has(d))shapes.set(d,new Path2D(d))
 c.fillStyle=color;c.fill(shapes.get(d))
}
function skin(c,hue){
 if(!scales.has(hue)){
  const grad=c.createLinearGradient(0,-17,0,17)
  grad.addColorStop(0,'#fff5c9');grad.addColorStop(.28,hue);grad.addColorStop(.76,hue);grad.addColorStop(1,'#fff7d3')
  scales.set(hue,grad)
 }
 return scales.get(hue)
}
function line(c,x,y,a,b,color,width){
 c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
const palette=['#ff89a4','#b6ed66','#ffdf55','#8fdcff','#ae91fa']
function fish(c,f,t,me,player,g){
 const boss=f.kind==='boss',shark=boss||f.kind==='shark',jelly=f.kind==='jelly',self=f===me
 const size=f.r,swim=Math.sin(t*7+(f.id||0))
 const hue=player?species[f.skin][3]:boss?'#2b3350':shark?'#809bb8':palette[f.id%5]
 c.save()
 c.translate(f.x,f.y)
 if(player&&(f.safe>0||f.skill>0||self)){
  const radius=f.skill&&f.skin===2?165:size+6
  c.beginPath();c.arc(0,0,radius,0,tau);c.strokeStyle=f.safe||f.skill?'#93fffb':'#fff39a';c.lineWidth=self?2:1;c.stroke()
  if(f.safe||f.skill){c.fillStyle='#9dffff24';c.fill()}
 }
 if(!player&&!edible(g,me,f)){
  c.fillStyle='#ff6973';c.beginPath();c.moveTo(-4,-size-6);c.lineTo(4,-size-6);c.lineTo(0,-size);c.fill()
 }
 if(jelly){
  c.scale(size/20,size/20)
  for(let i=-2;i<=2;i++){
   c.beginPath();c.moveTo(i*6,2);c.quadraticCurveTo(i*6+swim*10,12,i*6-swim*5,22)
   c.strokeStyle='#f5adff';c.lineWidth=2;c.stroke()
  }
  ellipse(c,0,-4,18+swim*2,13,'#ee75edd9')
  ellipse(c,-4,-9,8,3,'#ffd7ff')
  c.restore();return
 }
 if(f.vx>3)f.face=1
 if(f.vx< -3)f.face=-1
 c.scale((f.face||1)*size/25,size/25)
 c.rotate(Math.atan2(f.vy,Math.abs(f.vx)+20)*.45)
 c.save();c.translate(-15,0);c.rotate(swim*.28)
 path(c,'M0 0 Q-10 -12 -21 -16 L-18 0 -21 16 Q-8 12 0 0',hue)
 c.restore()
 path(c,shark?'M-12 -8 L-14 -27 Q1 -22 8 -8':'M-12 -10 Q-6 -25 10 -12',hue)
 if(player&&f.skin===1)path(c,'M-13 5L-20 29 7 12 0-30-13-11','#43abc9')
 ellipse(c,0,0,shark?30:24,shark?12:16,skin(c,hue))
 if(!shark){
  c.save();c.clip()
  for(const x of [-14,0])line(c,x,-16,x-4,16,player?'#fff9d8':'#ffffff77',player?6:4)
  c.restore()
 }
 if(player&&f.skin===2){
  line(c,6,-13,17,-24,'#fff',1.6);ellipse(c,17,-24,4,4,'#d6ff56')
 }
 ellipse(c,12,-4,6,6,'white');ellipse(c,14,-4,3.7,4,'#122349');ellipse(c,15,-6,1,1,'white')
 if(shark){
  line(c,5,-10,18,-7,'#18253f',2)
  path(c,'M10 4L28 2 25 7 22 4 19 8 16 5 14 7Z','#fff')
 }else line(c,15,6,20,4,'#572840',1.7)
 ellipse(c,-5,6,8,4+swim,'#25326755')
 c.restore()
 if(player){
  c.fillStyle=self?'#fff399':'#fff';c.font='bold 12px system-ui';c.textAlign='center'
  c.strokeStyle='#102749';c.lineWidth=3
  const name=self?'Bạn':f.name.slice(0,14)
  c.strokeText(name,f.x,f.y-size-11);c.fillText(name,f.x,f.y-size-11)
 }
}
function reef(c,x,y,s,hue,t){
 c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round'
 for(let i=-2;i<=2;i++){
  const a=i*10+Math.sin(t+i)*2,b=-30-(i+2)%3*12
  line(c,0,0,a,b,hue,5);line(c,a*.7,b*.7,a+8,b*.7-6,hue,4)
  ellipse(c,a,b,2.6,3,'#ffdbc8')
 }
 c.restore()
}
export function draw(canvas,g,seat,t,stick){
 const c=canvas.getContext('2d'),p=g.players[seat]
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const ratio=pixelRatio(w,h,devicePixelRatio||1,lightMode())
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 }
 c.setTransform(ratio,0,0,ratio,0,0)
 const scale=Math.max(w/g.w,h/g.h,Math.min(w/650,h/450))
 const x=Math.max(0,Math.min(g.w-w/scale,p.x-w/scale/2)),y=Math.max(0,Math.min(g.h-h/scale,p.y-h/scale/2))
 const [, ,sky,mid,deep]=maps[g.map]
 const gradient=c.createLinearGradient(0,0,0,h)
 gradient.addColorStop(0,sky);gradient.addColorStop(.5,mid);gradient.addColorStop(1,deep)
 c.fillStyle=gradient;c.fillRect(0,0,w,h)
 for(let i=0;i<7;i++){
  const a=i*175-x*.14+Math.sin(t*.4+i)*22
  c.fillStyle='#c6fffe13';c.beginPath();c.moveTo(a,0);c.lineTo(a+62,0);c.lineTo(a-130,h);c.lineTo(a-240,h);c.fill()
 }
 for(let i=0;i<32;i++){
  const a=(i*121-x*.3+2000)%w,b=h-(i*79+t*(12+i%9))%h
  c.strokeStyle='#cbffff66';c.lineWidth=1;c.beginPath();c.arc(a,b,1+i%5,0,tau);c.stroke()
 }
 for(let i=0;i<16;i++){
  const a=i*98-x*.35
  ellipse(c,a,h+24,85,45+i%4*14,deep)
  reef(c,a,h-10-i%4*11,.6+i%3*.3,g.map===2?'#50dece99':'#ff8a8899',t)
 }
 c.save();c.scale(scale,scale);c.translate(-x,-y)
 c.strokeStyle='#b4ffff55';c.lineWidth=3;c.strokeRect(0,0,g.w,g.h)
 if(g.map===4)for(const [a,b,r] of floesOf(g)){
  ellipse(c,a,b+6,r+4,r,'#0d335c55')
  c.beginPath()
  for(let i=0;i<9;i++)c.lineTo(a+Math.cos(i*tau/9+a)*r*(i%2?.92:1.06),b+Math.sin(i*tau/9+a)*r*(i%2?.92:1.06))
  c.closePath();c.fillStyle='#eefaff';c.fill();c.strokeStyle='#8fcdea';c.lineWidth=4;c.stroke()
  line(c,a-r*.5,b-r*.1,a,b-r*.45,'#b7e2f5',4);line(c,a,b-r*.45,a+r*.3,b+r*.3,'#b7e2f5',4)
 }
 for(const f of g.sea)if(!(f.wait>0)&&f.x>x-65&&f.y>y-65&&f.x<x+w/scale+65&&f.y<y+h/scale+65)fish(c,f,t,p,false,g)
 for(const f of g.players)if(f!==p&&!f.left)fish(c,f,t,p,true,g)
 if(p.skill>0&&p.skin===0){
  for(let i=0;i<9;i++){
   const age=(t*2+i/9)%1
   ellipse(c,p.x-age*p.vx*.38,p.y-age*p.vy*.38+Math.sin(i*8)*13,4*(1-age),4*(1-age),'#b3fffd99')
  }
 }
 fish(c,p,t,p,true,g)
 if(p.gain&&g.time-p.at<.75){
  const rise=30*(g.time-p.at)
  c.font='900 18px system-ui';c.textAlign='center';c.lineWidth=3
  c.strokeStyle='#193056';c.fillStyle='#ffe368'
  const ly=p.y<80?p.y+p.r+24:p.y-p.r-27-rise
  c.strokeText('+'+p.gain,p.x,ly);c.fillText('+'+p.gain,p.x,ly)
 }
 c.restore()
 const boss=g.sea.find(f=>f.kind==='boss'&&!(f.wait>0))
 if(boss){
  const a=(boss.x-x)*scale,b=(boss.y-y)*scale
  if(a<0||b<0||a>w||b>h){
   c.fillStyle='#ff5964';c.strokeStyle='#fff';c.lineWidth=2
   c.beginPath();c.arc(Math.max(16,Math.min(w-16,a)),Math.max(16,Math.min(h-16,b)),10,0,tau);c.fill();c.stroke()
  }
 }
 if(stick){
  ellipse(c,stick.x,stick.y,36,36,'#ffffff44')
  ellipse(c,stick.x+stick.dx*28,stick.y+stick.dy*28,14,14,'#fff9')
 }
}
