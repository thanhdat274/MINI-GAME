const { randomInt, randomUUID } = require('node:crypto')
const who = require('../../core/who')
const defaults = { limit:20, cards:6, seconds:20, echo:true, reverse:true, stars:true, plus2:true, plus4:true, skip:true, stack:true, shout:true }
function shuffle(a) {
  for(let i=a.length-1;i>0;i--) {
    const j=randomInt(i+1)
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
function start(r) {
  const deck=[]
  for(let i=0;i<Math.ceil((r.players.length*r.rules.cards+40)/40);i++){
    for(let c=0;c<5;c++){
      for(const mark of '12345678'+(r.rules.reverse?'↶':'')) deck.push(c+mark)
      if(r.rules.plus2) deck.push(c+'+2')
      if(r.rules.plus4) deck.push(c+'+4')
      if(r.rules.skip) deck.push(c+'⊘')
      if(r.rules.stars) deck.push(c+'★')
    }
  }
  shuffle(deck)
  r.top=deck.splice(deck.findIndex(x=>Number(x[1])),1)[0]
  for(const p of r.players) p.hand=deck.splice(0,r.rules.cards)
  Object.assign(r,{deck,debt:0,pile:[],dir:1,turn:randomInt(r.players.length),phase:'play',winner:null,last:'Chia bài',match:randomUUID()})
}
function draw(r,p,n) {
  delete p.callBy
  for(let i=0;i<n;i++){
    if(!r.deck.length) r.deck=shuffle(r.pile.splice(0))
    if(!r.deck.length) return i
    p.hand.push(r.deck.pop())
  }
  return n
}
function legal(r,x){
  const mark=x.slice(1)
  if(r.debt) return r.rules.stack && (mark==='+2'||mark==='+4')
  return mark==='★'||x[0]===r.top[0]||mark===r.top.slice(1)
}
function next(r){
  r.turn=(r.turn+r.dir+r.players.length)%r.players.length
}
function advance(r,card,now) {
  const p=r.players[r.turn]
  if(!card){
    const n=draw(r,p,r.debt||1)
    r.last=p.name+(n?' rút '+n+' lá':' qua lượt')
    r.debt=0
    next(r)
    return
  }
  p.hand.splice(p.hand.indexOf(card),1)
  const mark=card.slice(1)
  const echo=r.rules.echo && mark===r.top.slice(1) && card[0]!==r.top[0]
  r.pile.push(r.top)
  r.top=card
  r.last=p.name+' đánh '+mark
  if(!p.hand.length){
    r.winner=p.name
    r.phase='lobby'
    r.debt=0
    for(const s of r.players){s.hand=[]; delete s.callBy}
    return
  }
  if(p.hand.length===1 && r.rules.shout) p.callBy=now+5000
  if(mark==='↶') r.dir*=-1
  if(mark==='⊘'){
    next(r)
    r.last+=' · '+r.players[r.turn].name+' mất lượt'
  } else if(mark==='+2'||mark==='+4'){
    r.debt+=Number(mark)
    if(!r.rules.stack){
      next(r)
      const victim=r.players[r.turn]
      r.last+=' · '+victim.name+' rút '+draw(r,victim,r.debt)+' lá'
      r.debt=0
    }
  } else if(echo){
    r.last+=' · thêm lượt'
    return
  }
  next(r)
}
module.exports=(db,clock=Date.now)=>{
  db.exec('CREATE TABLE IF NOT EXISTS prism_rooms(code TEXT PRIMARY KEY,state TEXT,updated INTEGER)')
  const lookup=db.prepare('SELECT state FROM prism_rooms WHERE code=? AND updated>?')
  const save=db.prepare('INSERT OR REPLACE INTO prism_rooms VALUES(?,?,?)')
  const open=db.prepare("SELECT code,json_extract(state,'$.players[0].name') AS host,json_array_length(state,'$.players') AS n,json_extract(state,'$.rules.limit') AS capacity FROM prism_rooms WHERE updated>? AND json_extract(state,'$.public')=1 AND json_extract(state,'$.phase')='lobby' AND n<capacity ORDER BY updated DESC LIMIT 40")
  function run(action,b,user,now){
    const bad=(error,status=400)=>[{error},status]
    if(action==='list') return [{rooms:open.all(now-30000)}]
    let code=b.code,r
    if(action==='create'){
      db.prepare('DELETE FROM prism_rooms WHERE updated<=?').run(now-3600000)
      do code=String(randomInt(100000,1000000))
      while(lookup.get(code,0))
      r={code,public:b.public===true,rules:defaults,players:[],phase:'lobby',version:0}
    } else {
      const row=typeof code==='string' && lookup.get(code,now-3600000)
      if(!row) return bad('Không tìm thấy phòng.',404)
      r=JSON.parse(row.state)
      r.rules={...defaults,...r.rules}
    }
    let me=r.players.find(p=>p.id===user.id)
    let changed=false
    if(['create','join'].includes(action)){
      if(!me){
        if(r.phase==='play'||r.players.length>=r.rules.limit) return bad('Phòng đã đầy hoặc đang chơi.')
        me={...user,token:randomUUID(),hand:[],seen:now}
        r.players.push(me)
        changed=true
      }
    } else if(!me||me.token!==b.token) return bad('Ghế đã hết hạn.',403)
    const touch=now-me.seen>=5000
    me.seen=now
    for(let i=r.players.length-1;i>=0;i--){
      if((action==='leave' && r.players[i]===me)||now-r.players[i].seen>60000){
        const [gone]=r.players.splice(i,1)
        if(r.phase==='play'){
          r.pile.push(...gone.hand)
          if(i<r.turn || (i===r.turn && r.dir<0)) r.turn--
          if(r.players.length) r.turn=(r.turn+r.players.length)%r.players.length
          if(r.players.length<2){
            r.phase='lobby'
            r.winner=r.players[0]?.name
            if(r.players.length){ r.players[0].hand=[]; delete r.players[0].callBy }
          }
        }
        changed=true
      }
    }
    if(!r.players.length){
      db.prepare('DELETE FROM prism_rooms WHERE code=?').run(code)
      return [{}]
    }
    // Hô độc lập với lượt đánh, không gia hạn đồng hồ hay đổi phiên bản lượt.
    let called=false
    if(r.phase==='play'){
      for(const p of r.players){
        if(p.callBy && now>=p.callBy){
          const n=draw(r,p,2)
          r.notice=p.name+' quên hô · rút '+n+' lá'
          r.noticeUntil=now+3500
          called=true
        }
      }
      if(action==='shout' && me.callBy && b.match===r.match){
        delete me.callBy
        r.notice=me.name+' hô UNO!'
        r.noticeUntil=now+3500
        called=true
      }
    }
    if(r.phase==='play' && now>=r.until){
      advance(r,null,now)
      changed=true
    } else if(action==='start'||action==='rules'){
      if(me!==r.players[0]||r.phase!=='lobby') return bad('Chỉ chủ phòng được chỉnh trước ván.')
      if(action==='start'){
        if(r.players.length<2) return bad('Cần ít nhất hai người.')
        start(r)
      } else {
        const {limit,cards,seconds,echo,reverse,stars,plus2,plus4,skip,stack,shout}=b.rules||{}
        if(!Number.isInteger(limit)||limit<Math.max(2,r.players.length)||limit>20||![4,6,8].includes(cards)||![10,20,30,45].includes(seconds)||![echo,reverse,stars,plus2,plus4,skip,stack,shout].every(x=>typeof x==='boolean')) return bad('Luật không hợp lệ.')
        r.rules={limit,cards,seconds,echo,reverse,stars,plus2,plus4,skip,stack,shout}
      }
      changed=true
    } else if(action==='play'||action==='draw'){
      if(r.phase!=='play'||changed||b.version!==r.version||me!==r.players[r.turn]) return bad('Lượt đã thay đổi.')
      const x=b.card
      if(action==='play' && (!me.hand.includes(x)||!legal(r,x))) return bad('Lá không hợp lệ.')
      if(action==='play' && me.callBy) return bad('Hãy hô UNO trước khi đánh lá cuối.')
      advance(r,action==='play'?x:null,now)
      changed=true
    }
    if(changed){
      r.version++
      r.until=now+r.rules.seconds*1000
    }
    if(changed||touch||called) save.run(code,JSON.stringify(r),now)
    if(action==='leave') return [{}]
    const {players,deck,pile,...view}=r
    return [{...view,callBy:me.callBy,playable:me.hand.map(x=>legal(r,x)),pileLength:pile?.length,now,token:me.token,me:players.indexOf(me),hand:me.hand,players:players.map(p=>({name:p.name,count:p.hand.length}))}]
  }
  return (action,b,member,send,guest)=>{
    const user=who(b,member,guest)
    if(user.error) return send({error:user.error},user.status)
    db.exec('BEGIN IMMEDIATE')
    let result
    try{
      result=run(action,b,user,clock())
      db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK'); throw e}
    return send(...result)
  }
}

