const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {board,turn,gives}=require('../../../frontend/src/games/energy/rules.mjs')
const freight=require('../../../frontend/src/games/freight/rules.mjs')
const farm=require('../../../frontend/src/games/farm/rules.mjs')
const factory=require('../../../frontend/src/games/factory/rules.mjs')
const port=require('../../../frontend/src/games/port/rules.mjs')
const others=['farm','factory','freight','bistro','market','port','tailor','recycle','town']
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
 return {db,call,edit,wait:n=>now+=n}
}
const solve=g=>{const b=board(g.job);return b.wires.flatMap(i=>{let k=0;while(turn(b.first[i],k)!==b.goal[i])k++;return Array(k).fill(i)})}
test('Nối đúng thì tiền vào ví chung đúng một lần, không đụng người khác',t=>{
 const {call}=setup(t),before=call('farm').farm.coins
 let g=call('energy').g
 assert.equal(g.coins,before)
 g=call('energy','pick',{rev:0,source:'home'}).g
 const moves=solve(g)
 call('energy','wire',{rev:1,moves:[]},400)
 const after=call('energy','wire',{rev:1,moves}).g
 assert.ok(after.coins>before);assert.equal(after.lit,1)
 call('energy','wire',{rev:1,moves},409);call('energy','wire',{rev:2,moves},400)
 assert.equal(call('farm').farm.coins,after.coins)
 assert.equal(call('energy','sync',{},200,'B').g.lit,0)
 call('energy','sync',{},403,null)
 for(const op of ['constructor','toString',''])call('energy',op,{rev:2},400)
})
test('Khu cần nối điện sinh ra từ việc thật của chín trò',t=>{
 const {call,edit,wait}=setup(t)
 assert.deepEqual(call('energy').open,[])
 call('energy','pick',{rev:0,source:'farm'},400)
 for(const k of others)call(k)
 edit('farms','$.xp',60);edit('markets','$.g.customers',11);edit('recycles','$.loads',4)
 wait(16*minute)
 const r=call('energy')
 assert.equal(r.open.length,9);assert.equal(r.counts.farm,60);assert.equal(r.counts.market,11);assert.equal(r.counts.recycle,4);assert.equal(r.counts.town,16)
 call('energy','pick',{rev:0,source:'recycle'})
})
test('Cấp điện cho cả chín trò: trừ pin, cộng lượt, có trần, trò chưa mở thì báo',t=>{
 const {call,edit}=setup(t)
 call('energy');edit('energies','$.up.cell',3);edit('energies','$.cell',3000)
 call('energy','give',{rev:0,target:'farm'},400)
 for(const k of others)call(k)
 let rev=0,left=300
 for(const k of others){
  const r=call('energy','give',{rev:rev++,target:k})
  left-=gives[k][2]
  assert.equal(r.gifts[k],gives[k][3],k);assert.equal(Math.floor(r.g.cell/10),left);assert.equal(call('energy').gifts[k],gives[k][3],k)
 }
 edit('energies','$.cell',3000)
 for(let n=0;n<2;n++)call('energy','give',{rev:rev++,target:'port'})
 call('energy','give',{rev,target:'port'},400);call('energy','give',{rev,target:'__proto__'},400)
 edit('energies','$.cell',50);call('energy','give',{rev,target:'farm'},400)
})
test('Ủ nhiên liệu từ rác hữu cơ và nông sản thật',t=>{
 const {call,edit}=setup(t)
 call('energy');call('energy','brew',{rev:0,from:'recycle',count:1},400)
 call('farm');call('recycle');edit('farms','$.bag[0]',5);edit('recycles','$.raw[0]',6)
 assert.equal(call('energy').waste.organic,6);assert.equal(call('energy').waste.farm[0],5)
 let r=call('energy','brew',{rev:0,from:'recycle',count:3})
 assert.equal(r.g.fuel,30);assert.equal(r.waste.organic,0);assert.equal(call('recycle').g.raw[0],0)
 r=call('energy','brew',{rev:1,from:'farm',i:0,count:2})
 assert.equal(r.waste.farm[0],1);assert.equal(r.g.fuel,50)
 for(const bad of [{from:'farm',i:0,count:1},{from:'farm',i:99,count:1},{from:'farm',i:'length',count:1},{from:'recycle',count:1},{from:'x',count:1},{from:'farm',i:0,count:0},{from:'farm',i:0,count:99}])call('energy','brew',{rev:2,...bad},400)
 assert.equal(call('farm').farm.bag[0],1);assert.equal(call('energy').g.fuel,50)
})
test('Trạm phát tự chạy khi vắng mặt, lưu lại đúng khi bán điện',t=>{
 const {call,edit,wait}=setup(t)
 call('energy');edit('energies','$.plants[1]',{kind:'bio',lv:1,clean:1e9});edit('energies','$.fuel',400);edit('energies','$.cell',0)
 wait(20*minute)
 const r=call('energy');assert.ok(r.g.cell>=140);assert.equal(r.g.fuel,380)
 const sold=call('energy','sell',{rev:0,count:10});assert.equal(sold.g.cell,r.g.cell-100)
 assert.equal(call('energy').g.cell,sold.g.cell)
})
test('Điện có tác dụng thật và tự trừ lượt trong từng trò',()=>{
 const t=1e9,a=farm.fresh('A');farm.upgrade(a)
 const b=structuredClone(a);b.power=2
 farm.play(a,'plant',0,0,t,true);farm.play(b,'plant',0,0,t,true)
 assert.ok(b.plots[0].ready-t<(a.plots[0].ready-t)*.81);assert.equal(b.power,1)
 const g=freight.fresh(),slow=freight.quote(g,[5,0],1).duration;g.power=1
 const q=freight.quote(g,[5,0],1);assert.ok(q.power&&q.duration<slow)
 const m=factory.fresh('A');m.power=1;m.raw=m.raw.map(()=>20);m.bag=m.bag.map(()=>20)
 const k=factory.formulas.findIndex(r=>r.line===0)
 factory.act(m,{op:'produce',i:0,recipe:k,count:1},t);assert.equal(m.power,0)
 factory.act(m,{op:'produce',i:0,recipe:k,count:1},t);factory.act(m,{op:'cancel',i:0,recipe:m.lines[0].queue[1].start},t)
 assert.equal(m.power,0)
 const quay=port.fresh(1),ship=quay.ships[0]||quay.offers[0],load=port.deck(ship).solution
 assert.ok(port.quote(ship,load,t,false,true).pay>port.quote(ship,load,t).pay)
})
