const { randomInt, randomUUID } = require('node:crypto')
const who = require('../../core/who')
const {standard,engine,switchMode,modes,checkRules,pickRules,mixRules,mates}=require('../../../frontend/src/games/prismRules.mjs')
const game=engine(randomInt,randomUUID)
const {botMove,botWatch,schedule,publicView,levels}=require('../../../frontend/src/games/prismBot.mjs')
const FORMAT=2 // Tăng khi đổi cách lưu phòng; phòng kiểu cũ coi như đã hết hạn.
module.exports=(db,clock=Date.now)=>{
  db.exec('CREATE TABLE IF NOT EXISTS prism_rooms(code TEXT PRIMARY KEY,state TEXT,updated INTEGER)')
  const result=require('../../site/results').recorder(db)
  const lookup=db.prepare('SELECT state FROM prism_rooms WHERE code=? AND updated>?')
  const save=db.prepare('INSERT OR REPLACE INTO prism_rooms VALUES(?,?,?)')
  const open=db.prepare("SELECT code,json_extract(state,'$.players[0].name') AS host,json_array_length(state,'$.players') AS n,json_extract(state,'$.rules.limit') AS capacity FROM prism_rooms WHERE updated>? AND json_extract(state,'$.format')="+FORMAT+" AND json_extract(state,'$.public')=1 AND json_extract(state,'$.phase')='lobby' AND n<capacity ORDER BY updated DESC LIMIT 40")
  function run(action,b,user,now){
    const bad=(error,status=400)=>[{error},status]
    if(action==='list') return [{rooms:open.all(now-30000)}]
    let code=b.code,r
    if(action==='create'){
      db.prepare('DELETE FROM prism_rooms WHERE updated<=?').run(now-3600000)
      do code=String(randomInt(100000,1000000))
      while(lookup.get(code,0))
      r={code,format:FORMAT,public:b.public===true,mode:'standard',rules:standard,players:[],phase:'lobby',version:0}
    } else {
      const row=typeof code==='string' && lookup.get(code,now-3600000)
      r=row&&JSON.parse(row.state)
      if(r?.format!==FORMAT) return bad('Không tìm thấy phòng.',404)
      r.rules=pickRules(r.rules)
    }
    const playing=r.phase==='play'
    r.level??=1
    let me=r.players.find(p=>!p.bot&&p.id===user.id)
    let changed=false
    if(['create','join'].includes(action)){
      if(!me){
        if(r.phase!=='lobby'||r.players.length>=r.rules.limit) return bad('Phòng đã đầy hoặc đang chơi.')
        me={...user,token:randomUUID(),hand:[],seen:now}
        // Người thật luôn đứng trước máy để ghế chủ phòng có thể chuyển tự động.
        const firstBot=r.players.findIndex(p=>p.bot)
        r.players.splice(firstBot<0?r.players.length:firstBot,0,me)
        changed=true
      }
    } else if(!me||me.token!==b.token) return bad('Ghế đã hết hạn.',403)
    const touch=now-me.seen>=5000
    me.seen=now
    const rivals=r.players.filter(p=>!p.bot).length // Đếm trước khi có ai rời, kẻo thắng người vừa bỏ ván lại thành thắng máy.
    for(let i=r.players.length-1;i>=0;i--){
      if(r.players[i].bot) continue
      if((action==='leave' && r.players[i]===me)||now-r.players[i].seen>60000){
        // Bỏ ván đang đấu với người khác thì tính thua, để thoát phòng không né được ván sắp thua.
        if(r.phase==='play'&&rivals>1) result('prism',r.match,r.players[i],-1,true,now)
        const won=game.remove(r,i)
        for(const p of won||[]) if(!p.bot&&rivals>1) result('prism',r.match,p,1,true,now)
        if(!won&&playing&&r.players.length===1&&!r.players[0].bot) result('prism',r.match,r.players[0],1,true,now)
        changed=true
      }
    }
    // Đấu đội có thể xếp máy ngồi trước người, nên đưa người thật lên đầu trước khi chọn chủ phòng mới.
    if(r.phase==='lobby'&&r.players[0]?.bot&&r.players.some(p=>!p.bot)){
      r.players.sort((a,c)=>!!a.bot-!!c.bot)
      r.result=null
    }
    if(!r.players.length||r.players[0].bot){
      db.prepare('DELETE FROM prism_rooms WHERE code=?').run(code)
      return [{}]
    }
    if(game.expire(r,now)) changed=true
    // Hô và bắt lỗi độc lập với lượt đánh, không gia hạn đồng hồ hay đổi phiên bản lượt.
    let called=false
    if(r.phase==='play'&&b.match===r.match){
      if(action==='shout') called=game.shout(r,me,now)
      if(action==='catch') called=!changed&&b.version===r.version&&game.capture(r,me,r.players[b.seat],now)
    }
    const watched=changed?'':botWatch(r,now,game)
    if(watched) called=true
    if(action==='bots'){
      if(me!==r.players[0]||r.phase!=='lobby') return bad('Chỉ chủ phòng được chỉnh máy trước ván.')
      const humans=r.players.filter(p=>!p.bot)
      if(!Number.isInteger(b.count)||b.count<0||b.count+humans.length>r.rules.limit||
         !Number.isInteger(b.level)||!levels[b.level]) return bad('Số máy hoặc độ khó không hợp lệ.')
      r.level=b.level
      r.players=humans.concat(Array.from({length:b.count},(_,i)=>({name:'Máy '+(i+1),bot:true,hand:[]})))
      changed=true
    } else if(watched==='move'){
      changed=true
    } else if(r.phase==='play' && r.players[r.turn].bot && now>=r.botAt){
      botMove(r,now,game)
      changed=true
    } else if(r.phase==='play' && now>=r.until){
      game.timeout(r)
      changed=true
    } else if(action==='start'||action==='rules'||action==='mode'||action==='finish'){
      const between=r.phase==='round'&&['start','finish'].includes(action)
      if(me!==r.players[0]||r.phase!=='lobby'&&!between) return bad('Chỉ chủ phòng được chỉnh trước ván.')
      if(action==='mode'){
        if(!modes.includes(b.mode)) return bad('Chế độ không hợp lệ.')
        switchMode(r,b.mode)
      } else if(action==='start'){
        if(r.players.length<2) return bad('Cần ít nhất hai người.')
        if(r.rules.teams&&r.players.length!==4) return bad('Đấu đội cần đủ bốn người, hãy thêm máy.')
        game.start(r)
      } else if(action==='finish'){
        r.phase='lobby' // Dừng trận giữa hai ván, không có người thắng.
        r.result=null
      } else {
        if([1,2,3].includes(b.pair)) r.pair=b.pair
        const rules=mixRules(r.rules,b.rules)
        if(b.rules?.teams===true&&r.players.length>4) return bad('Đấu đội chỉ có bốn người, hãy bớt máy trước.')
        if(!checkRules(r.mode,rules,r.players.length)) return bad(r.mode==='standard'?'Chọn Chơi với bạn bè để bật tắt luật.':'Luật không hợp lệ.')
        r.rules=rules
      }
      changed=true
    } else if(['play','draw','challenge','color'].includes(action)){
      if(r.phase!=='play'||changed||b.version!==r.version) return bad('Lượt đã thay đổi.')
      const error=game.move(r,me,action,b,now)
      if(error) return bad(error)
      changed=true
    }
    if(changed){
      r.version++
      schedule(r,now)
      if(action==='start') r.botAt+=1500 // Kịp đọc ai chia bài và lá mở đầu.
    }
    if(playing && r.phase!=='play' && Number.isInteger(r.result?.seat)){
      r.players.forEach((p,i)=>{
        if(!p.bot) result('prism',r.match,p,mates(r,i,r.result.seat)?1:-1,rivals>1,now)
      })
    }
    if(changed||touch||called) save.run(code,JSON.stringify(r),now)
    if(action==='leave') return [{}]
    return [{...publicView(r,me,now,game),token:me.token}]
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

