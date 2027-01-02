import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,control,remaining,target} from './rules.mjs'

// Trận toàn người, qua lúc đếm ngược và hết khiên đầu hiệp, chưa ai làm gì.
function ready(n=2,id=1){
 const g=start(id,n,0,1,n,1)
 advance(g,1800)
 return g
}
const act=(g,i,action,more={})=>control(g,i,{match:g.match,action,...more},g.time)

test('Bot tự đánh hết trận ở mọi quân số và mọi sân',()=>{
 for(const n of [2,4,6,8,10,12])for(const id of [1,2,3]){
  const g=start(id,0,0,1,n,id*7+n)
  advance(g,130000)
  assert.equal(g.phase,'end')
  assert.ok(g.hits>0)
  assert.ok(g.people.reduce((sum,p)=>sum+p.kos,0)>0)
  assert.ok(g.round<=3)
  const [a,b]=g.scores
  assert.equal(g.winner,a===b?-1:Number(b>a))
 }
})
test('Ném trúng thì loại đối thủ và thắng hiệp',()=>{
 const g=ready()
 act(g,0,'throw')
 assert.equal(g.hits,1)
 advance(g,g.time+1300)
 assert.deepEqual(g.scores,[1,0])
 assert.equal(g.round,2)
 assert.equal(g.people[0].kos,1)
})
test('Chưa bắt đầu hiệp, sai trận hoặc chưa nạp bóng thì không ném được',()=>{
 const g=start(1,2,0,1,2,1)
 advance(g,800);act(g,0,'throw')
 assert.equal(g.hits,0)
 advance(g,1800)
 control(g,0,{match:9,action:'throw'},g.time)
 assert.equal(g.hits,0)
 act(g,0,'throw');act(g,0,'throw')
 assert.equal(g.hits,1)
})
test('Bắt bóng loại người ném và cứu đồng đội bị loại trước nhất',()=>{
 const g=ready(6)
 g.people[1].out=g.time-500
 g.people[3].out=g.time-900
 const p=g.people[5]
 act(g,5,'catch')
 g.balls.push({x:p.x-.8,z:p.z,dx:11,dz:0,i:0,born:g.time})
 advance(g,g.time+50)
 assert.ok(g.people[0].out)
 assert.equal(g.people[3].out,0)
 assert.ok(g.people[1].out)
 assert.equal(p.out,0)
 assert.deepEqual([p.catches,p.saves,p.kos],[1,1,1])
 assert.deepEqual(remaining(g),[2,2])
})
test('Đang lướt né thì bóng xuyên qua, hết lướt thì trúng',()=>{
 for(const dash of [true,false]){
  const g=ready(4),p=g.people[1]
  if(dash)act(g,1,'dash')
  g.balls.push({x:p.x-.1,z:p.z,dx:1,dz:0,i:0,born:g.time})
  advance(g,g.time+25)
  assert.equal(!!p.out,!dash)
 }
})
test('Không ai sang được nửa sân bên kia hay ra khỏi sân',()=>{
 const g=ready(4)
 for(let k=0;k<60;k++){
  g.people.forEach((p,i)=>act(g,i,undefined,{x:i%2?-1:1,z:1}))
  advance(g,g.time+50)
 }
 g.people.forEach((p,i)=>{
  assert.ok(p.x*(i%2?1:-1)>=.66)
  assert.ok(Math.abs(p.z)<=4)
 })
})
test('Hết giờ thì đội còn đông hơn thắng hiệp, bằng nhau thì không ai có điểm',()=>{
 const g=ready(4)
 g.people[1].out=g.time
 advance(g,g.until)
 assert.deepEqual(g.scores,[1,0])
 advance(g,g.until)
 assert.deepEqual(g.scores,[1,0])
 advance(g,g.until)
 assert.equal(g.phase,'end')
 assert.equal(g.winner,0)
})
test('Phòng lẻ người được máy bù, đông hơn quân số thì sân tự mở rộng',()=>{
 const g=start(1,5,0,1,2)
 assert.deepEqual(g.people.map(p=>p.bot),[false,false,false,false,false,true])
 act(g,2,'leave')
 assert.equal(g.people[2].bot,true)
 assert.equal(target(g,0)%2,1)
})
