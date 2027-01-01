import test from 'node:test'
import assert from 'node:assert/strict'
import {start,advance,roundsFor} from './rules.mjs'

test('Chỉ bốn chế độ đối kháng đấu được nhiều hiệp',()=>{
 assert.deepEqual([0,1,2,3,4,5,6].filter(roundsFor),[1,2,3,4])
 assert.equal(start(3,5,0,[],0,1,[],0,5).rounds,1)
 assert.equal(start(3,2,0,[],0,1,[],0,4).rounds,1)
})
test('Thắng hai hiệp là thắng trận, mỗi hiệp mới làm lại từ đầu',()=>{
 const g=start(2,2,0,[],0,1,[],0,3)
 g.players[1].hp=0;advance(g,g.at+50)
 assert.equal(g.phase,'play');assert.equal(g.round,2);assert.equal(g.wins[0],1)
 assert.equal(g.tick,0);assert.ok(g.players.every(p=>p.hp===p.max))
 g.players[1].hp=0;advance(g,g.at+50)
 assert.equal(g.phase,'end');assert.equal(g.winner,0)
})
test('Hết số hiệp mà bằng điểm thì hòa, đấu đội tính điểm theo đội',()=>{
 const g=start(4,3,0,[],0,1,[],0,3)
 for(const score of [[10,0],[0,10],[5,5]]){g.score=score;if(score[0]===5)g.tick=g.limit;advance(g,g.at+50)}
 assert.equal(g.phase,'end');assert.equal(g.winner,-1)
 assert.deepEqual(g.wins,{0:1,1:1})
})
test('Một trận toàn máy luôn kết thúc',()=>{
 for(const mode of [1,2,3,4]){
  const g=start(4,mode,0,[0,1,2,3],0,1,[],0,3)
  for(let t=0;t<900000&&g.phase==='play';t+=5000)advance(g,t)
  assert.equal(g.phase,'end',String(mode))
 }
})
