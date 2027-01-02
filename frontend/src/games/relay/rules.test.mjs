import test from 'node:test'
import assert from 'node:assert/strict'
import {start,input,advance,snapshot,isArt} from './rules.mjs'
test('Timeout preserves drafts and rejects stale actions',()=>{
 const g=start(3,0,0,[2],0)
 assert.ok(input(g,0,{type:'draft',round:0,value:'Mèo'},1))
 advance(g,g.deadline)
 assert.equal(snapshot(g,1).previous,'Mèo')
 assert.equal(g.books[1][0].auto,true)
 assert.equal(input(g,1,{round:0,type:'submit',value:'late'},g.begin),false)
 assert.equal(isArt([65026,0]),false)
})
test('Seven pages rotate, bots draw, vote once, album is cached',()=>{
 const g=start(3,2,1,[1,2],0)
 for(let round=0;round<7;round++){
  const t=g.begin+3000
  advance(g,t)
  assert.ok(input(g,0,{type:'submit',round,value:round%2?[65026,5,6]:'Mèo'},t))
  for(const [b,book] of g.books.entries()){
   assert.equal(book[round].i,(b+round)%3)
   if(round%2)assert.ok(isArt(book[round].value))
  }
 }
 const vote=k=>input(g,0,{round:7,type:'vote',b:0,k},g.begin)
 assert.equal(vote(0),false)
 assert.ok(vote(1))
 assert.equal(vote(2),false)
 advance(g,g.begin+4000)
 assert.equal(g.phase,'end')
 assert.equal(g.scores.reduce((a,b)=>a+b),3)
 assert.equal(snapshot(g,0,g.match).books,undefined)
})
