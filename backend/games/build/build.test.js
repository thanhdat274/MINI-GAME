const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {plan,wings,wingNeed,mats}=require('../../../frontend/src/games/build/rules.mjs')
const freight=require('../../../frontend/src/games/freight/rules.mjs')
const farm=require('../../../frontend/src/games/farm/rules.mjs')
const factory=require('../../../frontend/src/games/factory/rules.mjs')
const port=require('../../../frontend/src/games/port/rules.mjs')
const tailor=require('../../../frontend/src/games/tailor/rules.mjs')
const recycle=require('../../../frontend/src/games/recycle/rules.mjs')
const energy=require('../../../frontend/src/games/energy/rules.mjs')
const town=require('../../../frontend/src/games/town/rules.mjs')
const others=['farm','factory','freight','bistro','market','port','tailor','recycle','energy','garage','airport','furniture','town']
const minute=60000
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
 return {call,edit,wait:n=>now+=n}
}
test('Xây xong một nhà thì tiền vào ví chung đúng một lần, không đụng người khác',t=>{
 const {call,wait}=setup(t),before=call('farm').farm.coins
 let g=call('build').g
 assert.equal(g.coins,before)
 g=call('build','start',{rev:0,source:'home',size:0}).g
 const id=g.sites[0].id
 call('build','draw',{rev:1,id},400);wait(2*minute)
 call('build','draw',{rev:1,id});call('build','plan',{rev:2,cells:Array(9).fill(0)},400)
 call('build','plan',{rev:2,cells:plan(g.sites[0].draft).best});call('build','hand',{rev:3,id},400);wait(2*minute)
 const after=call('build','hand',{rev:3,id}).g
 assert.ok(after.coins>before);assert.equal(after.built,1)
 call('build','hand',{rev:3,id},409);call('build','hand',{rev:4,id},400)
 assert.equal(call('farm').farm.coins,after.coins)
 assert.equal(call('build','sync',{},200,'B').g.built,0);call('build','sync',{},403,null)
 for(const op of ['constructor','toString',''])call('build',op,{rev:4},400)
})
test('Đơn đặt xây sinh ra từ việc thật của mười ba trò',t=>{
 const {call,edit,wait}=setup(t)
 assert.deepEqual(call('build').open,[]);call('build','start',{rev:0,source:'farm',size:0},400)
 for(const k of others)call(k)
 edit('farms','$.xp',60);edit('markets','$.g.customers',11);edit('energies','$.lit',4);wait(16*minute)
 const r=call('build')
 assert.equal(r.open.length,13);assert.equal(r.counts.farm,60);assert.equal(r.counts.market,11);assert.equal(r.counts.energy,4);assert.equal(r.counts.town,16)
 call('build','start',{rev:0,source:'energy',size:0})
})
test('Xây thêm tầng cho cả mười ba trò: trừ vật liệu, giữ mãi, trò chưa mở thì báo',t=>{
 const {call,edit}=setup(t)
 call('build');edit('builders','$.up.store',3);edit('builders','$.bag',mats.map(()=>190))
 call('build','wing',{rev:0,target:'farm'},400);assert.deepEqual(call('build').g.bag,mats.map(()=>190))
 for(const k of others)call(k)
 let rev=0
 for(const k of others){
  const before=call('build').g.bag,r=call('build','wing',{rev:rev++,target:k})
  assert.equal(r.floors[k],1,k);assert.deepEqual(r.g.bag,before.map((n,i)=>n-wingNeed(k,0)[i]));assert.equal(call('build').floors[k],1,k)
 }
 edit('farms','$.wing',3); call('build','wing',{rev,target:'farm'},400);call('build','wing',{rev,target:'__proto__'},400)
 // Trò vẫn mở và chơi bình thường sau khi có tầng mới.
 for(const k of others)call(k)
 assert.equal(call('farm').farm.wing,3)
})
test('Hàng tái chế thật đổi thành vật liệu',t=>{
 const {call,edit}=setup(t)
 call('build');call('build','swap',{rev:0,k:0,count:1},400)
 call('recycle');edit('recycles','$.bag[34]',3)
 const before=call('build');assert.equal(before.green[0],3)
 const r=call('build','swap',{rev:0,k:0,count:2})
 assert.equal(r.green[0],1);assert.equal(r.g.bag[1],before.g.bag[1]+16);assert.equal(call('recycle').g.bag[34],1)
 for(const bad of [{k:0,count:2},{k:9,count:1},{k:'0',count:1},{k:0,count:0},{k:0,count:.5},{k:0,count:50}])call('build','swap',{rev:1,...bad},400)
 assert.equal(call('recycle').g.bag[34],1)
})
test('Tầng xây thêm có tác dụng thật trong từng trò',()=>{
 const t=1e9,a=farm.fresh('A');farm.upgrade(a)
 const b={...structuredClone(a),wing:3}
 farm.play(a,'plant',0,0,t,true);farm.play(b,'plant',0,0,t,true);assert.ok(b.plots[0].ready<a.plots[0].ready);assert.equal(b.wing,3)
 const g=freight.fresh(),slow=freight.quote(g,[5,0],1).duration;g.wing=2;assert.ok(freight.quote(g,[5,0],1).duration<slow)
 const k=factory.formulas.findIndex(r=>r.line===0),run=wing=>{const m=factory.fresh('A');m.wing=wing;m.raw=m.raw.map(()=>20);m.bag=m.bag.map(()=>20);factory.act(m,{op:'produce',i:0,recipe:k,count:1},t);return m.lines[0].queue[0].end}
 assert.ok(run(3)<run(0))
 const ship=port.fresh(1).offers[0],load=port.deck(ship).solution;assert.ok(port.quote(ship,load,t,false,false,3).pay>port.quote(ship,load,t).pay)
 const s=tailor.fresh(1);assert.ok(tailor.seconds({...s,wing:3},0)<tailor.seconds(s,0))
 const r=recycle.fresh(1);assert.ok(recycle.seconds({...r,wing:3},0)<recycle.seconds(r,0))
 const e=energy.fresh(1,t),p={kind:'earth',lv:3,clean:t};assert.ok(energy.output({...e,wing:3},p,t)>energy.output(e,p,t))
 const w=town.fresh('A',t);assert.equal(town.stats({...w,wing:3}).happy,town.stats(w).happy+6)
})
