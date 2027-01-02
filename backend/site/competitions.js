const {QUESTIONS} = require('../../frontend/src/games/quiz/questions.mjs')
const words = require('../../frontend/src/games/codenames/rules.mjs')
const cat = require('../../frontend/src/games/meowboom/rules.mjs')

// Câu hỏi và đáp án được lưu theo chỉ số trên máy chủ.
const quiz = {
  id:'quiz', seats:20, options:{length:[10,5,15]},
  begin(r,bots,now){
    const pool=QUESTIONS.map((_,i)=>i), order=[]
    while(order.length<r.length)order.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
    return {order,phase:'question',index:0,until:now+15000,scores:r.ids.map(()=>0),answers:r.ids.map(()=>null)}
  },
  play(g,i,d){
    if(g.phase!=='question'||d.index!==g.index||g.answers[i]!==null||!Number.isInteger(d.choice)||d.choice<0||d.choice>3)return false
    g.answers[i]=d.choice
    return true
  },
  tick(g,now){
    if(g.phase==='end')return false
    if(g.phase==='question'){
      if(now<g.until&&g.answers.some((v,i)=>v===null&&!g.bots.includes(i)))return false
      const q=QUESTIONS[g.order[g.index]]
      g.answers.forEach((v,i)=>{if(v===q.answer)g.scores[i]++})
      g.phase='review';g.until=now+4500
    }else{
      if(now<g.until)return false
      if(g.index+1===g.order.length){g.phase='end';g.until=0}
      else{g.index++;g.phase='question';g.answers.fill(null);g.until=now+15000}
    }
    return true
  },
  winners(g){
    const best=Math.max(0,...g.scores.filter((_,i)=>!g.bots.includes(i)))
    return g.scores.flatMap((v,i)=>best&&v===best&&!g.bots.includes(i)?[i]:[])
  },
  view(g,i){
    const {q,options,answer,explain}=QUESTIONS[g.order[g.index]]
    return {q,options,winners:g.phase==='end'?quiz.winners(g):undefined,index:g.index,until:g.until,scores:g.scores,choice:g.answers[i],
      ...(g.phase==='question'?{}:{answer,explain})}
  }
}

// Ghế 0,1 đoán từ. Ghế 2,3 ra gợi ý cho cùng màu.
const team=i=>i%2?'blue':'red'
const wordSeat=s=>Number(s.turn==='blue')+(s.phase==='clue'?2:0)
function wordMove(s,d){
  if(s.phase==='clue')return words.giveClue(s,String(d.word||'').slice(0,40),d.count,d.tag)
  if(d.action==='end')return words.endTurn(s)
  return Number.isInteger(d.index)?words.pickCard(s,d.index):s
}
const identity = {
  id:'codenames',seats:4,options:{size:[4]},side:(_,i)=>team(i),
  begin:()=>({state:words.freshBoard(),phase:'playing',rev:0}),
  seat:wordSeat,
  move:(s,d)=>wordMove(s,{...d,tag:null}),
  auto:s=>wordMove(s,s.phase==='clue'?words.botGiveClue(s):words.botPickCard(s)),
  winners:g=>[0,1,2,3].filter(i=>team(i)===g.state.winner),
  view({state:s,rev,until},i){
    return {rev,until,active:wordSeat(s),stage:s.phase,turn:s.turn,winner:s.winner,counts:words.remainingCounts(s),
      clue:s.clue&&{word:s.clue.word,count:s.clue.count,left:s.clue.guessesLeft},
      cards:s.cards.map(({word,role,revealed})=>({word,revealed,role:i>=2||revealed||s.winner?role:null}))}
  }
}

function catSeat(s){
  return s.phase==='give'?s.pending.target:s.phase==='nope'?s.pending.responder:s.turn
}
function catMove(s,d){
  const i=catSeat(s)
  if(s.phase==='nope')return cat.answerNope(s,d.block===true)
  if(s.phase==='give')return cat.giveCard(s,d.id)
  if(s.phase==='defuse_place')return cat.reinsertBomb(s,i,['top','bottom'].includes(d.place)?d.place:'random')
  if(d.action==='draw')return cat.drawCard(s,i)
  if(cat.CAT_TYPES.includes(d.pair))return cat.playPair(s,i,d.pair,d.target)
  return cat.playCard(s,i,d.id,d.target)
}
const cats={
  id:'meowboom',seats:5,options:{size:[3,4,5]},
  begin(r,bots){
    const state=cat.freshGame(r.ids.length)
    state.players.forEach((p,i)=>{p.name=r.names[i];p.isBot=bots.includes(i)})
    return {state,phase:'playing',rev:0}
  },
  seat:catSeat,move:catMove,
  auto(s){
    const i=catSeat(s)
    if(s.phase==='play'&&s.players[i].isBot)return cat.botStep(s)
    return catMove(s,{action:'draw',id:s.players[i].hand[0]?.id})
  },
  winners:g=>g.state.winner==null?[]:[g.state.winner],
  view({state:s,rev,until},i){
    return {rev,until,active:catSeat(s),stage:s.phase,winner:s.winner,turns:s.turnsLeft,
      deck:s.deck.length,hand:s.players[i].hand,peek:s.turn===i?s.peekCards:null,
      players:s.players.map(p=>({alive:p.alive,count:p.hand.length})),
      pending:s.pending&&{actor:s.pending.actor,kind:s.pending.kind,target:s.pending.target,noped:s.pending.noped},
      discard:s.discard.at(-1)?.type}
  }
}

// Giới hạn thời gian và số thứ tự nước đi để tránh nhận lại thao tác cũ.
function turns(spec){
  function update(g,next,now){
    if(next===g.state||next.error)return false
    g.state=next;g.rev++
    if(next.phase==='over')g.phase='end'
    g.until=now+(g.bots.includes(spec.seat(next))?1200:45000)
    return true
  }
  return {...spec,
    begin(r,bots,now){
      const g=spec.begin(r,bots)
      g.until=now+(bots.includes(spec.seat(g.state))?1200:45000)
      return g
    },
    play(g,i,d,now){
      if(d.rev!==g.rev||spec.seat(g.state)!==i)return false
      return update(g,spec.move(g.state,d),now)
    },
    tick(g,now){
      if(g.phase==='end'||now<g.until)return false
      return update(g,spec.auto(g.state),now)
    }
  }
}
module.exports=[quiz,turns(identity),turns(cats)]
