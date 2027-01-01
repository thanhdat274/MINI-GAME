import {QUICK_MS,engine,mates,pickRules,standard,switchMode} from './prismRules.mjs'

const random=n=>Math.floor(Math.random()*n)
const localEngine=engine(random,()=>Date.now().toString()+Math.random())
export const levels=['Dễ','Vừa','Khó']

export function practice({mode='standard',level=1,rules=standard}={}){
  return {local:true,phase:'lobby',mode,level,rules:pickRules(rules),players:[]}
}

const isWild=x=>x[0]==='w'
// Máy chỉ xét bài của mình và số lá công khai của người khác.
export function choose(r,rules=localEngine){
  const me=r.players[r.turn]
  const hand=me.hand
  let moves=hand.filter(x=>rules.legal(r,x))
  // +4 chỉ đúng luật khi hết lá cùng màu. Máy khó đôi khi vẫn liều.
  const bluff=r.rules.dispute&&!r.debt&&hand.some(x=>x[0]===r.color)
  if(bluff&&!(r.level===2&&random(10)===0)){
    const honest=moves.filter(x=>x!=='w+4')
    if(honest.length||!r.rules.force) moves=honest
  }
  if(!moves.length) return null
  if(!r.level) return moves[random(moves.length)]
  const next=r.players[(r.turn+r.dir+r.players.length)%r.players.length]
  const fewest=Math.min(...r.players.filter((p,i)=>!mates(r,i,r.turn)).map(p=>p.hand.length))
  const after=r.players[(r.turn-r.dir+r.players.length)%r.players.length]
  function score(x){
    const m=x.slice(1)
    const attack=m==='⊘'||m.startsWith('+')||(m==='↶'&&r.players.length===2)
    let value=isWild(x)?-6:hand.filter(c=>c[0]===x[0]).length
    if(r.level===1) return value+(attack?2:0)
    const danger=next.hand.length<=2
    if(attack) value+=danger?20:3
    if(m==='↶'&&r.players.length>2){
      if(danger) value+=12
      if(after.hand.length<=2)value-=15
    }
    // Khi được đi tiếp, ưu tiên chuỗi hai lá có thể kết thúc ngay.
    if(hand.length===2&&r.players.length===2&&attack&&!r.rules.stack){
      const last=hand[1-hand.indexOf(x)]
      if((!r.rules.numberOut||/^\d$/.test(last.slice(1)))&&
        (isWild(x)||isWild(last)||last[0]===x[0]||last.slice(1)===m)) value+=35
    }
    if(hand.length===2&&r.rules.numberOut&&!/^\d$/.test(m))value+=10
    if(m==='7'&&r.rules.seven&&hand.length>1) value+=(hand.length-1-fewest)*4
    return value
  }
  return moves.sort((a,b)=>score(b)-score(a))[0]
}

function details(r,p,card,rules){
  const rest={hand:p.hand.filter((_,i)=>i!==p.hand.indexOf(card))}
  const others=r.players.map((_,i)=>i).filter(i=>!mates(r,i,r.players.indexOf(p)))
  const target=r.level?others.sort((a,b)=>r.players[a].hand.length-r.players[b].hand.length)[0]:others[random(others.length)]
  return {card,target,color:r.level?rules.favorite(rest):random(4)}
}
function put(r,p,card,now,rules){
  if(p.hand.length===2&&random(10)>=[3,1,0][r.level]) rules.shout(r,p,now)
  rules.move(r,p,'play',details(r,p,card,rules),now)
}

export function botMove(r,now,rules=localEngine){
  const p=r.players[r.turn]
  if(r.color===null) rules.move(r,p,'color',{color:r.level?rules.favorite(p):random(4)},now)
  const card=choose(r,rules)
  if(r.dispute&&!card&&random(10)<[1,2,3][r.level]) return rules.move(r,p,'challenge',{},now)
  if(card) put(r,p,card,now,rules)
  else if(rules.move(r,p,'draw',{},now)) rules.timeout(r)
}

// Hẹn giờ sau mỗi nước. Còn người chưa hô thì máy chờ thêm để cả bàn kịp bắt.
export function schedule(r,now){
  if(r.mode==='quick'&&r.phase==='play') r.endAt??=now+QUICK_MS
  r.until=now+r.rules.seconds*1000
  const waiting=r.players.some(p=>p.open!==undefined)
  r.botAt=now+(waiting?3000:r.rules.jump?1600:1000)
  r.jumped=false
}

// Máy bắt lỗi hoặc chen ngang ngoài lượt, mỗi cơ hội chỉ thử một lần.
export function botWatch(r,now,rules=localEngine){
  if(r.phase!=='play') return ''
  const bots=r.players.filter(p=>p.bot)
  for(const p of r.players){
    if(p.open===undefined||p.open===p.checked||now-p.open<1800) continue
    p.checked=p.open
    const catcher=bots.find(q=>!mates(r,r.players.indexOf(q),r.players.indexOf(p)))
    if(catcher&&random(10)<[3,6,9][r.level]) rules.capture(r,catcher,p,now)
    return 'call'
  }
  if(r.rules.jump&&!r.jumped&&now>=r.botAt-300){
    r.jumped=true
    const p=bots.find(q=>q.hand.some(x=>q!==r.players[r.turn]&&rules.playable(r,q,x)))
    if(p&&random(10)<[2,5,8][r.level]){
      put(r,p,r.top,now,rules)
      return 'move'
    }
    return 'call'
  }
  return ''
}

// Phần của bàn mà riêng người này được thấy.
export function decisions(r,me,now,rules=localEngine){
  const {players}=r
  const playing=r.phase==='play'
  const mine=playing&&r.players[r.turn]===me
  return {
    canChallenge:mine&&!!r.dispute,
    canDraw:mine&&rules.canDraw(r),
    canShout:rules.canShout(r,me),
    mustShout:playing&&me.open!==undefined,
    chooseColor:mine&&r.color===null,
    matchesColor:mine&&!r.debt&&me.hand.some(x=>x[0]===r.color),
    drawnIndex:mine&&r.drawn?me.hand.length-1:-1,
    catchSeats:playing?r.players.flatMap((p,i)=>p.open!==undefined&&!mates(r,i,players.indexOf(me))?[i]:[]):[],
    playable:me.hand.map((x,i)=>rules.playable(r,me,x)&&(!r.drawn||i===me.hand.length-1)),
    reveal:me.reveal?.until>now?me.reveal:null
  }
}
export function publicView(r,me,now,rules=localEngine){
  const {players,deck,pile,drawn,dispute,friendRules,...rest}=r
  return {...rest,now,me:players.indexOf(me),hand:[...me.hand],pileLength:pile?.length,
    botCount:players.filter(p=>p.bot).length,...decisions(r,me,now,rules),
    players:players.map(p=>({name:p.name,count:p.hand.length,score:p.score??0}))}
}

export function update(r,action,body={},now=Date.now()){
  if(r.phase==='lobby'){
    if(action==='mode') switchMode(r,body.mode)
    if(action==='rules') r.rules=body.rules
    if(action==='level') r.level=body.level
    r.players=Array.from({length:r.rules.limit},(_,i)=>({bot:i>0,name:i?'Máy '+i:'Bạn',hand:[],score:r.players[i]?.score??0}))
  }
  if(r.phase!=='play'){
    if(action==='start'){
      localEngine.start(r)
      schedule(r,now)
      r.botAt=now+2500
    }
    return publicView(r,r.players[0],now)
  }
  const me=r.players[0]
  let changed=false
  if(localEngine.expire(r,now)) return publicView(r,me,now)
  if(action==='shout') localEngine.shout(r,me,now)
  else if(action==='catch') localEngine.capture(r,me,r.players[body.seat],now)
  else if(action!=='tick') changed=!localEngine.move(r,me,action,body,now)
  else if(botWatch(r,now)==='move') changed=true
  else if(r.turn?now>=r.botAt:now>=r.until){
    if(r.turn) botMove(r,now)
    else localEngine.timeout(r)
    changed=true
  }
  if(changed) schedule(r,now)
  return publicView(r,me,now)
}
