export const maps=['Biệt thự nửa đêm','Bảo tàng ngọc','Khách sạn 404']
export const levels=['Tập sự · 5 phút','Chuyên nghiệp · 3 phút','Cao thủ · 2 phút']
export const stories=[
 ['Bản thảo cuối cùng biến mất khỏi thư phòng','23:40','Một nhà sưu tầm bí mật trả giá cao cho bản thảo.'],
 ['Viên ngọc Lam Hải biến mất sau buổi triển lãm','20:15','Một bức thư đòi lại viên ngọc cho gia tộc.'],
 ['Chiếc cúp vàng biến mất trước lễ trao giải','19:30','Có người muốn ngăn lễ trao giải diễn ra.']
]
export const tools=['Kính lúp','Máy ảnh','Hỏi chuyện','Đèn UV']
export const sites=['Mảnh vải','Dấu chân','Camera','Cô Mai','Chú Sơn','Lá thư']
export const descriptions=['Một sợi chỉ vướng trên khóa. Cần phóng to.','Vết giày mờ, chỉ hiện dưới tia cực tím.','Lưu lại khung hình từ màn hình an ninh.','Nhân chứng đứng cạnh cửa sổ.','Nhân chứng đứng cạnh lối ra.','Mực ẩn trên giấy phản ứng với tia cực tím.']
export const needed=[0,3,1,2,2,3]
export const places=[13,17,22,73,82,77],width=12
export const col=id=>id%width,row=id=>Math.floor(id/width)
export const blocked=[...places,39,44,51,56]
export const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
export const side=()=>0
export const distance=(a,b)=>Math.abs(col(a)-col(b))+Math.abs(row(a)-row(b))
export const walkable=id=>valid(id,108)&&!blocked.includes(id)
export const people=['An','Bình','Châu','Duy','Hà','Khánh','Linh','Minh']
export const traits=[['Áo xanh','Áo đỏ'],['Giày 38','Giày 42'],['Huy hiệu sao','Huy hiệu trăng']]
export const profile=code=>traits.map((pair,k)=>pair[code>>k&1])
export function route(from,to){
 const near=places.includes(to)?1:0
 if(distance(from,to)<=near)return []
 const queue=[from],prev={[from]:-1}
 for(let k=0;k<queue.length;k++){
  const cell=queue[k]
  for(const d of [-12,1,12,-1]){
   const id=cell+d
   if(!walkable(id)||id in prev||distance(cell,id)!==1)continue
   prev[id]=cell
   if(distance(id,to)<=near){
    const steps=[]
    for(let at=id;at!==from;at=prev[at])steps.unshift(at)
    return steps
   }
   queue.push(id)
  }
 }
 return []
}
export function start(n,mode,map,bots,now,match=1,random=Math.random){
 const suspects=people.map((_,i)=>i)
 for(let j=7;j>0;j--){
  const k=Math.floor(random()*(j+1));[suspects[k],suspects[j]]=[suspects[j],suspects[k]]
 }
 const culprit=Math.floor(random()*8),honest=random()<.5?3:4
 const code=suspects[culprit],[coat,shoe,badge]=profile(code)
 const [story,time,motive]=stories[map]
 const reason=[motive,'Tờ giấy ghi số nợ lớn và kế hoạch bán món đồ.','Bức thư ghi lời đe dọa lấy món đồ để trả thù.'][Math.floor(random()*3)]
 const words=[coat+' để lại sợi vải trên ổ khóa.',shoe+' trùng với dấu đế mới nhất.',
  time+' · Chỉ '+sites[honest]+' có mặt khi món đồ biến mất. Người còn lại đến sau.',
  ...[3,4].map(k=>'“Tôi thấy kẻ trộm đeo '+(k===honest?badge:profile(code^4)[2]).toLowerCase()+'. Tôi ở đây từ đầu.”'),reason]
 const players=Array.from({length:n},(_,i)=>({id:[89,90,88,91,87,92][i],path:[],target:null,vote:null}))
 return {phase:'play',mode,map,match,begin:now,at:now,deadline:now+[300,180,120][mode]*1000,players,bots,
  suspects,culprit,honest,story,time,words,found:Array(6).fill(null),botAt:now+4500}
}
export function snapshot(g){
 if(!g)return {}
 const {culprit,honest,words,botAt,players,...view}=g
 return {...view,players:players.map(({path,...p})=>({...p,moving:path.length>0})),
  ...(g.phase==='end'?{culprit,honest,words}:{})}
}
function finish(g,now,accused=null){
 g.phase='end';g.winner=accused===g.culprit?0:1;g.endedAt=now;g.accused=accused
}
export const majority=g=>Math.floor((g.players.length-g.bots.length)/2)+1
function tally(g,now){
 for(let j=0;j<8;j++){
  const count=g.players.filter((p,i)=>!g.bots.includes(i)&&p.vote===j).length
  if(count>=majority(g)){finish(g,now,j);return true}
 }
 return false
}
function discover(g,i,k){
 g.found[k]={by:i,text:g.words[k]}
 g.players[i].target=null
}
export function input(g,i,a,now){
 const p=g.players[i]
 if(!p||!a||g.phase!=='play'||g.paused||g.bots.includes(i)||now>=g.deadline)return false
 if(a.type==='walk'&&walkable(a.id)){
  p.path=route(p.id,a.id);p.target=null;return true
 }
 if(a.type==='vote'&&valid(a.suspect,8)&&g.found.every(Boolean)){
  p.vote=a.suspect;tally(g,now);return true
 }
 if(!valid(a.k,places.length))return false
 if(a.type==='visit'){
  p.path=route(p.id,places[a.k]);p.target=a.k;return true
 }
 if(a.type==='inspect'&&a.tool===needed[a.k]&&p.target===a.k&&!g.found[a.k]&&distance(p.id,places[a.k])===1){
  discover(g,i,a.k);return true
 }
 return false
}
export function advance(g,now){
 if(g.phase!=='play'||g.paused)return false
 if(now>=g.deadline){finish(g,g.deadline);return true}
 if(g.found.every(Boolean)&&tally(g,now))return true
 const steps=Math.floor((now-g.at)/225)
 if(steps<=0)return false
 let dirty=false
 const helped=g.found.filter(f=>f&&g.bots.includes(f.by)).length
 if(g.bots.length&&helped<2&&now>=g.botAt){
  const i=g.bots[helped%g.bots.length],p=g.players[i]
  const k=[3,1,5,4,0,2].find(k=>!g.found[k]&&!g.players.some((q,j)=>j!==i&&q.target===k))
  if(k!==undefined){
   if(p.target!==k){p.target=k;p.path=route(p.id,places[k]);p.wait=true}
   else if(distance(p.id,places[k])===1){discover(g,i,k);g.botAt=now+9000}
   dirty=true
  }
 }
 for(const p of g.players)if(p.wait){delete p.wait}else if(p.path.length){
  p.id=p.path.splice(0,steps).at(-1);dirty=true
 }
 g.at+=steps*225
 return dirty
}
