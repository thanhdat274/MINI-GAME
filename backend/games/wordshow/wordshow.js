const {prompts}=require('../../../frontend/src/games/paint/prompts.mjs')
const {randomInt}=require('node:crypto')
const {readFileSync}=require('node:fs')
const {dictionary,normalize}=require('../../../frontend/src/games/words/rules.mjs')
const {draw,pool,fold,mentions}=require('../../../frontend/src/games/guess/show.mjs')
const who=require('../../core/who')
const limits={paint:12,taboo:8,steal:2,bomb:8,pvp:2,spy:10,pair:2}
const topics=['hoa','nhà','nước','ăn','đường','đi','đầu','tay','mặt','bánh']
const pairs=['phở|bún bò','biển|hồ','xe máy|xe đạp','trà đào|trà chanh','chó|mèo','mưa|tuyết','bút chì|bút bi','bánh mì|bánh bao','sư tử|hổ','cà phê|ca cao']
const questions=['Tối nay ăn món gì?','Đi du lịch ở đâu?','Nuôi con vật gì?','Màu nào đẹp nhất?','Cuối tuần làm gì?','Chọn một loại trái cây','Món ăn sáng yêu thích?','Chọn một đồ uống','Mùa nào đẹp nhất?','Một bộ phim cả hai thích?','Chọn một môn thể thao','Ngày mưa làm gì?','Món quà bất ngờ là gì?','Chọn một loài hoa','Muốn có siêu năng lực gì?']
const cards=[
 ['mèo','chuột','meo','râu'],['xe đạp','bánh','đạp','xe'],['cây dừa','quả','biển','nước'],['đồng hồ','giờ','kim','phút'],
 ['ô tô','xe','lái','bánh'],['mặt trời','nắng','sáng','nóng'],['bánh mì','ổ','bột','kẹp'],['cá mập','biển','răng','vây'],
 ['máy bay','trời','cánh','sân bay'],['kem','lạnh','ốc quế','đá'],['con voi','vòi','ngà','tai'],['hoa sen','hồ','bùn','hồng']]
const group=m=>['paint','taboo','steal'].includes(m)
function advance(r,now,seat){
  const word=r.list.shift()[0]
  r.note=word+' · '+(seat==null?'Không ai đoán đúng':r.names[seat]+' đoán đúng')
  r.history.push(r.note)
  if(seat!=null){
    r.points[seat]++
    if(r.mode!=='steal'&&r.names.length>2)r.points[r.turn]++
  }else r.hard??=word
  if(!r.list.length){
    const best=Math.max(...r.points)
    finish(r,r.points.flatMap((n,k)=>best&&n===best?[k]:[]),r.note)
    return
  }
  r.turn=r.round++%r.names.length
  r.until=now+(r.mode==='steal'?20000:60000)
  r.shared=null;r.stolen=false
}
const THINK=90000 // Gián điệp và Tâm đầu ý hợp: quá giờ thì bỏ lượt, để một người vắng không làm kẹt cả phòng.
let words
function finish(r,winners,note){
  Object.assign(r,{phase:'end',winners,note,until:0})
}
function fuse(r,now){
  r.prompt=draw(topics.filter(t=>t!==r.prompt),1)[0]
  r.until=now+randomInt(20,46)*1000
}
function next(r){
  do r.turn=(r.turn+1)%r.names.length
  while(!r.points[r.turn])
}
function start(r,now){
  r.phase='play'
  r.began=now
  r.points=r.names.map(()=>r.mode==='bomb'?3:0)
  r.turn=0
  r.round=1
  r.used=[];r.passes=r.names.map(()=>0)
  if(group(r.mode)){
    const steal=r.mode==='steal'
    r.list=steal?draw(pool,6):draw(r.mode==='paint'?prompts.map(w=>[w]):cards,r.names.length)
    r.history=[]
    r.until=now+(steal?20000:60000)
  }
  if(r.mode==='bomb') fuse(r,now)
  if(r.mode==='spy'){
    r.spy=randomInt(r.names.length)
    r.secrets=pairs[randomInt(pairs.length)].split('|')
    if(randomInt(2)) r.secrets.reverse()
    r.clues=[]
    r.votes={}
    r.until=now+THINK
  }
  if(r.mode==='pair'){
    r.list=draw(questions,10)
    r.answers={}
    r.history=[]
    r.until=now+THINK
  }
  if(r.mode==='pvp'){
    r.list=draw(pool,5)
    r.until=now+30000
    r.history=[]
  }
}
function duel(r,seat,now){
  if(seat!==null) r.points[seat]++
  const [word]=r.list.shift()
  r.note=(seat===null?'Hết giờ':r.names[seat]+' nhanh nhất')+' · '+word
  r.history.push(r.note)
  if(seat===null)r.hard??=word
  if(!r.list.length||Math.max(...r.points)>=3){
    const [a,b]=r.points
    finish(r,a===b?[]:[a>b?0:1],r.note)
  } else {r.round++;r.until=now+30000}
}
function clue(r,text,now){
  r.clues.push(text)
  r.until=now+THINK
  if(++r.turn===r.names.length) r.phase='vote'
}
function tally(r){
  const votes=Object.values(r.votes)
  const counts=r.names.map((_,k)=>votes.filter(v=>v===k).length)
  const caught=counts.every((n,k)=>k===r.spy||n<counts[r.spy])
  r.points=counts
  finish(r,caught?r.names.map((_,k)=>k).filter(k=>k!==r.spy):[r.spy],
    (caught?'Bắt đúng! ':'Gián điệp thoát! ')+r.names[r.spy]+' · '+r.secrets.join(' / '))
}
function compare(r,now){
  const [a,b]=[r.answers[0],r.answers[1]],same=a!==undefined&&a===b
  if(same) r.points=r.points.map(n=>n+1)
  r.history.push([r.list.shift(),a??'(bỏ trống)',b??'(bỏ trống)',same])
  r.answers={}
  r.until=now+THINK
  if(!r.list.length) finish(r,[],r.points[0]*10+'% ăn ý')
  else r.round++
}
function expire(r,now){
  if(!r.until||now<r.until) return false
  while(r.until&&now>=r.until){
    const at=r.until
    if(group(r.mode))advance(r,at,null)
    else if(r.mode==='pvp') duel(r,null,at)
    else if(r.mode==='pair') compare(r,at)
    else if(r.mode==='spy') r.phase==='vote'?tally(r):clue(r,'(bỏ lượt)',at)
    else {
      r.hard??=r.prompt
      r.note='💥 '+r.names[r.turn]+' mất một tim!'
      r.points[r.turn]--
      if(r.points.filter(Boolean).length===1) finish(r,[r.points.findIndex(Boolean)],r.note)
      else {next(r);fuse(r,at);r.round++}
    }
  }
  return true
}
function play(r,i,body,now){
  if(r.mode==='paint'&&i===r.turn){
    if(body.match!=null&&body.match!==(r.match||1))return 'Ván đã đổi.'
    const path=body.value
    const marker=n=>n===0||n>65025
    if(!Array.isArray(path)||path.length>1200||
      path.some((n,j)=>!Number.isInteger(n)||n<0||n>65049||
        (marker(n)?j===path.length-1||marker(path[j+1]):j===0)))return 'Nét vẽ không hợp lệ.'
    r.shared=path.length?path:null
    return
  }
  const s=typeof body.value==='string'?normalize(body.value):''
  if(!s||s.length>80||!fold(s)) return 'Nhập từ 1 đến 80 ký tự.'
  if(r.mode==='bomb'){
    if(i!==r.turn) return 'Chưa đến lượt bạn.'
    words??=dictionary(readFileSync(__dirname+'/../../../frontend/src/games/words/words.txt','utf8')).words
    if(!s.split(' ').includes(r.prompt)||!words.has(s)) return 'Cần từ hai tiếng có “'+r.prompt+'” trong từ điển.'
    if(r.used.includes(s)) return 'Từ này đã dùng rồi.'
    r.used.push(s);(r.passes??=r.names.map(()=>0))[i]++
    r.note=r.names[i]+' → '+s
    next(r)
  } else if(group(r.mode)){
    const card=r.list[0]
    if(r.mode==='steal'){
      if(i!==r.turn)return 'Chưa đến lượt bạn.'
      if(fold(s)===fold(card[0])) advance(r,now,i)
      else if(r.stolen) advance(r,now,null)
      else {r.turn=1-i;r.stolen=true;r.until=now+5000}
    }else if(i===r.turn){
      if(card.some(w=>mentions(s,w)))return 'Mô tả có từ cấm hoặc đáp án.'
      r.shared=s
    }else if(!r.shared||fold(s)!==fold(card[0]))return 'Chưa đúng, thử lại nhé.'
    else advance(r,now,i)
  } else if(r.mode==='pvp'){
    if(s!==normalize(r.list[0][0])) return 'Chưa đúng, thử lại với đầy đủ dấu.'
    duel(r,i,now)
  } else if(r.mode==='pair'){
    if(i in r.answers) return 'Bạn đã trả lời.'
    r.answers[i]=s
    if(Object.keys(r.answers).length===2) compare(r,now)
  } else if(r.phase==='play'){
    if(i!==r.turn) return 'Chưa đến lượt bạn.'
    if(r.secrets.some(w=>mentions(s,w))) return 'Hãy mô tả gián tiếp hơn.'
    clue(r,s,now)
  } else {
    const target=Number(s)
    if(i in r.votes||target===i||!Number.isInteger(target)||!r.names[target]) return 'Phiếu không hợp lệ.'
    r.votes[i]=target
    if(Object.keys(r.votes).length===r.names.length) tally(r)
  }
}
function view(r,i,now){
  const {code,version,names,phase,mode,points,turn,round,note,winners,clues,history}=r
  const out={code,version,names,phase,mode,points,turn,round,note,winners,clues,history,seat:i,hard:r.hard,passes:r.passes,match:r.match||1,react:r.react,ready:r.ready}
  if(phase==='wait'||phase==='end') return out
  if(group(mode))return {...out,shared:r.shared,stolen:r.stolen,left:Math.ceil((r.until-now)/1000),ms:r.until-now,
    prompt:mode==='steal'?r.list[0][1]:undefined,
    card:mode!=='steal'&&i===turn?r.list[0]:undefined}
  const clock=r.until?{left:Math.ceil((r.until-now)/1000),ms:r.until-now}:{}
  if(mode==='spy') return {...out,...clock,secret:r.secrets[i===r.spy?1:0],sent:i in r.votes}
  if(mode==='pair') return {...out,...clock,prompt:r.list[0],sent:i in r.answers}
  if(mode==='bomb') return {...out,prompt:r.prompt,hot:r.until-now<5000,used:r.used.slice(-5)}
  return {...out,prompt:r.list[0][1],left:Math.ceil((r.until-now)/1000),ms:r.until-now}
}
module.exports=(db,clock=Date.now)=>{
  db.exec(`CREATE TABLE IF NOT EXISTS wordshow(code TEXT PRIMARY KEY,v INTEGER,data TEXT,updated INTEGER);
    CREATE TABLE IF NOT EXISTS wordwins(code TEXT,player TEXT,name TEXT,mode TEXT,PRIMARY KEY(code,player))`)
  const result=require('../../site/results').recorder(db)
  const get=db.prepare('SELECT data FROM wordshow WHERE code=? AND updated>?')
  const save=db.prepare('UPDATE wordshow SET data=?,v=?,updated=? WHERE code=? AND v=?')
  const record=db.prepare('INSERT OR IGNORE INTO wordwins VALUES(?,?,?,?)')
  db.exec('CREATE TABLE IF NOT EXISTS wordtime(code TEXT PRIMARY KEY, played INTEGER)')
  // Chỉ khôi phục chiến thắng cũ có thời gian xác thực. Không suy đoán người thua.
  db.exec(`INSERT OR IGNORE INTO game_results
    SELECT 'guess',w.code,w.player,w.name,1,1,t.played FROM wordwins w JOIN wordtime t USING(code)`)
  return (action,body,member,send,guest)=>{
    const fail=(error,status=400)=>send({error},status)
    const me=who(body,member,guest)
    if(me.error) return fail(me.error,me.status)
    const now=clock(),cutoff=now-3600000
    if(action==='rank'){
      const d=new Date(now+7*3600000)
      d.setUTCHours(0,0,0,0)
      if(body.period==='week')d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7)
      else if(body.period==='month')d.setUTCDate(1)
      else d.setTime(0)
      return send({rows:db.prepare('SELECT max(name) AS name,count(*) AS wins FROM wordwins LEFT JOIN wordtime USING(code) WHERE coalesce(played,0)>=? GROUP BY player ORDER BY wins DESC,name LIMIT 10').all(+d-7*3600000)})
    }
    if(action==='create'){
      if(!Object.hasOwn(limits,body.mode)) return fail('Trò không hợp lệ.')
      db.prepare('DELETE FROM wordshow WHERE updated<=?').run(cutoff)
      const code=randomInt(10000000,100000000).toString()
      const r={code,public:body.public===true,capacity:limits[body.mode],mode:body.mode,version:0,names:[me.name],ids:[me.id],phase:'wait'}
      if(!db.prepare('INSERT OR IGNORE INTO wordshow VALUES(?,?,?,?)').run(code,0,JSON.stringify(r),now)) return fail('Hãy tạo lại phòng.')
      return send(view(r,0,now))
    }
    const row=typeof body.code==='string'&&get.get(body.code,cutoff)
    if(!row) return fail('Phòng không tồn tại hoặc đã hết hạn.',404)
    const r=JSON.parse(row.data)
    if(body.paintOnly&&r.mode!=='paint')return fail('Mã này không phải phòng vẽ.')
    const ended=r.phase==='end'
    let quit=-1 // Người bỏ trận đang đấu: tính thua, để thoát phòng không né được trận sắp thua.
    let i=r.ids.indexOf(me.id)
    if(i<0&&action!=='join') return fail('Bạn không ở phòng này.',403)
    if(i<0){
      if(r.phase!=='wait'||r.ids.length>=limits[r.mode]) return fail('Phòng đầy hoặc đang chơi.')
      if(r.names.includes(me.name)) return fail('Tên đã có trong phòng.')
      i=r.ids.push(me.id)-1
      r.names.push(me.name)
    } else if(!expire(r,now)||action==='leave'){
      if(action==='state'||action==='join'){
        if(i===0 && r.phase!=='end') db.prepare('UPDATE wordshow SET updated=? WHERE code=? AND updated<? AND v=?').run(now,r.code,now-10000,r.version)
        return send(view(r,i,now))
      }
      if(action==='rematch'&&r.phase==='end'&&!r.note.includes('đã rời phòng')&&(body.version===r.version||body.match===(r.match||1))){
        r.ready??=[]
        if(!r.ready.includes(i)) r.ready.push(i)
        if(r.ready.length===r.names.length){
          const {code,mode,names,ids,version,capacity}=r,isPublic=r.public,match=(r.match||1)+1
          for(const k of Object.keys(r))delete r[k]
          Object.assign(r,{code,mode,names,ids,version,capacity,public:isPublic,match,phase:'wait'})
          start(r,now)
        }
      } else if(action==='react'&&r.phase==='play'&&['😂','🔥','👏','😱'].includes(body.value)){
        if(now-(r.react?.at??0)<1000)return fail('Chờ một giây nhé.')
        r.react={at:now,i,emoji:body.value}
        if(!save.run(JSON.stringify(r),r.version,now,r.code,r.version).changes)return fail('Thử lại nhé.',409)
        return send(view(r,i,now))
      } else if(action==='leave'){
        if(r.phase==='wait'&&i>0){r.ids.splice(i,1);r.names.splice(i,1)}
        else if(r.phase==='end'){
          r.ready=r.ready?.filter(k=>k!==i)
          // Báo cho người ở lại, nếu không họ chờ phục thù mãi.
          if(!r.note.includes(r.names[i]+' đã rời phòng')) r.note+=' · '+r.names[i]+' đã rời phòng.'
        }else{
          if(r.phase!=='wait'&&r.mode!=='pair'&&now-(r.began??now)>5000) quit=i
          finish(r,quit>=0&&r.ids.length===2?[1-i]:[],r.names[i]+' đã rời phòng.')
        }
      } else if(body.version!==r.version && !(action==='play'&&body.round===r.round&&body.phase===r.phase&&(['pair','pvp','paint','taboo'].includes(r.mode)||r.phase==='vote'))) return fail('Lượt đã đổi, thử lại nhé.',409)
      else if(action==='start'&&i===0&&r.phase==='wait'&&r.ids.length>=(r.mode==='spy'?3:2)) start(r,now)
      else if(action==='play'&&['play','vote'].includes(r.phase)){
        const error=play(r,i,body,now)
        if(error) return fail(error)
      } else return fail('Thao tác không hợp lệ.')
    }
    r.version++
    if(!save.run(JSON.stringify(r),r.version,now,r.code,r.version-1).changes) return fail('Phòng vừa thay đổi, thử lại nhé.',409)
    const game=r.match?r.code+'-'+r.match:r.code
    if(!ended && r.phase==='end' && (quit>=0 || !r.note.includes('đã rời phòng'))){
      r.ids.forEach((id,k)=>result('guess',game,{id,name:r.names[k]},
        k===quit ? -1 : !r.winners.length ? 0 : r.winners.includes(k) ? 1 : -1,true,now))
    }
    if(r.winners?.length)db.prepare('INSERT OR IGNORE INTO wordtime VALUES(?,?)').run(game,now)
    for(const seat of r.winners||[]) record.run(game,r.ids[seat],r.names[seat],r.mode)
    return send(action==='leave'?{}:view(r,i,now))
  }
}
