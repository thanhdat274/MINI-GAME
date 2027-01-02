const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {shelfId}=require('../../../frontend/src/games/farm/supply.mjs')
const {deck,quote,held,room}=require('../../../frontend/src/games/port/rules.mjs')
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
 db.exec("UPDATE farms SET data=json_set(data,'$.bag[0]',10)")
 return {db,call,wait:(n=30000)=>now+=n}
}
test('Nhập từ trại và nhà máy, không nhập trùng, không lấy hàng người khác',t=>{
 const {db,call}=setup(t)
 call('factory')
 db.exec("UPDATE factories SET data=json_set(data,'$.bag[16]',3)")
 call('port')
 const data={source:'farm',i:0,count:4,rev:0}
 call('port','import',data,400,'B')
 call('port','import',{...data,count:-1},400)
 call('port','import',{...data,count:'4'},400)
 call('port','import',{...data,source:'x'},400)
 call('port','import',data)
 call('port','import',data,409)
 assert.equal(call('port','import',{source:'factory',i:16,count:3,rev:1}).g.bag[16],3)
 assert.equal(call('farm').farm.bag[0],6)
 assert.equal(call('factory').g.bag[16],0)
 assert.equal(call('port').g.bag[0],8)
})
test('Cho tàu xuất bến, tiền vào ví chung đúng một lần',t=>{
 const {call,wait}=setup(t)
 const before=call('farm').farm.coins
 assert.equal(call('port').g.coins,before)
 const s=call('port','dock',{i:0,rev:0}).g.ships[0]
 const load=deck(s).solution,q=quote(s,load)
 call('port','sail',{id:s.id,load,rev:0},400,'B')
 call('port','sail',{id:s.id,load,rev:1})
 call('port','sail',{id:s.id,load,rev:1},409)
 call('port','collect',{id:s.id,rev:2},400)
 wait(600000)
 assert.equal(call('port','collect',{id:s.id,rev:2}).g.coins,before+q.pay)
 call('port','collect',{id:s.id,rev:3},400)
 for(const [game,key] of [['factory','g'],['freight','g']])assert.equal(call(game)[key].coins,before+q.pay)
 assert.equal(call('farm').farm.coins,before+q.pay)
})
test('Giao từ cảng tới cả bốn nơi, lần đầu mở tiệm cộng vốn một lần',t=>{
 const {call}=setup(t)
 const coins=call('port').g.coins
 const go=(target,rev,status)=>call('port','transfer',{target,i:0,count:1,rev},status)
 go('town',0,400);go('factory',0,400);go('__proto__',0,400)
 assert.equal(go('market',0).g.coins,coins+140)
 assert.equal(go('bistro',1).g.coins,coins+440)
 const shelf=call('market').g.inventory[shelfId[0]]
 assert.equal(shelf.fromPort,1);assert.equal(shelf.fromFarm,undefined)
 assert.equal(call('bistro').f.pantry[0],1)
 call('town');call('factory')
 go('town',2);go('factory',3)
 assert.equal(call('town').g.food,24)
 assert.equal(call('factory').g.raw[0],3)
 assert.equal(call('port').g.bag[0],0)
 assert.equal(call('port').g.coins,call('market').g.money)
})
test('Xe tải chở vào kho cảng và từ kho cảng đi, trả hàng khi kho đầy',t=>{
 const {db,call,wait}=setup(t)
 const trip={target:'harbor',source:'farm',i:0,count:3,rev:0,path:[5,6,7,8,9]}
 call('freight','dispatch',trip,400)
 call('port')
 call('freight','dispatch',{...trip,path:[5,6,11,12,13,8,9]})
 wait()
 const {g}=call('port')
 db.prepare("UPDATE ports SET data=json_set(data,'$.bag[1]',?)").run(room(g)-held(g))
 call('freight','finish',{rev:1},400)
 db.exec("UPDATE ports SET data=json_set(data,'$.bag[1]',0)")
 call('freight','finish',{rev:1})
 assert.equal(call('port').g.bag[0],7)
 const out={target:'market',source:'harbor',i:0,count:2,rev:2,path:[5,10,11,12,13,14]}
 call('freight','dispatch',out)
 assert.equal(call('port').g.bag[0],5)
 call('freight','cancel',{rev:3})
 assert.equal(call('port').g.bag[0],7)
 call('freight','dispatch',{...out,target:'harbor',rev:4},400)
})
test('Dân số tăng thì có thêm tàu, nhiệm vụ đọc mốc thật của các trò',t=>{
 const {db,call}=setup(t)
 assert.equal(call('port').pop,0)
 call('port','dock',{i:3,rev:0},400)
 call('town')
 db.exec("UPDATE towns SET data=json_set(data,'$.pop',45)")
 call('port','dock',{i:3,rev:0})
 call('port','quest',{rev:1})
 for(const k of ['factory','freight','bistro','market','tailor','recycle','energy','build','garage','airport','furniture'])call(k)
 db.exec(`UPDATE farms SET data=json_set(data,'$.xp',99);UPDATE factories SET data=json_set(data,'$.made',9);
 UPDATE freights SET data=json_set(data,'$.done',9);UPDATE bistros SET data=json_set(data,'$.served',9);
 UPDATE markets SET data=json_set(data,'$.g.customers',9);UPDATE towns SET data=json_set(data,'$.delivered',9);
 UPDATE tailors SET data=json_set(data,'$.sewn',9);UPDATE recycles SET data=json_set(data,'$.loads',9);UPDATE energies SET data=json_set(data,'$.lit',9);UPDATE builders SET data=json_set(data,'$.built',9);UPDATE garages SET data=json_set(data,'$.fixed',9);UPDATE airports SET data=json_set(data,'$.flown',9);UPDATE furnitures SET data=json_set(data,'$.crafted',9)`)
 call('port','quest',{rev:2},400)
 db.exec("UPDATE ports SET data=json_set(data,'$.sent',1)")
 const before=call('port').g.coins
 assert.equal(call('port','quest',{rev:2}).g.coins,before+180)
})
