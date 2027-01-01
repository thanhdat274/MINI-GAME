// Luật UNO. Chế độ chuẩn theo tờ luật Mattel W2085:
// https://service.mattel.com/instruction_sheets/W2085-Eng.pdf
// Lá bài: '05' = màu 0 số 5, '1+2', '2↶', '3⊘'. Lá đổi màu 'w★' và 'w+4' không có màu riêng.
export const TARGET=500
export const standard={
  limit:20, seconds:20, cards:7, scoring:'win',
  dispute:true, shout:true, replay:true,
  stack:false, mix:false, seven:false, zero:false, jump:false, untilPlayable:false, force:false, numberOut:false,
  teams:false // Đấu đội 2–2: bốn người, ngồi đối diện là cùng đội.
}
// Lần đầu chọn chơi với bạn bè: bật sẵn những luật nhà hay gặp nhất.
export const friendly={...standard,stack:true,seven:true,zero:true,jump:true}
// Ván nhanh: ít bài, lượt ngắn, một ván là xong. Hết giờ thì ai còn ít điểm trên tay nhất thắng.
export const quick={...standard,cards:5,seconds:10,scoring:'single',stack:true}
export const QUICK_MS=4*60*1000
export const values={
  limit:Array.from({length:19},(_,i)=>i+2),
  seconds:[10,20,30,45],
  cards:[5,7,10],
  scoring:['win','low','single']
}
export const modes=['standard','quick','friends']
// Những mục không phải luật đánh, chỉnh được cả khi chơi luật chuẩn. Mattel có hai cách tính điểm.
export const open=['limit','seconds','scoring','teams']
// Đổi luật: bật đấu đội thì bàn có đúng bốn ghế, đổi số ghế khác bốn thì thôi chia đội.
export function mixRules(rules,patch={}){
  const next=pickRules({...rules,...patch})
  if(patch?.teams===true) next.limit=4
  else if(next.limit!==4) next.teams=false
  return next
}
export const inTeams=r=>!!r.rules.teams&&r.players.length===4
export const mates=(r,a,b)=>a===b||inTeams(r)&&a%2===b%2

export function checkRules(mode,rules,seats=2){
  if(!rules||Object.keys(standard).some(k=>values[k]?!values[k].includes(rules[k]):typeof rules[k]!=='boolean')) return false
  if(rules.limit<seats||rules.teams&&rules.limit!==4) return false
  if(mode==='quick') return Object.keys(quick).every(k=>k==='limit'||k==='teams'||rules[k]===quick[k])
  return mode==='friends'||rules.scoring!=='single'&&Object.keys(standard).every(k=>open.includes(k)||rules[k]===standard[k])
}
export const pickRules=rules=>Object.fromEntries(Object.keys(standard).map(k=>[k,rules?.[k]??standard[k]]))

export function switchMode(room,mode){
  if(mode===room.mode||!modes.includes(mode)) return
  const {limit,teams}=room.rules
  const {seconds,scoring}=room.mode==='quick'?standard:room.rules
  if(room.mode==='friends') room.friendRules={...room.rules}
  if(mode==='quick') room.rules={...quick,limit,teams}
  else if(mode==='standard'){
    room.rules={...standard,limit,teams,seconds,scoring:scoring==='single'?'win':scoring}
  }else room.rules={...(room.friendRules??{...friendly,scoring}),limit,teams,seconds}
  room.mode=mode
}

const mark=x=>x.slice(1)
const wild=x=>x[0]==='w'
const isNumber=x=>/^\d\d$/.test(x)
export const points=x=>isNumber(x)?Number(x[1]):wild(x)?50:20
export const handPoints=hand=>hand.reduce((n,x)=>n+points(x),0)

// Một bộ 108 lá: mỗi màu một lá 0, hai lá 1–9, hai +2, hai đảo chiều, hai cấm lượt; bốn ★ và bốn +4.
export function buildDeck(packs=1){
  const deck=[]
  for(let n=0;n<packs;n++){
    for(let c=0;c<4;c++){
      deck.push(c+'0')
      for(const m of [...'123456789','+2','↶','⊘']) deck.push(c+m,c+m)
    }
    for(let i=0;i<4;i++) deck.push('w★','w+4')
  }
  return deck
}
// Một bộ đủ cho 10 người × 7 lá như trên hộp. Đông hơn thì trộn thêm bộ.
export const packsFor=(players,cards)=>Math.ceil(players*cards/70)

export function engine(randomInt,randomUUID){
  function shuffle(a){
    for(let i=a.length-1;i>0;i--){
      const j=randomInt(i+1)
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a
  }
  function next(r){ r.turn=(r.turn+r.dir+r.players.length)%r.players.length }
  function clearCalls(r){ for(const p of r.players) delete p.open }

  // Mỗi người rút một lá, số lớn nhất được chia bài; lá ký hiệu tính 0, bằng nhau thì rút lại.
  function chooseDealer(r){
    let left=r.players.map((_,i)=>i),best=0
    while(left.length>1){
      const deck=shuffle(buildDeck(packsFor(r.players.length,7)))
      const drawn=left.map(i=>[i,isNumber(deck.at(-1))?Number(mark(deck.pop())):(deck.pop(),0)])
      best=Math.max(...drawn.map(d=>d[1]))
      left=drawn.filter(d=>d[1]===best).map(d=>d[0])
    }
    r.dealer=left[0]
    return r.players[r.dealer].name+' rút được số '+best+' nên chia bài'
  }

  // Bắt đầu trận mới (điểm về 0) hoặc chia ván kế tiếp của trận.
  function start(r){
    let intro
    if(r.phase==='round'){
      r.dealer=(r.dealer+1)%r.players.length
      r.round++
      intro=r.players[r.dealer].name+' chia bài'
    }else{
      for(const p of r.players) p.score=0
      // Người được chọn cùng đội với chủ phòng chuyển sang ngồi đối diện.
      if(inTeams(r)&&r.pair>0&&r.pair<4) r.players.splice(2,0,...r.players.splice(r.pair,1))
      r.pair=2
      r.round=1
      intro=chooseDealer(r)
    }
    const deck=shuffle(buildDeck(packsFor(r.players.length,r.rules.cards)))
    for(const p of r.players){
      p.hand=deck.splice(0,r.rules.cards)
      delete p.open; delete p.called; delete p.reveal
    }
    // Lật trúng +4 thì trả lại bộ bài và lật lá khác.
    while(deck.at(-1)==='w+4') shuffle(deck)
    delete r.dispute
    delete r.drawn
    delete r.endAt
    Object.assign(r,{deck,top:deck.pop(),pile:[],debt:0,dir:1,turn:r.dealer,phase:'play',
      winner:null,result:null,noticeUntil:0,match:randomUUID()})
    r.color=wild(r.top)?null:r.top[0]
    r.last=intro
    next(r)
    opening(r)
  }
  // Lá lật mở đầu cũng có hiệu lực.
  function opening(r){
    const first=r.players[r.turn]
    const m=mark(r.top)
    if(m==='+2'){
      r.last+=' · mở đầu +2, '+first.name+' rút '+draw(r,first,2)+' lá và mất lượt'
      next(r)
    }else if(m==='⊘'){
      r.last+=' · mở đầu ⊘, '+first.name+' mất lượt'
      next(r)
    }else if(m==='↶'){
      r.dir=-1
      r.turn=r.dealer
      r.last+=' · mở đầu ↶, người chia đi trước'
    }else if(m==='★') r.last+=' · mở đầu ★, '+first.name+' chọn màu'
  }

  function draw(r,p,n){
    delete p.open
    delete p.called
    for(let i=0;i<n;i++){
      if(!r.deck.length) r.deck=shuffle(r.pile.splice(0))
      if(!r.deck.length) return i
      p.hand.push(r.deck.pop())
    }
    return n
  }
  function finishable(r,p,x){ return !r.rules.numberOut||p.hand.length>1||isNumber(x) }
  // Lá có đánh được trong lượt của người đang tới lượt không. +4 đánh sai luật vẫn cho đánh để người sau thách đấu.
  function legal(r,x){
    const p=r.players[r.turn]
    if(r.color===null||(r.drawn&&r.drawn!==x)||!finishable(r,p,x)) return false
    const m=mark(x)
    if(r.debt){
      if(!r.rules.stack||(m!=='+2'&&m!=='+4')) return false
      return m===mark(r.top)||r.rules.mix
    }
    return wild(x)||x[0]===r.color||m===mark(r.top)
  }
  // Chen ngang: giống hệt cả màu lẫn ký hiệu, khi bàn không có phạt đang chờ.
  function canJump(r,p,x){
    return r.rules.jump&&r.phase==='play'&&p!==r.players[r.turn]&&!r.debt&&!r.drawn&&r.color!==null&&
      !wild(x)&&x===r.top&&finishable(r,p,x)
  }
  const playable=(r,p,x)=>r.phase==='play'&&(p===r.players[r.turn]?legal(r,x):canJump(r,p,x))
  function canDraw(r){
    if(r.color===null) return false
    if(!r.rules.force||r.debt) return true
    return !r.players[r.turn].hand.some(x=>legal(r,x))
  }

  function endRound(r,p){
    // Lá cuối là lá phạt thì người kế tiếp vẫn phải rút, rồi mới cộng điểm.
    if(r.debt){
      next(r)
      const victim=r.players[r.turn]
      r.last+=' · '+victim.name+' rút '+draw(r,victim,r.debt)+' lá'
    }
    const left=r.players.map(q=>handPoints(q.hand))
    const seat=r.players.indexOf(p),side=r.players.filter((_,i)=>mates(r,i,seat))
    const sum=from=>left.reduce((a,b,i)=>a+(mates(r,i,from)?b:0),0)
    // Đấu đội: chỉ ăn điểm bài của đội kia, hai người cùng đội có chung điểm.
    const gained=inTeams(r)?sum(seat+1):left.reduce((a,b)=>a+b,0)
    if(r.rules.scoring==='low') r.players.forEach((q,i)=>{q.score+=sum(i)})
    else for(const q of side) q.score+=gained
    r.result={winner:side.map(q=>q.name).join(' và '),out:p.name,seat,gained,left}
    for(const q of r.players){ q.hand=[]; delete q.open; delete q.called }
    r.debt=0
    delete r.dispute
    delete r.drawn
    const scores=r.players.map(q=>q.score)
    if(r.rules.scoring==='single') r.winner=r.result.winner
    else if(Math.max(...scores)>=TARGET){
      const best=r.rules.scoring==='low'?Math.min(...scores):Math.max(...scores)
      r.winner=r.players.filter(q=>q.score===best).map(q=>q.name).join(', ')
    }
    r.phase=r.winner?'lobby':'round'
  }

  // Ván nhanh hết giờ: ít điểm trên tay nhất thắng, bằng nhau thì ít lá hơn, rồi tới người sắp đi trước.
  function expire(r,now){
    if(r.phase!=='play'||!r.endAt||now<r.endAt) return false
    const n=r.players.length
    const order=r.players.map((p,i)=>({p,far:((i-r.turn)*r.dir+n)%n}))
    const side=seat=>r.players.reduce((n,q,i)=>n+(mates(r,i,seat)?handPoints(q.hand):0),0)
    for(const o of order) o.sum=side(r.players.indexOf(o.p))
    order.sort((a,b)=>a.sum-b.sum||handPoints(a.p.hand)-handPoints(b.p.hand)||a.p.hand.length-b.p.hand.length||a.far-b.far)
    r.debt=0
    r.last='Hết giờ · '+(inTeams(r)?'đội ':'')+order[0].p.name+' còn ít điểm trên tay nhất'
    endRound(r,order[0].p)
    r.result.timeUp=true
    return true
  }

  function put(r,p,card,body,now){
    const m=mark(card)
    const seat=r.players.indexOf(p)
    const stacked=r.debt>0
    const before=r.color
    // Hai lá giống nhau vẫn phải bỏ đúng lá vừa rút, giữ thứ tự tay cũ.
    const index=r.drawn?p.hand.length-1:p.hand.indexOf(card)
    delete r.drawn
    delete r.dispute
    clearCalls(r)
    p.hand.splice(index,1)
    r.pile.push(r.top)
    r.top=card
    r.color=wild(card)?String(body.color):card[0]
    r.last=p.name+(seat===r.turn?' đánh ':' chen ngang ')+m
    r.turn=seat
    if(m==='+2'||m==='+4') r.debt+=Number(m)
    if(!p.hand.length) return endRound(r,p)

    if(m==='7'&&r.rules.seven){
      const other=r.players[body.target]
      ;[p.hand,other.hand]=[other.hand,p.hand]
      delete other.called
      r.last+=' · đổi bài với '+other.name
    }else if(m==='0'&&r.rules.zero){
      const hands=r.players.map(q=>q.hand)
      const n=hands.length
      hands.forEach((hand,i)=>{r.players[(i+r.dir+n)%n].hand=hand})
      for(const q of r.players) if(q!==p) delete q.called
      r.last+=' · cả bàn chuyền bài'
    }
    if(p.hand.length===1&&r.rules.shout&&!p.called) p.open=now
    delete p.called

    if(m==='↶'){
      r.dir*=-1
      if(r.players.length===2) next(r) // Hai người: đảo chiều như cấm lượt.
    }
    next(r)
    const victim=r.players[r.turn]
    if(m==='⊘'){
      r.last+=' · '+victim.name+' mất lượt'
      next(r)
    }else if(m==='+4'&&r.rules.dispute&&!stacked){
      // Chốt ngay lúc đánh: có lá cùng màu đang chơi là đánh sai luật.
      r.dispute={seat,guilty:p.hand.some(x=>x[0]===before)}
    }else if(r.debt&&!r.rules.stack) payDebt(r)
  }
  function payDebt(r){
    const victim=r.players[r.turn]
    r.last+=' · '+victim.name+' rút '+draw(r,victim,r.debt)+' lá và mất lượt'
    r.debt=0
    next(r)
  }
  function challenge(r,p,now){
    const {seat,guilty}=r.dispute
    const accused=r.players[seat]
    p.reveal={name:accused.name,hand:[...accused.hand],until:now+8000}
    clearCalls(r)
    const victim=guilty?accused:p
    const n=draw(r,victim,r.debt+(guilty?0:2))
    r.last=(guilty?'Thách đấu đúng':'Thách đấu sai')+' · '+victim.name+' rút '+n+' lá'
    delete r.dispute
    r.debt=0
    if(!guilty) next(r)
  }
  // Rút bài, hoặc giữ lá vừa rút để nhường lượt.
  function pass(r,p,timeout){
    clearCalls(r)
    if(r.drawn){
      delete r.drawn
      r.last=p.name+' giữ lá vừa rút'
      return next(r)
    }
    if(r.debt){
      delete r.dispute
      r.last=p.name+' nhận phạt'
      return payDebt(r)
    }
    let n=draw(r,p,1)
    while(n&&r.rules.untilPlayable&&!legal(r,p.hand.at(-1))&&draw(r,p,1)) n++
    r.last=p.name+(n?' rút '+n+' lá':' qua lượt')
    if(n&&!timeout&&(r.rules.replay||r.rules.untilPlayable)&&legal(r,p.hand.at(-1))) r.drawn=p.hand.at(-1)
    else next(r)
  }
  function favorite(p){
    const counts=[0,0,0,0]
    for(const x of p.hand) if(!wild(x)) counts[x[0]]++
    return counts.indexOf(Math.max(...counts))
  }
  function timeout(r){
    const p=r.players[r.turn]
    if(r.color===null) r.color=String(favorite(p))
    pass(r,p,true)
  }

  const isColor=c=>Number.isInteger(c)&&c>=0&&c<4
  // Mọi nước đi của người và máy đều qua đây. Trả về lời báo lỗi, hoặc undefined nếu hợp lệ.
  function move(r,p,action,body,now){
    if(r.phase!=='play') return 'Ván đã kết thúc.'
    const mine=p===r.players[r.turn]
    if(action==='play'){
      const x=body.card
      if(!p.hand.includes(x)||!playable(r,p,x)) return 'Lá không hợp lệ.'
      if(wild(x)&&!isColor(body.color)) return 'Hãy chọn màu.'
      if(mark(x)==='7'&&r.rules.seven&&p.hand.length>1&&
         (!Number.isInteger(body.target)||!r.players[body.target]||r.players[body.target]===p)) return 'Hãy chọn người để đổi bài.'
      put(r,p,x,body,now)
      return
    }
    if(!mine) return 'Lượt đã thay đổi.'
    if(action==='color'){
      if(r.color!==null||!isColor(body.color)) return 'Không thể chọn màu.'
      r.color=String(body.color)
      r.last=p.name+' chọn màu mở đầu'
    }else if(action==='challenge'){
      if(!r.dispute) return 'Không thể thách đấu.'
      challenge(r,p,now)
    }else if(action==='draw'){
      if(!canDraw(r)) return r.color===null?'Hãy chọn màu trước.':'Bàn này bắt buộc đánh khi có lá hợp lệ.'
      pass(r,p)
    }else return 'Nước đi không hợp lệ.'
  }

  function note(r,text,now){ r.notice=text; r.noticeUntil=now+2500 }
  // Hô trước khi đánh lá áp chót, hoặc hô bù trước khi bị bắt.
  function canShout(r,p){
    return r.phase==='play'&&r.rules.shout&&(p.open!==undefined||
      !p.called&&p.hand.length===2&&p.hand.some(x=>playable(r,p,x)))
  }
  function shout(r,p,now){
    if(!canShout(r,p)) return false
    if(p.open===undefined) p.called=true
    delete p.open
    note(r,p.name+' hô UNO!',now)
    return true
  }
  // Chỉ bắt được trước khi người kế tiếp bắt đầu lượt.
  function capture(r,p,target,now){
    if(r.phase!=='play'||!target||mates(r,r.players.indexOf(p),r.players.indexOf(target))||target.open===undefined) return false
    note(r,p.name+' bắt lỗi '+target.name+' · rút '+draw(r,target,2)+' lá',now)
    return true
  }
  // Rời bàn giữa trận: bài trả về chồng đã đánh, phạt đang chờ người đó thì bỏ.
  // Đấu đội mà thiếu người thì dừng trận, đội kia thắng. Trả về những người thắng vì lý do đó.
  function remove(r,i){
    if(inTeams(r)&&r.phase!=='lobby'){
      const winners=r.phase==='play'?r.players.filter((_,s)=>s%2!==i%2):[]
      r.players.splice(i,1)
      for(const p of r.players){ p.hand=[]; delete p.open; delete p.called }
      Object.assign(r,{phase:'lobby',result:null,debt:0,winner:winners.map(p=>p.name).join(' và ')||null})
      delete r.dispute
      delete r.drawn
      return winners
    }
    const [gone]=r.players.splice(i,1)
    const n=r.players.length
    r.result?.left.splice(i,1)
    if(r.phase==='lobby'||!n) return
    if(i<=r.dealer) r.dealer-- // Người chia rời bàn thì người bên trái họ chia ván sau.
    if(r.phase==='play'){
      r.pile.push(...gone.hand)
      if(r.dispute){
        if(i===r.dispute.seat) delete r.dispute
        else if(i<r.dispute.seat) r.dispute.seat--
      }
      if(i===r.turn){
        delete r.drawn
        delete r.dispute
        r.debt=0
      }
      if(i<r.turn||(i===r.turn&&r.dir<0)) r.turn--
      r.turn=(r.turn+n)%n
    }
    if(n<2){
      const p=r.players[0]
      r.phase='lobby'
      r.result=null
      r.winner=p.name
      p.hand=[]
      delete p.open
      delete p.called
    }
  }
  return {start,move,timeout,expire,legal,playable,canDraw,canShout,shout,capture,remove,favorite,note,draw}
}
