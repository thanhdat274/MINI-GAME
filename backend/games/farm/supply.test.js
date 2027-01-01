const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {shelfId,specials}=require('../../../frontend/src/games/farm/supply.mjs')
const {products}=require('../../../frontend/src/games/farm/rules.mjs')
const {goods,total}=require('../../../frontend/src/games/market/rules.mjs')
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=10000
 const clock=()=>now
 const games={farm:require('./farm')(db,clock),market:require('../market/market')(db,clock),bistro:require('../bistro/bistro')(db,clock)}
 function call(game,op='sync',d={},status=200,id='owner'){
  let r
  games[game](op,d,id,(v,s=200)=>{assert.equal(s,status,v.error);r=v})
  return r
 }
 const {farm:f,code}=call('farm')
 f.bag.fill(5)
 db.prepare('UPDATE farms SET data=? WHERE code=?').run(JSON.stringify(f),code)
 const transfer=(i,target,rev,count=1,status=200,id)=>call('farm','transfer',{i,code,rev,seed:{target,count}},status,id)
 return {db,call,transfer,advance:n=>now+=n}
}
test('Mã hàng ở cả ba trò, không đổi mã hàng cũ',()=>{
 assert.equal(new Set(shelfId).size,products.length)
 products.forEach(([,name],i)=>{
  assert.equal(goods[shelfId[i]][1],name)
  assert.equal(Boolean(specials[i]),i!==9)
 })
})
test('Chuyển kho chỉ một lần, bếp nấu và khách thanh toán',t=>{
 const {call,transfer,advance}=setup(t)
 transfer(0,'bistro',0,1,400,'visitor')
 transfer(9,'bistro',0,1,400)
 transfer(0,'bistro',0,-1,400)
 transfer(0,'bistro',0,6,400)
 transfer(0,'bistro',0)
 transfer(0,'bistro',0,1,409)
 assert.equal(call('farm').farm.bag[0],4)
 const {f}=call('bistro')
 assert.equal(f.pantry[0],1)
 const r=call('bistro','cookfarm',{rev:f.rev,i:0})
 assert.equal(r.f.pantry[0],0)
 call('bistro','cookfarm',{rev:r.f.rev,i:0},400)
 advance(90000)
 const after=call('bistro').f
 assert.equal(after.farmSold,1)
 assert.ok(after.farmRevenue>=specials[0][4])
})
test('Kho siêu thị cũ, bán nông sản qua thu ngân và từ chối kho đầy',t=>{
 const {db,call,transfer,advance}=setup(t)
 const {code}=call('market')
 const {g}=JSON.parse(db.prepare('SELECT data FROM markets WHERE code=?').get(code).data)
 g.inventory.length=12
 for(const v of g.inventory){v.back=0;v.shelf=0}
 g.inventory[0].back=100;g.bill=null;g.next=0
 db.prepare('UPDATE markets SET data=? WHERE code=?').run(JSON.stringify({g,guests:[]}),code)
 transfer(14,'market',0,1,400)
 assert.equal(call('farm').farm.bag[14],5)
 transfer(1,'market',0)
 const i=shelfId[1]
 let shop=call('market').g
 assert.equal(shop.inventory[i].back,1)
 call('market','order',{i,value:1,rev:shop.rev},400)
 advance(10000)
 shop=call('market','stock',{i,rev:shop.rev}).g
 assert.equal(shop.bill.items[0].i,i)
 const bill=shop.bill.id,value=shop.bill.cash-total(shop.bill)
 shop=call('market','scan',{i:0,bill,rev:shop.rev}).g
 const paid=call('market','pay',{value,bill,rev:shop.rev}).g
 assert.equal(paid.money,g.money+120+goods[i][3])
 assert.equal(call('farm').farm.coins,paid.money)
 assert.equal(call('farm').farm.bag[1],4)
})
test('Lỗi ghi kho nhận hoàn tác cả trại',t=>{
 const {db,call,transfer}=setup(t)
 db.exec("CREATE TRIGGER fail BEFORE INSERT ON bistros BEGIN SELECT RAISE(ABORT,'test'); END")
 transfer(1,'bistro',0,2,400)
 assert.equal(call('farm').farm.bag[1],5)
 assert.equal(call('farm').farm.rev,0)
})
