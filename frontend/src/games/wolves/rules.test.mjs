import {test} from 'node:test'
import assert from 'node:assert/strict'
import {lobby,act,view,alive,tick,isBot,addBot,dropBot} from './rules.mjs'
function start(n){
 const g=lobby(Array.from({length:n},(_,i)=>'P'+i))
 act(g,0,'start',null,0,n=>n-1)
 assert.equal(tick(g,44999),false)
 tick(g,45000)
 return g
}
function submit(g,choices){
 for(const i of alive(g))act(g,i,'pick',choices[i]??-1)
}
test('Wolf chat, seer and guard stay private',()=>{
 const g=start(8)
 act(g,0,'chat','P5')
 assert.equal(view(g,1).messages.length,1)
 assert.deepEqual(view(g,2).messages,[])
 assert.throws(()=>act(g,0,'pick',1))
 submit(g,[5,5,0,5])
 assert.deepEqual(g.out,[])
 assert.match(view(g,2).visions[0],/là sói/)
 assert.deepEqual(view(g,3).visions,[])
 act(g,0,'next')
 submit(g,[1,0])
 assert.equal(g.phase,'night')
 assert.deepEqual(g.out,[])
 assert.throws(()=>act(g,3,'pick',5))
 submit(g,[4,4])
 assert.equal(g.phase,'hunter')
 assert.throws(()=>act(g,1,'pick',0))
 act(g,4,'pick',0)
 assert.deepEqual(g.out,[4,0])
 assert.equal(g.phase,'talk')
})
test('Parity, replay, timeouts and village win',()=>{
 const g=start(5)
 submit(g,[4])
 tick(g,g.until)
 submit(g,[3,3,3,1])
 submit(g,[2])
 assert.equal(g.win,'Ma sói')
 assert.equal(view(g,0).cards.length,5)
 act(g,0,'start',null,0,n=>n-1)
 for(let i=0;i<3;i++)tick(g,g.until)
 assert.equal(view(g,1).cards,undefined)
 submit(g,[-1,0,0,0,0])
 assert.equal(g.win,'Dân làng')
})

import {options,deck,voters} from './rules.mjs'
function setup(cards,o={}){
 const g=start(cards.length)
 g.cards=cards
 Object.assign(g.o,o)
 return g
}
function round(g,choices=[]){
 for(const i of voters(g))act(g,i,'pick',choices[i]??-1)
}
test('Full deck and manual control for 50 players plus moderator',()=>{
 for(let n=5;n<=50;n++)assert.equal(deck(n,options('extended')).length,n)
 const g=lobby(Array.from({length:51},(_,i)=>'P'+i),60,false,options('manual'))
 act(g,0,'start')
 assert.equal(new Set(g.cards).size,16)
 assert.equal(view(g,0).cards.length,51)
 assert.equal(view(g,1).cards,undefined)
 assert.equal(voters(g).length,50)
 round(g)
 assert.equal(g.phase,'deal')
 assert.equal(tick(g,1e15),false)
 act(g,0,'next')
 round(g,[,1,1,1])
 act(g,0,'next')
 assert.equal(g.mayor,1)
 assert.equal(g.phase,'night')
})
test('Witch, elder, knight and dead chat',()=>{
 const g=setup(['wolf','witch','elder','knight','villager','villager'])
 round(g,[2])
 assert.equal(view(g,1).heal,2)
 assert.equal(view(g,0).heal,undefined)
 round(g,[,-2])
 assert.equal(g.wounded,false)
 act(g,0,'next');round(g);round(g,[2])
 assert.throws(()=>act(g,1,'pick',-2))
 round(g,[,5])
 assert.equal(g.wounded,true)
 assert.deepEqual(g.out,[5])
 act(g,5,'chat','boo')
 assert.equal(view(g,0).messages.length,0)
 assert.equal(view(g,5).messages.length,1)
 act(g,0,'next');round(g);round(g,[3])
 assert.equal(g.win,'Dân làng')
})
test('Alpha converts, white hunts, girl spotted, fox and bear',()=>{
 const g=setup(['alpha','white','girl','bear','fox','villager','villager','villager','villager'])
 round(g,[{target:5,convert:true},5,0,,7])
 assert.equal(g.cards[5],'wolf')
 assert.ok(g.notes[0][0].includes('Cô bé'))
 assert.ok(g.notes[3][0].includes('im lặng'))
 assert.ok(g.lostFox)
 act(g,0,'next');round(g)
 assert.throws(()=>act(g,0,'pick',{target:7,convert:true}))
 round(g,[-1,{target:-1,extra:0}])
 assert.deepEqual(g.out,[0])
})
test('Cupid links deaths and mixed pair wins',()=>{
 const g=setup(['wolf','cupid','villager','villager','villager'])
 round(g,[2,{target:2,second:3}])
 assert.deepEqual(g.out,[2,3])
 const h=setup(['wolf','cupid','villager','villager','villager'],{majority:false})
 round(h,[2,{target:0,second:1}])
 act(h,0,'next');round(h,[3,3]);round(h,[4])
 assert.equal(h.win,'Cặp tình nhân')
})
test('Runoff, defense, mayor weight and fool victory',()=>{
 const g=setup(['wolf','fool','villager','villager','villager'],{defense:true,runoff:true,majority:false})
 round(g);act(g,0,'next');round(g,[1,2])
 assert.equal(g.phase,'runoff')
 round(g,[1])
 assert.equal(g.phase,'defend')
 assert.throws(()=>act(g,0,'chat','x'))
 act(g,1,'chat','x')
 g.mayor=0
 act(g,0,'next');round(g,[1,,-3])
 assert.equal(g.win,'Kẻ chán đời')
})
test('Inheritance, role reveal and white wolf solo',()=>{
 const g=setup(['white','villager','villager','villager','villager'],{reveal:true,majority:false})
 g.mayor=1
 round(g,[1])
 assert.equal(g.phase,'inherit')
 act(g,1,'pick',2)
 assert.equal(view(g,3).shown[1],'villager')
 assert.equal(g.mayor,2)
 act(g,0,'next');round(g,[3]);round(g,[4])
 act(g,0,'next');round(g,[2]);round(g)
 assert.equal(g.win,'Sói trắng')
})

test('Custom roles, lobby edits and pass-phone dawn privacy',()=>{
 const g=lobby(['A','B','C','D','E'],60,true)
 const o={...options('custom'),counts:{wolf:1,cupid:1,bear:1},mayor:false}
 assert.throws(()=>act(g,2,'configure',{o}))
 act(g,0,'configure',{o,talk:120})
 assert.equal(g.talk,120)
 act(g,0,'start',null,0,n=>n-1)
 assert.throws(()=>act(g,0,'configure',{o}))
 round(g);round(g,[-1,{target:0,second:3}])
 assert.equal(g.phase,'report')
 assert.ok(view(g,3).visions[0].includes('A'))
 assert.equal(view(g,4).visions.length,0)
 round(g)
 assert.equal(g.phase,'talk')
 assert.throws(()=>deck(5,{mode:'custom',counts:{wolf:3}}))
})
test('Fast room timers',()=>{
 const g=lobby(['A','B','C','D','E'],60,false,options('fast'))
 act(g,0,'start',null,0)
 assert.equal(g.until,20000)
 tick(g,20000);tick(g,40000)
 assert.equal(g.until,70000)
})

test('Cần quá nửa phiếu, giữ cách tính cũ khi tắt',()=>{
 const g=setup(['wolf','villager','villager','villager','villager'])
 round(g);act(g,0,'next');round(g,[1])
 assert.deepEqual(g.out,[])
 round(g);act(g,0,'next');round(g,[1,,1,1])
 assert.deepEqual(g.out,[1])
})
test('Treo Già làng thì phe làng mất phép, sói vẫn săn',()=>{
 const g=setup(['wolf','elder','seer','hunter','villager','villager','villager'])
 round(g);act(g,0,'next');round(g,[1,,1,1,1])
 assert.deepEqual(g.out,[1]);assert.ok(g.cursed)
 assert.throws(()=>act(g,2,'pick',0))
 round(g,[3])
 assert.equal(g.phase,'talk')
 assert.deepEqual(g.out,[1,3])
})
test('Cả làng nghe gấu gầm, số sói theo cỡ làng',()=>{
 const g=setup(['wolf','bear','villager','villager','villager'])
 round(g)
 assert.ok(g.log.some(s=>s.includes('Gấu gầm')))
 assert.deepEqual([5,7,8,11,12,17,18].map(n=>deck(n).filter(c=>c==='wolf').length),[1,1,2,2,3,3,4])
})

function oneNight(cards,centre=['villager','villager','villager']){
 const g=lobby(cards.map((_,i)=>'P'+i),60,true,{mode:'once'})
 act(g,0,'start',null,0,n=>n-1)
 assert.equal(g.cards.length+g.centre.length,cards.length+3)
 g.cards=cards;g.centre=centre
 for(const i of alive(g))act(g,i,'pick',-1)
 assert.equal(g.phase,'night')
 return g
}
test('Một đêm: đổi bài đúng thứ tự, giữ kín rồi xét thắng theo lá cuối',()=>{
 const g=oneNight(['wolf','robber','trouble','seer'],['wolf','hunter','villager'])
 act(g,0,'pick',{target:-4},0,()=>0)
 assert.match(view(g,0).visions[0],/Ma sói/)
 act(g,1,'pick',{target:0});assert.match(view(g,1).visions[0],/thành 🐺/)
 assert.throws(()=>act(g,2,'pick',{target:0,second:0}))
 act(g,2,'pick',{target:1,second:3})
 act(g,3,'pick',{target:0});assert.match(view(g,3).visions[0],/P0 là 🐺/)
 assert.equal(g.phase,'talk')
 assert.equal(view(g,3).card,'seer');assert.equal(view(g,3).cards,undefined)
 act(g,0,'next')
 for(const [i,j] of [[0,3],[1,3],[2,3],[3,1]])act(g,i,'pick',j)
 assert.deepEqual(g.cards,['robber','seer','trouble','wolf'])
 assert.deepEqual(g.out,[3]);assert.equal(g.win,'Dân làng')
})
test('Một đêm: hòa phiếu, thợ săn, kẻ chán đời và làng không có sói',()=>{
 const play=(cards,votes)=>{
  const g=oneNight(cards)
  for(const i of alive(g))act(g,i,'pick',-1)
  act(g,0,'next')
  votes.forEach((j,i)=>act(g,i,'pick',j))
  return [g.win,g.out.toSorted()]
 }
 assert.deepEqual(play(['villager','seer','trouble'],[1,2,0]),['Dân làng',[]])
 assert.deepEqual(play(['villager','seer','trouble'],[1,0,0]),['Không ai',[0]])
 assert.deepEqual(play(['wolf','seer','trouble','robber'],[1,2,1,2]),['Ma sói',[1,2]])
 assert.deepEqual(play(['wolf','hunter','trouble','robber','seer'],[1,0,1,1,1]),['Dân làng',[0,1]])
 assert.deepEqual(play(['wolf','fool','trouble','robber'],[1,0,1,1]),['Kẻ chán đời',[1]])
 assert.throws(()=>deck(11,options('once')))
})

test('Chơi với máy: mọi kiểu chơi đều tới cuối ván, máy tự làm đủ lượt',()=>{
 for(const mode of ['once','classic','extended','fast','custom'])for(const n of [mode==='once'?3:5,10])for(let k=0;k<30;k++){
  const names=['Bạn',...Array.from({length:n-1},(_,i)=>'Máy '+i)]
  const g=lobby(names,60,false,options(mode),names.slice(1))
  act(g,0,'start',null,1)
  for(let guard=0;g.phase!=='end';guard++){
   assert.ok(guard<300,mode+' '+n+' kẹt ở '+g.phase)
   const s=view(g,0)
   if(s.eligible&&s.selected===undefined&&s.targets.length)act(g,0,'pick',{target:s.targets[guard%s.targets.length],second:s.targets[(guard+1)%s.targets.length]},1)
   if(g.phase==='end')break
   tick(g,g.until)
  }
  assert.ok(g.win)
 }
})
test('Máy không lộ vai: người chơi chỉ thấy lá của mình, không thấy điều máy đã soi',()=>{
 const names=['Bạn','a','b','c','d','e','f']
 const g=lobby(names,60,false,options('classic'),names.slice(1))
 act(g,0,'start',null,1)
 for(let i=0;i<4&&g.phase!=='end';i++){
  const s=view(g,0)
  assert.equal(s.facts,undefined);assert.equal(s.claims,undefined);assert.equal(s.choices,undefined)
  tick(g,g.until)
 }
})
test('Tố cáo: máy nghiêng phiếu theo người nhận là Tiên tri, mỗi ngày tố một lần',()=>{
 let hit=0
 for(let k=0;k<40;k++){
  const names=['Bạn','a','b','c','d','e','f','g']
  const g=lobby(names,60,false,options('classic'),names.slice(1))
  act(g,0,'start',null,1);for(let n=0;n<40&&!['talk','end'].includes(g.phase);n++)tick(g,g.until)
  if(g.phase==='end'||!alive(g).includes(0))continue
  g.claims=[]
  const target=alive(g).find(i=>i)
  act(g,0,'accuse',{target,seer:true},2)
  assert.throws(()=>act(g,0,'accuse',{target},2))
  for(let n=0;n<9&&!['vote','end'].includes(g.phase);n++)act(g,0,'next',null,2)
  const votes=Object.values(g.choices).filter(v=>(v?.target??v)===target).length
  if(votes>=2)hit++
 }
 assert.ok(hit>20,'chỉ '+hit)
})
test('Thêm và bớt máy ở sảnh',()=>{
 const g=lobby(['A'],60)
 addBot(g);addBot(g)
 assert.equal(g.names.length,3);assert.ok(isBot(g,2)&&!isBot(g,0))
 assert.equal(dropBot(g),2);assert.equal(g.names.length,2)
})
