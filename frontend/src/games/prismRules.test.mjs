import test from 'node:test'
import assert from 'node:assert/strict'
import {engine,buildDeck,standard,friendly,quick,checkRules,switchMode,handPoints,packsFor} from './prismRules.mjs'

const zero=engine(()=>0,()=>'m')
const real=engine(n=>Math.floor(Math.random()*n),()=>'m')
// Bàn dựng sẵn: ghế 0 đi trước, lá trên bàn là 5 đỏ.
function table(hands,rules={},extra={}){
  return {phase:'play',rules:{...standard,...rules},round:1,dealer:hands.length-1,turn:0,dir:1,debt:0,color:'0',top:'05',
    deck:Array(60).fill('31'),pile:[],players:hands.map((hand,i)=>({name:'P'+i,hand:[...hand],score:0})),...extra}
}
const counts=r=>r.players.map(p=>p.hand.length)
const play=(r,i,card,body={})=>zero.move(r,r.players[i],'play',{card,...body},0)
const act=(r,i,action,body={})=>zero.move(r,r.players[i],action,body,0)
const spare=['11','12','13']

test('Lá rút trùng giữ nguyên thứ tự tay cũ khi đánh, giữ lá không rút thêm',()=>{
  for(const keep of [false,true]){
    const r=table([['08','11','12'],spare],{},{deck:['22','08']})
    act(r,0,'draw')
    assert.equal(r.drawn,'08')
    assert.equal(play(r,0,'11'),'Lá không hợp lệ.')
    if(keep) act(r,0,'draw')
    else play(r,0,'08')
    assert.deepEqual(r.players[0].hand,keep?['08','11','12','08']:['08','11','12'])
    assert.deepEqual(r.deck,['22'])
    assert.equal(r.turn,1)
  }
})

test('Bộ bài 108 lá đúng số lượng từng loại',()=>{
  const deck=buildDeck()
  const n=x=>deck.filter(y=>y===x).length
  assert.equal(deck.length,108)
  for(const c of '0123'){
    assert.equal(n(c+'0'),1)
    for(const m of ['1','9','+2','↶','⊘']) assert.equal(n(c+m),2)
  }
  assert.equal(n('w★'),4)
  assert.equal(n('w+4'),4)
  assert.deepEqual([packsFor(10,7),packsFor(11,7),packsFor(20,7)],[1,2,2])
})

test('Lá mở đầu có hiệu lực theo luật Mattel',()=>{
  const cases={
    '05':{turn:1,dir:1,color:'0'}, '0⊘':{turn:2,dir:1,color:'0'}, '0↶':{turn:0,dir:-1,color:'0'},
    '0+2':{turn:2,dir:1,color:'0',victim:9}, 'w★':{turn:1,dir:1,color:null}
  }
  const seen=new Set()
  for(let i=0;i<4000&&seen.size<5;i++){
    const r=table([[],[],[]],{},{phase:'round',dealer:2})
    real.start(r)
    assert.notEqual(r.top,'w+4')
    const kind=r.top==='w★'?r.top:/\d\d/.test(r.top)?'05':'0'+r.top.slice(1)
    const want=cases[kind]
    seen.add(kind)
    assert.equal(r.dealer,0)
    assert.equal(r.turn,want.turn)
    assert.equal(r.dir,want.dir)
    assert.equal(r.color,want.color===null?null:r.top[0])
    assert.deepEqual(counts(r),[7,want.victim??7,7])
    assert.equal(r.deck.length+1+counts(r).reduce((a,b)=>a+b),108)
  }
  assert.equal(seen.size,5)
})

test('★ mở đầu: phải chọn màu rồi mới đánh',()=>{
  const r=table([['21','22'],spare],{},{top:'w★',color:null})
  assert.ok(play(r,0,'21'))
  assert.ok(act(r,0,'draw'))
  assert.equal(act(r,0,'color',{color:2}),undefined)
  assert.equal(r.turn,0)
  assert.equal(play(r,0,'21'),undefined)
})

test('Ghép màu, số, ký hiệu; ★ luôn đánh được',()=>{
  const r=table([['09','25','14','w★'],spare])
  assert.deepEqual(r.players[0].hand.map(x=>zero.legal(r,x)),[true,true,false,true])
  assert.ok(play(r,0,'w★'))
  assert.equal(play(r,0,'w★',{color:3}),undefined)
  assert.equal(r.color,'3')
})

test('+2, cấm lượt và đảo chiều, kể cả bàn hai người',()=>{
  let r=table([['0+2','11','12'],spare,spare])
  play(r,0,'0+2')
  assert.deepEqual([counts(r),r.turn,r.debt],[[2,5,3],2,0])
  r=table([['0⊘','11','12'],spare,spare])
  play(r,0,'0⊘')
  assert.equal(r.turn,2)
  r=table([['0↶','11','12'],spare,spare])
  play(r,0,'0↶')
  assert.deepEqual([r.turn,r.dir],[2,-1])
  for(const x of ['0↶','0⊘','0+2']){
    r=table([[x,'11','12'],spare])
    play(r,0,x)
    assert.equal(r.turn,0)
  }
})

test('Thách đấu +4: xét lá cùng MÀU, đúng rút 4, sai rút 6',()=>{
  for(const [other,guilty] of [['07',true],['15',false],['w★',false]]){
    const r=table([['w+4',other,'12'],spare,spare])
    play(r,0,'w+4',{color:1})
    assert.deepEqual([r.turn,r.debt,counts(r)[1]],[1,4,3])
    assert.ok(play(r,1,'11'))
    assert.ok(act(r,2,'challenge'))
    assert.equal(act(r,1,'challenge'),undefined)
    assert.deepEqual(counts(r),guilty?[6,3,3]:[2,9,3])
    assert.equal(r.turn,guilty?1:2)
    assert.deepEqual(r.players[1].reveal.hand,[other,'12'])
    assert.ok(act(r,r.turn,'challenge'))
  }
  const r=table([['w+4','07','12'],spare,spare])
  play(r,0,'w+4',{color:1})
  act(r,1,'draw')
  assert.deepEqual([counts(r),r.turn],[[2,7,3],2])
})

test('Rút một lá: chỉ được đánh chính lá đó, hoặc giữ',()=>{
  for(const keep of [true,false]){
    const r=table([['07','11'],spare],{},{deck:['31','08']})
    assert.equal(act(r,0,'draw'),undefined) // Có lá đánh được vẫn được chọn rút.
    assert.equal(r.turn,0)
    assert.ok(play(r,0,'07'))
    keep?act(r,0,'draw'):play(r,0,'08')
    assert.deepEqual([r.turn,counts(r)[0]],[1,keep?3:2])
  }
})

test('Hô UNO: hô trước, hô bù, bị bắt, và hết hạn khi người sau bắt đầu lượt',()=>{
  const make=()=>table([['07','11'],['08','12','13'],spare])
  let r=make()
  assert.ok(zero.shout(r,r.players[0],0))
  play(r,0,'07')
  assert.equal(zero.capture(r,r.players[1],r.players[0],0),false)
  r=make(); play(r,0,'07')
  assert.ok(zero.shout(r,r.players[0],0))
  assert.equal(zero.capture(r,r.players[1],r.players[0],0),false)
  r=make(); play(r,0,'07')
  assert.ok(zero.capture(r,r.players[2],r.players[0],0))
  assert.equal(zero.capture(r,r.players[1],r.players[0],0),false)
  assert.deepEqual([counts(r)[0],r.turn],[3,1])
  r=make(); play(r,0,'07'); play(r,1,'08')
  assert.equal(zero.capture(r,r.players[2],r.players[0],0),false)
  assert.equal(zero.canShout(make(),make().players[1]),false)
})

test('Hết bài bằng +2 hoặc +4: người sau rút rồi mới tính điểm',()=>{
  let r=table([['0+2'],['19','w★'],['2⊘']])
  play(r,0,'0+2')
  assert.equal(r.phase,'round')
  assert.deepEqual(r.result.left,[0,61,20]) // Hai lá rút thêm là hai số 1.
  assert.equal(r.players[0].score,81)
  r=table([['w+4'],['19'],['2⊘']])
  play(r,0,'w+4',{color:0})
  assert.deepEqual(r.result.left,[0,13,20])
  assert.equal(handPoints(['09','1↶','2+2','w+4']),99)
})

test('Trận kết thúc ở 500 điểm, hai cách tính của Mattel và một ván',()=>{
  const end=(rules,scores)=>{
    const r=table([['07'],['19'],['2⊘']],rules)
    r.players.forEach((p,i)=>{p.score=scores[i]})
    play(r,0,'07')
    return r
  }
  let r=end({},[471,0,0])
  assert.deepEqual([r.phase,r.winner,r.players[0].score],['lobby','P0',500])
  r=end({},[470,0,0])
  assert.deepEqual([r.phase,r.winner??null],['round',null])
  r=end({scoring:'low'},[300,100,480])
  assert.deepEqual([r.phase,r.winner,r.players.map(p=>p.score)],['lobby','P1',[300,109,500]])
  assert.equal(end({scoring:'single'},[0,0,0]).winner,'P0')
})

test('Cộng dồn: cùng loại, chồng lẫn khi bật',()=>{
  for(const mix of [false,true]){
    const r=table([['0+2','11','12'],['3+2','w+4','14'],['2+2','w+4','15']],{stack:true,mix})
    play(r,0,'0+2')
    assert.equal(zero.legal(r,'w+4'),mix)
    assert.equal(zero.legal(r,'14'),false)
    play(r,1,'3+2')
    assert.equal(r.debt,4)
    act(r,2,'draw')
    assert.deepEqual([counts(r)[2],r.turn,r.debt],[7,0,0])
  }
})

test('7 đổi bài và 0 chuyền bài',()=>{
  let r=table([['07','11','12'],['21'],['31','32']],{seven:true})
  assert.ok(play(r,0,'07'))
  assert.ok(play(r,0,'07',{target:0}))
  play(r,0,'07',{target:1})
  assert.deepEqual(r.players.map(p=>p.hand),[['21'],['11','12'],['31','32']])
  assert.notEqual(r.players[0].open,undefined)
  for(const dir of [1,-1]){
    r=table([['00','11','12'],['21','22','23'],['31','32']],{zero:true},{dir})
    play(r,0,'00')
    assert.deepEqual(r.players[(dir+3)%3].hand,['11','12'])
  }
  r=table([['07'],['21'],['31','32']],{seven:true})
  assert.equal(play(r,0,'07'),undefined)
  assert.equal(r.result.winner,'P0')
})

test('Chen ngang: giống hệt, chơi tiếp từ người chen',()=>{
  const hands=[['11','12'],spare,['05','15','22'],spare]
  assert.ok(play(table(hands),2,'05'))
  const r=table(hands,{jump:true})
  assert.ok(play(r,2,'15'))
  assert.equal(play(r,2,'05'),undefined)
  assert.equal(r.turn,3)
  assert.ok(play(table(hands,{jump:true},{debt:2}),2,'05'))
})

test('Rút tới khi đánh được, bắt buộc đánh, không về bằng lá chức năng',()=>{
  let r=table([['11','12'],spare],{untilPlayable:true},{deck:['08','31','32']})
  act(r,0,'draw')
  assert.deepEqual([r.drawn,counts(r)[0],r.turn],['08',5,0])
  r=table([['07','12'],spare],{force:true})
  assert.ok(act(r,0,'draw'))
  r=table([['0⊘'],spare],{numberOut:true})
  assert.ok(play(r,0,'0⊘'))
  assert.equal(act(r,0,'draw'),undefined)
})

test('Hết chồng rút thì trộn lại chồng đã đánh, giữ lá trên cùng',()=>{
  const r=table([['11','12'],spare],{},{deck:[],pile:['21','22']})
  act(r,0,'draw')
  assert.equal(counts(r)[0],3)
  assert.equal(r.top,'05')
  assert.equal(r.deck.length,1)
})

test('Luật chuẩn khóa luật nhà, đổi chế độ nhớ lựa chọn cũ',()=>{
  assert.ok(checkRules('standard',{...standard,scoring:'low',limit:5}))
  assert.ok(!checkRules('standard',{...standard,stack:true}))
  assert.ok(!checkRules('standard',{...standard,scoring:'single'}))
  assert.ok(!checkRules('friends',{...friendly,cards:6}))
  assert.ok(!checkRules('friends',{...friendly,jump:1}))
  const room={mode:'standard',rules:{...standard,limit:9}}
  switchMode(room,'friends')
  assert.ok(room.rules.stack&&room.rules.limit===9)
  room.rules={...room.rules,jump:false,cards:10}
  switchMode(room,'standard')
  assert.deepEqual(room.rules,{...standard,limit:9})
  switchMode(room,'friends')
  assert.ok(!room.rules.jump&&room.rules.cards===10)
})

test('Rời bàn giữa ván giữ đúng lượt và không mất lá',()=>{
  const r=table([spare,spare,spare,spare],{},{turn:2,dealer:1})
  zero.remove(r,1)
  assert.deepEqual([r.turn,r.dealer,r.pile.length],[1,0,3])
  zero.remove(r,1)
  assert.equal(r.players[r.turn].name,'P3')
  zero.remove(r,0)
  assert.deepEqual([r.phase,r.winner],['lobby','P3'])
})

test('Ván nhanh: khóa luật, hết giờ thì ít điểm trên tay nhất thắng',()=>{
  const room={mode:'friends',rules:{...friendly,limit:4,zero:false}}
  switchMode(room,'quick')
  assert.deepEqual(room.rules,{...quick,limit:4})
  assert.ok(checkRules('quick',room.rules,4))
  assert.ok(!checkRules('quick',{...room.rules,cards:7},4))
  switchMode(room,'friends')
  assert.equal(room.rules.zero,false)
  switchMode(room,'quick')
  switchMode(room,'standard')
  assert.deepEqual(room.rules,{...standard,limit:4})
  const g=engine(n=>0,()=>'m')
  const r={phase:'play',mode:'quick',rules:{...quick},turn:0,dir:1,debt:2,deck:[],pile:[],top:'05',color:'0',endAt:1000,round:1,
    players:[['w+4'],['01','02'],['13']].map((hand,i)=>({name:'P'+i,hand,score:0}))}
  assert.equal(g.expire(r,999),false)
  assert.equal(g.expire(r,1000),true)
  assert.equal(r.result.seat,2) // Cùng 3 điểm thì ít lá hơn thắng
  assert.equal(r.winner,'P2')
  assert.equal(r.phase,'lobby')
})

test('đấu đội 2–2: ngồi đối diện cùng đội, chung điểm, chỉ ăn điểm đội kia',async()=>{
  const {engine,mixRules,checkRules,standard,mates,handPoints,switchMode}=await import('./prismRules.mjs')
  const {practice,update,choose}=await import('./prismBot.mjs')
  const rules=mixRules({...standard,limit:9},{teams:true})
  assert.deepEqual([rules.limit,rules.teams,checkRules('standard',rules,2)],[4,true,true])
  assert.equal(mixRules(rules,{limit:6}).teams,false)
  assert.equal(checkRules('quick',{...rules,limit:5},2),false)
  const game=engine(n=>Math.floor(Math.random()*n),()=>'x')
  const r={rules,mode:'standard',phase:'lobby',pair:1,players:['a','b','c','d'].map(name=>({name,hand:[]}))}
  game.start(r)
  assert.deepEqual(r.players.map(p=>p.name),['a','c','b','d'])
  Object.assign(r,{turn:0,color:'0',top:'01',debt:0,dispute:undefined,drawn:undefined})
  ;[['05'],['07'],['09','09'],['w★']].forEach((hand,i)=>{r.players[i].hand=hand})
  assert.equal(game.move(r,r.players[0],'play',{card:'05'},0),undefined)
  assert.equal(r.result.winner,'a và b')
  assert.deepEqual(r.players.map(p=>p.score),[57,0,57,0])
  assert.ok(mates(r,0,2)&&!mates(r,0,1))
  // Không bắt lỗi đồng đội, rời bàn thì đội kia thắng.
  game.start(r)
  r.players[2].open=5
  assert.equal(game.capture(r,r.players[0],r.players[2],6),false)
  const names=r.players.map(p=>p.name),winners=game.remove(r,1)
  assert.deepEqual([winners.map(p=>p.name),r.phase,r.winner],[[names[0],names[2]],'lobby',names[0]+' và '+names[2]])
  // Máy chơi trọn trận đội ở cả ba chế độ.
  for(const mode of ['standard','quick','friends']){
    const t=practice({level:2})
    t.rules=mixRules(t.rules,{teams:true})
    switchMode(t,mode)
    assert.ok(t.rules.teams&&checkRules(mode,t.rules,4))
    let now=0
    update(t,'start',{},now)
    for(let i=0;i<4000&&t.phase==='play';i++) update(t,'tick',{},now+=1000)
    assert.notEqual(t.phase,'play')
    assert.equal(t.players[0].score,t.players[2].score)
  }
})
