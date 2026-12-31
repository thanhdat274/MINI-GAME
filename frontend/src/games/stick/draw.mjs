import {tint,zone} from './rules.mjs'
const palette=[
 ['#322452','#f47572','#ffca72','#ff7654'],
 ['#100e32','#453697','#da5ada','#6decff'],
 ['#354991','#92d9f6','#e8ffff','#92ffec'],
 ['#3f2e21','#d28c4b','#ffe09e','#ffb74d'],
 ['#2c0e0e','#8a2417','#ff7b29','#ff5252']
]
export function draw(canvas,g,now){
 const c=canvas.getContext('2d'),t=g.tick
 const [sky,haze,sun,trim]=palette[g.map]
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function line(color,width,...coords){
  c.beginPath();c.strokeStyle=color;c.lineWidth=width
  for(let j=0;j<coords.length;j+=2)c.lineTo(coords[j],coords[j+1])
  c.stroke()
 }
 function text(s,x,y,n=18,col='white'){
  c.font='900 '+n+'px system-ui';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#17132e';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)
 }
 c.lineCap='round';c.lineJoin='round'
 const bg=c.createLinearGradient(0,0,0,540)
 bg.addColorStop(0,sky);bg.addColorStop(.8,haze)
 rect(0,0,960,540,bg)
 for(let j=0;j<52;j++)dot(j*199%960,j*67%210,1+j%2,'#ffffff80')
 dot(480,204,115,sun+'45');dot(480,204,92,sun)
 for(let j=0;j<6;j++)rect(375,203+j*12,210,2+j,haze)
 if(g.map===1){
  for(let j=0;j<24;j++){
   const y=180+j*97%160
   rect(j*41,y,42,380,'#291e59')
   for(let k=0;k<5;k++)rect(j*41+6,y+10+k*16,23,4,k%2?trim+'75':'#f8aaff65')
  }
 }else for(let k=0;k<2;k++)for(let j=-1;j<10;j++){
  const x=j*139+k*54,y=200+j*37%120+86*k
  c.fillStyle=k?'#25245480':'#51346766';c.beginPath();c.moveTo(x-230,520);c.lineTo(x,y);c.lineTo(x+230,520);c.fill()
  if(g.map===2){c.fillStyle='#e7ffffcc';c.beginPath();c.moveTo(x-40,y+54);c.lineTo(x,y);c.lineTo(x+40,y+54);c.lineTo(x+5,y+34);c.fill()}
 }
 rect(0,459,960,81,sky)
 for(let j=0;j<70;j++)rect(j*151%930,462+((j*33+t*.25)%78),12+j%30,2,trim+'66')
 function platform(x,y,w,hp,h){
  rect(x,y,w,h,'#15162d');rect(x,y+6,w,7,'#403964');rect(x,y,w,5,trim)
  for(let i=9;i<w-5;i+=24)rect(x+i,y+16,10,3,trim+'85')
  if(hp<3)line(trim,3,x+w*.42,y,x+w*.46,y+10,x+w*.44,y+19)
  if(hp<2)line(trim,3,x+w*.68,y,x+w*.62,y+16)
 }
 platform(35,456,890,3,84)
 for(const b of g.platforms)if(b.hp)platform(b.x,b.y,b.w,b.hp,23)
 for(const x of g.traps)for(let i=-1;i<=1;i++)line('#ff4355',5,x+i*14-6,453,x+i*14,432,x+i*14+6,453)
 function weapon(w){
  if(w===1){line('#e2fcff',6,0,0,34,-18);line('#ffcb36',5,0,-8,8,6)}
  if(w===2){line('#182137',10,0,-1,25,-1);line('#ffbc3d',3,4,-4,26,-4);line('#242449',6,6,0,4,8)}
  if(w===3){line('#ffe286',4,0,-20,10,-12,13,0,10,12,0,20);line('white',1,0,-20,0,20);line('white',3,-5,0,21,0)}
  if(w===4){dot(0,0,11,'#1b182d');line('#ffe582',3,0,-10,4,-16);dot(5,-16,4,'#fe5d40')}
 }
 for(const o of g.drops)if(t>=o.ready){
  c.save();c.translate(o.x,o.y-10+Math.sin(t*.14)*4);dot(0,0,23,'#ffffff5c');c.scale(.86,.86);if(o.w!==4)c.translate(-10,3);weapon(o.w);c.restore()
 }
 const z=zone(g)
 if(z){rect(0,0,z,540,'#ea245186');rect(960-z,0,z,540,'#ea245186');for(const x of [z,960-z])rect(x,0,3,540,'#ffbf43')}
 for(const p of g.fighters){
  if(!p.lives||p.respawn>t)continue
  const color=tint(g,p),body=p.hit>t?'white':'#13152b',step=p.vy?8:Math.sin(t*.45)*Math.min(11,Math.abs(p.vx)*2)
  c.save();c.translate(p.x,p.y);c.scale(p.face,1)
  if(p.shield>t){dot(0,0,32,'#73edff66');c.strokeStyle='#b8fcff';c.lineWidth=2;c.stroke()}
  c.rotate(capTilt(p.vx,p.hit>t))
  const swing=p.swing>t
  line(body,6,-1,5,-6,12,-8-step,22, -3-step,22)
  line(body,6,-1,5,7,12,8+step,22,13+step,22)
  line(body,7,0,-9,-1,5)
  line(body,5,0,-5,-10,0,-15,6)
  line(body,6,0,-6,10,swing?-6:0,swing?29:16,swing?-8:3)
  dot(0,-17,11,body)
  line(color,4,-9,-19,9,-19)
  line(color,3,-9,-19,-16,-23,-23,-20+step*.3)
  dot(6,-15,2,'white')
  if(p.hero===1)line(color,4,-15,1,-16,9,-9,12)
  if(p.hero===2){line('white',3,-4,0,4,0);line('white',3,0,-4,0,4)}
  if(p.hero===3)line(color,4,-9,-25,-11,-31,0,-26,10,-31,8,-25)
  c.translate(swing?29:16,swing?-8:3);weapon(p.weapon);c.restore()
  rect(p.x-23,p.y-39,46,6,'#141631');rect(p.x-22,p.y-38,44*p.hp/100,4,color)
  text((p.i===g.me?'▼ ':'')+(p.i+1),p.x,p.y-44,17,color)
 }
 for(const s of g.shots){
  if(s.w===4){dot(s.x,s.y,9,'#15162d');dot(s.x,s.y-8,3,'#ffdc3c')}
  else line(s.w===2?'#ffe468':'white',4,s.x,s.y,s.x-s.vx,s.y-s.vy)
 }
 for(const f of g.fx){
  const h=(f.end-t)/12
  dot(f.x,f.y,f.r*(1-h), 'rgba(255,193,59,'+h*.66+')')
  for(let a=0;a<6.28;a+=.53)dot(f.x+Math.cos(a)*f.r*(1-h),f.y+Math.sin(a)*f.r*(1-h),4*h,'#ffec9d')
 }
 if(now<g.begin)text(Math.ceil((g.begin-now)/1000),480,242,88,'#ffdd55')
}
const capTilt=(v,hit)=>Math.max(-.6,Math.min(.6,Math.abs(v)*.028))-(hit ? .6 : 0)
