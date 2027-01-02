// Same compact stroke format as the shared Sketch pad.
const animals=['mèo','thỏ','gấu','lợn','ếch','chó','cá','gà']
const props=['bóng bay','kem','ô tô','hoa','mặt trời','vương miện','mũ','ô']
const actions=['ôm','bán','lái','tặng','đuổi theo','đội','đội','che']
const starts=['Chú','Bạn','Ông','Bé','Cô','Siêu nhân']
export function prompt(seed){
 const a=seed%8,b=Math.floor(seed/8)%8
 return starts[seed%starts.length]+' '+animals[a]+' '+actions[b]+' '+props[b]
}
function draw(a,b){
 const data=[]
 const line=(c,...coords)=>{
  data.push(65034+c)
  for(let j=0;j<coords.length;j+=2)data.push(1+Math.round(coords[j])*255+Math.round(coords[j+1]))
 }
 function oval(c,x,y,rx,ry=rx){
  const coords=[]
  for(let i=0;i<=28;i++){
   const angle=Math.PI*i/14
   coords.push(x+Math.cos(angle)*rx,y+Math.sin(angle)*ry)
  }
  line(c,...coords)
 }
 const color=[5,1,0,6,3,5,2,5][a]
 if(a===0)line(color,32,100,25,49,62,76,92,76,124,49,119,99)
 if(a===1){oval(color,55,50,13,34);oval(color,96,50,13,34)}
 if(a===2||a===3||a===4){oval(color,42,81,15);oval(color,108,81,15)}
 if(a===5){oval(0,26,109,13,34);oval(0,125,109,13,34)}
 if(a===6)line(2,32,106,8,83,8,144,31,126)
 if(a===7)line(6,58,82,52,55,70,68,79,46,89,67,102,53,96,82)
 oval(color,75,115,49,42)
 for(const x of [55,95])oval(0,x,107,4,6)
 if(a===3){oval(6,75,130,19,12);line(0,68,128,68,133);line(0,82,128,82,133)}
 else if(a===7)line(5,57,122,75,139,93,122,57,122)
 else{line(0,69,123,81,123,75,130,69,123);line(0,57,133,65,139,75,133,85,139,94,133)}
 if(!a)for(const y of [121,132]){line(0,9,y,44,y+2);line(0,106,y+2,140,y)}
 line(color,52,155,40,204,107,204,96,155)
 line(color,49,165,24,181);line(color,100,164,144,152)
 line(0,58,206,55,225,38,225);line(0,93,206,99,225,114,225)
 if(b===0){oval(6,192,76,35,46);line(6,192,122,199,128,186,128,192,122);line(0,193,130,180,150,145,152)}
 if(b===1){line(5,153,118,192,202,229,118,153,118);oval(6,191,94,36,31);oval(4,190,57,25)}
 if(b===2){line(2,139,161,139,120,158,109,173,83,211,83,224,110,242,121,242,161,139,161);line(2,158,110,224,110);oval(0,161,162,13);oval(0,221,162,13)}
 if(b===3){line(3,190,93,187,199);line(3,188,163,153,131,185,140);for(let i=0;i<6;i++)oval(6,190+Math.cos(i*1.047)*28,83+Math.sin(i*1.047)*28,13);oval(4,190,83,15)}
 if(b===4){oval(5,191,88,30);for(let i=0;i<8;i++){const x=Math.cos(i*.785),y=Math.sin(i*.785);line(5,191+38*x,88+38*y,191+52*x,88+52*y)}}
 if(b===5){line(5,151,128,139,59,166,84,190,41,211,84,240,59,230,128,151,128);oval(6,190,104,8)}
 if(b===6){line(1,141,119,243,119,222,119,220,65,162,65,159,119);line(6,161,103,221,103)}
 if(b===7){line(2,141,99,152,74,174,60,202,60,222,70,241,99,141,99);line(0,190,101,190,166,181,173,171,165)}
 return data
}
const templates=Array.from({length:64},(_,i)=>draw(i%8,Math.floor(i/8)))
export function illustrate(text,seed){
 const words=' '+text.toLocaleLowerCase('vi').replace(/[^\p{L}]+/gu,' ')+' '
 const animal=animals.findIndex(v=>words.includes(' '+v+' '))
 const prop=props.findIndex(v=>words.includes(' '+v+' '))
 return templates[(animal<0?seed%8:animal)+8*(prop<0?Math.floor(seed/8)%8:prop)]
}
// Compare occupied cells and ink colors. No access to the previous caption.
function features(data){
 const result=new Set()
 let ink=0
 for(const n of data){
  if(n>65025){ink=(n-65026)%8;continue}
  if(ink===7)continue
  const x=Math.floor((n-1)/255),y=(n-1)%255
  result.add(Math.floor(x/16)*16+Math.floor(y/16))
  result.add(256+ink*64+Math.floor(x/32)*8+Math.floor(y/32))
 }
 return result
}
const shapes=templates.map(features)
export function guess(data,seed){
 const drawn=features(data)
 let best=0,index=seed%64
 for(let i=0;i<shapes.length;i++){
  const shape=shapes[i]
  let shared=0
  for(const k of shape)if(drawn.has(k))shared++
  const score=2*shared/(shape.size+drawn.size)
  if(score>best){best=score;index=i}
 }
 const a=index%8,b=Math.floor(index/8)
 return starts[seed%starts.length]+' '+animals[a]+' '+actions[b]+' '+props[b]+[' giữa trời mưa',' đi du lịch',' lúc nửa đêm',' ngoài chợ',' trong công viên'][seed%5]
}
