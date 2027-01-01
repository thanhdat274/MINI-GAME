const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {load,answer,firstGreen,wares,gives}=require('../../../frontend/src/games/recycle/rules.mjs')
const {shelfId}=require('../../../frontend/src/games/farm/supply.mjs')
const others=['farm','factory','freight','bistro','market','port','tailor','town']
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
 const stock=n=>edit('recycles','$.bag',wares.map((_,i)=>i>=firstGreen?n:0))
 return {db,call,edit,stock,wait:n=>now+=n}
}
const right=g=>load(g.job).map(answer)
test('Phân loại đúng thì tiền vào ví chung đúng một lần, không đụng người khác',t=>{
 const {call}=setup(t),before=call('farm').farm.coins
 let g=call('recycle').g
 assert.equal(g.coins,before)
 g=call('recycle','pick',{rev:0,source:'home'}).g
 const moves=right(g)
 call('recycle','sort',{rev:1,moves:moves.slice(1)},400)
 const after=call('recycle','sort',{rev:1,moves}).g
 assert.ok(after.coins>before);assert.equal(after.loads,1)
 call('recycle','sort',{rev:1,moves},409)
 call('recycle','sort',{rev:2,moves},400)
 assert.equal(call('farm').farm.coins,after.coins)
 assert.equal(call('recycle','sync',{},200,'B').g.loads,0)
 call('recycle','sync',{},403,null)
 for(const op of ['constructor','toString','']) call('recycle',op,{rev:2},400)
})
test('Rác sinh ra từ việc thật của từng trò',t=>{
 const {call,edit,wait}=setup(t)
 assert.deepEqual(call('recycle').open,[])
 call('recycle','pick',{rev:0,source:'farm'},400)
 for(const k of others)call(k)
 edit('farms','$.xp',60);edit('markets','$.g.customers',11)
 wait(16*60000)
 const r=call('recycle')
 assert.equal(r.open.length,8);assert.equal(r.counts.farm,60);assert.equal(r.counts.market,11)
 assert.ok(r.counts.town>=16)
 const g=call('recycle','pick',{rev:0,source:'market'}).g
 assert.equal(g.job.source,'market')
 call('recycle','pick',{rev:1,source:'farm'},400)
})
test('Gửi hàng xanh tới siêu thị, cảng, thị trấn',t=>{
 const {call,stock}=setup(t),i=firstGreen+2
 call('recycle');stock(6)
 call('recycle','send',{rev:0,target:'port',i,count:2},400)
 for(const bad of [{target:'farm'},{target:'constructor'},{i:22},{i:36},{count:0},{count:7},{count:1.5}])call('recycle','send',{rev:0,target:'market',i,count:1,...bad},400)
 assert.equal(call('recycle','send',{rev:0,target:'market',i,count:2}).g.coins,140)
 const m=call('market').g
 assert.equal(m.inventory[shelfId[i]].fromRecycle,2)
 call('market','stock',{rev:m.rev,i:shelfId[i]})
 call('port');const city=call('town').g
 call('recycle','send',{rev:1,target:'port',i,count:2})
 assert.equal(call('port').g.bag[i],2)
 call('recycle','send',{rev:2,target:'town',i,count:1})
 assert.equal(call('town').g.goods,city.goods+8)
 assert.equal(call('recycle').g.bag[i],1)
})
test('Quà xanh tới đủ bảy trò, có giới hạn và có tác dụng thật',t=>{
 const {call,stock,db}=setup(t)
 call('recycle');stock(40)
 call('recycle','give',{rev:0,target:'farm'},400)
 assert.equal(call('recycle').g.bag[firstGreen],40)
 for(const k of others)call(k)
 const happy=call('town').stats?.happy
 let rev=0
 for(const k of Object.keys(gives))assert.equal(call('recycle','give',{rev:rev++,target:k}).gifts[k],gives[k][4])
 for(const target of ['tailor','constructor',null])call('recycle','give',{rev,target},400)
 call('recycle','give',{rev:rev++,target:'farm'});call('recycle','give',{rev:rev++,target:'farm'})
 call('recycle','give',{rev,target:'farm'},400)
 const r=call('recycle')
 assert.equal(r.gifts.farm,24);assert.equal(r.g.bag[firstGreen],34)
 assert.equal(JSON.parse(db.prepare('SELECT data FROM markets').get().data).g.green,10)
 if(happy!==undefined)assert.ok(call('town').stats.happy>happy)
})
test('Vải vụn thành vải cho xưởng may',t=>{
 const {call,edit}=setup(t)
 call('recycle');edit('recycles','$.raw[5]',9)
 call('recycle','scrap',{rev:0,count:1},400)
 const cloth=call('tailor').g.cloth
 for(const count of [3,0,-1,1.5,null])call('recycle','scrap',{rev:0,count},400)
 assert.equal(call('recycle','scrap',{rev:0,count:2}).g.raw[5],1)
 assert.equal(call('tailor').g.cloth,cloth+6)
})
test('Xe tải chở hàng xanh tới thị trấn, không chở hàng tới nhà máy tái chế',t=>{
 const {call,stock,wait}=setup(t),i=firstGreen
 call('freight');const trip={source:'recycle',target:'town',i,count:2,path:[5,0]}
 call('freight','dispatch',{...trip,rev:0},400)
 call('recycle');stock(5);const goods=call('town').g.goods
 assert.equal(call('freight').heap[i],5)
 call('farm');call('freight','dispatch',{...trip,source:'farm',target:'recycle',i:0,rev:0},400)
 assert.equal(call('freight','dispatch',{...trip,rev:0}).heap[i],3)
 wait(60000)
 call('freight','finish',{rev:1})
 assert.ok(call('town').g.goods>goods)
 assert.equal(call('recycle').g.bag[i],3)
})
test('Trại, nhà máy, xe và tàu được lợi đúng như lời hứa rồi hết lượt',async t=>{
 const load=name=>import('../../../frontend/src/games/'+name+'/rules.mjs')
 const farm=await load('farm'),factory=await load('factory'),freight=await load('freight'),port=await load('port')
 const a=farm.fresh('A'),b=farm.fresh('A'),at=1e9
 b.green=1
 for(const f of [a,b])farm.play(f,'plant',0,0,at,true)
 assert.equal(b.plots[0].ready-at,Math.ceil((a.plots[0].ready-at)*.65));assert.equal(b.green,0)
 const mill=green=>{const g=factory.fresh('A');g.green=green;factory.act(g,{op:'produce',i:3,recipe:factory.formulas.findIndex(r=>r.parts[0][0]===0),count:1},at);return g}
 const plain=mill(0),quick=mill(2)
 assert.equal(quick.green,1)
 assert.ok(JSON.stringify(quick).includes('"green":true')&&!JSON.stringify(plain).includes('"green":true'))
 const g=freight.fresh(),slow=freight.quote(g,[5,0],1)
 g.green=1
 const q=freight.quote(g,[5,0],1)
 assert.equal(q.green,true);assert.ok(q.times.every((v,k)=>Math.abs(v-slow.times[k]*.7)<1e-6))
 const ship=port.fresh(3).offers[0],plan=port.deck(ship).solution
 assert.ok(port.quote(ship,plan,at,true).pay>port.quote(ship,plan,at).pay)
})
