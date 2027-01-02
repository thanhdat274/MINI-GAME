import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,bot,choices} from './rules.mjs'

test('Sàn tan băng không cho đi xuyên biên, ô sập hay ô đối thủ',()=>{
  const game=start()
  for(const i of [20,23,27,21]) assert.equal(step(game,i),game)
  const next=step(step(game,22),26)
  assert.equal(step(next,21),next)
  assert.deepEqual(game.gone,[])
})
test('Ván tự kết thúc khi hết đường và khóa lượt sau chiến thắng',()=>{
  let game=start()
  for(let i=0;i<47 && game.winner===null;i++) game=step(game,bot(game))
  assert.equal(game.winner,1-game.turn)
  assert.deepEqual(choices(game),[])
  assert.equal(step(game,0),game)
})
