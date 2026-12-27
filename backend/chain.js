const {randomInt,randomUUID} = require('node:crypto')
const {readFileSync} = require('node:fs')
const {makeLexicon,createMatch,advance,validate,pick,botWord,turnLimit} = require('../frontend/src/games/chain/game.mjs')
const {dictionary,check,choose,tail,starters,options}=require('../frontend/src/games/words/rules.mjs')
const common = require('../frontend/src/games/chain/common.json')
let lexicon
let vi
const vietnamese = {
  valid:(game,word)=>check(vi,[...game.used],word).word===word,
  hasNext:(word,used)=>vi.byFirst.get(tail(word))?.some(next=>!used.has(next)),
  bonus:(word,used)=>options(vi,[...used,word]).length<=3 ? {bonus:1,tag:'Từ hiểm'} : null,
  open:used=>pick(starters.filter(w=>vi.words.has(w)&&!used.has(w))) ||
    [...vi.words].find(w=>!used.has(w)&&vietnamese.hasNext(w,used))
}
const defaults={language:'en',lives:2,privateRoom:true,membersOnly:false,speedUp:true}
function validSettings(s) {
  return [2,3,4,6,12].includes(s.capacity) && [10,15,20,30,60].includes(s.limit) &&
    [1,2,3].includes(s.lives) && ['vi','en'].includes(s.language) &&
    typeof s.privateRoom==='boolean' && typeof s.membersOnly==='boolean' &&
    typeof s.speedUp==='boolean'
}
const botNames=['Mít','Bắp','Kem','Cốm','Mây','Bơ','Dâu','Cam','Nấm','Đậu','Mơ']
function inviteCode() {
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
}
const openings = common.filter(w=>w.length>=3 && !/[xzq]$/.test(w))
const active = room => room.game?.winner === null

function setTurn(room,time) {
  room.turnId = randomUUID()
  const sec = room.speedUp ? turnLimit(room.limit, room.game?.chainStreak || 0) : room.limit
  room.deadline = active(room) ? time+sec*1000 : 0
  room.botAt = active(room) && room.slots[room.game.turn]?.bot ? time+randomInt(1200,2400) : 0
}
function play(room,word,reason,time) {
  room.game = advance(room.game,lexicon,word,reason,room.language==='vi'?vietnamese:null)
  setTurn(room,time)
  room.version++
}

function leave(room,seat,time) {
  room.slots[seat] = null
  if (!room.game) room.slots.splice(seat,1)
  room.host = room.slots.findIndex(p=>p && !p.bot)
  const game = room.game
  if (!active(room) || !game.players[seat].lives) return
  game.players[seat].lives = 0
  game.events.push({seat,reason:'Rời phòng',eliminated:true})
  const remaining = game.players.filter(p=>p.lives)
  if (remaining.length===1) {
    game.winner = game.turn = game.players.findIndex(p=>p.lives)
    room.deadline = 0
  } else if (game.turn===seat) {
    do { game.turn=(game.turn+1)%game.players.length } while (!game.players[game.turn].lives)
    setTurn(room,time)
  }
}

function snapshot(room,seat,now) {
  const {code,host,capacity,limit,version,deadline,game,slots} = room
  const effectiveLimit = room.speedUp ? turnLimit(limit, game?.chainStreak || 0) : limit
  return {code,host,capacity,limit,turnLimit:effectiveLimit,version,seat,turnId:room.turnId,token:slots[seat].token,ranked:!!room.round,
    language:room.language,lives:room.lives,privateRoom:room.privateRoom,membersOnly:room.membersOnly,speedUp:room.speedUp,
    bots:slots.map(p=>!!p?.bot),
    names:slots.map(p=>p?.name || null),remaining:Math.max(0,deadline-now),
    game:game ? {...game,used:undefined} : null}
}

module.exports = function chainRooms(db,clock=Date.now) {
  const scores=require('./chainScores')(db)
  db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS chain_rooms(code TEXT PRIMARY KEY,state TEXT,updated INTEGER)')
  const get = db.prepare('SELECT state FROM chain_rooms WHERE code=? AND updated>?')
  const put = db.prepare('INSERT OR REPLACE INTO chain_rooms VALUES (?,?,?)')
  const clear = db.prepare('DELETE FROM chain_rooms WHERE updated<=?')
  const remove = db.prepare('DELETE FROM chain_rooms WHERE code=?')
  const count = db.prepare('SELECT count(*) AS n FROM chain_rooms')
  const discover=db.prepare(`SELECT code,state FROM chain_rooms WHERE updated>?
    AND json_extract(state,'$.privateRoom')=0 AND json_extract(state,'$.game') IS NULL
    AND json_array_length(state,'$.slots')<json_extract(state,'$.capacity')
    ORDER BY updated DESC LIMIT 40`)

  function handle(action,body,member,id) {
    const now=clock(), cutoff=now-3600000
    const error = (message,status=409)=>[{error:message},status]
    if (['create','join','finish'].includes(action) && body.type && body.type!==(member?'user':'guest'))
      return error('Phiên đã thay đổi. Hãy đăng nhập lại.')
    if (action==='finish') {
      const name=member || (typeof body.name==='string' && body.name.trim())
      if (!name || name.length>20) return error('Tên không hợp lệ.',400)
      return scores.finish(body,id,name,lexicon)
    }
    if (action==='list') return [discover.all(cutoff).map(row=>{
      const r=JSON.parse(row.state)
      return {code:r.code,name:r.slots[r.host].name,capacity:r.capacity,limit:r.limit,
        language:r.language,count:r.slots.length,membersOnly:r.membersOnly}
    })]
    let {code,token,capacity,limit}=body
    if(typeof code==='string') code=code.trim().toUpperCase()
    const {language,lives,privateRoom,membersOnly,speedUp}={...defaults,...body}
    const settings={capacity,limit,language,lives,privateRoom,membersOnly,speedUp}
    let room
    if (action==='create') {
      if (!validSettings(settings)) return error('Luật phòng không hợp lệ.',400)
      clear.run(cutoff)
      if (count.get().n>=1000) return error('Máy chủ đang đầy phòng.')
      do { code=inviteCode() } while(get.get(code,cutoff))
      room={code,...settings,host:0,version:0,slots:[],game:null,deadline:0}
    } else {
      const row=typeof code==='string' && get.get(code,cutoff)
      if (!row) return error('Không tìm thấy phòng hoặc phòng đã hết hạn.',404)
      room={...defaults,...JSON.parse(row.state)}
      if (room.game) room.game.used=new Set(room.game.used)
    }
    const save=()=>{
      if (room.round && room.game && !active(room))
        scores.record(room.round,room.language,'room',room.roster,room.game)
      put.run(code,JSON.stringify(room,(key,value)=>value instanceof Set?[...value]:value),now)
    }
    if (action==='create' || action==='join') {
      if (room.membersOnly && !member) return error('Phòng này chỉ dành cho tài khoản đã đăng nhập.',403)
      const name=member || (typeof body.name==='string' && body.name.trim())
      if (!name || name.length>20) return error('Tên người chơi không hợp lệ.',400)
      if (room.game) return error('Phòng đang chơi. Hãy chờ chủ phòng mở ván mới.')
      if (room.slots.length>=room.capacity) return error('Phòng đã đủ người.')
      token=randomUUID()
      room.slots.push({name,token,id})
      room.version++
    }
    const seat=room.slots.findIndex(p=>p && !p.bot && p.token===token)
    if (seat<0) return error('Bạn không còn trong phòng.',403)
    if (active(room) && now>=(room.botAt || room.deadline)) {
      while (active(room) && now>=(room.botAt || room.deadline)) {
        if (!room.botAt) play(room,null,'Hết giờ',room.deadline)
        else {
          const word=room.language==='vi' ?
            (Math.random()<.2 ? null : choose(vi,[...room.game.used])) : botWord(room.game,lexicon)
          play(room,word,'Bỏ lượt',room.botAt)
        }
      }
      save()
    }
    if (action==='state') {
      if (body.version===room.version) return [{unchanged:true,remaining:Math.max(0,room.deadline-now)}]
      return [snapshot(room,seat,now)]
    }
    if (action==='leave') {
      leave(room,seat,now)
      room.version++
      if (room.host<0) remove.run(code)
      else save()
      return [{}]
    }
    if (!['create','join'].includes(action)) {
      // A spectator leaving changes the roster but not the current turn.
      const sameTurn = (action==='answer' || action==='skip') && room.turnId && body.turnId===room.turnId
      if (body.version!==room.version && !sameTurn) return error('Lượt chơi đã thay đổi.')
      if (['settings','addBot','removeBot'].includes(action)) {
        if (seat!==room.host || room.game) return error('Chỉ chủ phòng được sửa trong phòng chờ.',403)
        if (action==='settings') {
          if (!validSettings(settings) || capacity<room.slots.length) return error('Số ghế không thể ít hơn số người trong phòng.',400)
          if (membersOnly && room.slots.some(p=>!p.bot && !p.id?.startsWith('user:')))
            return error('Phòng còn khách chưa đăng nhập.')
          Object.assign(room,settings)
        } else if (action==='addBot') {
          if (room.slots.length>=room.capacity) return error('Phòng đã đủ người.')
          const name=botNames.find(n=>!room.slots.some(p=>p.bot && p.name===n))
          room.slots.push({name,bot:true})
        } else {
          if (!Number.isInteger(body.index) || !room.slots[body.index]?.bot) return error('Ghế này không phải máy.')
          room.slots.splice(body.index,1)
          room.host=room.slots.findIndex(p=>!p.bot)
        }
        room.version++
      } else if (action==='start' || action==='lobby') {
        if (seat!==room.host) return error('Chỉ chủ phòng được bắt đầu ván.',403)
        if (action==='start') {
          if (room.game || room.slots.length<2) return error('Cần ít nhất hai người trong phòng chờ.')
          room.game=createMatch(room.slots.map(({name,bot})=>({name,label:name,bot:!!bot})),
            room.language==='vi'?vietnamese.open(new Set()):pick(openings),room.lives)
          room.roster=room.slots.map(({id,name})=>({id,name}))
          const ids=room.slots.filter(p=>!p.bot).map(p=>p.id)
          room.round=ids.every(Boolean) && new Set(ids).size===ids.length ? 'room:'+randomUUID() : null
          setTurn(room,now)
        } else {
          if (!room.game || active(room)) return error('Ván chưa kết thúc.')
          room.slots=room.slots.filter(Boolean)
          room.host=room.slots.findIndex(p=>!p.bot)
          room.game=null
          room.round=null
          room.roster=null
        }
        room.version++
      } else if (action==='answer' || action==='skip') {
        if (!active(room) || room.game.turn!==seat) return error('Chưa đến lượt bạn.')
        if (action==='answer') {
          if (typeof body.word!=='string') return error('Cần nhập một từ.',400)
          if (room.language==='vi') {
            const answer=check(vi,[...room.game.used],body.word)
            if (answer.error) return error(answer.error,400)
            body.word=answer.word
          } else {
            const invalid=validate(room.game,lexicon,body.word)
            if (invalid) return error(invalid,400)
          }
        }
        play(room,action==='answer'?body.word:null,'Bỏ lượt',now)
      } else return error('Yêu cầu không hợp lệ.',400)
    }
    save()
    return [snapshot(room,room.slots.findIndex(p=>p?.token===token),now)]
  }

  return (action,body,member,send,guest)=>{
    const id=member?'user:'+member:'guest:'+guest
    if (action==='ranking') return scores.ranking(body.language,body.mode,id,send)
    lexicon ||= makeLexicon(readFileSync(__dirname+'/../frontend/src/games/chain/dictionary.txt','utf8'),common)
    vi ||= dictionary(readFileSync(__dirname+'/../frontend/src/games/words/words.txt','utf8'))
    db.exec('BEGIN IMMEDIATE')
    let result
    try {
      result=handle(action,body,member,id)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
    return send(...result)
  }
}
