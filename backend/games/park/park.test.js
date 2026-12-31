const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {start,act,advance,forecast,score}=require('../../../frontend/src/games/park/rules.mjs')
const move=(g,op,slot,id)=>act(g,0,{op,slot,id,match:g.match,day:g.day,rev:g.rev[0]})
test('giá vé, sức chứa, doanh thu, sửa chữa và nâng cấp',()=>{
 const g=start(1,0),p=g.parks[0]
 assert.equal(forecast(g,p).visitors,0)
 assert.ok(!move(g,'build',8,0))
 assert.ok(move(g,'build',0,0))
 assert.ok(!move(g,'build',0,1))
 assert.ok(move(g,'build',1,6))
 const first=forecast(g,p),cash=p.cash
 assert.equal(first.capacity,30)
 // Quầy hàng đứng cạnh trò chơi bán thêm 1 xu mỗi khách.
 assert.equal(first.food,4*first.visitors)
 assert.equal(first.synergy,1)
 assert.ok(move(g,'price',0,20))
 assert.ok(forecast(g,p).demand<first.demand)
 assert.ok(move(g,'price',0,9))
 move(g,'open')
 assert.equal(p.cash,cash+first.profit)
 assert.ok(p.lots[0].health<100)
 assert.ok(move(g,'fix',0))
 assert.equal(p.lots[0].health,100)
 assert.ok(move(g,'upgrade',0))
 assert.equal(p.lots[0].lv,2)
 assert.ok(move(g,'remove',0))
 assert.equal(forecast(g,p).capacity,0)
})
test('tự do, mở đất và ngừng hoạt động khi hỏng',()=>{
 const g=start(1,1),p=g.parks[0]
 move(g,'expand')
 for(let i=0;i<12;i++)assert.ok(move(g,'build',i,2))
 assert.equal(p.cash,950)
 for(let i=0;i<20;i++)move(g,'open')
 assert.equal(forecast(g,p).capacity,0)
 assert.equal(g.phase,'play')
})
test('có thể thắng sự nghiệp và thử thách bằng ngân sách ban đầu',()=>{
 for(const mode of [0,2]){
  const g=start(1,mode),p=g.parks[0]
  move(g,'build',0,2)
  for(let d=1;d<=15&&g.phase==='play';d++){
   if(d===2)move(g,'build',1,1)
   if(d===3)move(g,'build',2,0)
   if(d===4)move(g,'build',3,6)
   if(d===5)move(g,'build',4,8)
   if(d===6)move(g,'build',5,4)
   if(d===3)move(g,'staff',0,4)
   for(let i=0;i<6;i++)if(p.lots[i]?.health<35)move(g,'fix',i)
   move(g,'open')
  }
  assert.deepEqual(g.winners,[0])
 }
})
test('hợp tác, từ chối thao tác cũ và tự chốt khi hết giờ',()=>{
 const g=start(4,3)
 assert.ok(move(g,'build',0,1))
 assert.ok(!act(g,1,{op:'build',id:0,slot:1,day:1,rev:0,match:1}))
 assert.ok(!advance(g,89999))
 assert.ok(advance(g,90000))
 assert.equal(g.day,2)
 assert.ok(!act(g,1,{op:'open',day:1,match:1}))
})
test('4 công viên độc lập, khán giả, tính điểm và chơi lại',()=>{
 const db=new DatabaseSync(':memory:')
 let now=Date.now(),code
 const api=require('./park')(db,()=>now)
 function call(i,op,d={},status=200){
  let result
  api(op,{code,name:'P'+i,...d},'guest'+i,(r,s=200)=>{assert.equal(s,status,r.error);result=r})
  return result
 }
 code=call(0,'create',{mode:4}).code
 for(let i=1;i<4;i++)call(i,'join')
 assert.equal(call(4,'join').me,-1)
 call(1,'start',{},409)
 let g=call(0,'start').game
 const d={op:'build',slot:0,id:2,day:1,rev:0,match:1}
 call(4,'move',d,403)
 g=call(0,'move',d).game
 assert.equal(g.parks[1].lots[0],null)
 for(let day=1;day<=10;day++){
  for(let i=0;i<4;i++)g=call(i,'move',{op:'open',day,match:1}).game
 }
 assert.ok(score(g.parks[0])>score(g.parks[1]))
 assert.deepEqual(g.winners,[0])
 assert.equal(db.prepare("SELECT count(*) n FROM game_results WHERE src='park'").get().n,4)
 assert.equal(call(0,'start').game.match,2)
 db.close()
})
