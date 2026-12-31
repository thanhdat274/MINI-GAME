import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,create} from './rules.mjs'
test('Nhảy, di chuyển và tiếp đất',()=>{
 const g=create()
 advance(g,[],1.9)
 advance(g,[{dir:1,jump:true}],.2)
 assert.ok(g.players[0].x>210&&g.players[0].y<350)
 advance(g,[],1)
 assert.equal(g.players[0].y,370)
})
test('Sút về hai phía và đánh đầu',()=>{
 for(const i of [0,1]){
  const g=create()
  g.freeze=0
  g.ball.x=g.players[i].x+(i?-1:1)*78;g.ball.y=345
  advance(g,[{kick:true},{kick:true}],.01)
  assert.ok(g.ball.vx*(i?-1:1)>0)
 }
 const g=create();g.freeze=0;g.ball.x=190;g.ball.y=234;g.ball.vy=200
 advance(g,[],.01)
 assert.ok(g.ball.vy<0)
})
test('Xà ngang, bàn thắng và hết giờ',()=>{
 const g=create()
 g.freeze=0
 Object.assign(g.ball,{x:55,y:203,vy:300})
 advance(g,[],.02)
 assert.ok(g.ball.vy<0)
 Object.assign(g.ball,{x:762,y:300,vx:240})
 advance(g,[],.02)
 assert.deepEqual(g.score,[1,0])
 g.left=.01;advance(g,[],2)
 assert.equal(g.winner,0)
})
test('Hòa chuyển sang bàn thắng vàng',()=>{
 const g=create();advance(g,[],62)
 assert.ok(g.extra)
 g.freeze=0
 Object.assign(g.ball,{x:38,y:280,vx:-210})
 advance(g,[],.05)
 assert.ok(g.end)
 assert.equal(g.winner,1)
})
test('Máy ra sân và chạm bóng ở cả ba mức',()=>{
 for(const n of [1,2,3]){
  const g=create(60,n)
  advance(g,[],8)
  assert.ok(g.hits>0)
 }
})
test('Luân lưu: hòa mới vào, trùng hướng bị cản, giữ phím không tự chọn',()=>{
 const g=create(60,0,0,[0,0],true)
 g.freeze=0;g.left=.01
 const go=(a,b,s)=>advance(g,[a,b],s)
 go({dir:1},{},.1)
 assert.ok(g.pens&&!g.extra&&!g.end)
 go({dir:1},{},.2);assert.equal(g.pens.picks[0],null)
 // Xanh luôn sút phải vào, đỏ luôn bị bắt: phân định sớm sau 3 lượt mỗi bên.
 for(let turn=0;turn<10&&!g.end;turn++){
  go({},{},.05)
  go({dir:1},turn%2?{dir:1}:{jump:true},.05)
  assert.ok(g.pens.show>0);go({},{},2.3)
 }
 assert.ok(g.end);assert.equal(g.winner,0)
 assert.deepEqual(g.pens.shots,[[true,true,true],[false,false,false]])
})
test('Luân lưu với máy luôn kết thúc và không hòa',()=>{
 for(let k=0;k<60;k++){
  const g=create(60,1+k%3,0,[0,0],true)
  g.freeze=0;g.left=.01
  for(let i=0;i<4000&&!g.end;i++)advance(g,[i%2?{dir:[-1,1][k%2]}:{},{}],.1)
  assert.ok(g.end);assert.ok(g.score[0]===g.score[1])
 }
})
test('Thời tiết: gió đẩy bóng, tuyết làm chậm, mưa làm trơn, thiếu mục này thì là trời quang',()=>{
 const roll=w=>{
  const g=create(60,0,0,[0,0],false,w)
  g.freeze=0;Object.assign(g.ball,{x:300,y:352,vx:200,vy:0})
  g.players[0].x=100;g.players[1].x=700
  advance(g,[],1);return g.ball.x
 }
 assert.ok(roll(1)>roll(0)&&roll(2)>roll(0)&&roll(3)<roll(0))
 const run=w=>{const g=create(60,0,0,[0,0],false,w);g.freeze=0;advance(g,[{dir:1}],.3);return g.players[0].x}
 assert.ok(run(3)<run(0)&&run(2)<run(0))
 const old=create();delete old.weather;delete old.clock
 advance(old,[],5);assert.ok(Number.isFinite(old.ball.x))
})
