import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,create,order,lapOf,finishOf,spots,placing,track,tracks,trial,race,cupTable,bend,points} from './rules.mjs'
const setup=()=>{const g=create(0,[{name:'A',car:0},{name:'B',car:1}]);g.time=1;return g}
test('Đường khép kín, đua đủ chặng và tính điểm giải',()=>{
 const results=[]
 for(let id=0;id<tracks.length;id++){
  assert.deepEqual(track(id,0),track(id,lapOf(id)))
  const g=race(id,0,2),p=g.drivers[0]
  for(let i=0;i<1100&&!g.end;i++)advance(g,[{dir:Math.sign(bend(id,p.d)*3-p.x),boost:p.nitro>25}],.1)
  assert.ok(g.end&&p.done)
  results.push(placing(g))
 }
 const table=cupTable(results)
 assert.equal(table.reduce((n,r)=>n+r.score,0),results.flat().reduce((n,id,i)=>n+(id<0?0:points[i%8]),0))
 assert.equal(table.find(p=>p.id===0).score,results.reduce((n,r)=>n+points[r.indexOf(0)],0))
})
test('Drift, Nitro, hộp vật phẩm và tên lửa',()=>{
 const g=setup(),[a,b]=g.drivers
 a.v=30
 advance(g,[{dir:1,drift:true}],.1)
 assert.ok(a.nitro>45&&a.drift)
 advance(g,[{boost:true}],.05)
 assert.ok(a.boost>0&&a.nitro<25)
 a.d=g.boxes[0].d-1;a.x=-3;b.d=a.d+21
 advance(g,[],.02)
 assert.equal(a.item,0)
 advance(g,[{item:true}],.5)
 assert.ok(b.spin>0)
})
test('Vệt dầu, khiên chặn và bình Nitro',()=>{
 const g=setup(),[a,b]=g.drivers
 a.d=10;a.item=1;b.d=7;b.x=a.x;b.item=2
 advance(g,[{item:true},{item:true}],.02)
 assert.equal(b.shield,0)
 assert.equal(b.spin,0)
 b.item=3;advance(g,[{},{item:true}],.05)
 assert.equal(b.nitro,100)
})

test('Đường không tự cắt, không có cua quá gấp và độ dài hợp lý',()=>{
 tracks.forEach((_,id)=>{
  const lap=lapOf(id)
  assert.ok(finishOf(id)>2300&&finishOf(id)<3400,id+':'+finishOf(id))
  for(let d=0;d<lap;d+=4){
   assert.ok(Math.abs(bend(id,d))<.52,id+' cua '+d+' '+bend(id,d))
   const a=track(id,d)
   assert.ok(Math.max(Math.abs(a.x),Math.abs(a.z))<180)
   for(let e=d+60;e<lap+d-60;e+=4){const b=track(id,e);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>24,id+' '+d+' '+e)}
  }
 })
})
test('Dải tăng tốc, hố cát và dung nham',()=>{
 const run=(id,kind)=>{
  const g=create(id,[{name:'A',car:0},{name:'B',car:1}]),p=g.drivers[0],s=spots(id).find(o=>o.kind===kind)
  g.time=1;p.d=s.d-1;p.x=s.x;p.v=40;advance(g,[],.1);return p
 }
 assert.ok(run(0,0).boost>0)
 assert.ok(run(1,1).v<38)
 assert.ok(run(3,2).spin>0)
 assert.ok(run(6,3).spin>0)
 assert.ok(Math.abs(run(7,4).side)>1)
})
test('Xe chưa về đích không có điểm, tính giờ không có vật phẩm',()=>{
 assert.equal(cupTable([[0,1,-3,3,4,5,6,7]]).find(p=>p.id===2).score,0)
 const g=trial(1,0)
 assert.equal(g.boxes.length,0);assert.equal(g.drivers.length,1)
})
test('Xe bị bắt vòng vẫn trượt trên vệt dầu',()=>{
 const g=create(0,[{name:'A',car:0},{name:'B',car:1}]),p=g.drivers[0],lap=lapOf(0),d=lap*.4
 g.time=1;p.d=d;p.x=0;p.v=0;g.boxes=[]
 g.oil=[{d:d+lap,x:0,life:9,owner:1}]
 advance(g,[],.02)
 assert.ok(p.spin>0)
})
