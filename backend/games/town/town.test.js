const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')

function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=10000
 function call(game,op='sync',data={},status=200,id='A'){
  const api=require('../'+game+'/'+game)(db,()=>now)
  let r
  api(op,data,id,(v,s=200)=>{assert.equal(s,status,v.error);r=v})
  return r
 }
 call('farm')
 db.exec("UPDATE farms SET data=json_set(data,'$.bag[10]',4)")
 return {db,call,wait:()=>now+=40000}
}
test('Xây nhà, thu tiền và cập nhật dân số cho cửa hàng',t=>{
 const {call,wait}=setup(t)
 const before=call('farm').farm.coins
 const {code,g}=call('town')
 assert.equal(g.coins,before+180)
 const build={rev:0,p:24,kind:'house'}
 call('town','build',build)
 call('town','build',build,409)
 assert.equal(call('farm').farm.coins,before+140)
 wait();wait()
 const result=call('town','collect',{rev:1}).g
 assert.equal(result.coins,before+144)
 assert.equal(call('farm').farm.coins,result.coins)
 assert.equal(call('market').g.residents,9)
 assert.equal(call('bistro').f.residents,9)
 const guest=call('town','sync',{code},200,'B')
 assert.equal(guest.owner,false)
 for(const k of ['coins','tax','rent'])assert.equal(k in guest.g,false)
 call('town','rate',{code,rate:3,rev:2},403,'B')
})
for(const source of ['farm','factory'])test('Giao một lần từ '+source,t=>{
 const {call,db,wait}=setup(t)
 call('town')
 call('factory')
 db.exec("UPDATE factories SET data=json_set(data,'$.bag[16]',2)")
 call('freight','dispatch',{rev:0,source,target:'town',i:source==='farm'?10:16,count:2,path:[5,0]})
 wait()
 const coins=call('freight','finish',{rev:1}).g.coins
 call('freight','finish',{rev:1},409)
 const {g}=call('town')
 assert.equal(g.coins,coins)
 assert.equal(g.delivered,2)
 assert.equal(g.food,source==='farm'?30:18)
 assert.equal(g.goods,source==='farm'?10:22)
})
