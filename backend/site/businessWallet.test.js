const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {total}=require('../../frontend/src/games/market/rules.mjs')
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 let now=5000
 const games={}
 function restart(){
  for(const key of ['farm','bistro','market'])games[key]=require('../games/'+key+'/'+key)(db,()=>now)
 }
 restart()
 function call(game,op='sync',data={},status=200,id='A'){
  let result
  games[game](op,data,id,(r,s=200)=>{assert.equal(s,status,r.error);result=r})
  return result
 }
 function balances(){
  return [call('farm').farm.coins,call('bistro').f.cash,call('market').g.money]
 }
 return {call,balances,db,restart,advance:n=>now+=n}
}
test('Ba số dư cũ cộng đúng một lần, giữ nguyên sau khi khởi động lại',t=>{
 const {call,db,balances,restart}=setup(t)
 call('farm');call('bistro');call('market')
 db.exec(`UPDATE farms SET data=json_set(data,'$.coins',7);
 UPDATE bistros SET data=json_set(data,'$.cash',43);
 UPDATE markets SET data=json_set(data,'$.g.money',50)`)
 assert.deepEqual(balances(),[100,100,100])
 restart()
 assert.deepEqual(balances(),[100,100,100])
 const f=call('farm').farm
 call('farm','expand',{rev:f.rev})
 assert.deepEqual(balances(),[40,40,40])
 call('market','upgrade',{rev:call('market').g.rev,key:'plants'},400)
 assert.equal(call('market','sync',{},200,'B').g.money,140)
})
test('Tiền bán ở cả hai nơi dùng để mua hệ thống tưới, không tính lại doanh thu',t=>{
 const {call,balances,advance}=setup(t)
 call('farm');call('market');call('bistro')
 assert.deepEqual(balances(),[560,560,560])
 let g=call('market').g
 const sale=total(g.bill),bill=g.bill.id
 for(let i=0;i<g.bill.items.length;i++)g=call('market','scan',{i,bill,rev:g.rev}).g
 call('market','pay',{bill,value:g.bill.cash-sale,rev:g.rev})
 assert.equal(call('farm').farm.coins,560+sale)
 advance(98000)
 call('bistro')
 advance(98000)
 const income=call('bistro').f.cash
 assert.ok(income>=900)
 const f=call('farm','build',{i:0,rev:0}).farm
 assert.ok(f.built[0])
 assert.deepEqual(balances(),Array(3).fill(income-900))
 assert.equal(call('market').g.revenue,sale)
})
test('Hai tab đọc cùng một số dư không thể dùng cùng số tiền hai lần',t=>{
 const {call,db,balances}=setup(t)
 call('farm');call('market');call('bistro')
 const row=(table)=>{
  const wallet=require('./businessWallet')(db,table)
  const r=db.prepare('SELECT '+wallet.columns+' FROM '+table).get()
  const state=JSON.parse(r.data)
  return {state,account:wallet.open(r,state,true)}
 }
 const a=row('farms'),b=row('bistros')
 a.state.coins-=500;b.state.cash-=300
 assert.equal(a.account.save('[]'),1)
 assert.equal(b.account.save(),0)
 assert.deepEqual(balances(),[60,60,60])
})
test('Thiết bị khôi phục và người hỗ trợ không tiêu được tiền từ trò khác',t=>{
 const {call}=setup(t)
 const farm=call('farm'),market=call('market')
 call('bistro')
 const linked=call('farm','restore',{key:farm.code+'-'+farm.farm.key},200,'B')
 assert.equal(linked.farm.coins,120)
 call('farm','build',{i:4,rev:0},400,'B')
 const guest=call('market','sync',{code:market.code},200,'B')
 assert.equal(guest.g.money,140)
 call('market','upgrade',{code:market.code,rev:guest.g.rev,key:'cashier'},400,'B')
 assert.equal(call('farm').farm.coins,560)
})
test('Gửi hàng lần đầu mở tiệm và cộng vốn đúng một lần',t=>{
 const {call,db}=setup(t)
 call('farm')
 db.exec("UPDATE farms SET data=json_set(data,'$.bag[0]',2)")
 const send=rev=>call('farm','transfer',{rev,i:0,seed:{target:'market',count:1}}).farm
 assert.equal(send(0).coins,260)
 assert.equal(send(1).coins,260)
 assert.equal(call('market').g.money,260)
})
