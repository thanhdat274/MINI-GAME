import test from 'node:test'
import assert from 'node:assert/strict'
import {modes,toys,start,nearest,act,advance,leave,sway,levels,dropMs} from './rules.mjs'
import {emptyAlbum,collect,owned} from './album.mjs'

test('Khởi tạo đủ 7 chế độ và 48 mẫu thú gắp',()=>{
 assert.equal(modes.length,7)
 assert.equal(toys.length,48)
 for(let m=0;m<modes.length;m++){
  const n=m===4||m===5||m===6?2:1
  const g=start(n,m,1000)
  assert.equal(g.players.length,n)
  assert.equal(g.board.length,15)
  assert.equal(g.phase,'aim')
 }
})

test('Ngắm, thả càng trúng thú, cộng điểm và combo',()=>{
 const g=start(1,0,1000)
 const target=g.board[0]
 const near=nearest(g,target.x,target.z)
 assert.equal(near.slot,0)
 assert.equal(act(g,0,{op:'aim',match:g.match,seq:g.seq,x:target.x,z:target.z},1100),true)
 assert.equal(act(g,0,{op:'drop',match:g.match,seq:g.seq,x:target.x,z:target.z},1200),true)
 assert.equal(g.phase,'drop')
 assert.equal(g.drop.win,true)
 advance(g,1200+dropMs+10)
 assert.equal(g.players[0].combo,1)
 assert.ok(g.players[0].score>0)
})

test('Gắp trượt (slip) dịch chuyển nhẹ vị trí thú về gần tâm',()=>{
 const g=start(1,1,1000)
 const i=g.board.length-1
 g.board[i]={id:0,x:4.6,z:2.7}
 const ox=g.board[i].x,oz=g.board[i].z
 const dx=toys[0].radius+0.08
 assert.equal(act(g,0,{op:'drop',match:g.match,seq:g.seq,x:ox-dx,z:oz},1100),true)
 const slot=g.drop.slot
 assert.equal(slot,i)
 assert.equal(g.drop.win,false)
 assert.equal(g.drop.slip,true)
 advance(g,1100+dropMs+10)
 assert.ok(Math.abs(g.board[slot].x)<Math.abs(ox))
 assert.ok(Math.abs(g.board[slot].z)<Math.abs(oz))
})

test('Đấu máy tự gắp và thoát phòng kết thúc đúng',()=>{
 const g=start(2,4,1000,1,3,0,1)
 g.turn=1
 assert.equal(advance(g,g.at+1300),true)
 assert.equal(g.phase,'drop')
 leave(g,1,g.until+10)
 assert.equal(g.phase,'end')
})

test('Độ khó cao thì móc lắc mạnh hơn',()=>{
 const reach=levels.map((_,l)=>Math.max(...Array.from({length:400},(_,t)=>Math.abs(sway(l,t*50).x))))
 assert.ok(reach[0]<reach[1]&&reach[1]<reach[2])
})

test('Bộ sưu tập không cộng trùng khi đọc lại cùng một ván',()=>{
 let a=collect(emptyAlbum(),'p:1',[3,3])
 assert.deepEqual(a.toys,{3:2})
 assert.equal(collect(a,'p:1',[3,3]),a)
 a=collect(a,'p:1',[3,3,9])
 assert.equal(owned(a),2)
 a=collect(a,'p:2',[3])
 assert.equal(a.toys[3],3)
})

test('Thử thách một người tính đúng thắng thua',()=>{
 for(const [mode,score,rare,won] of [[0,600,0,true],[0,599,0,false],[2,1200,0,true],[3,0,3,true],[3,2000,2,false]]){
  const g=start(1,mode,0),p=g.players[0]
  Object.assign(p,{score,rare,tries:(g.rounds||1)-1})
  g.deadline=mode===2?100:g.deadline;if(mode===2)g.until=100
  g.board=g.board.map((q,i)=>({...q,x:i?4:-4}))
  assert.ok(act(g,0,{op:'drop',match:1,seq:0,x:0,z:0},10))
  advance(g,10+dropMs)
  assert.equal(g.phase,'end')
  assert.equal(g.winners.length>0,won)
 }
})
