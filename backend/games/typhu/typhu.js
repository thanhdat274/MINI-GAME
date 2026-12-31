const {randomInt,randomUUID,randomBytes}=require('node:crypto')
const who=require('../../core/who')
const {create,current,play,drop,leaders,boardSizes,startCashes,themes}=require('../../../frontend/src/games/typhu/city.mjs')
const {act,timeout,cover,nextBidder,robotSale}=require('../../../frontend/src/games/typhu/bot.mjs')
const {trade,prune,hustle}=require('../../../frontend/src/games/typhu/trade.mjs')
const {rankPoints,REPEAT}=require('../../../frontend/src/games/typhu/rank.mjs')
const {dayStart}=require('../../../frontend/src/progress.mjs')
const GRACE=180000, OFFLINE=15000, PULSE=6000, RELOAD=4000
// Phòng chờ giữ lâu hơn để chủ phòng kịp sang ứng dụng khác gửi link mời.
const LOBBY=600000, HOST_WAIT=120000
// Mất mạng hoặc chuyển ứng dụng: vẫn đủ giờ của lượt, quá mức này máy mới đi thay ngay.
const ABSENT=70000
// Thời gian cho mỗi bước. Máy và người vắng mặt đi nhanh để cả bàn không phải chờ.
// Bàn đông thì mỗi bước ngắn lại: từ 6 người, rồi từ 8 người.
const PACES=[
  {from:8,roll:15000,deal:15000,visit:15000,seize:15000,debt:40000,auction:8000,bid:5000,robot:900,robotBid:400},
  {from:6,roll:20000,deal:20000,visit:20000,seize:20000,debt:45000,auction:10000,bid:8000,robot:1300,robotBid:600},
  {from:0,roll:30000,deal:30000,visit:30000,seize:30000,debt:60000,auction:12000,bid:8000,robot:1600,robotBid:700}
]
const SEALED=10000 // Đấu giá kín: mỗi lô một lượt trả giá.
const paceOf=r=>{
  const pace=PACES.find(p=>r.players.length>=p.from),turn=r.turn*1000
  return turn?{...pace,roll:turn,deal:turn,visit:turn,seize:turn}:pace
}
const TURNS=[0,15,30,45,60]
// Luật chủ phòng đổi được ở phòng chờ. Giá trị lạ thì bỏ qua.
function configure(r,b){
  const pick=(key,list)=>{if(list.includes(b[key]))r[key]=b[key]}
  pick('limit',[0,16,30]);pick('board',[0,...boardSizes]);pick('cash',[0,...startCashes]);pick('turn',TURNS);pick('theme',Object.keys(themes))
  for(const key of ['speed','strict','trade','takeover','public'])pick(key,[true,false])
  if([0,1,2].includes(b.bidding)){r.auction=b.bidding>0;r.sealed=b.bidding===2}
  if(Number.isInteger(b.capacity)&&b.capacity>=Math.max(2,r.players.length)&&b.capacity<=10)r.capacity=b.capacity
}
const present=(p,now,r)=>!p.left&&!p.away&&p.seen>now-(r.game?GRACE:LOBBY)
const online=(p,now)=>!p.bot&&!p.left&&!p.away&&p.seen>now-OFFLINE
const absent=(p,now)=>!online(p,now)&&(p.left||p.away||p.closed||p.seen<=now-ABSENT)
const hostGone=(r,now)=>{
  const p=r.players[r.host]
  return !online(p,now)&&(!!r.game||!present(p,now,r)||p.seen<=now-HOST_WAIT)
}
const BOTS=['Máy Mai','Máy Lan','Máy Cúc','Máy Trúc','Máy Sen','Máy Đào','Máy Quế','Máy Hồng','Máy Nhài']
module.exports=function typhu(db,clock=Date.now){
  db.exec('CREATE TABLE IF NOT EXISTS typhu_rooms(code TEXT PRIMARY KEY,state TEXT NOT NULL,updated INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS typhu_updated ON typhu_rooms(updated)')
  const get=db.prepare('SELECT state FROM typhu_rooms WHERE code=? AND updated>?')
  const put=db.prepare('INSERT OR REPLACE INTO typhu_rooms VALUES(?,?,?)')
  // Báo còn ở phòng bằng đúng một câu, không đụng đến phần khác của ván nên không cần giao dịch.
  const pulse=db.prepare("UPDATE typhu_rooms SET state=json_set(state,?,CAST(? AS INTEGER),?,json('false'),?,json('false')),updated=? WHERE code=? AND json_extract(state,?)=?")
  // Chỉ ghi khi phòng còn đúng như lúc đọc.
  const swap=db.prepare('UPDATE typhu_rooms SET state=?,updated=? WHERE code=? AND state=?')
  const remove=db.prepare('DELETE FROM typhu_rooms WHERE code=?')
  const clean=db.prepare('DELETE FROM typhu_rooms WHERE updated<=?')
  const count=db.prepare('SELECT count(*) AS n FROM typhu_rooms')
  const result=require('../../site/results').recorder(db)
  // Số ván hôm nay từng cặp trong bàn đã gặp nhau, không kể ván này.
  const meets=db.prepare(`SELECT a.player x,b.player y,count(*) n FROM game_results a JOIN game_results b ON b.src=a.src AND b.game=a.game AND b.player<>a.player
    WHERE a.src='typhu' AND a.finished>=?1 AND a.game<>?2 AND a.player IN (SELECT value FROM json_each(?3)) AND b.player IN (SELECT value FROM json_each(?3)) GROUP BY x,y`)
  const rank=db.prepare("INSERT OR IGNORE INTO game_ranks SELECT 'typhu',?1,json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?2)")
  // Ghi mỗi người một lần: thua ngay khi phá sản hoặc bỏ cuộc, còn lại chốt lúc hết ván.
  // Chỉ tính ván có từ hai người thật.
  const peopleOf=r=>r.players.flatMap((p,i)=>p.bot?[]:[i])
  function unscored(r){
    const g=r.game,people=peopleOf(r)
    return g&&r.match&&people.length>1?people.filter(i=>!r.scored.includes(i)&&(g.phase==='end'||g.players[i].out)):[]
  }
  function score(r,now){
    const g=r.game,due=unscored(r)
    if(!due.length)return
    const people=peopleOf(r),top=g.phase==='end'&&leaders(g)
    const ids=people.map(i=>r.players[i].id),met=new Map(meets.all(dayStart(now),r.match,JSON.stringify(ids)).map(m=>[m.x+'\n'+m.y,m.n]))
    r.rp||={}
    for(const i of due){
      const {id,quit}=r.players[i],again=ids.every(o=>o===id||met.get(id+'\n'+o)>=REPEAT)
      r.rp[i]=rankPoints(g,people,i,{quit,again})
    }
    // Ghi điểm hạng trước, một câu cho cả bàn.
    rank.run(r.match,JSON.stringify(due.map(i=>[r.players[i].id,r.rp[i].rp])))
    result.all('typhu',r.match,due.map(i=>[r.players[i].id,r.players[i].name,top&&top.includes(i)?top.length>1?0:1:-1]),true,now)
    r.scored.push(...due)
  }
  // Người thật thua hết thì chốt ván luôn, không bắt chờ máy đấu với nhau.
  function finish(r,now){
    const g=r.game
    if(!g||g.phase==='end'||!r.players.every((p,i)=>p.bot||g.players[i].out))return
    g.phase='end';g.stage++
    timer(r,now)
  }
  // known: phiên bản trình duyệt đang có. Trùng thì chỉ gửi giờ và ai đang online.
  function view(r,seat,now,known){
    const game=r.game,sale=game?.sale
    const trades=(r.trades||[]).filter(t=>t.expires>now&&(t.from===seat||t.to===seat))
      .map(t=>({...t,seconds:Math.ceil((t.expires-now)/1000)}))
    const seen=r.players.map(p=>online(p,now)),seconds=Math.max(0,Math.ceil((r.until-now)/1000))
    if(known===r.version)return {unchanged:true,version:r.version,seconds,online:seen,trades:trades.map(t=>t.id)}
    return {trades,code:r.code,invite:r.invite,online:seen,token:r.tokens[seat],seat,names:r.players.map(p=>p.name),bots:r.players.map(p=>!!p.bot),host:r.host,
      limit:r.limit,capacity:r.capacity,sealed:!!r.sealed,speed:!!r.speed,strict:!!r.strict,board:r.board||0,cash:r.cash||0,turn:r.turn||0,auction:r.auction!==false,trade:r.trade!==false,theme:r.theme||'viet',takeover:!!r.takeover,public:!!r.public,rp:r.rp||{},version:r.version,phase:game?.phase||'lobby',
      seconds,
      // Giá kín của người khác không được gửi xuống trình duyệt.
      game:game&&{...game,decks:undefined,...(sale?.bids&&{sale:{...sale,bids:sale.bids.filter(a=>a[0]===seat)}})}}
  }
  function timer(r,now){
    const {phase,sale}=r.game,pace=paceOf(r)
    r.until=now+(sale?.bids?SEALED:pace[phase]||0)
    r.next=now+(phase==='auction'?pace.robotBid:pace.robot)
  }
  const robotOf=(r,now)=>i=>!!r.players[i].bot||absent(r.players[i],now)
  // Đã đến lúc máy chủ phải đi thay ai chưa.
  function due(r,now){
    const g=r.game
    if(!g||g.phase==='end')return false
    const robot=robotOf(r,now)
    return now>=r.until||now>=r.next&&(g.phase==='auction'?nextBidder(g,robot)!==undefined:robot(current(g)))
  }
  // Chạy một bước thay cho máy, người vắng mặt hoặc người hết giờ. Trả về true nếu ván thay đổi.
  function tick(r,now){
    if(!due(r,now))return false
    const g=r.game,robot=robotOf(r,now),stage=g.stage
    if(g.phase==='auction'){
      if(now>=r.until)timeout(g)
      else{
        const price=g.sale.price
        // Không đấu giá bằng tiền của người đang vắng.
        robotSale(g,robot,i=>!!r.players[i].bot)
        r.next=now+paceOf(r).robotBid
        if(g.sale&&g.sale.price>price)r.until=Math.max(r.until,now+paceOf(r).bid)
      }
    }else if(robot(current(g))&&now>=r.next){
      const id=current(g)
      if(r.players[id].bot){hustle(r,id,now);act(g,id)}
      else timeout(g)
    }
    else timeout(g)
    if(g.stage!==stage)timer(r,now)
    return true
  }
  // Phần lớn yêu cầu chỉ hỏi có gì mới không: một câu đọc, không giữ khóa ghi.
  // Trả về undefined khi có việc phải ghi, lúc đó đi đường có giao dịch.
  function glance(b,me,now){
    const row=typeof b.code==='string'&&get.get(b.code,now-LOBBY)
    if(!row)return
    const r=JSON.parse(row.state),seat=r.players.findIndex(p=>p.id===me.id&&!p.left),player=r.players[seat]
    if(b.invite!=null&&b.invite!==r.invite||!player||r.tokens[seat]!==b.token||!r.players.some(p=>present(p,now,r)))return
    const late=now-player.seen>=PULSE||player.away
    if(late){player.seen=now;player.away=player.closed=false}
    if(hostGone(r,now)||due(r,now))return
    const at='$.players['+seat+']'
    if(late)pulse.run(at+'.seen',now,at+'.away',at+'.closed',now,b.code,at+'.id',me.id)
    return [view(r,seat,now,b.known)]
  }
  // swift: đọc rồi ghi có so khớp, không mở giao dịch. Trả về undefined thì chưa ghi gì, phải chạy lại trong giao dịch.
  function run(action,b,me,now,swift){
    const fail=(error,status=409)=>[{error},status]
    let code=b.code,r,old
    const store=()=>{
      const next=JSON.stringify(r)
      return swift?swap.run(next,now,code,old).changes>0:(put.run(code,next,now),true)
    }
    if(action==='create'){
      clean.run(now-LOBBY)
      if(count.get().n>=1000)return fail('Máy chủ đang đầy phòng.')
      do{code=String(randomInt(100000,1000000))}while(get.get(code,0))
      r={code,invite:randomBytes(12).toString('base64url'),players:[],tokens:[],host:0,game:null,until:0,next:0,version:0,public:b.public===true,
        capacity:[2,3,4,5,6,7,8,9,10].includes(b.capacity)?b.capacity:4,limit:[16,30].includes(b.limit)?b.limit:0,
        sealed:b.sealed===true,speed:b.speed===true,strict:b.strict===true,takeover:b.takeover===true,
        theme:typeof b.theme==='string'&&Object.hasOwn(themes,b.theme)?b.theme:'viet'}
    }else{
      const row=typeof code==='string'&&get.get(code,now-LOBBY)
      if(!row)return fail('Phòng không tồn tại hoặc đã hết hạn.',404)
      old=row.state
      r=JSON.parse(old)
      if(b.invite!=null&&b.invite!==r.invite)return fail('Link mời này đã hết hạn.',404)
      if(!r.players.some(p=>present(p,now,r))){
        if(swift)return
        remove.run(code)
        return fail('Mọi người đã rời phòng. Link mời hết hạn.',404)
      }
    }
    const g=r.game
    let seat=r.players.findIndex(p=>p.id===me.id&&!p.left)
    if(action==='join'&&seat>=0){
      action='state'
      b={...b,token:r.tokens[seat]}
    }
    if(action==='join'||action==='create'){
      if(g||r.players.length>=r.capacity)return fail('Phòng đã bắt đầu hoặc đã đủ người.')
      seat=r.players.push({...me,seen:now})-1
      r.tokens.push(randomUUID())
    }else if(seat<0||r.tokens[seat]!==b.token)return fail('Bạn không còn trong phòng.',403)
    const player=r.players[seat]
    const heartbeat=now-player.seen>=PULSE||player.away
    if(heartbeat){player.seen=now;player.away=player.closed=false}
    const changeHost=hostGone(r,now)
    if(changeHost)r.host=r.players.findIndex(p=>online(p,now))
    const stage=g?.stage
    if(action==='state'){
      if(!tick(r,now)){
        if(changeHost)r.version++
        if((heartbeat||changeHost)&&!store())return
        return [view(r,seat,now,b.known)]
      }
    }else if(action==='hide'){
      // Trình duyệt báo đang đóng trang: vài giây nữa coi như vắng. Tải lại trang thì kịp quay về, không mất gì.
      player.seen=now-OFFLINE+RELOAD
      player.closed=true
      if(changeHost)r.version++
      put.run(code,JSON.stringify(r),now)
      return [{}]
    }else if(action==='away'&&g){
      player.away=true
      r.tokens[seat]=randomUUID()
      if(!r.players.some(p=>present(p,now,r))){
        remove.run(code)
        return [{closed:true}]
      }
      if(seat===r.host){
        r.host=r.players.findIndex(p=>online(p,now))
        if(r.host<0)r.host=r.players.findIndex(p=>!p.left&&!p.away)
      }
    }else if(action==='leave'||action==='away'){
      const host=r.players[r.host]
      if(!g){r.players.splice(seat,1);r.tokens.splice(seat,1)}
      else{
        if(g.phase!=='end'&&!g.players[seat].out)player.quit=true
        r.players[seat].left=true
        drop(g,seat)
        score(r,now)
        if(g.stage!==stage)timer(r,now)
      }
      r.host=host===player?r.players.findIndex(p=>online(p,now)):r.players.indexOf(host)
      if(r.host<0)r.host=r.players.findIndex(p=>!p.bot&&present(p,now,r))
      if(r.host<0){remove.run(code);return [{closed:true}]}
    }else if(action==='start'){
      if(g||seat!==r.host||r.players.length<2||b.version!==r.version)return fail('Chờ đủ người hoặc cập nhật lại phòng.')
      r.game=create(r.players.length,r.limit,r);r.match=randomUUID();r.scored=[];r.rp={};r.asked={};timer(r,now)
    }else if(action==='config'){
      if(g||seat!==r.host)return fail('Chỉ chủ phòng đổi luật được khi chưa bắt đầu.')
      configure(r,b)
    }else if(action==='bot'){
      if(g||seat!==r.host)return fail('Chỉ chủ phòng thêm bớt máy khi chưa bắt đầu.')
      if(b.op==='add'){
        if(r.players.length>=r.capacity)return fail('Phòng đã đủ người.')
        const name=BOTS.find(n=>!r.players.some(p=>p.name===n))
        r.players.push({id:'bot:'+name,name,bot:true,seen:0})
        r.tokens.push(null)
      }else{
        const at=r.players.findLastIndex(p=>p.bot)
        if(at<0)return fail('Phòng chưa có máy.')
        r.players.splice(at,1);r.tokens.splice(at,1)
        seat=r.host=r.players.indexOf(player)
      }
    }else if(action==='again'){
      if(g?.phase!=='end'||seat!==r.host||b.version!==r.version)return fail('Chỉ chủ phòng được mở lại bàn.')
      const keep=p=>!p.left&&!p.away
      r.tokens=r.tokens.filter((_,i)=>keep(r.players[i]))
      r.players=r.players.filter(keep)
      seat=r.host=r.players.indexOf(player);r.game=null
    }else if(action==='trade'){
      if(!g||now>=r.until)return fail('Chờ cập nhật lượt mới.')
      const error=trade(r,seat,b,now)
      if(error)return fail(error)
      if(g.stage!==stage)timer(r,now)
    }else if(action==='play'){
      // So theo bước của ván: người khác xây nhà hay ra giá không làm hỏng cú bấm này.
      const done=g&&now<r.until&&b.stage===g.stage&&(b.move==='cover'?cover(g,seat):play(g,seat,b.move,b.value))
      if(!done)return fail(g?.phase==='auction'?'Đã có người trả giá trước. Hãy xem giá mới.':'Lượt đã thay đổi. Hãy thử lại.')
      if(g.stage!==stage)timer(r,now)
      else if(b.move==='bid'&&!g.sale.bids)r.until=Math.max(r.until,now+paceOf(r).bid)
    }else if(!['create','join'].includes(action))return fail('Thao tác không hợp lệ.',400)
    finish(r,now)
    prune(r,now)
    // Có kết quả phải ghi vào nhiều bảng thì cần giao dịch.
    if(swift&&unscored(r).length)return
    score(r,now)
    r.version++
    if(!store())return
    return [action==='leave'||action==='away'?{}:view(r,seat,now)]
  }
  return (action,b,member,send,guest)=>{
    const me=who(b,member,guest)
    if(me.error)return send({error:me.error},me.status)
    let reply=action==='state'&&glance(b,me,clock())
    if(reply)return send(...reply)
    if(['state','play','trade'].includes(action)){
      try{reply=run(action,b,me,clock(),true)}
      catch(e){if(!/BUSY|locked/i.test(e.code+e.message))throw e}
      if(reply)return send(...reply)
    }
    db.exec('BEGIN IMMEDIATE')
    try{reply=run(action,b,me,clock());db.exec('COMMIT')}
    catch(e){db.exec('ROLLBACK');throw e}
    return send(...reply)
  }
}

