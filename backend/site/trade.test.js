const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {weekEnds}=require('../../frontend/src/games/town/trade.mjs')
const {wares}=require('../../frontend/src/games/tailor/clothes.mjs')
const ids={A:'id-bi-mat-a',B:'id-bi-mat-b',C:'id-bi-mat-c'}
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const clock={now:1_800_000_000_000},api={trade:require('./trade')(db,()=>clock.now),quests:require('./quests')(db,()=>clock.now)}
 for(const k of ['town','farm'])api[k]=require('../games/'+k+'/'+k)(db,()=>clock.now)
 function call(who,op='sync',d={},status=200,game='trade'){
  let r
  api[game](op,d,ids[who],(v,s=200)=>{assert.equal(s,status,v.error||JSON.stringify(v).slice(0,200));r=v})
  for(const id of Object.values(ids))assert.ok(!JSON.stringify(r).includes(id),'Lộ mã người chơi')
  return r
 }
 const edit=(table,who,fn)=>{
  const v=JSON.parse(db.prepare(`SELECT data FROM ${table} WHERE owner=?`).get(ids[who]).data);fn(v)
  db.prepare(`UPDATE ${table} SET data=? WHERE owner=?`).run(JSON.stringify(v),ids[who])
 }
 for(const who of Object.keys(ids)){
  call(who,'sync',{nick:who},200,'town');call(who,'sync',{},200,'farm')
  edit('towns',who,g=>{g.pop=20;g.coins=1000})
 }
 return {db,clock,call,edit,held:(who,i)=>call(who).held[i],money:who=>call(who).money}
}
test('Bán: hàng giữ sẵn, mua từng phần, người bán nhận tiền qua hộp thư',t=>{
 const {call,edit,held,money}=setup(t)
 edit('farms','A',f=>f.bag[1]=10)
 call('A','post',{kind:'sell',item:1,count:20,price:16},400)
 call('A','post',{kind:'sell',item:1,count:5,price:99},400)
 call('A','post',{kind:'sell',item:1,count:10,price:20})
 assert.equal(held('A',1),0)
 const {open}=call('B'),[x]=open
 assert.equal(open.length,1);assert.equal(call('A').open.length,0);assert.equal(call('A').near[0].mine,1)
 const had=money('B'),a=money('A')
 call('A','fill',{id:x.id,count:1,price:20},400)
 call('B','fill',{id:x.id,count:1,price:16},400)
 for(const count of [0,-1,1.5,'2'])call('B','fill',{id:x.id,count,price:20},400)
 call('B','fill',{id:x.id,count:11,price:20},409)
 call('B','fill',{id:x.id,count:4,price:20})
 assert.equal(held('B',1),4);assert.equal(money('B'),had-80)
 call('C','fill',{id:x.id,count:7,price:20},409)
 assert.equal(call('A').parcels[0].coins,76);assert.equal(call('A','sync',{},200,'quests').mail,1)
 call('A','open');assert.equal(money('A'),a+76);assert.equal(held('A',1),0)
 call('A','open',{},400)
 call('B','cancel',{id:x.id},400)
 call('A','cancel',{id:x.id});call('A','open');assert.equal(held('A',1),6)
 call('B','fill',{id:x.id,count:1,price:20},409)
})
test('Đặt mua riêng một bạn, tiền giữ sẵn, hết hạn thì trả lại',t=>{
 const {db,clock,call,edit,held,money}=setup(t)
 const code=call('B').code,a=money('A')
 call('A','post',{kind:'buy',item:0,count:50,price:8,to:'999999'},400)
 call('A','post',{kind:'buy',item:0,count:50,price:8,to:code})
 assert.equal(money('A'),a-400)
 assert.equal(call('C','sync',{kind:'buy'}).open.length,0)
 const x=call('B').near[0];assert.equal(x.direct,1)
 edit('farms','B',f=>f.bag[0]=10);edit('farms','C',f=>f.bag[0]=10)
 call('C','fill',{id:x.id,count:1,price:8},400)
 const b=money('B')
 call('B','fill',{id:x.id,count:11,price:8},400)
 call('B','fill',{id:x.id,count:10,price:8})
 assert.equal(money('B'),b+76)
 call('A','open');assert.equal(held('A',0),10)
 clock.now+=49*3600000
 call('B','fill',{id:x.id,count:1,price:8},409)
 assert.equal(call('A').parcels[0].coins,320)
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM trades').get().n,0)
 const c=money('A');call('A','open');assert.equal(money('A'),c+320)
 for(let k=0;k<6;k++)call('A','post',{kind:'buy',item:0,count:1,price:4})
 call('A','post',{kind:'buy',item:0,count:1,price:4},400)
})
test('Quà giới hạn mỗi ngày, thị trấn nhỏ chưa được bán',t=>{
 const {clock,call,edit,held}=setup(t),code=call('B').code
 edit('farms','A',f=>f.bag[2]=30)
 call('A','gift',{item:2,count:7,to:code,note:0},400)
 call('A','gift',{item:2,count:6,to:code,note:9},400)
 call('A','gift',{item:2,count:6,to:call('A').code,note:0},400)
 call('A','gift',{item:2,count:6,to:code,note:0})
 call('A','gift',{item:2,count:1,to:code,note:0},400)
 assert.equal(call('B').parcels[0].note,0)
 call('B','open');assert.equal(held('B',2),6)
 clock.now+=86400000;call('A','gift',{item:2,count:1,to:code,note:0})
 edit('towns','A',g=>{g.pop=8;delete g.trader})
 call('A','post',{kind:'sell',item:2,count:1,price:45},400)
 call('A','hack',{},400);call('A','constructor',{},400)
 const seen=call('C','sync',{code:call('A').code},200,'town')
 assert.equal('sent' in seen.g,false)
})
test('Hợp tác xã: nhờ góp hàng, cùng chất đầy tàu, chia thưởng, chuyển trưởng nhóm',t=>{
 const {clock,call,edit,money}=setup(t)
 call('A','found',{name:0});call('A','found',{name:1},400)
 const code=call('A').coop.code
 assert.equal(call('B').coops[0].code,code)
 call('B','join',{code});call('B','join',{code},400)
 call('A','post',{kind:'ask',item:0,count:5});call('A','post',{kind:'ask',item:1,count:5},400)
 edit('farms','B',f=>f.bag[0]=5)
 const ask=call('B').near[0];assert.equal(ask.kind,'ask')
 call('C','fill',{id:ask.id,count:5,price:0},400)
 call('B','fill',{id:ask.id,count:5,price:0})
 assert.equal(call('B').coop.members[0].given,20)
 for(let trip=0;trip<2;trip++){
  const ship=call('A').coop.ship
  assert.equal(ship.trip,trip)
  edit('farms','A',f=>ship.items.forEach(([i,n])=>f.bag[i]=n));edit('farms','B',f=>ship.items.forEach(([i,n])=>f.bag[i]=n))
  const first=money('A'),[i,n]=ship.items[0],at={week:ship.week,trip}
  call('A','load',{k:0,count:n+1,...at},400)
  call('A','load',{k:0,count:n,...at});assert.equal(money('A'),first+n*wares[i][2])
  call('B','load',{k:0,count:1,...at},409)
  for(let k=1;k<ship.items.length;k++)call('B','load',{k,count:ship.items[k][1],...at})
  call('B','load',{k:0,count:1,week:ship.week,trip},trip?400:409)
 }
 const c=call('A').coop;assert.equal(c.wins,2);assert.ok(c.ship.done)
 assert.equal(call('A').parcels.filter(p=>p.kind==='ship').length,2)
 clock.now=weekEnds(clock.now);assert.equal(call('B').coop.ship.done,false)
 call('B','kick',{code:call('A').code},400)
 call('A','leave');assert.equal(call('B').coop.boss,1)
 call('A','join',{code});call('B','kick',{code:call('A').code});assert.equal(call('A').coop,null)
 call('B','leave');assert.equal(call('B').coops.length,0)
})
test('Thi đua tuần: ghi danh, tặng tim, chia giải một lần',t=>{
 const {clock,call,edit}=setup(t)
 edit('towns','A',g=>{g.pop=40})
 for(const who of 'ABC')call(who,'enter')
 call('A','enter',{},400)
 const code=call('B').code,before=call('B').contest.board.find(v=>v.me).score
 call('A','heart',{code});call('A','heart',{code},400);call('B','heart',{code},400)
 assert.equal(call('B').contest.board.find(v=>v.me).score,before+5)
 assert.equal(call('A').contest.board[0].me,1)
 clock.now=weekEnds(clock.now)
 assert.equal(call('A').parcels[0].coins,500);assert.equal(call('A').parcels.length,1)
 assert.equal(call('A').contest.entered,false)
 const won=[call('B'),call('C')].map(v=>v.parcels[0].coins).sort();assert.deepEqual(won,[200,300])
})
