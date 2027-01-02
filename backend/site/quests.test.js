const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Nhiệm vụ nhận thưởng vào ví chung, giao hàng trừ kho và khách không thấy',t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const now=1_800_000_000_000,api={quests:require('./quests')(db,()=>now)}
 for(const k of ['town','farm'])api[k]=require('../games/'+k+'/'+k)(db,()=>now)
 function call(game,op='sync',data={},status=200,id='A'){
  let r
  api[game](op,data,id,(v,s=200)=>{assert.equal(s,status,v.error);r=v})
  return r
 }
 const set=(table,path,v)=>db.prepare(`UPDATE ${table} SET data=json_set(data,'${path}',json(?))`).run(JSON.stringify(v))
 call('quests','sync',{},404)
 call('quests','sync',{},403,'')
 const {code}=call('town');call('farm')
 const first=call('quests')
 const version=()=>db.prepare('SELECT version FROM towns').get().version,v=version()
 assert.equal(call('quests').waiting,0);assert.equal(version(),v)
 call('quests','claim',{rev:first.rev,key:'farm'},400)
 set('farms','$.got',{0:99})
 assert.equal(call('quests').waiting,2)
 const before=call('farm').farm.coins
 const r=call('quests','claim',{rev:first.rev,key:'farm'})
 call('quests','claim',{rev:first.rev,key:'farm'},409)
 call('quests','claim',{rev:r.rev,key:'farm'},400)
 assert.equal(call('farm').farm.coins,before+60)
 const taken=call('quests','take',{rev:r.rev,value:0}),[i,n]=taken.deals.on.items[0]
 const bag=call('farm').farm.bag;bag[i]=n+2
 set('farms','$.bag',bag)
 const given=call('quests','give',{rev:taken.rev})
 assert.equal(given.deals.on?.given[0]??n,n)
 assert.equal(call('farm').farm.bag[i],2)
 const guest=call('town','sync',{code},200,'B')
 assert.equal('quest' in guest.g,false)
})
