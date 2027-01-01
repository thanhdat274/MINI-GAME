const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const shift=300000
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=1_800_000_000_000
 const api={staff:require('./staff')(db,()=>now)}
 for(const k of ['town','farm','factory'])api[k]=require('../games/'+k+'/'+k)(db,()=>now)
 function call(game,op='sync',data={},status=200,id='A'){
  let r
  api[game](op,data,id,(v,s=200)=>{assert.equal(s,status,v.error);r=v})
  return r
 }
 const rich=n=>db.prepare("UPDATE towns SET data=json_set(data,'$.coins',?)").run(n)
 return {db,call,rich,staff:api.staff,skip:ms=>now+=ms}
}
test('Thuê bằng ví chung, làm bù khi mở trò khác và ghi sổ',t=>{
 const {db,call,rich,staff,skip}=setup(t)
 call('staff','hire',{rev:0,key:'farm'},404)
 call('town');call('farm');rich(5000)
 assert.deepEqual(call('staff').open.sort(),['farm','town'])
 call('staff','hire',{rev:0,key:'port'},400)
 const before=call('town').g.coins
 const r=call('staff','hire',{rev:0,key:'farm'})
 assert.equal(r.c.staff.farm.lv,1)
 assert.equal(call('town').g.coins,before-150)
 call('staff','hire',{rev:0,key:'farm'},409)
 call('staff','hire',{rev:1,key:'farm'})
 const version=db.prepare('SELECT version FROM farms').get().version
 assert.equal(staff.catchUp('A'),false)
 assert.equal(staff.catchUp('B'),false)
 skip(shift)
 assert.equal(staff.catchUp('A'),true)
 assert.equal(staff.catchUp('A'),false)
 assert.equal(db.prepare('SELECT version FROM farms').get().version,version+1)
 assert.ok(call('farm').farm.plots.every(Boolean))
 assert.equal(call('staff').c.log.farm.did['Gieo hạt'],4)
 const {c}=call('staff','toggle',{rev:2,key:'farm'})
 assert.equal(c.staff.farm.on,false)
 skip(shift*5)
 assert.equal(staff.catchUp('A'),false)
 assert.ok(db.prepare("SELECT SUM(expense) AS n FROM business_ledger WHERE game='town'").get().n>=550)
})
test('Yêu cầu lạ bị từ chối và không đổi dữ liệu',t=>{
 const {db,call,rich}=setup(t)
 call('town');rich(100)
 const row=()=>JSON.stringify(db.prepare('SELECT * FROM towns').get())
 const old=row()
 call('staff','hire',{rev:0,key:'town'},400)
 call('staff','hire',{rev:0,key:'__proto__'},400)
 call('staff','fire',{rev:0,key:'town'},400)
 call('staff','keep',{rev:0,value:1e9},400)
 call('staff','sync',{},403,'')
 assert.equal(row(),old)
})
