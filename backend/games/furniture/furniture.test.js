const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {plan,rooms,decorNeed,mats,minute}=require('../../../frontend/src/games/furniture/rules.mjs')
const {praise,rates}=require('../../../frontend/src/games/furniture/decor.mjs')
const others=Object.keys(rooms)
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=1e9
 function call(game,op='sync',data={},status=200,id='A'){
  let r
  require('../'+game+'/'+game)(db,()=>now)(op,data,id,(v,s=200)=>{assert.equal(s,status,v.error);r=v})
  return r
 }
 const edit=(table,path,value)=>db.prepare(`UPDATE ${table} SET data=json_set(data,?,json(?)) WHERE owner='A'`).run(path,JSON.stringify(value))
 return {db,call,edit,wait:n=>now+=n}
}
test('Giao một món thì tiền vào ví chung đúng một lần, không đụng người khác',t=>{
 const {call,wait}=setup(t),before=call('farm').farm.coins
 let g=call('furniture').g
 assert.equal(g.coins,before)
 g=call('furniture','start',{rev:0,source:'home',size:0}).g
 const id=g.jobs[0].id,cuts=plan(g.jobs[0].draft).sol
 call('furniture','saw',{rev:1,id});call('furniture','cut',{rev:2,cuts:[]},400);call('furniture','cut',{rev:2,cuts});call('furniture','deliver',{rev:3,id},400);wait(4*minute)
 const after=call('furniture','deliver',{rev:3,id}).g
 assert.ok(after.coins>before);assert.equal(after.crafted,1)
 call('furniture','deliver',{rev:3,id},409);call('furniture','deliver',{rev:4,id},400)
 assert.equal(call('farm').farm.coins,after.coins);assert.equal(call('airport').g.coins,after.coins)
 assert.equal(call('furniture','sync',{},200,'B').g.crafted,0);call('furniture','sync',{},403,null)
 for(const op of ['constructor','toString',''])call('furniture',op,{rev:4},400)
})
test('Đơn đặt hàng đến từ việc thật của mười ba trò',t=>{
 const {call,edit,wait}=setup(t)
 assert.deepEqual(call('furniture').open,[]);call('furniture','start',{rev:0,source:'farm',size:0},400)
 for(const k of others)call(k)
 edit('farms','$.xp',60);edit('markets','$.g.customers',11);edit('airports','$.flown',4);wait(16*minute)
 const r=call('furniture')
 assert.equal(r.open.length,13);assert.equal(r.counts.farm,60);assert.equal(r.counts.market,11);assert.equal(r.counts.airport,4);assert.equal(r.counts.town,16)
 call('furniture','start',{rev:0,source:'airport',size:0})
})
test('Bày nội thất ở cả mười ba trò: trừ vật liệu, lưu mãi, việc thật sinh tiền thuê',t=>{
 const {db,call,edit,wait}=setup(t)
 call('furniture');edit('furnitures','$.up.store',3);edit('furnitures','$.bag',mats.map(()=>190))
 call('furniture','decor',{rev:0,target:'farm'},400);assert.deepEqual(call('furniture').g.bag,mats.map(()=>190));assert.deepEqual(call('furniture').g.decor,{})
 for(const k of others)call(k)
 let rev=0
 for(const k of others){
  const before=call('furniture').g.bag,r=call('furniture','decor',{rev:rev++,target:k})
  assert.equal(r.g.decor[k].n,1,k);assert.deepEqual(r.g.bag,before.map((n,i)=>n-decorNeed[0][i]))
 }
 for(let i=0;i<2;i++)call('furniture','decor',{rev:rev++,target:'port'})
 call('furniture','decor',{rev,target:'port'},400);call('furniture','decor',{rev,target:'__proto__'},400);call('furniture','decor',{rev:0,target:'farm'},409)
 assert.equal(call('port').g.decor,3);assert.equal(JSON.parse(db.prepare('SELECT data FROM markets').get().data).g.decor,1)
 call('furniture','collect',{rev},400)
 // Thị trấn chạy 31 phút là hai lượt, cảng thêm 2 tàu là một lượt.
 edit('ports','$.sent',2);wait(31*minute)
 for(const k of others)call(k)
 // Quán tự phục vụ thêm vài khách trong lúc chờ nên có thể có thêm lượt.
 const food=call('furniture'),extra=rates[1]*Math.floor((food.counts.bistro-food.g.decor.bistro.seen)/praise.bistro[0])
 const coins=food.g.coins,r=call('furniture','collect',{rev})
 assert.equal(r.g.coins,coins+2*rates[1]+rates[3]+extra);assert.equal(call('farm').farm.coins,r.g.coins);call('furniture','collect',{rev:rev+1},400)
})
test('Hàng tái chế thật đổi thành vật liệu',t=>{
 const {call,edit}=setup(t)
 call('furniture');call('furniture','swap',{rev:0,k:0,count:1},400)
 call('recycle');edit('recycles','$.bag[32]',3)
 const before=call('furniture');assert.equal(before.green[0],3)
 const r=call('furniture','swap',{rev:0,k:0,count:2})
 assert.equal(r.green[0],1);assert.equal(r.g.bag[2],before.g.bag[2]+12);assert.equal(call('recycle').g.bag[32],1)
 for(const bad of [{k:0,count:2},{k:9,count:1},{k:'0',count:1},{k:0,count:0},{k:0,count:.5},{k:0,count:50}])call('furniture','swap',{rev:1,...bad},400)
 assert.equal(call('recycle').g.bag[32],1)
})
