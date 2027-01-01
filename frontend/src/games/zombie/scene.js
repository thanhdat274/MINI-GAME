import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import {W,H,maps,loots,train,trainLength,railWidth} from './rules.mjs'
export const suits=['#45efe2','#ffb34f','#da99ff','#8ebaff']
function dot(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function box(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(x,y,w,h)
}
function label(c,x,y,text,color){
 c.font='bold 13px system-ui';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#131731';c.strokeText(text,x,y)
 c.fillStyle=color;c.fillText(text,x,y)
}
const floors=[['#393e58','#191b34'],['#33473f','#14211f'],['#4b3f3c','#211a1e'],['#2f4a58','#101f2c'],['#5a7d86','#2b434d'],['#54505c','#26232d']]
function rock(c,map,x,y,r){
 dot(c,x+3,y+6,r+2,'#0b0e2088')
 if(map===1){
  box(c,x-r*.72,y-r*.3,r*1.44,r*1.2,'#6f7f86')
  dot(c,x,y-r*.3,r*.72,'#8b9ba1');box(c,x-3,y-r*.7,6,r,'#56646b');box(c,x-r*.36,y-r*.4,r*.72,5,'#56646b')
  box(c,x-r,y+r*.75,r*2,5,'#4d7a4a')
 }else if(map===2){
  dot(c,x,y,r,'#5d636e');dot(c,x,y,r-6,'#8a929e');dot(c,x,y,r*.45,'#434954')
  for(let i=0;i<8;i++)dot(c,x+Math.cos(i*.785)*(r-3),y+Math.sin(i*.785)*(r-3),2.4,'#d0b46a')
 }else if(map===3){
  dot(c,x,y,r,'#dfeaf0');dot(c,x,y,r-5,'#1d6d6a');dot(c,x,y,r-11,'#3fd9b6');dot(c,x-r*.2,y-r*.2,r*.2,'#c9fff0')
 }else if(map===4){ // Giường bệnh.
  c.fillStyle='#e8f2f4';c.beginPath();c.roundRect(x-r,y-r*.62,r*2,r*1.24,7);c.fill()
  box(c,x-r+5,y-r*.45,r*.5,r*.9,'#ffffff');box(c,x-r*.3,y-r*.5,r*1.15,r,'#4fb6c0');box(c,x+r*.18,y-r*.28,5,r*.56,'#fff');box(c,x+r*.18-r*.2,y-2.5,r*.4+5,5,'#fff')
 }else if(map===5){ // Cột nhà ga.
  dot(c,x,y,r,'#7d6a55');dot(c,x,y,r-5,'#a78d70');box(c,x-r*.45,y-r*.45,r*.9,r*.9,'#5f4f3f');dot(c,x,y,r*.28,'#ffe08a')
 }else{
  // Xe hỏng nhìn từ trên xuống, bo tròn để khớp vùng va chạm.
  c.fillStyle='#b8434e';c.beginPath();c.roundRect(x-r,y-r*.62,r*2,r*1.24,r*.4);c.fill()
  box(c,x-r*.45,y-r*.48,r*.3,r*.96,'#1d2a44');box(c,x+r*.3,y-r*.48,r*.24,r*.96,'#1d2a44')
  dot(c,x+r*.9,y-r*.4,4,'#ffe9a8');dot(c,x+r*.9,y+r*.4,4,'#ffe9a8')
 }
}
// Nền không đổi trong cả ván nên chỉ vẽ một lần cho mỗi cỡ màn hình.
let floor,floorKey=''
function ground(map,k){
 const key=map+'/'+k
 if(key===floorKey)return floor
 floorKey=key;floor??=document.createElement('canvas')
 floor.width=Math.ceil(W*k);floor.height=Math.ceil(H*k)
 const c=floor.getContext('2d');c.scale(k,k)
 const grad=c.createRadialGradient(450,290,45,450,290,540)
 grad.addColorStop(0,floors[map][0]);grad.addColorStop(1,floors[map][1])
 c.fillStyle=grad;c.fillRect(0,0,W,H)
 for(let x=0;x<W;x+=60)box(c,x,0,1,H,'#10132840')
 for(let y=0;y<H;y+=60)box(c,0,y,W,1,'#10132840')
 for(let i=0;i<140;i++)box(c,i*119%900,i*i*73%580,2+i%6,2,'#9295b22a')
 for(let j=0;j<2;j++){
  for(let i=0;i<45;i++)box(c,i*20,j?H-7:0,11,7,'#fac35c85')
  for(let i=0;i<29;i++)box(c,j?W-7:0,i*20,7,11,'#fac35c85')
 }
 if(map===0)for(const y of [105,475])for(let x=10;x<900;x+=64)box(c,x,y,35,4,'#ffe9ad25')
 c.strokeStyle='#86ccff24';c.lineWidth=5;c.beginPath();c.arc(450,290,82,0,Math.PI*2);c.stroke()
 box(c,410,278,80,24,'#91aff220');box(c,438,250,24,80,'#91aff220')
 return floor
}
function terrain(c,g,k){
 const map=g.map,flat=ground(map,k)
 c.drawImage(flat,0,0,flat.width/k,flat.height/k)
 for(const [x,y,r] of maps[map].pools){
  dot(c,x,y,r,'#4fae3a66');dot(c,x,y,r-7,'#8df04a77')
  for(let i=0;i<5;i++)dot(c,x+Math.cos(i*2.4)*r*.55,y+Math.sin(i*2.4)*r*.55,3+Math.sin(g.time*3+i)*2,'#e2ffb4aa')
 }
 for(const [x,y,r] of maps[map].heal||[]){
  dot(c,x,y,r,'#ffffff33');dot(c,x,y,r-6,'#5dff9b'+(Math.sin(g.time*3)>0?'44':'33'))
  box(c,x-7,y-22,14,44,'#eafff2');box(c,x-22,y-7,44,14,'#eafff2')
 }
 if(maps[map].rail!==undefined){
  const y=maps[map].rail,at=train(g)
  box(c,0,y-railWidth,W,railWidth*2,at?.warn&&g.time%.4<.2?'#ff4b4b66':'#1b181f88')
  for(let x=6;x<W;x+=26)box(c,x,y-27,11,54,'#6b523c')
  for(const s of [-19,16])box(c,0,y+s,W,4,'#c5ccd4')
  if(at?.warn)label(c,W/2,y-railWidth-8,'⚠ Tàu sắp chạy qua!','#ffe25d')
 }
 for(const [x,y,r] of maps[map].rocks)rock(c,map,x,y,r)
 maps[map].barrels.forEach(([x,y],i)=>{
  if(g.barrels[i]){dot(c,x,y,13,'#0006');return}
  dot(c,x+2,y+4,15,'#0b0e2088');dot(c,x,y,14,'#c7372f');dot(c,x,y,10,'#ee5a3f');label(c,x,y+5,'🔥','#fff')
 })
 for(const o of g.loot){
  const [,icon,color]=loots[o.kind]
  if(o.t<3&&o.t%.4<.2)continue
  dot(c,o.x,o.y,17,color+'44');dot(c,o.x,o.y,12,color);label(c,o.x,o.y+5,icon,'#fff')
 }
}
function enemy(c,e,t){
 const r=e.r,skin=e.flash>0?'#fff':e.slow>0?'#73e3ff':['#98d85f','#ffc162','#a9aaee','#ee6e96','#6fe0a0','#ff8452'][e.type]
 c.save();c.translate(e.x,e.y)
 dot(c,0,5,r+2,'#11142688')
 c.rotate(e.angle||0)
 const walk=Math.sin(t*10+e.id)*r*.22
 for(const side of [-1,1]){
  dot(c,r*.6+walk*side,side*r*.82,r*.36,'#151832')
  dot(c,r*.6+walk*side,side*r*.82,r*.26,skin)
 }
 dot(c,0,0,r,'#101627');dot(c,0,0,r-2,skin)
 box(c,-r*.75,-r*.45,r*.46,r*.9,'#433a5b')
 for(const side of [-1,1]){
  dot(c,r*.38,side*r*.36,r*.21,'#1a172b')
  dot(c,r*.43,side*r*.36,r*.1,'#fff39c')
 }
 if(e.type===4)dot(c,r*.8,0,r*.34,'#c9ff5a')
 if(e.type===5){dot(c,-r*.2,0,r*.5,'#ffe25d');dot(c,-r*.2,0,r*(.25+.1*Math.sin(t*12)),'#ff3b2f')}
 if(e.type===3){
  if(e.kind===3)dot(c,-r*.1,0,r*.62,'#8ea3b8')
  if(e.kind===4)dot(c,-r*.1,0,r*.62,'#8f6bff')
  for(let j=-1;j<=1;j++){dot(c,-r*.94,j*17,8,'#fabb43');dot(c,-r*.94,j*17,4,'#fff58c')}
 }
 c.restore()
 if(e.type===3&&e.kind===3&&e.shot<1.5){
  c.beginPath();c.arc(e.x,e.y,r+9,0,Math.PI*2);c.lineWidth=6;c.strokeStyle='#bfe3ff';c.stroke()
 }
 if(e.burn>0)dot(c,e.x,e.y-r,5,'#ff852c')
 if(e.hp<e.max||e.type===3){
  box(c,e.x-r,e.y-r-9,r*2,4,'#191630');box(c,e.x-r,e.y-r-9,r*2*e.hp/e.max,4,'#ff577e')
 }
}
export function draw(canvas,g,seat,stick,light=lightMode()){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const d=pixelRatio(w,h,devicePixelRatio||1,light)
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
 }
 const c=canvas.getContext('2d'),p=g.players[seat]
 const scale=Math.max(w/W,h/H)
 const ox=Math.max(0,Math.min(W-w/scale,p.x-w/scale/2)),oy=Math.max(0,Math.min(H-h/scale,p.y-h/scale/2))
 c.setTransform(d*scale,0,0,d*scale,-ox*scale*d,-oy*scale*d)
 terrain(c,g,d*scale)
 for(const e of g.enemies)enemy(c,e,g.time)
 const rolling=train(g)
 if(rolling&&!rolling.warn){
  const x=rolling.x-trainLength/2,y=maps[g.map].rail-railWidth+3,h=railWidth*2-6
  for(let i=0;i<3;i++){
   c.fillStyle=i===2?'#e0483e':'#2f7fc4';c.beginPath();c.roundRect(x+i*trainLength/3+2,y,trainLength/3-4,h,i===2?14:5);c.fill()
   box(c,x+i*trainLength/3+10,y+h/2-5,trainLength/3-24,10,'#f4f8ff')
  }
  dot(c,x+trainLength-6,y+12,6,'#fff6b0');dot(c,x+trainLength-6,y+h-12,6,'#fff6b0')
 }
 for(const b of g.shots){
  dot(c,b.x,b.y,b.owner<0?10:6,b.color+'44')
  dot(c,b.x,b.y,b.owner<0?6:3,b.color)
 }
 for(const f of g.fx){
  c.globalAlpha=Math.min(1,f.t*8)
  c.strokeStyle=f.color;c.beginPath()
  if(f.type==='bolt'){c.lineWidth=f.r;c.moveTo(f.x,f.y);c.lineTo(f.u,f.v)}
  else{c.lineWidth=3;c.arc(f.x,f.y,f.r*(1-f.t*4),0,Math.PI*2)}
  c.stroke();c.globalAlpha=1
 }
 g.players.forEach((v,i)=>{
  if(v.left)return
  const color=suits[i]
  if(v.hp<=0){
   dot(c,v.x,v.y,19,'#ef4862');label(c,v.x,v.y+5,'✚','white')
   label(c,v.x,v.y-25,'Cứu '+Math.floor(v.revive*50)+'%','#fff')
   return
  }
  c.save();c.translate(v.x,v.y);c.rotate(v.angle)
  if(v.rage>0)dot(c,0,0,27,'#ffe25d66')
  if(v.guard>0)dot(c,0,0,24,'#ff688177')
  dot(c,0,0,19,'#10162c')
  box(c,4,-6,29,12,'#111831');box(c,6,-3,24,6,'#b9ccdf')
  dot(c,7,12,6,color);dot(c,7,-12,6,color)
  dot(c,0,0,15,color);box(c,3,-10,9,20,'#142843');box(c,6,-7,3,10,'#c5fcff')
  c.restore()
  box(c,v.x-18,v.y-28,36,5,'#1a1129');box(c,v.x-18,v.y-28,36*v.hp/v.max,5,color)
  if(g.players.length>1)label(c,v.x,v.y-32,i===seat?'Bạn':v.name.slice(0,12),color)
 })
 c.setTransform(d,0,0,d,0,0)
 if(stick){dot(c,stick.x,stick.y,36,'#ffffff33');dot(c,stick.x+stick.dx*29,stick.y+stick.dy*29,15,'#fff9')}
 // Radar keeps threats and teammates visible beyond the camera.
 const s=Math.min(100,w*.22)/W,x=w-W*s-6
 box(c,x,6,W*s,H*s,'#0c1029c9')
 for(const e of g.enemies)dot(c,x+e.x*s,6+e.y*s,e.type===3?3:1.4,'#ff6988')
 g.players.forEach((v,i)=>{if(!v.left)dot(c,x+v.x*s,6+v.y*s,3,v.hp>0?suits[i]:'#fff')})
}
