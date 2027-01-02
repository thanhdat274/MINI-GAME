const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
test("Phòng online: ghế, vào lại, di chuyển, máy thay người rời, hết trận và chơi lại",()=>{
 const db=new DatabaseSync(':memory:')
 let now=100000,code
 const api=require('./dodge')(db,()=>now)
 function call(i,op,data={},status=200){
  let out
  api(op,{code,...data},'thrower'+i,(res,s=200)=>{assert.equal(s,status,res.error);out=res})
  return out
 }
 code=call(0,'create',{mode:3}).code
 for(let i=1;i<12;i++)assert.equal(call(i,'join').me,i)
 assert.equal(call(12,'join').me,-1)
 call(1,'start',{},409)
 const {match}=call(0,'start').game
 call(12,'move',{match,x:1},403)
 const move=(i,data)=>call(i,'move',{match,...data}).game

 now+=1800
 const from=call(1,'sync').game.people[1].x
 move(1,{x:1,scores:[7,0],phase:'end'})
 now+=200
 const state=call(1,'sync').game
 assert.equal(state.people.length,12)
 assert.ok(state.people[1].x>from+.5)
 assert.equal(state.phase,'play')
 assert.deepEqual(state.scores,[0,0])
 assert.equal(call(0,'join').game.id,3)
 call(0,'leave')
 assert.ok(call(1,'sync').game.people[0].bot)
 assert.equal(call(1,'sync').host,1)
 for(let j=0;j<6;j++){
  now+=35000
  for(let i=1;i<12;i++)call(i,'sync')
 }
 const end=call(1,'sync').game
 assert.equal(end.phase,'end')
 assert.ok([-1,0,1].includes(end.winner))
 assert.equal(call(1,'start').game.match,2)
 db.close()
})
test('Phòng đông: lệnh không đổi thì không ghi, lệnh mới và lúc bản lưu đã cũ thì ghi',()=>{
 const db=new DatabaseSync(':memory:')
 let now=100000,code
 const api=require('./dodge')(db,()=>now)
 const call=(i,op,data={})=>{let out;api(op,{code,...data},'thrower'+i,res=>out=res);return out}
 const rev=()=>db.prepare('SELECT rev FROM dodge_rooms').get().rev
 code=call(0,'create',{size:2}).code;call(1,'join')
 const {match}=call(0,'start').game
 now+=1800;call(0,'move',{match,x:0,z:0})
 const from=rev()
 now+=20;call(1,'move',{match,x:0,z:0})
 assert.equal(rev(),from)
 now+=10;call(1,'move',{match,x:1,z:0})
 assert.equal(rev(),from+1)
 now+=20;assert.equal(call(1,'move',{match,x:1,z:0}).game.time,now)
 assert.equal(rev(),from+1)
 now+=10;assert.equal(call(1,'move',{match,x:1,z:0,action:'throw'}).game.hits,1)
 assert.equal(rev(),from+2)
 now+=100;call(0,'move',{match,x:0,z:0})
 assert.equal(rev(),from+3)
 db.close()
})
