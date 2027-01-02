export const games=[
 ['🐹','Đập chuột','Chạm đúng ô có chuột. Mỗi lần chạm, chuột sẽ đổi chỗ.'],
 ['🧮','Tính nhẩm','Chọn kết quả đúng của phép tính.'],
 ['🏃','Chạy nước rút','Bấm luân phiên chân trái và chân phải theo dấu sáng.'],
 ['🧠','Nhớ dãy hình','Ghi nhớ dãy hình. Khi dãy biến mất, nhập lại đúng thứ tự. Sai thì đổi dãy mới.'],
 ['🎯','Canh tâm','Bấm chốt khi kim nằm trong vùng xanh.'],
 ['🍓','Đếm trái cây','Đếm loại quả được hỏi rồi chọn số lượng chính xác.'],
 ['🧭','Đảo chiều','Chọn hướng ngược với mũi tên lớn.'],
 ['🚦','Đèn xanh','Đợi tín hiệu xanh rồi bấm ngay. Bấm sớm sẽ mất điểm và phải đợi lại.'],
 ['🔎','Tìm hình lạ','Chọn hình duy nhất khác ba hình còn lại.'],
 ['🔢','Săn số','Chọn số lớn nhất hoặc nhỏ nhất theo yêu cầu.']
]
export const lengths=[3,5,8],intro=3200,duration=14000,intermission=4500
export const valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n
const shapes=['🌟','🌙','❤️','💎'],arrows=['↑','→','↓','←'],fruits=['🍓','🍋','🍇','🥝']
function rng(seed){
 let n=seed
 return max=>{
  n=(Math.imul(n,1664525)+1013904223)>>>0
  return Math.floor(n/4294967296*max)
 }
}
function shuffle(a,rand){
 for(let j=a.length-1;j>0;j--){
  const k=rand(j+1)
  ;[a[j],a[k]]=[a[k],a[j]]
 }
 return a
}
export const needle=(now,at)=>100-Math.abs(((now-at)/10)%200-100)
function challenge(g,p,now){
 const kind=g.order[g.round],rand=rng(g.seed+g.round*73477+p.turn*196613)
 const pick=rand(4)
 const q={at:now}
 switch(kind){
 case 0:
  p.answer=p.answer===pick?(pick+1+rand(3))%4:pick
  q.options=Array.from({length:4},(_,i)=>i===p.answer?'🐹':'🕳️')
  break
 case 1:{
  const b=rand(6)+2,a=rand(16)+b+2,op=rand(3),value=[a+b,a-b,a*b][op]
  q.text=a+' '+['+','−','×'][op]+' '+b+' = ?'
  const opts=new Set([value])
  for(let tries=0;opts.size<4&&tries<20;tries++){
   const delta=(tries%2?1:-1)*(1+rand(6))
   if(value+delta>=0)opts.add(value+delta)
  }
  while(opts.size<4)opts.add(value+opts.size+1)
  q.options=shuffle([...opts],rand)
  p.answer=q.options.indexOf(value);break
 }
 case 2:
  p.answer=p.turn%2;q.options=['👟 Trái','Phải 👟'];q.lit=p.answer;break
 case 3:
  p.seq=Array.from({length:3+Math.min(p.turn,3)},()=>rand(4))
  p.pos=0;q.options=shapes;q.show=now+1800+p.seq.length*120
  break
 case 4:q.center=25+rand(51);q.options=['Chốt!'];break
 case 5:{
  q.text='Có bao nhiêu '+fruits[pick]+'?'
  const count=2+rand(5)
  q.icons=shuffle(Array.from({length:12},(_,j)=>fruits[j<count?pick:(pick+1+rand(3))%4]),rand)
  q.options=shuffle([count,count+1,count-1,count+2],rand)
  p.answer=q.options.indexOf(count);break
 }
 case 6:q.text=arrows[pick];q.options=arrows;p.answer=(pick+2)%4;break
 case 8:{
  const pair=[['🦊','🐱'],['🍊','🍑'],['🌕','🌖'],['⚽','🏐']][rand(4)]
  p.answer=pick;q.text='Hình nào khác?'
  q.options=Array.from({length:4},(_,i)=>pair[Number(i===pick)])
  break
 }
 case 9:{
  const min=rand(2)
  q.text=min?'Số nhỏ nhất?':'Số lớn nhất?'
  q.options=shuffle(Array.from({length:4},(_,i)=>10+rand(21)*4+i),rand)
  p.answer=q.options.indexOf((min?Math.min:Math.max)(...q.options))
  break
 }
 case 7:q.green=now+700+rand(1700);q.options=['Bấm!'];break
 }
 p.q=q
}
function next(g,now){
 g.round++;g.phase='play';g.begin=now+intro;g.until=g.begin+duration
 g.players=g.totals.map((_,i)=>{
  const p={score:0,turn:0,next:g.begin+300+i*13,serial:0,last:0}
  challenge(g,p,g.begin)
  return p
 })
}
export function start(n,mode,bots,now,match=1,seed=Math.floor(Math.random()*1e9)){
 if(!Number.isInteger(n)||n<2||n>30||!valid(mode,3))throw Error('Cấu hình đại hội không hợp lệ.')
 const order=shuffle(games.map((_,i)=>i),rng(seed)).slice(0,lengths[mode])
 const g={mode,bots,seed,order,match,round:-1,totals:Array(n).fill(0),history:[]}
 next(g,now)
 return g
}
function answer(g,p,key,now){
 const kind=g.order[g.round],q=p.q
 if(now<g.begin||now>=g.until||now<p.last+80||!valid(key,q.options.length)||kind===3&&now<q.show)return false
 p.serial++;p.last=now
 const ok=kind===3?key===p.seq[p.pos]:kind===4?Math.abs(needle(now,q.at)-q.center)<=14:kind===7?now>=q.green:key===p.answer
 p.delta=ok?(kind===7&&now-q.green<500?2:1):p.score?-1:0
 p.score+=p.delta
 // Sai thì đổi dãy mới, để không lặp lại một dãy đã thuộc mà kiếm điểm.
 if(kind===3&&ok&&++p.pos<p.seq.length)return true
 if(kind===2&&!ok)return true
 if(kind===4){p.last=now+300;if(!ok)return true}
 p.turn++
 challenge(g,p,now)
 return true
}
export function input(g,i,d,now){
 const p=g.players[i]
 if(!p||g.phase!=='play'||g.match!==d.match||g.round!==d.round||p.serial!==d.serial||g.bots.includes(i))return false
 return answer(g,p,d.key,now)
}
// Chấm theo lúc người chơi bấm, không theo lúc lệnh tới máy chủ. Chỉ nhận trễ trong giới hạn này.
const LATE=1500
export function batch(g,i,d,now){
 if(!Array.isArray(d.moves)||g.players[i]?.serial!==d.serial)return false
 let dirty=false
 for(const m of d.moves.slice(0,20)){
  const at=Math.round(Math.min(now,Math.max(now-LATE,Number(m?.at)||now)))
  if(input(g,i,{key:m?.key,match:d.match,round:d.round,serial:g.players[i].serial},at))dirty=true
 }
 return dirty
}
// Đoán trước kết quả một lần bấm ở trò cần bấm liên tiếp, để màn hình không phải chờ mạng. null: phải chờ máy chủ.
export const rapid=v=>[2,3].includes(v.order?.[v.round])
export function predict(v,key,at){
 if(v.phase!=='play'||!rapid(v)||at<v.begin||at>=v.until||at<v.last+80||!valid(key,v.q.options.length))return null
 const next={...v,serial:v.serial+1,last:at}
 if(v.order[v.round]===3)return at<v.q.show||v.pos>=v.count?null:{...next,pos:v.pos+1,delta:null}
 const ok=key===v.q.lit,delta=ok?1:v.score?-1:0
 return {...next,delta,score:v.score+delta,q:{...v.q,lit:ok?1-v.q.lit:v.q.lit}}
}
function simulate(g,now){
 const kind=g.order[g.round]
 let dirty=false
 for(const i of g.bots){
  const p=g.players[i]
  while(p.next<=now&&p.next<g.until){
   const t=p.next,q=p.q,rand=rng(g.seed+i*3487+t)
   const accuracy=65+(i*7+g.seed)%26
   const delay=[680,1430,365,590,180,1640,840,240,850,1150][kind]
   p.next=t+Math.floor(delay*(.72+rand(80)/100))
   dirty=true
   if(kind===4){
    if(Math.abs(needle(t,q.at)-q.center)>13)continue
    if(rand(100)>accuracy){p.next+=420;continue}
   }
   if(kind===7&&t<q.green&&rand(100)>2)continue
   const correct=kind===3?p.seq[p.pos]:p.answer
   answer(g,p,kind===4||kind===7?0:rand(100)<accuracy?correct:(correct+1)%q.options.length,t)
  }
 }
 return dirty
}
export function ranking(values){
 const ordered=values.map((_,i)=>i).sort((a,b)=>values[b]-values[a]||a-b)
 return ordered.map(i=>({i,rank:1+values.filter(v=>v>values[i]).length}))
}
export function roundPoints(scores){
 return scores.map(value=>value?100-Math.round(90*scores.filter(v=>v>value).length/(scores.length-1)):0)
}
export function singleTurn(kind,seed,now){
 const g={order:[kind],round:-1,totals:[0],seed,match:1,bots:[],history:[]}
 next(g,now)
 return g
}
function finish(g){
 const scores=g.players.map(p=>p.score),points=roundPoints(scores)
 for(const i of scores.keys())g.totals[i]+=points[i]
 g.history.push({scores,points})
 if(g.round===g.order.length-1){
  g.phase='end'
  const top=Math.max(...g.totals)
  g.winners=g.totals.flatMap((v,i)=>v===top&&v>0?[i]:[])
 }else{g.phase='break';g.until+=intermission}
}
export function advance(g,now){
 let dirty=false
 while(g.phase!=='end'){
  if(g.phase==='play'&&simulate(g,now))dirty=true
  if(now<g.until)break
  dirty=true
  if(g.phase==='play')finish(g)
  else next(g,g.until)
 }
 return dirty
}
export function view(g,i,now){
 const {phase,order,mode,match,round,begin,until,totals,history,winners}=g
 const p=g.players[i],{score,serial,delta,last,pos,q}=p
 return {phase,order,mode,match,round,begin,until,totals,history,winners,score,serial,delta,last,pos,q,
  seq:q.show>now?p.seq:undefined,count:p.seq?.length}
}
