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
 const build={rev:0,p:82,kind:'house'}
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
test('Nâng nhà, đặt mục tiêu và giấu chúng với khách',t=>{
 const {call,db}=setup(t)
 db.exec("UPDATE farms SET data=json_set(data,'$.coins',900)")
 const {code}=call('town')
 let r=call('town','improve',{rev:0,p:104})
 assert.equal(r.g.lv[104],1)
 assert.equal(r.g.coins,1020)
 r=call('town','goal',{rev:1,title:'Mua tàu',amount:3000})
 assert.deepEqual(r.g.goal,{name:'Mua tàu',amount:3000})
 assert.notEqual(r.g.name,'Mua tàu')
 const guest=call('town','sync',{code},200,'B')
 assert.equal(guest.chain,undefined)
 assert.equal('goal' in guest.g,false)
 assert.equal(guest.g.lv[104],1)
 assert.ok(call('town','sync',{code}).chain.stock.length)
})
test('Kho chung đọc đúng mười bốn trò, chuyển hàng bằng thao tác của từng trò',async t=>{
 const {moveCall}=await import('../../../frontend/src/games/town/logistics.mjs')
 const {call}=setup(t)
 for(const k of ['factory','freight','bistro','market','port','tailor','recycle','energy','build','garage','airport','furniture'])call(k)
 const item=()=>call('town').chain.stock.find(v=>v.id===10)
 const go=(from,to,count)=>{
  const [path,body]=moveCall(from,to,10,count,call('town').chain.revs),[game,op]=path.split('/')
  call(game,op,body)
 }
 assert.deepEqual(item().at,{farm:4})
 go('farm','port',2);go('farm','market',1);go('port','factory',1);go('port','bistro',1)
 assert.deepEqual(item().at,{farm:1,raw:1,market:1,bistro:1})
 assert.equal(item().total,4)
 assert.ok(Object.values(call('town').chain.open).every(Boolean))
})
test('Sổ thu chi ghi mọi khoản, không ghi vốn mở trò, xếp hạng theo ví',t=>{
 const {DatabaseSync}=require('node:sqlite')
 const db=new DatabaseSync(':memory:');t.after(()=>db.close())
 const call=(game,op='sync',data={},id='A')=>{
  let r
  require('../'+game+'/'+game)(db)(op,data,id,(v,s=200)=>{assert.equal(s,200,v.error);r=v})
  return r
 }
 call('farm');call('market');call('bistro')
 call('town','build',{rev:call('town').g.rev,p:82,kind:'park'})
 db.exec("UPDATE farms SET data=json_set(data,'$.bag[0]',10)")
 const before=call('town').g.coins
 call('farm','sell',{rev:0,i:0})
 const gain=call('town').g.coins-before
 call('farm','sync',{},'B');call('town','sync',{nick:'Bình'},'B')
 const f=call('town','finance')
 assert.ok(gain>=40)
 assert.deepEqual(f.hours.map(v=>v.slice(1)).sort(),[['farm',gain,0],['town',0,50]])
 assert.deepEqual(f.days.map(v=>v.slice(1)).sort(),[['farm',gain,0],['town',0,50]])
 assert.equal(f.days[0][0],f.today)
 assert.deepEqual(f.rank.map(v=>[v.place,v.money,v.me,v.name]),[[1,before+gain,true,'Thị trưởng'],[2,300,false,'Bình']])
 call('town','hide',{rev:0,on:true},'B')
 assert.equal(call('town','finance').rank[1].name,'Người chơi ẩn danh')
 assert.equal(call('town','finance',{},'B').rank[1].me,true)
 assert.equal(JSON.stringify(f).includes('owner'),false)
})
