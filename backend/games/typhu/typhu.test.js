const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {current}=require('../../../frontend/src/games/typhu/city.mjs')
function table(){
  let now=10000000
  const db=new DatabaseSync(':memory:')
  const api=require('./typhu')(db,()=>now)
  const seats=[]
  function call(i,action='state',data={}){
    let reply
    api(action,{name:'P'+i,code:seats[0]?.code,invite:seats[0]?.invite,token:seats[i]?.token,...data},null,(r,status=200)=>reply={...r,status},'u'+i)
    if(reply.token)seats[i]=reply
    return reply
  }
  const change=fn=>{
    const r=JSON.parse(db.prepare('SELECT state FROM typhu_rooms').get().state)
    fn(r.game,r)
    db.prepare('UPDATE typhu_rooms SET state=?').run(JSON.stringify(r))
  }
  const scores=()=>db.prepare("SELECT name,res,online FROM game_results WHERE src='typhu' ORDER BY finished,name").all().map(r=>[r.name,r.res,r.online])
  const ranks=()=>Object.fromEntries(db.prepare('SELECT player,rp FROM game_ranks ORDER BY rowid').all().map(r=>[r.player.at(-1),r.rp]))
  return {db,ranks,call,change,scores,advance:ms=>now+=ms}
}
test('Chủ phòng đổi luật ở phòng chờ, bàn cờ theo số người hoặc cỡ đã chọn',()=>{
  const {call}=table()
  call(0,'create',{capacity:4})
  call(1,'join');call(2,'join')
  assert.equal(call(1,'config',{limit:16}).status,409)
  let r=call(0,'config',{limit:16,board:60,cash:1500,turn:45,bidding:0,trade:false,capacity:2})
  assert.deepEqual([r.limit,r.board,r.cash,r.turn,r.auction,r.trade,r.capacity],[16,60,1500,45,false,false,4])
  r=call(0,'config',{board:41,cash:9,turn:'x',capacity:6})
  assert.deepEqual([r.board,r.cash,r.turn,r.capacity],[60,1500,45,6])
  r=call(0,'start',{version:r.version})
  assert.equal(r.game.boardSize,60)
  assert.ok(r.game.players.every(p=>p.cash===1500))
  assert.equal(r.game.noAuction,true)
  assert.equal(call(0,'config',{limit:0}).status,409)
  assert.equal(call(0,'trade',{op:'offer',to:1,give:[],take:[],cash:10}).status,409)
})
test('Phòng 10 người, quyền chủ phòng, quay lại, hết giờ và rời bàn',()=>{
  const {call,advance}=table()
  call(0,'create',{capacity:10})
  assert.equal(call(0,'start',{version:1}).status,409)
  for(let j=1;j<10;j++)call(j,'join')
  assert.equal(call(10,'join').status,409)
  assert.equal(call(9,'join').seat,9)
  assert.equal(call(2,'start',{version:10}).status,409)
  const r=call(0,'start',{version:10})
  assert.equal(r.game.players.length,10)
  assert.equal(r.game.decks,undefined)
  assert.equal(call(2,'play',{move:'roll',stage:r.game.stage}).status,409)
  assert.equal(call(0,'play',{move:'roll',stage:r.game.stage-1}).status,409)
  assert.equal(call(0,'state',{token:call(1).token}).status,403)
  advance(31000)
  assert.equal(call(2).game.dice.length,2)
  call(0,'leave')
  const next=call(1)
  assert.equal(next.host,2) // Chỉ ghế 2 còn kết nối lúc hết giờ.
  assert.notEqual(current(next.game),0)
})
test('Bấm đúp không gieo hai lần, chủ đất khác xây nhà không làm hỏng lượt',()=>{
  const {call,change}=table()
  call(0,'create');call(1,'join')
  const stage=call(0,'start',{version:2}).game.stage
  change(g=>{g.land={1:{id:1,level:0},3:{id:1,level:0}}})
  assert.equal(call(1,'play',{move:'build',value:1,stage}).status,200)
  assert.equal(call(0,'play',{move:'roll',stage}).status,200)
  assert.equal(call(0,'play',{move:'roll',stage}).status,409)
})
test('Thêm bớt máy, máy tự đi, chỉ còn máy thì đóng phòng',()=>{
  const {call,advance}=table()
  call(0,'create',{capacity:3})
  call(1,'join')
  assert.equal(call(1,'bot',{op:'add'}).status,409)
  assert.deepEqual(call(0,'bot',{op:'add'}).bots,[false,false,true])
  assert.equal(call(0,'bot',{op:'add'}).status,409)
  assert.equal(call(0,'bot',{op:'remove'}).names.length,2)
  let r=call(0,'bot',{op:'add'})
  r=call(0,'start',{version:r.version})
  const seen=new Set()
  for(let i=0;i<600;i++){
    advance(1700)
    r=call(0)
    assert.equal(r.status,200)
    if(r.game.phase!=='auction')seen.add(current(r.game))
    call(1)
  }
  assert.ok(seen.has(2))
  call(1,'leave')
  assert.equal(call(0,'leave').closed,true)
})
test('Ra giá liên tiếp không chờ cập nhật, giá thấp bị từ chối, giờ được cộng thêm',()=>{
  const {call,change,advance}=table()
  call(0,'create');call(1,'join');call(2,'join')
  call(0,'start',{version:3})
  change(g=>{g.players[0].pos=1;g.phase='deal'})
  const {stage}=call(0,'play',{move:'pass',stage:0}).game
  assert.equal(call(1,'play',{move:'bid',value:50,stage}).status,200)
  assert.equal(call(2,'play',{move:'bid',value:50,stage}).status,409)
  advance(11000)
  call(0);call(1)
  assert.equal(call(2,'play',{move:'bid',value:80,stage}).seconds,8)
  advance(8100)
  assert.equal(call(0).game.land[1].id,2)
})
test('Người vắng mặt được chơi thay nhanh, không bắt cả bàn chờ',()=>{
  const {call,advance}=table()
  call(0,'create');call(1,'join')
  call(0,'start',{version:2})
  call(0,'away')
  advance(1700)
  assert.equal(call(1).game.rolls,1)
})
function session(){
  const t=table()
  const first=t.call(0,'create')
  t.call(1,'join');t.call(0,'start',{version:2})
  return {...t,first}
}
test('Tạm rời giữ ghế, luân chuyển chủ và vô hiệu hóa link khi hết người',()=>{
  const {call,first}=session()
  assert.equal(call(0,'away').status,200)
  assert.equal(call(0).status,403)
  const other=call(1)
  assert.equal(other.host,1)
  assert.equal(other.game.players[0].out,undefined)
  assert.equal(call(2,'join').status,409)
  assert.equal(call(0,'join',{invite:'expired'}).status,404)
  const back=call(0,'join')
  assert.equal(back.seat,0)
  assert.equal(back.invite,first.invite)
  assert.deepEqual(back.game,other.game)
  call(1,'away')
  assert.equal(call(0,'away').closed,true)
  assert.equal(call(0,'join').status,404)
})
test('Còn một người thì link vẫn dùng được, mất mạng cả nhóm có 3 phút để về',()=>{
  const {call,advance}=session()
  for(let i=0;i<40;i++){advance(100000);assert.equal(call(1).status,200)}
  assert.equal(call(0,'join').seat,0)
  advance(179000)
  assert.equal(call(1,'join').status,200)
  advance(180001)
  assert.equal(call(0,'join').status,404)
})
test('Ghi kết quả một lần mỗi người: bỏ cuộc thua, hết vòng thì thắng hoặc hòa, chơi lại là ván mới',()=>{
  const {call,change,scores,advance}=table()
  call(0,'create',{limit:16});call(1,'join');call(2,'join')
  call(0,'start',{version:3})
  assert.deepEqual(scores(),[])
  advance(1000)
  call(2,'leave')
  assert.deepEqual(scores(),[['P2',-1,1]])
  advance(1000)
  change(g=>{g.phase='end';g.players[0].cash=3000})
  // Rời sau khi hết ván không đổi kết quả đã chốt.
  call(1,'trade',{});call(1,'away');call(1,'join')
  advance(1000);call(0,'away');call(0,'join')
  assert.deepEqual(scores(),[['P2',-1,1],['P0',1,1],['P1',-1,1]])
  const host=[call(0),call(1)].find(v=>v.host===v.seat)
  const i=host.names[host.seat]==='P0'?0:1
  let v=call(i,'again',{version:host.version})
  assert.equal(v.status,200)
  v=call(i,'start',{version:v.version})
  assert.equal(v.status,200)
  advance(1000)
  change(g=>{g.phase='end'})
  call(0,'away')
  assert.deepEqual(scores().slice(3),[['P0',0,1],['P1',0,1]])
})
test('Một người chơi với máy thì không ghi kết quả',()=>{
  const {call,change,scores}=table()
  call(0,'create')
  const v=call(0,'bot',{op:'add'})
  assert.equal(call(0,'start',{version:v.version}).status,200)
  change(g=>{g.phase='end'})
  call(0,'away')
  call(0,'leave')
  assert.deepEqual(scores(),[])
})
test('Người vắng mặt không bị máy tự tiêu tiền mua đất hay xây nhà, bàn >=6 người hẹn giờ nhanh hơn',()=>{
  const {call,change,advance}=table()
  call(0,'create',{capacity:6})
  for(let j=1;j<6;j++)call(j,'join')
  const start=call(0,'start',{version:6})
  assert.equal(start.seconds,20)
  // Đặt người 0 đang ở bước deal (mua đất) rồi tạm rời -> server phải bỏ qua (đấu giá), không mua bằng tiền của họ.
  change(g=>{g.players[0].pos=1;g.phase='deal'})
  const cashBefore=call(1).game.players[0].cash
  call(0,'away')
  advance(1700)
  const after=call(1).game
  assert.equal(after.phase,'auction')
  assert.equal(after.players[0].cash,cashBefore)
  assert.equal(after.land[1],undefined)
})
test('Hỏi lại khi ván chưa đổi chỉ nhận phần nhỏ, vẫn biết ai vắng mặt',()=>{
  const {call,advance}=table()
  call(0,'create',{capacity:3})
  for(let j=1;j<3;j++)call(j,'join')
  const r=call(0,'start',{version:3})
  const same=call(1,'state',{known:r.version})
  assert.deepEqual(Object.keys(same).sort(),['online','seconds','status','trades','unchanged','version'])
  assert.equal(call(1,'state',{known:r.version-1}).game.players.length,3)
  assert.equal(call(1,'state',{known:r.version,token:'sai'}).status,403)
  advance(9000);call(0,'state',{known:r.version});call(1,'state',{known:r.version})
  advance(8000)
  assert.deepEqual(call(0,'state',{known:r.version}).online,[true,true,false])
  // Lời báo còn ở phòng không làm mất nước đi.
  assert.equal(call(0,'play',{move:'roll',stage:r.game.stage}).game.dice.length,2)
})
test('Đóng trang thì vài giây sau coi như vắng, tải lại kịp thì không mất gì',()=>{
  const {call,advance}=table()
  call(0,'create',{capacity:3})
  for(let j=1;j<3;j++)call(j,'join')
  call(0,'start',{version:3})
  assert.equal(call(0,'hide').status,200)
  advance(1000)
  assert.equal(call(1).online[0],true)
  call(0);advance(5000)
  assert.equal(call(1).online[0],true)
  call(0,'hide');advance(4500)
  const next=call(1)
  assert.equal(next.online[0],false)
  assert.equal(next.host,1)
  assert.equal(next.game.dice.length,2) // Máy gieo thay ngay, không chờ hết giờ.
  assert.equal(call(0).online[0],true)
})
test('Bàn đông có giờ ngắn hơn, máy đấu giá với nhau xong trong một lần',()=>{
  const {call,change,advance}=table()
  call(0,'create',{capacity:8,sealed:true,speed:true})
  for(let j=1;j<8;j++)call(0,'bot',{op:'add'})
  const r=call(0,'start',{version:8})
  assert.equal(r.seconds,15)
  assert.deepEqual([r.sealed,r.speed,r.game.sealed,r.game.speed],[true,true,true,true])
  const open=bids=>change((g,x)=>{Object.assign(g,{phase:'auction',turn:0,stage:g.stage+1,sale:{lot:1,price:0,by:null,out:[],last:0,...(bids&&{bids})}});x.next=0;x.until=1e9;x.version++})
  open([])
  const mid=call(0)
  assert.equal(mid.game.sale.out.length,7)
  assert.deepEqual(mid.game.sale.bids,[]) // Không lộ giá kín của máy.
  const end=call(0,'play',{move:'bid',value:1400,stage:mid.game.stage})
  assert.deepEqual([end.game.land[1].id,end.game.players[0].cash],[0,r.game.players[0].cash-1400])
  open();call(0,'play',{move:'fold',stage:end.game.stage+1})
  advance(500)
  assert.notEqual(call(0).game.phase,'auction')
})
test('Phòng chờ: chủ phòng đi gửi link vẫn giữ quyền 2 phút, phòng giữ 10 phút',()=>{
  const {call,advance}=table()
  call(0,'create');advance(60000)
  assert.equal(call(1,'join').host,0)
  advance(61000)
  assert.equal(call(1).host,1)
  const b=table()
  b.call(0,'create');b.advance(590000)
  assert.equal(b.call(1,'join').status,200)
  const c=table()
  c.call(0,'create');c.advance(600001)
  assert.equal(c.call(1,'join').status,404)
})
test('Mất kết nối ngắn vẫn đủ giờ của lượt, vắng lâu thì máy đi thay',()=>{
  const {call,advance}=session()
  advance(16000)
  const r=call(1)
  assert.deepEqual([r.online[0],r.game.rolls,r.seconds],[false,0,14])
  advance(2000)
  assert.equal(call(0,'play',{move:'roll',stage:r.game.stage}).game.rolls,1)
  const late=session()
  late.change((g,x)=>{x.until=1e9})
  late.advance(71000)
  assert.equal(late.call(1).game.rolls,1)
})
test('Người thật thua hết thì ván kết thúc, chủ phòng mở lại được và máy quên lần hỏi mua cũ',()=>{
  const {call,change,scores,advance}=table()
  call(0,'create');call(1,'join');call(0,'bot',{op:'add'})
  const v=call(0,'bot',{op:'add'})
  call(0,'start',{version:v.version})
  change((g,r)=>{for(const i of [0,1])Object.assign(g.players[i],{out:true,cash:0,fell:2-i});g.turn=2;r.asked={39:60}})
  advance(1700)
  const end=call(0)
  assert.equal(end.phase,'end')
  assert.deepEqual(scores(),[['P0',-1,1],['P1',-1,1]])
  const again=call(0,'again',{version:end.version})
  assert.equal(again.status,200)
  assert.equal(call(0,'start',{version:again.version}).status,200)
  change((g,r)=>assert.deepEqual(r.asked,{}))
})
test('Điểm hạng theo thứ tự về đích, người phá sản có điểm ngay, máy không chiếm hạng',()=>{
  const {call,change,ranks,advance}=table()
  call(0,'create',{capacity:5});for(const i of [1,2,3])call(i,'join')
  const v=call(0,'bot',{op:'add'})
  call(0,'start',{version:v.version})
  change(g=>{g.turn=60;Object.assign(g.players[2],{out:true,cash:0,fell:1})})
  advance(31000);call(0)
  assert.deepEqual(ranks(),{2:-10})
  change(g=>{g.phase='end';g.players[4].cash=9000;g.players[0].cash=3000;g.players[1].cash=1000;g.players[3].cash=2000;g.land={}})
  const end=call(0,'away')&&call(1,'away')&&call(3)
  assert.deepEqual(ranks(),{0:25,1:2,2:-10,3:13})
  assert.deepEqual(end.rp,{0:{rp:25},1:{rp:2},2:{rp:-10},3:{rp:13}})
})
test('Bỏ cuộc sớm không giúp đối thủ có điểm hạng, thắng thua vẫn ghi',()=>{
  const {call,change,scores,ranks}=session()
  change(g=>{g.turn=19})
  call(1,'leave')
  assert.deepEqual(scores(),[['P0',1,1],['P1',-1,1]])
  assert.deepEqual(ranks(),{0:0,1:-10})
  const end=call(0)
  assert.deepEqual([end.rp[0].why,end.rp[1].why],['short','quit'])
  const long=session()
  long.change(g=>{g.turn=20});long.call(1,'leave')
  assert.deepEqual(long.ranks(),{0:25,1:-10})
})
test('Cùng một nhóm mỗi ngày chỉ ba ván tính điểm hạng, có người mới hoặc sang ngày thì tính lại',()=>{
  const {db,call,change,advance}=table()
  const rps=()=>db.prepare("SELECT rp FROM game_ranks WHERE player LIKE '%u0' ORDER BY rowid").all().map(r=>r.rp)
  call(0,'create');let v=call(1,'join')
  const round=()=>{
    v=call(0,'start',{version:v.version});assert.equal(v.status,200)
    change(g=>{g.phase='end';g.turn=40;g.players[0].cash=9000})
    call(0,'away');v=call(0,'join');call(1);v=call(1)
    const host=v.host===1?1:0
    v=call(host,'again',{version:v.version});assert.equal(v.status,200)
    if(host){call(1,'leave');v=call(1,'join')}
    v=call(0)
    advance(1000)
  }
  for(let k=0;k<4;k++)round()
  assert.deepEqual(rps(),[25,25,25,0])
  db.prepare('UPDATE game_results SET finished=finished-86400000').run()
  round()
  assert.deepEqual(rps(),[25,25,25,0,25])
})
// Đếm câu SQL và cho phép chen một thao tác ngay sau lần đọc phòng.
function counted(){
  const real=new DatabaseSync(':memory:'),log=[];let after,now=10000000
  const db={exec:s=>{log.push(s);return real.exec(s)},prepare:s=>{
    const p=real.prepare(s),wrap=k=>(...a)=>{log.push(s);const v=p[k](...a);if(after&&s.startsWith('SELECT state')){const f=after;after=null;f()}return v}
    return {get:wrap('get'),all:wrap('all'),run:wrap('run')}
  }}
  const api=require('./typhu')(db,()=>now),seats=[]
  const call=(i,action='state',data={})=>{
    let r
    api(action,{name:'P'+i,code:seats[0]?.code,invite:seats[0]?.invite,token:seats[i]?.token,...data},null,(x,status=200)=>r={...x,status},'u'+i)
    if(r.token)seats[i]=r
    return r
  }
  const edit=fn=>{const r=JSON.parse(real.prepare('SELECT state FROM typhu_rooms').get().state);fn(r);real.prepare('UPDATE typhu_rooms SET state=?').run(JSON.stringify(r))}
  return {db,real,log,call,edit,between:f=>after=f,room:()=>JSON.parse(real.prepare('SELECT state FROM typhu_rooms').get().state)}
}
test('Bấm nút chỉ tốn hai câu SQL, có người chen giữa thì không mất thay đổi của ai',()=>{
  const {log,call,edit,between,room}=counted()
  call(0,'create');call(1,'join');const v=call(0,'start',{version:2})
  log.length=0
  const first=call(0,'play',{move:'roll',stage:v.game.stage})
  assert.equal(first.status,200)
  assert.equal(log.length,2)
  edit(r=>{Object.assign(r.game,{phase:'roll',turn:0,stage:50});r.game.players[0].jail=0})
  // Người 1 báo đóng trang đúng lúc người 0 đang gieo.
  between(()=>edit(r=>{r.players[1].closed=true}))
  const rolls=room().game.rolls
  assert.equal(call(0,'play',{move:'roll',stage:50}).status,200)
  assert.equal(room().players[1].closed,true)
  assert.equal(room().game.rolls,rolls+1)
  // Cùng một nút bấm hai lần chen nhau thì chỉ một lần được tính.
  edit(r=>{Object.assign(r.game,{phase:'roll',turn:0,stage:70});r.game.players[0].jail=0})
  const n=room().game.rolls
  let inner;between(()=>{inner=call(0,'play',{move:'roll',stage:70})})
  const outer=call(0,'play',{move:'roll',stage:70})
  assert.deepEqual([inner.status,outer.status,room().game.rolls],[200,409,n+1])
})
test('Chốt ván 10 người tốn ít câu SQL, đủ kết quả, điểm hạng và sao chuỗi ngày',()=>{
  const {db,real,log,call,edit,room}=counted()
  call(0,'create',{capacity:10});for(let i=1;i<10;i++)call(i,'join')
  call(0,'start',{version:10})
  const id=room().players[0].id
  edit(r=>{Object.assign(r.game,{turn:159,limit:16,phase:'auction',bonus:false,queue:[],sale:{lot:1,price:0,by:null,out:[],last:0}});r.until=0;r.game.players[0].cash=9000})
  real.prepare("INSERT INTO game_results VALUES('ludo','cu',?,'P0',1,1,?)").run(id,10000000-86400000)
  require('../../site/plays')(db)
  log.length=0
  assert.equal(call(3).phase,'end')
  assert.ok(log.length<=11,log.length+' câu')
  const n=t=>real.prepare('SELECT count(*) n FROM '+t).get().n
  assert.deepEqual([n('game_results'),n('game_ranks')],[11,10])
  assert.equal(real.prepare('SELECT rp FROM game_ranks WHERE player=?').get(id).rp,25)
  const {streakOf,streakStars,dayOf}=require('../../../frontend/src/progress.mjs')
  const today=dayOf(10000000)
  assert.equal(real.prepare("SELECT count(*) n FROM site_stars WHERE player=? AND mission LIKE 'streak%'").get(id).n,streakStars(streakOf([today,today-1],today)))
  log.length=0;call(4);assert.ok(log.length<=2)
})
test('Nâng nhà khi về đất mình trong phòng online: có giờ chờ, hết giờ thì bỏ qua, không tự tiêu tiền',()=>{
  const {call,change,advance}=table()
  call(0,'create');call(1,'join');call(0,'start',{version:2})
  const visit=()=>change(g=>{g.turn=0;g.players[0].pos=3;g.land[3]={id:0,level:0};g.phase='visit'})
  visit()
  const stage=call(0).game.stage
  assert.notEqual(call(1,'play',{move:'pass',stage}).status,200)
  const up=call(0,'play',{move:'build',value:3,stage})
  assert.deepEqual([up.status,up.game.land[3].level,up.game.phase],[200,1,'roll'])
  visit()
  const {cash}=call(0).game.players[0]
  advance(61000)
  const v=call(1).game
  assert.deepEqual([v.land[3].level,v.players[0].cash,v.turn],[0,cash,1])
})

test('Phòng chọn bản đồ và luật mua lại đất, giá trị lạ bị bỏ qua, vào ván giữ nguyên',()=>{
  const {call,change}=table()
  call(0,'create',{capacity:4});call(1,'join')
  let r=call(0,'config',{theme:'mientay',takeover:true})
  assert.deepEqual([r.theme,r.takeover],['mientay',true])
  r=call(0,'config',{theme:'sao-hoa'})
  assert.equal(r.theme,'mientay')
  assert.equal(call(0,'start',{version:r.version}).status,200)
  change(g=>assert.deepEqual([g.theme,g.takeover],['mientay',true]))
})
