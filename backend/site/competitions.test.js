const test=require('node:test')
const assert=require('node:assert/strict')
const [quiz,words,cats]=require('./competitions')
function begin(spec,n,bots=[]){
 const names=Array.from({length:n},(_,i)=>'Seat '+i)
 return {...spec.begin({names,ids:names,length:5},bots,0),bots}
}
test('Quiz locks each answer and reveals only after everyone answers',()=>{
 const g=begin(quiz,2)
 for(let index=0;index<5;index++){
  assert.equal(quiz.view(g,1).answer,undefined)
  assert.ok(quiz.play(g,0,{index,choice:1}))
  assert.equal(quiz.play(g,0,{index,choice:2}),false)
  assert.equal(quiz.view(g,1).choice,null)
  assert.ok(quiz.play(g,1,{index,choice:2}))
  assert.ok(quiz.tick(g,1))
  assert.ok(Number.isInteger(quiz.view(g,1).answer))
  assert.ok(quiz.tick(g,g.until))
 }
 assert.equal(g.phase,'end')
})
test('Hidden roles, private hands and stale moves',()=>{
 const w=begin(words,4),c=begin(cats,3)
 assert.ok(words.view(w,0).cards.every(c=>!c.role&&!c.tags))
 assert.ok(words.view(w,2).cards.every(c=>c.role))
 assert.equal(cats.view(c,1).players[0].hand,undefined)
 assert.equal(cats.play(c,1,{action:'draw',rev:0},1),false)
 assert.equal(cats.play(c,0,{action:'draw',rev:0},1),true)
 assert.equal(cats.play(c,0,{action:'draw',rev:0},2),false)
})
test('Automatic moves finish abandoned games',()=>{
 for(const [spec,n,bots] of [[cats,3,[2]],[cats,5,[]],[words,4,[2,3]],[words,4,[]]]){
  const g=begin(spec,n,bots)
  for(let j=0;j<500&&g.phase!=='end';j++)assert.ok(spec.tick(g,g.until),spec.id+' '+g.state.phase)
  assert.equal(g.phase,'end')
  assert.ok(spec.winners(g).length)
 }
})
test('Quiz excludes departed seats and announces joint winners only at the end',()=>{
 const g=begin(quiz,3,[0])
 g.scores=[5,3,3]
 assert.equal(quiz.view(g,1).winners,undefined)
 g.phase='end'
 assert.deepEqual(quiz.view(g,1).winners,[1,2])
})
