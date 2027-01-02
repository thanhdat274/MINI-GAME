import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,act,pattern,judge,advise,undone,least,clothes,colors,upgrades,receive,take,firstWare,level,guestCount,quote,limit,key,slotTime,theme,trend,shopPrice,wares,room} from './rules.mjs'

const at={now:1000,seed:99,pop:0}
// May theo gợi ý đến khi xong.
function solve(edges){
 const strokes=[]
 while(undone(edges,strokes).size){
  const {from,to}=advise(edges,strokes)
  if(strokes.at(-1)?.at(-1)!==from)strokes.push([from])
  strokes.at(-1).push(to)
 }
 return strokes
}
const sew=(g,more={})=>act(g,{op:'sew',strokes:solve(pattern(g.job).edges)},{...at,...more})
test('Mọi mẫu đều may được 3 sao theo gợi ý',()=>{
 let varied=new Set()
 for(let i=0;i<clothes.length;i++)for(let size=2;size<=8;size++)for(let seed=1;seed<=40;seed++){
  const p=pattern({i,seed,size})
  assert.ok(p.edges.length>p.ring,'phải có đường may trong')
  assert.ok(p.least<=(size>4?3:2))
  assert.equal(new Set(p.edges.map(e=>[...e].sort().join())).size,p.edges.length)
  assert.equal(judge(p.edges,solve(p.edges)),3)
  varied.add(i+JSON.stringify(p.edges))
 }
 assert.ok(varied.size>200)
})
test('Cắt chỉ nhiều thì ít sao, đường sai bị từ chối',()=>{
 const {edges}=pattern({i:0,seed:5,size:3}),good=solve(edges)
 const cut=[good[0].slice(0,3),good[0].slice(2),...good.slice(1)]
 assert.equal(judge(edges,cut),2)
 assert.equal(judge(edges,edges),1)
 for(const bad of [null,[],[[0]],[good[0].slice(0,-1)],[...good,good[0].slice(0,2)],[[0,5]],[['0','1']]])assert.throws(()=>judge(edges,bad))
 assert.equal(least([[0,1],[1,2],[2,0]]),1)
})
test('Ví rỗng vẫn may được cho khách mang vải',()=>{
 const g=fresh(3)
 g.cloth=g.wool=0;g.dye.fill(0)
 const o=g.orders[0]
 assert.ok(o.own)
 act(g,{op:'cut',order:o.seed,color:0,trim:o.trim},at)
 assert.equal(g.job.color,o.color)
 assert.throws(()=>act(g,{op:'cut',order:o.seed,color:0,trim:0},at))
 sew(g)
 assert.equal(g.coins,quote(g,o,{color:o.color,trim:o.trim},3))
 assert.ok(g.coins>0&&g.orders[0].own&&g.orders[0].seed===99&&!g.job)
 assert.equal(g.sewn,1)
})
test('Tự may tốn vải và màu, tháo ra được trả đủ, mẫu không đổi',()=>{
 const g=fresh(3),before=JSON.stringify([g.cloth,g.wool,g.dye])
 act(g,{op:'cut',i:0,color:1,trim:0},at)
 assert.equal(g.cloth,5);assert.equal(g.dye[1],3)
 const seed=g.job.seed
 act(g,{op:'drop'},at)
 assert.equal(JSON.stringify([g.cloth,g.wool,g.dye]),before)
 act(g,{op:'cut',i:0,color:1,trim:0},at)
 assert.equal(g.job.seed,seed)
 sew(g)
 assert.equal(g.bag[firstWare],2)
 assert.equal(g.looks[key(0,1)],3)
 assert.throws(()=>act(g,{op:'cut',i:7,color:0,trim:0},at))
 assert.throws(()=>act(g,{op:'cut',i:0,color:3,trim:0},at),/Hết màu/)
})
test('Nhanh tay chỉ thưởng khi kịp giờ',()=>{
 for(const [late,bonus] of [[0,1.25],[5000,1]]){
  const g=fresh(3),o=g.orders[0]
  act(g,{op:'cut',order:o.seed,color:o.color,trim:o.trim,fast:true},at)
  sew(g,{now:at.now+limit(g.job)+late})
  assert.equal(g.coins,Math.round(o.pay*1.25*bonus))
 }
})
test('Máy may học mẫu 3 sao, chờ đủ giờ mới lấy',()=>{
 const g=fresh(1)
 assert.throws(()=>act(g,{op:'run',i:0,count:2},at),/3 sao/)
 g.best[0]=3
 act(g,{op:'run',i:0,count:2},at)
 assert.throws(()=>act(g,{op:'run',i:0,count:1},at),/đang chạy/)
 const {id,until}=g.lines[0]
 assert.throws(()=>act(g,{op:'gather',id},{...at,now:until-1}))
 act(g,{op:'gather',id},{...at,now:until})
 assert.equal(g.bag[firstWare],2)
 act(g,{op:'sell',i:0,count:2},at)
 assert.equal(g.coins,2*shopPrice(g,0,at.now))
 assert.throws(()=>act(g,{op:'sell',i:0,count:1},at))
 g.bag[firstWare]=room(g)
 assert.throws(()=>act(g,{op:'run',i:0,count:1},at),/chỗ/)
})
test('Sàn diễn mỗi buổi một lần, hợp chủ đề thì nhiều điểm',()=>{
 const g=fresh(1),t=theme(g,0)
 g.looks={[key(0,0)]:1,[key(1,1)]:1,[key(1,2)]:1,[key(t.i,t.color)]:3}
 assert.throws(()=>act(g,{op:'show',looks:[0,0,9]},{...at,now:0}))
 assert.throws(()=>act(g,{op:'show',looks:[0,9,63]},{...at,now:0}))
 const looks=[...new Set([key(t.i,t.color),0,9,10])].slice(0,3)
 act(g,{op:'show',looks},{...at,now:0})
 assert.ok(g.coins>=50)
 assert.throws(()=>act(g,{op:'show',looks},{...at,now:1}),/Đã diễn/)
 act(g,{op:'show',looks},{...at,now:slotTime})
 assert.ok(trend(0)>=0&&trend(0)<8)
})
test('Nhận nguyên liệu, mua, nâng cấp và dân số',()=>{
 const g=fresh(1)
 receive(g,9,1);assert.equal(g.wool,22)
 receive(g,16,2);assert.equal(g.starch,8)
 receive(g,0,1);assert.equal(g.dye[1],8)
 for(const args of [[4,1],[9,0],[9,1.5],[9,101],['constructor',1]])assert.throws(()=>receive(g,...args))
 assert.throws(()=>take(g,9,1));assert.throws(()=>take(g,firstWare,1))
 assert.throws(()=>act(g,{op:'buy',key:'cloth',count:1},at),/Ví chung/)
 g.coins=1000
 act(g,{op:'buy',key:'cloth',count:10},at)
 act(g,{op:'buy',key:'dye',color:6,count:2},at)
 assert.equal(g.coins,934);assert.equal(g.dye[6],2)
 assert.throws(()=>act(g,{op:'buy',key:'dye',color:0,count:1},at))
 assert.throws(()=>act(g,{op:'upgrade',key:'constructor'},at))
 act(g,{op:'upgrade',key:'chair'},at)
 assert.deepEqual([0,8,15,90].map(n=>guestCount(g,n)),[3,4,5,6])
 const old=g.orders[1].seed
 act(g,{op:'skip',order:old},at)
 assert.notEqual(g.orders[1].seed,old)
 assert.throws(()=>act(g,{op:'skip',order:g.orders[1].seed},at),/Chờ/)
 assert.equal(level(g),1)
 assert.equal(colors.length,8);assert.equal(wares.length,36)
 assert.ok(Object.values(upgrades).every(v=>v[3].length))
})
