const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {shelfId}=require('../../../frontend/src/games/farm/supply.mjs')
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=5000
 function call(game,op='sync',data={},status=200,id='A'){
  const api=require('../'+game+'/'+game)(db,()=>now)
  let out
  api(op,data,id,(r,s=200)=>{assert.equal(s,status,r.error);out=r})
  return out
 }
 call('farm')
 db.exec("UPDATE farms SET data=json_set(data,'$.bag[0]',5)")
 return {db,call,advance:()=>now+=30000}
}
const trip={target:'market',i:0,count:3,rev:0,path:[5,10,11,12,13,14]}
test('Chuyển hàng thật vào cả hai kho và trả cước một lần cho cùng ví',t=>{
 for(const target of ['market','bistro']){
  const {call,advance}=setup(t)
  const d=target==='market'?trip:{...trip,target,path:[5,0,1,2,3,4]}
  const {g}=call('freight','dispatch',d)
  assert.equal(call('farm').farm.bag[0],2)
  assert.equal(call('freight').g.job.count,3)
  call('freight','dispatch',d,409)
  call('freight','finish',{rev:1},400)
  call('freight','dispatch',d,400,'B')
  advance()
  const after=call('freight','finish',{rev:1}).g
  assert.equal(after.coins,120+g.job.reward+(target==='market'?140:300))
  call('freight','finish',{rev:1},409)
  assert.equal(call('farm').farm.coins,after.coins)
  if(target==='market')assert.equal(call('market').g.inventory[shelfId[0]].back,3)
  else assert.equal(call('bistro').f.pantry[0],3)
  call('freight','improve',{key:'box',rev:2})
  assert.equal(call('farm').farm.coins,after.coins-90)
 }
})
test('Kho đầy vẫn giữ hàng trên xe, cho trả đúng lượng về trại',t=>{
 const {db,call,advance}=setup(t)
 call('market')
 db.exec("UPDATE markets SET data=json_set(data,'$.g.inventory[4].back',100)")
 call('freight','dispatch',trip)
 advance()
 call('freight','finish',{rev:1},400)
 assert.equal(call('freight').g.job.count,3)
 assert.equal(call('farm').farm.bag[0],2)
 call('freight','cancel',{rev:1})
 assert.equal(call('farm').farm.bag[0],5)
 assert.equal(call('farm').farm.coins,260)
 call('freight','cancel',{rev:2},400)
})
