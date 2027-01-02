import test from 'node:test'
import assert from 'node:assert/strict'
import {schedule,record} from './rules.mjs'
import {games,singleTurn,input,roundPoints} from '../festival/rules.mjs'
test('Mỗi vòng đổi người đi trước và không lặp trò',()=>{
 for(const n of [2,3,8])for(const count of [5,10]){
  const order=schedule(count)
  assert.equal(new Set(order).size,count)
  let cup={order,totals:Array(n).fill(0),history:[]}
  for(let round=0;round<count;round++){
   cup={...cup,turn:0,round,scores:Array(n).fill(0)}
   for(let t=0;t<n;t++)cup=record(cup,t===0?3:1)
   assert.equal(cup.points[round%n],100)
   assert.equal(cup.phase,round===count-1?'end':'board')
  }
  assert.equal(cup.history.length,count)
 }
 assert.deepEqual(roundPoints([5,5,0]),[100,100,0])
})
test('Cả 10 trò nhận đáp án đúng và khóa khi hết giờ',()=>{
 for(const k of games.keys()){
  const g=singleTurn(k,1234,1000),p=g.players[0]
  const key=k===3?p.seq[0]:p.answer??0
  const at=p.q.green||p.q.show||g.begin+(p.q.center||0)*10
  assert.ok(input(g,0,{match:1,round:0,serial:0,key},at))
  assert.ok(p.score>0)
  assert.equal(input(g,0,{match:1,round:0,serial:1,key},g.until),false)
 }
})
