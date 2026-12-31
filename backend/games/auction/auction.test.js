const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,bot,act,advance,view,price,repair,wealth,minimum}=require('../../../frontend/src/games/auction/rules.mjs')
const {catalog,warehouses}=require('../../../frontend/src/games/auction/catalog.mjs')
const play=(g,op,slot,amount)=>act(g,g.turn,{op,slot,amount,rev:g.rev,match:g.match},100)
test('10 kho, 210 món riêng biệt, 5 độ hiếm',()=>{
 assert.equal(new Set(catalog.map(x=>x.name)).size,210)
 assert.equal(warehouses.length,10)
 for(let i=0;i<10;i++)assert.equal(new Set(catalog.filter(x=>x.group===i).map(x=>x.tier)).size,5)
})
test('soi riêng, đấu mù, giới hạn lượt và thời gian',()=>{
 const g=start(2,4,100)
 assert.ok(view(g,0).lot.every(x=>x===null))
 assert.ok(!play(g,'scan',3))
 const h=start(2,5,100)
 assert.ok(play(h,'scan',3))
 assert.ok(!play(h,'scan',4))
 assert.ok(view(h,0).lot[3])
 assert.equal(view(h,1).lot[3],null)
 assert.ok(!advance(h,8099))
 assert.ok(advance(h,8100))
 assert.equal(h.turn,1)
 assert.ok(!act(h,1,{op:'bid',match:1,rev:0,amount:5000},8100))
})
test('trừ giá đúng một lần, mở thùng, sửa, bán và mua hàng',()=>{
 const g=start(2,0,10)
 const p=g.players[0],v=g.bid
 g.lot[0]={id:17,broken:true}
 assert.ok(!play(g,'bid',null,10001))
 assert.ok(!play(g,'bid',null,v-1))
 assert.ok(play(g,'bid',null,v))
 assert.ok(!play(g,'bid',null,v))
 play(g,'pass')
 assert.equal(g.phase,'unpack')
 assert.equal(p.cash,10000-v+300)
 assert.ok(play(g,'open',0))
 assert.ok(!play(g,'open',0))
 const before=wealth(g,p),x=p.items[0],cash=p.cash
 assert.ok(play(g,'fix',0))
 assert.equal(p.cash,cash-repair(x))
 assert.ok(wealth(g,p)>before)
 assert.equal(play(g,'fix',0),false)
 assert.ok(play(g,'sell',0))
 assert.equal(p.sales,price(g,x))
 assert.ok(play(g,'buy'))
 assert.ok(!play(g,'buy'))
 play(g,'next')
 assert.equal(p.items.length,6)
 assert.equal(g.day,2)
})
test('kết thúc cả 7 chế độ và 3 mức bot, không âm tiền',()=>{
 for(let m=0;m<7;m++)for(let l=0;l<3;l++){
  const g=start(4,m,0,1,l,3,m===3)
  for(let k=0;g.phase!=='end'&&k<3000;k++){
   const p=g.players[g.turn]
   if(p.bot)bot(g,100)
   else if(g.phase!=='bid')play(g,'next')
   else if(g.bid<1800&&p.cash>=minimum(g))play(g,'bid',null,minimum(g))
   else play(g,'pass')
  }
  assert.equal(g.phase,'end')
  assert.ok(g.players.every(p=>p.cash>=0))
 }
})
test('phòng đủ 12 người, từ chối xem trộm và trả giá sai lượt, kết quả và chơi lại',()=>{
 const db=new DatabaseSync(':memory:')
 let now=Date.now(),code
 const api=require('./auction')(db,()=>now)
 function call(i,op,d={},status=200){
  let r
  api(op,{code,name:'P'+i,...d},'guest'+i,(v,s=200)=>{assert.equal(s,status,v.error);r=v})
  return r
 }
 code=call(0,'create',{mode:3,days:3}).code
 for(let i=1;i<12;i++)assert.equal(call(i,'join').me,i)
 assert.equal(call(12,'join').me,-1)
 call(1,'start',{},409)
 let g=call(0,'start').game
 const d={op:'scan',slot:4,match:1,rev:0}
 call(12,'move',d,403)
 assert.equal(call(1,'move',d).rejected,true)
 g=call(0,'move',d).game
 assert.ok(g.lot[4])
 assert.equal(call(1,'sync').game.lot[4],null)
 assert.equal(call(12,'sync').game.lot[4],null)
 for(let k=0;k<60&&g.phase!=='end';k++){
  const op=g.phase==='bid'?'pass':'next'
  g=call(g.turn,'move',{op,rev:g.rev,match:1}).game
 }
 assert.equal(g.phase,'end')
 assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='auction'").get().n,12)
 assert.equal(call(0,'start').game.match,2)
 call(0,'leave')
 assert.equal(call(1,'sync').host,1)
 db.close()
})
