import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,act,deck,cover,quote,snap,progress,offerCount,held,receive,room,classes,minute} from './rules.mjs'
const at={now:0,seed:5,pop:0,counts:{}}
test('Mọi tàu đều có cách xếp kín, không chồng, không đè ô cấm',()=>{
 for(let cls=0;cls<3;cls++)for(let seed=0;seed<400;seed++){
  const d=deck({seed,cls}),cells=d.solution.flatMap(v=>cover(d,v))
  assert.equal(new Set(cells).size,cells.length)
  assert.equal(cells.length,d.space)
  assert.ok(d.pieces.length<=classes[cls][1]*classes[cls][2]/2+5)
 }
})
function docked(){
 const g=fresh(7)
 act(g,{op:'dock',i:0},at)
 return [g,g.ships[0]]
}
test('Xuất bến trừ kho, nhận tiền một lần khi tàu về, kín bến thì không đón thêm',()=>{
 const [g,s]=docked(),d=deck(s),load=d.solution.map(v=>({...v}))
 assert.throws(()=>act(g,{op:'dock',i:0},at))
 const k=d.pieces.findIndex(p=>p.cells.length<=4),n=d.pieces[k].cells.length
 load[k].item=0
 const q=quote(s,load)
 assert.ok(q.full&&q.pay>0)
 act(g,{op:'sail',id:s.id,load},at)
 assert.equal(g.bag[0],4-n)
 assert.equal(g.coins,0)
 assert.throws(()=>act(g,{op:'collect',id:s.id},at))
 const later={...at,now:9*minute}
 act(g,{op:'collect',id:s.id},later)
 assert.equal(g.coins,q.pay)
 assert.throws(()=>act(g,{op:'collect',id:s.id},later))
})
test('Từ chối thùng chồng, thùng lặp, thiếu hàng, boong quá trống và dữ liệu lạ',()=>{
 const [g,s]=docked(),load=deck(s).solution
 const bad=l=>assert.throws(()=>act(g,{op:'sail',id:s.id,load:l},at))
 bad([...load.slice(1),load[1]])
 bad(load.map(v=>({...v,x:0,y:0})))
 bad(load.map(v=>({...v,item:5})))
 bad(load.slice(0,1))
 bad(load.map(v=>({...v,r:7})))
 for(const l of [null,'x',[null],[{}]])bad(l)
 assert.equal(g.bag[0],4);assert.equal(g.ships.length,1)
})
test('Trễ giờ, lệch tàu và bão đều giảm tiền',()=>{
 const [,s]=docked(),load=deck(s).solution
 assert.ok(quote(s,load,s.due+1).pay<quote(s,load,s.due).pay)
 const left=load.filter(v=>cover(deck(s),v).every(p=>p%5<3))
 assert.ok(quote(s,left).tilt<0)
 assert.equal(quote(s,left).balanced,false)
 assert.ok(quote({...s,sea:2},left).pay<=quote({...s,sea:0},left).pay)
})
test('Chạm một ô thì tìm được chỗ vừa cho thùng',()=>{
 const d=deck({seed:3,cls:0})
 const v=snap(d,[],0,0,19)
 assert.ok(cover(d,v).includes(19))
 assert.equal(snap(d,d.solution.slice(1),0,(d.solution[0].r+1)%4,19),null)
})
test('Hàng nhập về vào kho, kho đầy thì tàu chờ',()=>{
 const [g,s]=docked()
 s.back={i:0,count:3,cost:10}
 const load=deck(s).solution,q=quote(s,load)
 act(g,{op:'sail',id:s.id,load,back:true},at)
 g.bag[1]=room(g)-held(g)
 const later={...at,now:minute*9}
 assert.throws(()=>act(g,{op:'collect',id:s.id},later),/Kho cảng/)
 g.bag[1]=0
 act(g,{op:'collect',id:s.id},later)
 assert.equal(g.coins,q.pay-10);assert.equal(g.bag[0],7)
 assert.throws(()=>receive(g,0,-1))
})
test('Nâng cấp, dân số và nhiệm vụ chuỗi',()=>{
 const g=fresh(1)
 assert.throws(()=>act(g,{op:'upgrade',key:'berth'},at))
 assert.throws(()=>act(g,{op:'upgrade',key:'constructor'},at))
 g.coins=800
 act(g,{op:'upgrade',key:'berth'},at);act(g,{op:'upgrade',key:'fleet'},at)
 assert.equal(g.coins,0)
 act(g,{op:'dock',i:0},at);act(g,{op:'dock',i:1},at)
 assert.deepEqual(g.ships.map(s=>s.own),[true,false])
 assert.throws(()=>act(g,{op:'dock',i:4},at))
 assert.deepEqual([0,8,15,90].map(offerCount),[2,3,4,5])
 const counts={farm:50,factory:5,freight:5,bistro:5,market:5,town:5,tailor:5,recycle:5,energy:5,build:5,garage:5,airport:5,furniture:5}
 act(g,{op:'quest'},{...at,counts})
 assert.throws(()=>act(g,{op:'quest'},{...at,counts}))
 const done=Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,v+20]))
 g.sent=1
 assert.ok(progress(g,done).every(v=>v.have>=v.goal))
 act(g,{op:'quest'},{...at,counts:done})
 assert.equal(g.coins,180)
 assert.throws(()=>act(g,{op:'quest'},{...at,counts:done}))
})
