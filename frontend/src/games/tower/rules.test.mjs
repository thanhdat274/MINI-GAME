import test from 'node:test'
import assert from 'node:assert/strict'
import {create,advance,act,maps,routes,branches,won,preview,isBoss,weeklyRules,allowed} from './rules.mjs'
test('Xây, nâng cấp, bán, chặn lệnh cũ',()=>{
 const g=create()
 const cmd={op:'build',i:0,kind:0}
 assert.equal(act(g,cmd),'')
 assert.ok(act(g,cmd))
 assert.equal(g.gold,180)
 const upgrade={op:'upgrade',i:0,id:1,level:1}
 assert.equal(act(g,upgrade),'')
 assert.ok(act(g,upgrade))
 assert.equal(g.gold,105)
 assert.equal(act(g,{op:'sell',i:0,id:1,level:2}),'')
 assert.equal(g.gold,199)
})
test('Đóng băng, hồi chiêu và lửa',()=>{
 const g=create()
 act(g,{op:'wave',wave:0});advance(g,.1)
 const d=g.mobs[0].d
 assert.equal(act(g,{op:'ice'}),'')
 advance(g,1)
 assert.equal(g.mobs[0].d,d)
 assert.ok(act(g,{op:'ice'}))
 assert.equal(act(g,{op:'fire'}),'')
 assert.equal(g.mobs.length,0)
 assert.ok(g.kills>0)
})
test('Mất thành nếu không xây',()=>{
 const g=create()
 for(let wave=0;wave<3;wave++){act(g,{op:'wave',wave});advance(g,100)}
 assert.equal(g.phase,'loss')
})
test('Ô xây không đè lên đường hoặc lên nhau',()=>{
 maps.forEach((m,id)=>m.pads.forEach(([x,y],i)=>{
  for(const path of routes(id))for(let j=1;j<path.length;j++){
   const [a,b]=path[j-1],[u,v]=path[j],f=Math.max(0,Math.min(1,((x-a)*(u-a)+(y-b)*(v-b))/((u-a)**2+(v-b)**2)))
   if(id>2)assert.ok(Math.hypot(a+(u-a)*f-x,b+(v-b)*f-y)>=50,m.name+' ô '+(i+1))
  }
  m.pads.forEach(([u,v],j)=>j>i&&assert.ok(Math.hypot(u-x,v-y)>=54,m.name+' '+(i+1)+'-'+(j+1)))
 }))
})
test('Mọi bản đồ đủ 12 đợt, 3 boss và lưu giữa ván',()=>{
 for(let id=0;id<maps.length;id++){
  let g=create(id)
  const bosses=new Set(),kinds=new Set()
  for(let wave=0;wave<12;wave++){
   for(const [i,kind] of [[5,1],[2,0],[6,2],[8,4],[3,3],[1,0],[9,1],[10,4],[4,2],[11,4],[0,3],[7,0]])act(g,{op:'build',i,kind})
   g.towers.forEach((t,i)=>t&&act(g,{op:'upgrade',i,id:t.id,level:t.level}))
   assert.equal(act(g,{op:'wave',wave}),'')
   g=JSON.parse(JSON.stringify(g))
   for(let j=0;j<100&&g.phase==='fight';j++){
    advance(g,1)
    for(const e of g.mobs)if(isBoss(e.kind)){bosses.add(g.wave);kinds.add(e.kind)}
   }
  }
  assert.deepEqual([...bosses],[4,8,12]);assert.deepEqual([...kinds],[3,8,9])
  assert.equal(g.phase,'win')
 }
})

test('Tiến hóa tháp, dơi né pháo, slime tách đôi, vô tận',()=>{
 for(let kind=0;kind<5;kind++)for(const branch of [0,1]){
  const g=create(0,{endless:true});g.gold=9999
  act(g,{op:'build',i:2,kind})
  const id=g.towers[2].id
  for(const level of [1,2])assert.equal(act(g,{op:'upgrade',i:2,id,level}),'')
  assert.ok(act(g,{op:'upgrade',i:2,id,level:3}))
  assert.equal(act(g,{op:'upgrade',i:2,id,level:3,branch}),'')
  assert.ok(act(g,{op:'upgrade',i:2,id,level:4,branch}))
  g.wave=8;act(g,{op:'wave',wave:8});advance(g,8)
  assert.ok(g.mobs.every(e=>Number.isFinite(e.hp)),branches[kind][branch][0])
 }
 const g=create(0,{endless:true})
 g.gold=9999;act(g,{op:'build',i:2,kind:1})
 g.wave=12;act(g,{op:'wave',wave:12});g.remaining=0
 const [x,y]=maps[0].pads[2],bat={id:900,kind:4,hp:9,max:9,d:0,lane:0,x,y,slow:0,freeze:9,curse:0,speed:0}
 g.mobs=[bat];g.towers[2].cool=0
 g.mobs[0].d=200;advance(g,.04);assert.equal(bat.hp,9)
 g.mobs=[{...bat,kind:6,hp:1,max:100}];act(g,{op:'fire'})
 assert.equal(g.mobs.filter(e=>e.kind===7).length,2)
 g.mobs=[];advance(g,.04)
 assert.equal(g.phase,'build');assert.ok(won(g))
 assert.ok(preview(7).includes(6))
})

test('thử thách tuần: cấm tháp, ngân khố cạn, trùm nối trùm và tái tạo được sau khi lưu',()=>{
  const banned=weeklyRules.findIndex(r=>r[3].ban),g=create(0,{rule:banned,week:5})
  assert.equal(allowed(g,1),false);assert.equal(allowed(g,0),true)
  assert.equal(create(0,{rule:2,week:5}).gold,180)
  const many=create(0,{rule:3,week:5})
  assert.ok(preview(2,many).some(isBoss));assert.ok(!preview(2,create(0)).some(isBoss))
  assert.equal(JSON.parse(JSON.stringify(many)).rule,3)
  assert.equal(create(0).rule,undefined)
})
test('Rồng lửa làm tê liệt tháp, Chúa sói gọi bầy',()=>{
  for(const [w,kind] of [[8,8],[12,9]]){
    const g=create(0);g.life=1e6;g.gold=1e6;g.wave=w-1
    for(let i=0;i<8;i++)act(g,{op:'build',i,kind:0})
    for(const t of g.towers)if(t)t.cool=1e9
    act(g,{op:'wave',wave:w-1})
    let seen=false,stun=false,wolves=0
    for(let i=0;i<20*70;i++){advance(g,.05);if(g.mobs.some(m=>m.kind===kind))seen=true;wolves=Math.max(wolves,g.mobs.filter(m=>m.kind===1).length);if(g.towers.some(t=>t?.stun>0))stun=true}
    assert.ok(seen);assert.ok(kind===9?stun:wolves>1)
  }
})
