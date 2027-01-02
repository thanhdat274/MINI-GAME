const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {plan,cares,mats,minute,hour}=require('../../../frontend/src/games/garage/rules.mjs')
const load=k=>require('../../../frontend/src/games/'+k+'/rules.mjs')
const others=Object.keys(cares)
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
test('Sửa xong một xe thì tiền vào ví chung đúng một lần, không đụng người khác',t=>{
 const {call,wait}=setup(t),before=call('farm').farm.coins
 let g=call('garage').g
 assert.equal(g.coins,before)
 g=call('garage','start',{rev:0,source:'home',size:0}).g
 const id=g.cars[0].id,put=plan(g.cars[0].draft).sol.map(({peg,s})=>({peg,s}))
 call('garage','lift',{rev:1,id});call('garage','gear',{rev:2,put:[]},400);call('garage','gear',{rev:2,put});call('garage','hand',{rev:3,id},400);wait(3*minute)
 const after=call('garage','hand',{rev:3,id}).g
 assert.ok(after.coins>before);assert.equal(after.fixed,1)
 call('garage','hand',{rev:3,id},409);call('garage','hand',{rev:4,id},400)
 assert.equal(call('farm').farm.coins,after.coins);assert.equal(call('build').g.coins,after.coins)
 assert.equal(call('garage','sync',{},200,'B').g.fixed,0);call('garage','sync',{},403,null)
 for(const op of ['constructor','toString',''])call('garage',op,{rev:4},400)
})
test('Xe hỏng đến từ việc thật của mười một trò',t=>{
 const {call,edit,wait}=setup(t)
 assert.deepEqual(call('garage').open,[]);call('garage','start',{rev:0,source:'farm',size:0},400)
 for(const k of others)call(k)
 edit('farms','$.xp',60);edit('markets','$.g.customers',11);edit('builders','$.built',4);wait(16*minute)
 const r=call('garage')
 assert.equal(r.open.length,11);assert.equal(r.counts.farm,60);assert.equal(r.counts.market,11);assert.equal(r.counts.build,4);assert.equal(r.counts.town,16)
 call('garage','start',{rev:0,source:'build',size:0})
})
test('Bảo dưỡng cả mười một trò: trừ đồ nghề, giữ ba giờ, cộng dồn có giới hạn',t=>{
 const {call,edit,wait,at}=setup(t)
 call('garage');edit('garages','$.up.store',3);edit('garages','$.bag',mats.map(()=>190))
 call('garage','care',{rev:0,target:'farm'},400);assert.deepEqual(call('garage').g.bag,mats.map(()=>190))
 for(const k of others)call(k)
 wait(5*minute)
 let rev=0
 for(const k of others){
  const before=call('garage').g.bag,r=call('garage','care',{rev:rev++,target:k})
  assert.equal(r.care[k],at()+3*hour,k);assert.deepEqual(r.g.bag,before.map((n,i)=>n-cares[k][2][i]));assert.equal(call('garage').care[k],at()+3*hour,k)
 }
 for(let i=0;i<3;i++)for(const k of ['port','town'])call('garage','care',{rev:rev++,target:k})
 for(const k of ['port','town']){assert.equal(call('garage').care[k],at()+12*hour);call('garage','care',{rev,target:k},400)}
 call('garage','care',{rev,target:'__proto__'},400)
 // Trò vẫn mở và chơi bình thường khi đang được bảo dưỡng, rồi hết hạn.
 for(const k of others)call(k)
 wait(4*hour);const r=call('garage');assert.ok(r.care.farm<at());assert.equal(r.care.port,at()+8*hour)
 assert.ok(Math.abs(r.care.town-at()-8*hour)<=minute)
})
test('Hàng tái chế thật đổi thành đồ nghề',t=>{
 const {call,edit}=setup(t)
 call('garage');call('garage','swap',{rev:0,k:0,count:1},400)
 call('recycle');edit('recycles','$.bag[32]',3)
 const before=call('garage');assert.equal(before.green[0],3)
 const r=call('garage','swap',{rev:0,k:0,count:2})
 assert.equal(r.green[0],1);assert.equal(r.g.bag[1],before.g.bag[1]+8);assert.equal(call('recycle').g.bag[32],1)
 for(const bad of [{k:0,count:2},{k:9,count:1},{k:'0',count:1},{k:0,count:0},{k:0,count:.5},{k:0,count:50}])call('garage','swap',{rev:1,...bad},400)
 assert.equal(call('recycle').g.bag[32],1)
})
test('Bảo dưỡng có tác dụng thật trong từng trò và hết hạn thì thôi',()=>{
 const t=1e9,care=t+hour,late=t-1
 const farm=load('farm'),run=care=>{const f=farm.fresh('A');farm.upgrade(f);f.care=care;farm.play(f,'plant',0,0,t,true);return f.plots[0].ready}
 assert.ok(run(care)<run(0));assert.equal(run(late),run(0))
 const freight=load('freight'),g=freight.fresh(),trip=care=>freight.quote({...g,care},[5,0],1,t).duration
 assert.ok(trip(care)<trip(0));assert.equal(trip(late),trip(0))
 const factory=load('factory'),k=factory.formulas.findIndex(r=>r.line===0),mill=care=>{const m=factory.fresh('A');m.care=care;m.raw=m.raw.map(()=>20);m.bag=m.bag.map(()=>20);factory.act(m,{op:'produce',i:0,recipe:k,count:1},t);return m.lines[0].queue[0].end}
 assert.ok(mill(care)<mill(0));assert.equal(mill(late),mill(0))
 const port=load('port'),ship=port.fresh(1).offers[0],cargo=port.deck(ship).solution,pay=care=>port.quote(ship,cargo,t,false,false,0,care).pay
 assert.ok(pay(care)>pay(0));assert.equal(pay(late),pay(0))
 const energy=load('energy'),e=energy.fresh(1,t),p={kind:'earth',lv:3,clean:t},watt=care=>energy.output({...e,care},p,t)
 assert.ok(watt(care)>watt(0));assert.equal(watt(late),watt(0))
 const build=load('build'),b=build.fresh(1,t);assert.ok(build.span({...b,care},1,t)<build.span(b,1,t));assert.equal(build.span({...b,care:late},1,t),build.span(b,1,t))
 const town=load('town'),w=town.fresh('A',t);assert.equal(town.stats({...w,care:w.tick+5}).happy,town.stats(w).happy+4);assert.equal(town.stats({...w,care:w.tick}).happy,town.stats(w).happy)
})
