const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test('Phòng bóng đá nhận 2 người, chặn người ngoài và xử lý bỏ cuộc',()=>{
 const db=new DatabaseSync(':memory:')
 const api=require('./football')(db)
 let code
 function send(op,id,status=200,d={}){
  let result
  api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,status);result=r})
  return result
 }
 code=send('create',1,200,{seconds:90}).code
 assert.equal(send('join',2).seat,1)
 send('join',3,403)
 const r=send('sync',1,200,{dir:1,score:[9,0]})
 assert.equal(r.game.left,90)
 assert.deepEqual(r.game.score,[0,0])
 assert.equal(send('sync',2).keys[0].dir,1)
 send('leave',2)
 assert.equal(send('sync',1).game.winner,0)
 db.close()
})
test('Đứng yên lâu không bị xử thua, gửi phím cũ thì máy chủ không ghi',t=>{
 t.mock.timers.enable({apis:['Date'],now:100000})
 const db=new DatabaseSync(':memory:')
 const api=require('./football')(db)
 let code
 function send(op,id,d={}){
  let result
  api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,200);result=r})
  return result
 }
 const rev=()=>db.prepare('SELECT rev FROM football_rooms').get().rev
 code=send('create',1,{seconds:90,pitch:1,hero:2}).code
 assert.deepEqual(send('join',2,{hero:3}).game.heroes,[2,3])
 assert.equal(send('sync',1).game.pitch,1)
 const before=rev()
 let r
 for(let i=0;i<200;i++){
  t.mock.timers.tick(100)
  r=send('sync',1,{dir:i%20<10?1:-1});r=send('sync',2)
 }
 assert.ok(!r.game.end)
 assert.ok(rev()-before<120)
 // Người 2 mất mạng thật thì bị xử thua sau 15 giây.
 for(let i=0;i<160&&!r.game.end;i++){t.mock.timers.tick(100);r=send('sync',1)}
 assert.equal(r.game.winner,0);assert.ok(r.game.forfeit)
 db.close()
})
test('Luân lưu online: giấu hướng đối thủ, kết quả giống nhau ở hai máy',t=>{
 t.mock.timers.enable({apis:['Date'],now:100000})
 const db=new DatabaseSync(':memory:')
 const api=require('./football')(db)
 let code
 function send(op,id,d={}){
  let result
  api(op,{name:'P'+id,code,...d},String(id),(r,s=200)=>{assert.equal(s,200);result=JSON.parse(JSON.stringify(r))})
  return result
 }
 code=send('create',1,{shootout:true}).code
 send('join',2)
 const row=JSON.parse(db.prepare('SELECT data FROM football_rooms').get().data)
 Object.assign(row.game,{left:.05,freeze:0});row.at=100000
 db.prepare('UPDATE football_rooms SET data=?').run(JSON.stringify(row))
 for(let i=0;i<4;i++){t.mock.timers.tick(100);send('sync',1);send('sync',2)}
 assert.ok(send('sync',1).game.pens)
 send('sync',1,{dir:-1});t.mock.timers.tick(100);send('sync',1)
 assert.equal(send('sync',1).game.pens.picks[0],0)
 const other=send('sync',2)
 assert.equal(other.game.pens.picks[0],null)
 assert.deepEqual(other.keys[0],{})
 // Người 2 không chọn: hết giờ máy chọn thay, hai máy vẫn thấy cùng một kết quả.
 let a,b
 // Hòa thì sút tiếp đến khi phân thắng bại, nên chờ tối đa 10 phút trong game.
 for(let i=0;i<6000;i++){
  t.mock.timers.tick(100)
  a=send('sync',1);b=send('sync',2)
  assert.deepEqual(a.game.pens.shots,b.game.pens.shots)
  if(b.game.end)break
 }
 assert.ok(b.game.end);assert.ok([0,1].includes(b.game.winner))
 const [x,y]=b.game.pens.shots.map(v=>v.filter(Boolean).length)
 assert.equal(b.game.winner,Number(y>x))
 db.close()
})
