const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const farm=require('./farm')
const {fresh,play,level,need,land,stock,crops,grow,cropId,animalId}=require('../../../frontend/src/games/farm/rules.mjs')
test('All crops, animals, upgrades, costs and land cap',()=>{
 const f=fresh('A')
 assert.throws(()=>play(f,'plant',0,5,0,true))
 assert.equal(f.coins,120)
 f.coins=20000
 f.xp=640
 assert.equal(level(f),5)
 for(let i=0;i<3;i++)play(f,'build',i,0,0,true)
 assert.throws(()=>play(f,'build',0,0,0,true))
 for(let i=0;i<5;i++)play(f,'expand',0,0,0,true)
 assert.equal(f.plots.length,24)
 assert.throws(()=>play(f,'expand',0,0,0,true))
 for(const [i,c] of crops.entries()){
  play(f,'plant',i,i,1,true)
  assert.equal(f.plots[i].ready,1+grow(i,1,true))
  assert.throws(()=>play(f,'water',i,0,3,true))
  play(f,'harvest',i,0,1e8,true)
 }
 for(const [i,a] of stock.entries()){
  play(f,'buy',i,0,0,true)
  const money=f.coins
  play(f,'feed',i,0,0,true)
  assert.equal(f.coins,money-Math.ceil(a[4]/2))
  assert.throws(()=>play(f,'feed',i,0,0,true))
  assert.throws(()=>play(f,'collect',i,0,0,true))
  play(f,'collect',i,0,a[3]*1000,true)
 }
 assert.deepEqual(f.bag.map((n,i)=>n===1?i:-1).filter(i=>i>=0),[...crops.map((_,i)=>cropId(i)),...stock.map((_,i)=>animalId(i))].sort((a,b)=>a-b))
 const money=f.coins
 play(f,'sell',-1,0,0,true)
 assert.ok(f.coins>money)
 assert.throws(()=>play(f,'sell',-1,0,0,true))
})
test('Server time, privacy, stale actions, re-opening and 7 visitor limit',()=>{
 const db=new DatabaseSync(':memory:')
 let now=1000,api=farm(db,()=>now)
 function call(id,op,d={},status=200){
  let result
  api(op,{name:'P'+id,...d},'guest'+id,(r,s=200)=>{
   assert.equal(s,status,JSON.stringify(r));result=r
  })
  return result
 }
 const {code}=call(0,'sync')
 call(0,'plant',{code,rev:0,i:0,seed:0})
 call(0,'harvest',{code,rev:1,i:0,now:999999999},400)
 for(let i=1;i<=7;i++){
  const r=call(i,'sync',{code})
  assert.equal(r.farm.coins,undefined)
  assert.equal(r.farm.bag,undefined)
  assert.equal(r.owner,false)
 }
 call(8,'sync',{code},409)
 for(const op of ['plant','sell','harvest','feed','expand','build','daily','buy','collect'])call(2,op,{code,i:0,rev:1},400)
 call(1,'water',{code,rev:1,i:0})
 call(2,'water',{code,rev:1,i:0},409)
 call(2,'leave',{code})
 call(8,'sync',{code})
 now+=60000
 api=farm(db,()=>now)
 assert.equal(call(0,'sync').guests.length,0)
 call(0,'harvest',{code,rev:2,i:0})
 call(0,'sell',{code,rev:3,i:-1})
 assert.equal(call(0,'sync').farm.coins,124)
 call(0,'daily',{code,rev:4})
 call(0,'daily',{code,rev:5},400)
 now=17*3600000
 assert.equal(call(0,'daily',{code,rev:5}).farm.coins,194)
 db.close()
})
test('Không cây nào áp đảo và cấp độ không tăng vọt',()=>{
 const rate=crops.map(([,,cost,seconds,sell])=>(sell-cost)*3600/seconds)
 assert.ok(Math.max(...rate)<rate[0]*1.5)
 assert.ok(rate.every(r=>r>=rate[0]),'Cà rốt miễn phí phải lãi ít nhất')
 // Chỉ trồng cà rốt, tưới và thu ngay khi chín trong 2 giờ.
 const f=fresh('A')
 let five
 for(let now=0;now<7200000;now+=1000){
  f.plots.forEach((p,i)=>{
   if(p&&p.ready<=now)play(f,'harvest',i,0,now,true)
   if(!f.plots[i]){play(f,'plant',i,0,now,true);play(f,'water',i,0,now,true)}
  })
  if(f.bag[0])play(f,'sell',-1,0,now,true)
  if(f.plots.length<24&&f.coins>=land(f))play(f,'expand',0,0,now,true)
  if(level(f)>=5)five??=now
 }
 assert.ok(five>10*60000,'cấp 5 sau '+five/60000+' phút')
 assert.ok(level(f)<20,'cấp '+level(f))
 for(let n=1;n<30;n++){
  assert.equal(level({xp:need(n)}),n)
  if(n>1)assert.equal(level({xp:need(n)-1}),n-1)
 }
})
test('Mã khôi phục mở lại trại ở máy khác, không lộ cho khách',()=>{
 const db=new DatabaseSync(':memory:')
 const api=farm(db,()=>1000)
 function call(id,op,d={},status=200){
  let result
  api(op,{name:'P'+id,...d},'guest'+id,(r,s=200)=>{assert.equal(s,status,JSON.stringify(r));result=r})
  return result
 }
 const a=call(0,'sync'),key=a.code+'-'+a.farm.key
 const own=call(1,'sync')
 assert.equal(JSON.stringify(call(1,'sync',{code:a.code})).includes(a.farm.key),false)
 call(1,'restore',{key:a.code+'-AAAAAAAAAA'},404)
 call(1,'restore',{},404)
 call(1,'plant',{code:a.code,rev:0,i:0,seed:0},400)
 const r=call(1,'restore',{key:' '+key.toLowerCase()})
 assert.equal(r.code,a.code);assert.ok(r.owner&&r.linked)
 assert.equal(call(1,'sync').code,a.code)
 call(1,'plant',{code:a.code,rev:0,i:0,seed:0})
 assert.ok(call(0,'sync').farm.plots[0])
 const back=call(1,'unlink')
 assert.equal(back.code,own.code);assert.equal(back.linked,false)
 assert.equal(call(1,'sync',{code:a.code}).owner,false)
 db.close()
})
