import {greet} from '../airport/visit.mjs'
import {products,recipes} from '../farm/rules.mjs'

export const lines=['Xay nghiền','Lò bánh','Xưởng sữa','Ép trái cây']
// Dùng cùng mã nguyên liệu, thành phẩm với kho trại và hai điểm bán.
export const formulas=[
 ...recipes.map(([workshop,out,sec,parts])=>({line:workshop-5,out,sec:Math.ceil(sec/2),parts})),
 {line:3,out:21,sec:12,parts:[[0,2]]},
 {line:0,out:16,sec:14,parts:[[1,2]]},
 {line:1,out:18,sec:16,parts:[[16,1],[6,1]],yield:2},
 {line:2,out:19,sec:22,parts:[[7,1],[12,1]],yield:2},
 {line:3,out:21,sec:20,parts:[[5,1]]}
]
export const rawIds=[...new Set(formulas.flatMap(r=>r.parts.map(([i])=>i)))].filter(i=>i<16).sort((a,b)=>a-b)
export const price=lv=>[95,220,460][lv]
export const slots=lv=>lv+2
export const seconds=(recipe,lv)=>Math.ceil(recipe.sec*(1-lv*.15))
export function fresh(name){
 const raw=products.map(()=>0)
 raw[0]=2
 return {name,coins:0,rev:0,raw,bag:products.map(()=>0),made:0,shipped:0,
  lines:lines.map(()=>({lv:0,queue:[]}))}
}
function check(ok,message){if(!ok)throw Error(message)}
export const stock=(g,i)=>i<16?g.raw:g.bag
export function receiveRaw(g,i,count){
 check(rawIds.includes(i)&&Number.isInteger(count)&&count>0&&count<=100,'Nguyên liệu không hợp lệ.')
 g.raw[i]+=count
}
export function advance(g,now){
 let changed=false
 for(const {queue} of g.lines){
  while(queue.length&&queue[0].end<=now){
   const job=queue.shift(),r=formulas[job.recipe]
   g.bag[r.out]+=r.yield||1
   g.made+=r.yield||1
   // Đếm theo mã hàng để tính nhiệm vụ của cả chuỗi.
   g.got??={};g.got[r.out]=(g.got[r.out]||0)+(r.yield||1)
   changed=true
  }
 }
 return changed
}
export function act(g,{op,i,count,recipe},now,bag){
 if(op==='import'){
  check(Number.isInteger(i)&&bag?.[i]>=count,'Kho trại không đủ hàng.')
  receiveRaw(g,i,count)
  bag[i]-=count
  return 'Đã nhập '+count+' '+products[i][1]
 }
 const line=Number.isInteger(i)&&g.lines[i]
 check(line,'Chọn dây chuyền.')
 const q=line.queue
 if(op==='upgrade'){
  const cost=price(line.lv)
  check(cost&&g.coins>=cost,'Đã tối đa hoặc chưa đủ xu.')
  g.coins-=cost;line.lv++
  return 'Đã nâng cấp cho các mẻ mới.'
 }
 if(op==='boost'){
  const job=q[0]
  check(job&&!job.boost&&job.start===recipe,'Mẻ này không thể tăng tốc.')
  const p=(now-job.start)/(job.end-job.start)
  check(p>=.25&&p<=.75,'Bấm khi tiến độ ở vùng xanh.')
  job.boost=true
  const gain=Math.floor((job.end-job.start)*.2)
  for(const v of q){if(v!==job)v.start-=gain;v.end-=gain}
  return 'Đã rút ngắn 20% thời gian mẻ.'
 }
 if(op==='cancel'){
  const job=q.at(-1)
  check(job&&job.start>now&&job.start===recipe,'Chỉ hủy được mẻ chưa chạy.')
  for(const [id,n] of formulas[job.recipe].parts)stock(g,id)[id]+=n
  q.pop()
  if(job.uniform)g.uniform++
  if(job.green)g.green++
  if(job.power)g.power++
  return 'Đã trả nguyên liệu vào kho.'
 }
 check(op==='produce'&&Number.isInteger(recipe)&&formulas[recipe]?.line===i,'Công thức không hợp lệ.')
 check(Number.isInteger(count)&&count>0&&q.length+count<=slots(line.lv),'Dây chuyền không đủ chỗ.')
 const r=formulas[recipe]
 check(r.parts.every(([id,n])=>stock(g,id)[id]>=n*count),'Chưa đủ nguyên liệu.')
 for(const [id,n] of r.parts)stock(g,id)[id]-=n*count
 for(let k=0;k<count;k++){
  const start=q.at(-1)?.end??now
  const uniform=g.uniform>0,green=g.green>0,power=g.power>0
  if(uniform)g.uniform--
  if(green)g.green--
  if(power)g.power--
  q.push({recipe,start,end:start+Math.ceil(seconds(r,line.lv)*(uniform?.7:1)*(green?.75:1)*(power?.8:1)*(1-.04*(g.wing||0))*(g.care>start?.88:1))*1000,...(uniform&&{uniform}),...(green&&{green}),...(power&&{power})})
 }
 const tour=greet(g,'factory')
 g.coins+=tour
 return 'Đã xếp '+count+' mẻ '+products[r.out][1]+(tour?' · ✈️ Khách ghé +'+tour+' xu':'')
}
