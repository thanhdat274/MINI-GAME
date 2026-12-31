import test from 'node:test'
import assert from 'node:assert/strict'
import {create,advance,choose,input,weapons,maps,won} from './rules.mjs'
test('24 vũ khí tự tấn công và lên cấp, 3 lựa chọn khác nhau',()=>{
 assert.equal(weapons.length,24)
 for(let i=0;i<24;i++){
  const g=create([{gun:i}]);g.seed=55
  advance(g,25)
  const p=g.players[0]
  assert.equal(g.phase,'upgrade',weapons[i][0])
  assert.equal(new Set(p.choices).size,3)
  const id=p.choices[1]
  assert.ok(choose(g,0,1))
  assert.equal(p.stats[id],1)
  assert.ok(!choose(g,0,1))
 }
})
test('12 đợt, 4 boss, thắng khi hết zombie',()=>{
 const g=create([{gun:9}]);g.seed=55
 const seen=new Set()
 for(let i=0;i<3500&&g.phase!=='win';i++){
  g.players[0].hp=g.players[0].max
  advance(g,.1)
  if(g.enemies.some(e=>e.type===3))seen.add(g.wave)
  if(g.phase==='upgrade')choose(g,0,0)
 }
 assert.deepEqual([...seen],[3,6,9,12])
 assert.equal(g.phase,'win')
 assert.ok(g.kills>=228)
})
test('Hồi sinh và thất bại khi cả đội gục',()=>{
 const g=create([{gun:1},{gun:2}]),[a,b]=g.players
 a.hp=0
 advance(g,1)
 assert.equal(a.hp,0)
 advance(g,1.1)
 assert.equal(a.hp,55)
 a.hp=b.hp=0
 advance(g,.1)
 assert.equal(g.phase,'loss')
})
test('Kinh nghiệm chung, chọn riêng và tự chọn sau 12 giây',()=>{
 const g=create([{gun:0},{gun:1}])
 g.xp=g.need;advance(g,.1)
 const id=g.players[1].choices[0]
 assert.ok(choose(g,0,2))
 assert.equal(g.phase,'upgrade')
 advance(g,12.1)
 assert.equal(g.phase,'play')
 assert.equal(g.players[1].stats[id],1)
 input(g,0,1,0)
 const x=g.players[0].x
 advance(g,.1)
 assert.ok(g.players[0].x>x)
})

test('Bản đồ: không ai đứng trong vật cản, chơi được tới cuối mà không kẹt',()=>{
 maps.forEach((m,map)=>{
  const g=create([{gun:9},{gun:9}],{map});g.seed=9
  for(let i=0;i<6000&&g.phase!=='win';i++){
   g.players.forEach(p=>{p.hp=p.max})
   advance(g,.1)
   if(g.phase==='upgrade')g.players.forEach((_,j)=>choose(g,j,0))
   for(const o of [...g.players,...g.enemies])for(const [x,y,r] of m.rocks)assert.ok(Math.hypot(o.x-x,o.y-y)>r)
  }
  assert.equal(g.phase,'win',m.name)
 })
})
test('Thùng dầu nổ, vũng axit, vật phẩm và tiến hóa',()=>{
 const g=create([{gun:0}],{map:2}),p=g.players[0]
 g.remaining=0;p.x=450;p.y=290
 g.enemies=[{id:1,x:450,y:100,r:14,type:0,hp:50,max:50,speed:0,slow:0,burn:0,flash:0,shot:9,kind:0}]
 advance(g,.9)
 assert.ok(g.barrels[0]>0);assert.ok(!g.enemies.some(e=>e.id===1))
 const a=create([{gun:0}],{map:3}),q=a.players[0]
 q.x=260;q.y=170;advance(a,1);assert.ok(q.hp<96)
 a.loot=[{kind:0,x:q.x,y:q.y,t:9},{kind:2,x:q.x,y:q.y,t:9}];advance(a,.05)
 assert.ok(q.hp>99);assert.ok(q.rage>7);assert.equal(a.loot.length,0)
 a.level=5;a.xp=a.need
 for(let i=0;i<60&&!q.choices?.includes(9);i++){a.phase='play';a.xp=a.need;a.wave=1;a.enemies=[];advance(a,.02)}
 assert.ok(choose(a,0,q.choices.indexOf(9)));assert.equal(q.stats[9],1)
})
test('Vô tận không dừng ở đợt 12, khó hơn thì zombie trâu hơn',()=>{
 const g=create([{gun:9}],{endless:true})
 g.wave=12;g.remaining=0;g.enemies=[];advance(g,.05)
 assert.equal(g.wave,13);assert.equal(g.phase,'play');assert.ok(won(g))
 const [a,b]=[0,2].map(level=>{const g=create([{gun:0}],{level});g.seed=5;advance(g,.8);return g.enemies[0].max})
 assert.ok(b>a*1.8)
})

test('Bệnh viện hồi máu, Nhà ga có tàu báo trước rồi mới chạy',async()=>{
 const {train}=await import('./rules.mjs')
 const quiet=map=>{
  const g=create([{name:'A',gun:0}],{map})
  g.delay=1e9;return g
 }
 const h=quiet(4),p=h.players[0]
 Object.assign(p,{x:180,y:150,hp:50});advance(h,2)
 assert.ok(p.hp>55&&p.hp<57)
 const s=quiet(5),q=s.players[0]
 Object.assign(q,{x:450,y:200})
 assert.equal(train(s),null)
 advance(s,12);assert.ok(train(s).warn);assert.equal(q.hp,100)
 advance(s,2.5);assert.ok(q.hp<=65&&q.hp>=60)
})
