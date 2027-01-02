const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {plan,tours,tourSize,mats,minute}=require('../../../frontend/src/games/airport/rules.mjs')
const others=Object.keys(tours)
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
 return {call,edit,wait:n=>now+=n,at:()=>now}
}
test('Hạ cánh một chuyến thì tiền vào ví chung đúng một lần, không đụng người khác',t=>{
 const {call,wait}=setup(t),before=call('farm').farm.coins
 let g=call('airport').g
 assert.equal(g.coins,before)
 g=call('airport','start',{rev:0,source:'home',size:0}).g
 const id=g.planes[0].id,put=plan(g.planes[0].draft).sol
 call('airport','board',{rev:1,id});call('airport','seat',{rev:2,put:[]},400);call('airport','seat',{rev:2,put});call('airport','land',{rev:3,id},400);wait(4*minute)
 const after=call('airport','land',{rev:3,id}).g
 assert.ok(after.coins>before);assert.equal(after.flown,1)
 call('airport','land',{rev:3,id},409);call('airport','land',{rev:4,id},400)
 assert.equal(call('farm').farm.coins,after.coins);assert.equal(call('garage').g.coins,after.coins)
 assert.equal(call('airport','sync',{},200,'B').g.flown,0);call('airport','sync',{},403,null)
 for(const op of ['constructor','toString',''])call('airport',op,{rev:4},400)
})
test('Khách đặt vé đến từ việc thật của mười hai trò',t=>{
 const {call,edit,wait}=setup(t)
 assert.deepEqual(call('airport').open,[]);call('airport','start',{rev:0,source:'farm',size:0},400)
 for(const k of others)call(k)
 edit('farms','$.xp',60);edit('markets','$.g.customers',11);edit('garages','$.fixed',4);wait(16*minute)
 const r=call('airport')
 assert.equal(r.open.length,12);assert.equal(r.counts.farm,60);assert.equal(r.counts.market,11);assert.equal(r.counts.garage,4);assert.equal(r.counts.town,16)
 call('airport','start',{rev:0,source:'garage',size:0})
})
test('Đưa khách tới cả mười hai trò: trừ đồ dùng, cộng lượt ghé, có giới hạn',t=>{
 const {call,edit,wait}=setup(t)
 call('airport');edit('airports','$.up.store',3);edit('airports','$.bag',mats.map(()=>190))
 call('airport','tour',{rev:0,target:'farm'},400);assert.deepEqual(call('airport').g.bag,mats.map(()=>190))
 for(const k of others)call(k)
 wait(5*minute)
 let rev=0
 for(const k of others){
  const before=call('airport').g.bag,r=call('airport','tour',{rev:rev++,target:k})
  assert.equal(r.tour[k],tourSize(r.g,k),k);assert.deepEqual(r.g.bag,before.map((n,i)=>n-tours[k][2][i]));assert.equal(call('airport').tour[k],r.tour[k],k)
 }
 for(let i=0;i<2;i++)for(const k of ['port','market'])call('airport','tour',{rev:rev++,target:k})
 for(const k of ['port','market'])call('airport','tour',{rev,target:k},400)
 call('airport','tour',{rev,target:'__proto__'},400);call('airport','tour',{rev:0,target:'farm'},409)
 // Các trò vẫn mở bình thường; thu thuế ở thị trấn thì bớt đúng một lượt và được thêm xu.
 for(const k of others)call(k)
 const w=call('town').g,coins=w.coins
 call('town','collect',{rev:w.rev});const r=call('airport')
 assert.equal(r.tour.town,tourSize(r.g,'town')-1);assert.equal(r.g.coins,coins+w.tax+w.rent+10)
})
test('Hàng tái chế thật đổi thành đồ dùng',t=>{
 const {call,edit}=setup(t)
 call('airport');call('airport','swap',{rev:0,k:0,count:1},400)
 call('recycle');edit('recycles','$.bag[31]',3)
 const before=call('airport');assert.equal(before.green[0],3)
 const r=call('airport','swap',{rev:0,k:0,count:2})
 assert.equal(r.green[0],1);assert.equal(r.g.bag[1],before.g.bag[1]+6);assert.equal(call('recycle').g.bag[31],1)
 for(const bad of [{k:0,count:2},{k:9,count:1},{k:'0',count:1},{k:0,count:0},{k:0,count:.5},{k:0,count:50}])call('airport','swap',{rev:1,...bad},400)
 assert.equal(call('recycle').g.bag[31],1)
})
