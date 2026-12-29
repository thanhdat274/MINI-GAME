const {randomUUID,randomInt}=require('node:crypto')
const chess=require('../../frontend/src/games/chess/rules.mjs')
const xiangqi=require('../../frontend/src/games/xiangqi/rules.mjs')
const {emptyGame,place}=require('../../frontend/src/games/caro/rules.mjs')
const {engine,standard}=require('../../frontend/src/games/prismRules.mjs')
const {decisions}=require('../../frontend/src/games/prismBot.mjs')
const cards=engine(randomInt,randomUUID)
const variants={chess,xiangqi}
const kinds=['caro','chess','xiangqi','prism']
const frame=r=>({top:r.top,color:r.color,counts:r.players.map(p=>p.hand.length),turn:r.turn,last:r.last,debt:r.debt})
function setup(c,g){
  if(c.kind==='prism'){
    const r=g.state={rules:{...standard,scoring:'single'},mode:'standard',phase:'lobby',
      players:g.seats.map(i=>({name:c.players[i].name,hand:[]}))}
    cards.start(r)
    g.initial=frame(r)
  }else if(variants[c.kind]){
    g.state=variants[c.kind].createGame()
  }
  return g
}
function side(g){return g.state?.turn??g.moves.length%2}
function move(c,g,b,seat,now){
  if(c.kind==='prism'){
    const r=g.state,me=r.players[g.seats.indexOf(seat)]
    if(!me)return {error:'Bạn đang xem trận.'}
    if(b.action==='shout'||b.action==='catch'){
      const ok=b.action==='shout'?cards.shout(r,me,now):cards.capture(r,me,r.players[1-r.players.indexOf(me)],now)
      if(!ok)return {error:'Chưa thể hô hoặc bắt lỗi.'}
      g.moves.push({...frame(r),last:r.notice})
      return {keepClock:true}
    }
    if(!['play','draw','challenge','color'].includes(b.action))return {error:'Lựa chọn không hợp lệ.'}
    const error=cards.move(r,me,b.action,{card:b.card,color:b.color},now)
    if(error)return {error}
    g.moves.push(frame(r))
    return {winner:r.result?.seat}
  }
  if(variants[c.kind]){
    const rules=variants[c.kind]
    const next=rules.play(g.state,{from:b.from,to:b.to,promo:b.promo})
    if(next===g.state)return {error:'Nước đi không hợp lệ.'}
    g.state=next
    const {from,to,san,text}=next.moves.at(-1)
    g.moves.push({from,to,label:san||text})
    const result=rules.result(next)
    if(!result)return {}
    return {winner:result.winner===0?null:result.winner===1?0:1}
  }
  const board=place(g.moves.reduce(place,emptyGame()),b.index)
  if(!board)return {error:'Ô không hợp lệ.'}
  g.moves.push(b.index)
  return {board,winner:board.done?(board.line.length?g.seats.indexOf(seat):null):undefined}
}
function view(c,g,seat,now){
  const {state,...publicGame}=g
  if(c.kind==='prism'){
    const p=state.players[g.seats.indexOf(seat)]
    if(p && g.winner==null && !g.draw){
      const {canChallenge,canDraw,canShout,chooseColor,catchSeats,playable,drawnIndex}=decisions(state,p,now,cards)
      publicGame.mine={hand:p.hand,canChallenge,canDraw,canShout,chooseColor,catchSeats,playable,drawnIndex}
    }
  }else if(variants[c.kind]){
    const rules=variants[c.kind]
    publicGame.boards=state.positions.map(p=>Array.from(p.board))
    if(g.seats[side(g)]===seat&&g.winner==null&&!g.draw)
      publicGame.legal=rules.legalMoves(rules.current(state)).map(({from,to,promo})=>({from,to,promo}))
  }
  return publicGame
}
module.exports={kinds,setup,side,move,view}
