const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {shelfId}=require('../../../frontend/src/games/farm/supply.mjs')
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
const job={op:'produce',i:0,recipe:0,count:1}
test('Nhập trực tiếp, không dùng hàng của người khác, không nhập trùng và nâng cấp qua ví',t=>{
 const {call}=setup(t)
 const data={i:10,count:2,rev:0}
 call('factory','import',data,400,'B')
 call('factory','import',{...data,count:-2},400)
 call('factory','import',data)
 call('factory','import',data,409)
 assert.equal(call('farm').farm.bag[10],2)
 assert.equal(call('factory').g.raw[10],2)
 call('factory','upgrade',{i:0,rev:1})
 assert.equal(call('farm').farm.coins,25)
 assert.equal(call('freight').g.coins,25)
 call('factory','upgrade',{i:0,rev:2},400)
})
for(const target of ['market','bistro'])test('Trại → xe → nhà máy → xe → '+target,t=>{
 const {call,wait}=setup(t)
 call('freight','dispatch',{rev:0,target:'factory',i:10,count:2,path:[5,10]})
 wait()
 call('freight','finish',{rev:1})
 const f=call('factory').g
 assert.equal(f.raw[10],2)
 call('factory','produce',{...job,rev:f.rev})
 wait()
 const path=target==='market'?[5,10,11,12,13,14]:[5,6,7,8,9,4]
 const cargo={source:'factory',target,rev:2,i:16,count:1,path}
 call('freight','dispatch',cargo)
 assert.equal(call('factory').g.bag[16],0)
 call('freight','cancel',{rev:3})
 assert.equal(call('farm').farm.bag[16],0)
 assert.equal(call('factory').g.bag[16],1)
 call('freight','dispatch',{...cargo,rev:4})
 wait()
 const receipt=call('freight','finish',{rev:5}).g
 call('freight','finish',{rev:5},409)
 const final=call('factory').g
 assert.equal(final.shipped,1)
 assert.equal(final.coins,receipt.coins)
 assert.equal(call('farm').farm.coins,receipt.coins)
 if(target==='market'){
  const shop=call('market').g,i=shelfId[16]
  assert.equal(shop.inventory[i].back,1)
  assert.equal(shop.inventory[i].fromFactory,1)
  assert.equal(call('market','stock',{i,rev:shop.rev}).g.inventory[i].shelf,1)
 }else{
  const kitchen=call('bistro').f
  assert.equal(kitchen.pantry[16],1)
  assert.equal(kitchen.lastSupply.source,'factory')
 }
})
