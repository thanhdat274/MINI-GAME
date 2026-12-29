const {randomInt,randomUUID} = require('node:crypto')
const {readFileSync} = require('node:fs')
const {makeLexicon,createMatch,advance,validate,pick,botWord,turnLimit,reroll,nextSeat,passTurn,survivor,englishRules,NOT_FOUND} = require('../../../frontend/src/games/chain/game.mjs')
const {createRace,answerRace,answered,roundDone,endRound} = require('../../../frontend/src/games/chain/race.mjs')
const {dictionary,check,choose,normalize,matchRules}=require('../../../frontend/src/games/words/rules.mjs')
const common = require('../../../frontend/src/games/chain/common.json')
let lexicon
let vi
let vietnamese
let english
const emotes = ['😂','😱','🔥','👏','😭','🤔']
const defaults={language:'en',mode:'classic',lives:2,privateRoom:true,membersOnly:false,speedUp:true}
function validSettings(s) {
  return [2,3,4,6,8,12].includes(s.capacity) && ['classic','team','race','coop'].includes(s.mode) &&
    (s.mode!=='team' || (s.capacity>=4 && s.capacity%2===0)) && [10,15,20,30,60].includes(s.limit) &&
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
const racing = room => room.game?.mode === 'race'

function setTurn(room,time) {
  room.turnId = randomUUID()
  const sec = room.speedUp ? turnLimit(room.limit, room.game?.chainStreak || 0) : room.limit
  room.deadline = active(room) ? time+sec*1000 : 0
  room.startedAt = time
  room.hints = {}
  room.botTurns = active(room) && racing(room) ? room.slots.flatMap((p,seat)=>
    p?.bot && room.game.players[seat].lives ? [{seat,at:time+randomInt(2500,Math.max(3000,sec*600))}] : []) : []
  room.botAt = active(room) && room.slots[room.game.turn]?.bot ? time+randomInt(1200,2400) : 0
}
function play(room,word,reason,time) {
  room.game = advance(room.game,lexicon,word,reason,room.language==='vi'?vietnamese:null)
  setTurn(room,time)
  room.version++
}

// Race bots answer on their own schedule; the round closes once everyone is in or time is up.
function race(room,seat,word,time) {
  room.game = answerRace(room.game,seat,word,time-room.startedAt)
  room.version++
  if (roundDone(room.game)) closeRound(room,time)
}
function closeRound(room,time) {
  room.game = endRound(room.game,room.language==='vi'?vietnamese:english)
  setTurn(room,time)
  room.version++
}
function guess(room) {
  if (room.language!=='vi') return botWord(room.game,lexicon)
  return Math.random()<.2 ? null : choose(vi,[...room.game.used])
}
function raceGuess(room) {
  if (Math.random()<.2) return null
  if (room.language==='vi') return choose(vi,[...room.game.used]) || null
  const letter=room.game.word.at(-1)
  return pick(common.filter(w=>w[0]===letter && !room.game.used.has(w))) || null
}
// Replays everything that should have happened since the last request.
function catchUp(room,now) {
  let changed=false
  while (active(room)) {
    const bot=racing(room) ? room.botTurns.reduce((a,b)=>!a || b.at<a.at?b:a,null) : null
    const due=bot ? Math.min(bot.at,room.deadline) : room.botAt || room.deadline
    if (now<due) break
    changed=true
    if (racing(room)) {
      if (!bot || bot.at>room.deadline) closeRound(room,due)
      else {
        room.botTurns=room.botTurns.filter(b=>b!==bot)
        race(room,bot.seat,raceGuess(room),due)
      }
    } else if (room.botAt) play(room,guess(room),'Bỏ lượt',due)
    else play(room,null,'Hết giờ',due)
  }
  return changed
}

function leave(room,seat,time) {
  room.slots[seat] = null
  if (!room.game) room.slots.splice(seat,1)
  room.host = room.slots.findIndex(p=>p && !p.bot)
  const game = room.game
  if (!active(room) || !game.players[seat].lives) return
  game.players[seat].lives = 0
  game.events.push({seat,reason:'Rời phòng',eliminated:true})
  game.winner = survivor(game)
  if (game.winner!==null) {
    if (!racing(room)) game.turn = game.winner
    room.deadline = 0
  } else if (racing(room)) {
    room.botTurns = room.botTurns.filter(b=>b.seat!==seat)
    if (roundDone(game)) closeRound(room,time)
  } else if (game.turn===seat) {
    passTurn(game,nextSeat(game))
    setTurn(room,time)
  }
}

// Emotes and spectators change without touching the game version.
function social(room,now) {
  return {emotes:room.emotes.filter(e=>now-e.at<4000).map(({id,name,emote})=>({id,name,emote})),
    watchers:room.watchers.map(w=>w.name)}
}
function publicGame(game,seat) {
  if (!game) return null
  // Answers stay secret until the round closes.
  const answers=game.answers?.map(a=>a.seat===seat?{seat:a.seat,word:a.word}:{seat:a.seat})
  return {...game,used:undefined,answers}
}

function snapshot(room,seat,now,token=room.slots[seat].token) {
  const {code,host,capacity,limit,version,deadline,game,slots} = room
  const effectiveLimit = room.speedUp ? turnLimit(limit, game?.chainStreak || 0) : limit
  return {code,host,capacity,limit,turnLimit:effectiveLimit,version,seat,turnId:room.turnId,token,mode:room.mode,hint:room.hints?.[seat] || '',...social(room,now),ranked:!!room.round,
    language:room.language,lives:room.lives,privateRoom:room.privateRoom,membersOnly:room.membersOnly,speedUp:room.speedUp,
    bots:slots.map(p=>!!p?.bot),
    names:slots.map(p=>p?.name || null),remaining:Math.max(0,deadline-now),
    game:publicGame(game,seat)}
}

module.exports = function chainRooms(db,clock=Date.now) {
  const scores=require('./chainScores')(db)
  db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS chain_rooms(code TEXT PRIMARY KEY,state TEXT,updated INTEGER)')
  db.exec(`CREATE TABLE IF NOT EXISTS chain_reports(
    language TEXT NOT NULL,word TEXT NOT NULL,player TEXT NOT NULL,time INTEGER NOT NULL,
    PRIMARY KEY(language,word,player))`)
  const reported=db.prepare('SELECT count(*) AS n FROM chain_reports WHERE player=? AND time>?')
  const addReport=db.prepare('INSERT OR IGNORE INTO chain_reports VALUES (?,?,?,?)')
  const get = db.prepare('SELECT state,updated FROM chain_rooms WHERE code=? AND updated>?')
  const put = db.prepare('INSERT OR REPLACE INTO chain_rooms VALUES (?,?,?)')
  const clear = db.prepare('DELETE FROM chain_rooms WHERE updated<=?')
  const remove = db.prepare('DELETE FROM chain_rooms WHERE code=?')
  const count = db.prepare('SELECT count(*) AS n FROM chain_rooms')
  const discover=db.prepare(`SELECT code,state FROM chain_rooms WHERE updated>?
    AND json_extract(state,'$.privateRoom')=0 AND (
      (json_extract(state,'$.game') IS NULL AND json_array_length(state,'$.slots')<json_extract(state,'$.capacity'))
      OR (json_type(state,'$.game')='object' AND json_extract(state,'$.game.winner') IS NULL))
    ORDER BY updated DESC LIMIT 40`)

  function handle(action,body,member,id) {
    const now=clock(), cutoff=now-3600000
    const error = (message,status=409)=>[{error:message},status]
    if (['create','join','watch','finish','report'].includes(action) && body.type && body.type!==(member?'user':'guest'))
      return error('Phiên đã thay đổi. Hãy đăng nhập lại.')
    if (action==='finish') {
      const name=body.nick || member || (typeof body.name==='string' && body.name.trim())
      if (!name || name.length>20) return error('Tên không hợp lệ.',400)
      return scores.finish(body,id,name,lexicon)
    }
    if (action==='report') {
      const language=body.language==='vi'?'vi':'en'
      const word=typeof body.word==='string' ? normalize(body.word) : ''
      const valid=language==='vi' ? word.length<=20 && /^[a-zà-ỹđ]+ [a-zà-ỹđ]+$/u.test(word) : /^[a-z]{2,16}$/.test(word)
      if (!valid) return error('Từ báo thiếu không hợp lệ.',400)
      if ((language==='vi'?vi:lexicon).words.has(word)) return error('Từ này đã có trong từ điển.')
      if (reported.get(id,now-86400000).n>=30) return error('Hôm nay bạn đã báo đủ 30 từ. Cảm ơn bạn!',429)
      addReport.run(language,word,id,now)
      return [{saved:true}]
    }
    if (action==='list') return [discover.all(cutoff).map(row=>{
      const r=JSON.parse(row.state)
      return {code:r.code,name:r.slots[r.host].name,capacity:r.capacity,limit:r.limit,
        language:r.language,mode:r.mode || 'classic',count:r.slots.filter(Boolean).length,membersOnly:r.membersOnly,playing:!!r.game}
    })]
    let {code,token,capacity,limit}=body
    if(typeof code==='string') code=code.trim().toUpperCase()
    const {language,mode,lives,privateRoom,membersOnly,speedUp}={...defaults,...body}
    const settings={capacity,limit,language,mode,lives,privateRoom,membersOnly,speedUp}
    let room, updated=now
    if (action==='create') {
      if (!validSettings(settings)) return error('Luật phòng không hợp lệ.',400)
      clear.run(cutoff)
      if (count.get().n>=1000) return error('Máy chủ đang đầy phòng.')
      do { code=inviteCode() } while(get.get(code,cutoff))
      room={code,...settings,host:0,version:0,slots:[],watchers:[],emotes:[],game:null,deadline:0}
    } else {
      const row=typeof code==='string' && get.get(code,cutoff)
      if (!row) return error('Không tìm thấy phòng hoặc phòng đã hết hạn.',404)
      room={...defaults,watchers:[],emotes:[],...JSON.parse(row.state)}
      updated=row.updated
      if (room.game) room.game.used=new Set(room.game.used)
    }
    const save=(time=now)=>{
      if (room.round && room.game && !active(room))
        scores.record(room.round,room.language,'room',room.roster,room.game)
      put.run(code,JSON.stringify(room,(key,value)=>value instanceof Set?[...value]:value),time)
    }
    if (action==='watch') {
      if (room.membersOnly && !member) return error('Phòng này chỉ dành cho tài khoản đã đăng nhập.',403)
      const name=body.nick || member || (typeof body.name==='string' && body.name.trim())
      if (!name || name.length>20) return error('Tên người chơi không hợp lệ.',400)
      room.watchers=room.watchers.filter(w=>now-w.seen<30000)
      if (room.watchers.length>=30) return error('Phòng đã đủ khán giả.')
      token=randomUUID()
      room.watchers.push({name,token,id,seen:now})
      catchUp(room,now)
      save()
      return [snapshot(room,-1,now,token)]
    }
    if (action==='create' || action==='join') {
      if (room.membersOnly && !member) return error('Phòng này chỉ dành cho tài khoản đã đăng nhập.',403)
      const name=body.nick || member || (typeof body.name==='string' && body.name.trim())
      if (!name || name.length>20) return error('Tên người chơi không hợp lệ.',400)
      if (room.game) return error('Phòng đang chơi. Bấm “Xem” để vào xem trước.')
      if (room.slots.length>=room.capacity) return error('Phòng đã đủ người.')
      token=randomUUID()
      room.slots.push({name,token,id})
      room.version++
    }
    const seat=room.slots.findIndex(p=>p && !p.bot && p.token===token)
    const watcher=seat<0 && typeof token==='string' && room.watchers.find(w=>w.token===token)
    if (seat<0 && !watcher) return error('Bạn không còn trong phòng.',403)
    if (watcher && !['state','leave','emote','sit'].includes(action)) return error('Khán giả chỉ được xem.',403)
    if (catchUp(room,now)) save()
    // Keep a spectator listed while they poll, without extending the room's lifetime.
    if (watcher && now-watcher.seen>10000) {
      watcher.seen=now
      room.watchers=room.watchers.filter(w=>now-w.seen<30000)
      save(updated)
    }
    if (action==='state') {
      if (body.version===room.version) return [{unchanged:true,remaining:Math.max(0,room.deadline-now),...social(room,now)}]
      return [snapshot(room,seat,now,token)]
    }
    if (action==='emote') {
      if (!emotes.includes(body.emote)) return error('Biểu cảm không hợp lệ.',400)
      room.emotes=room.emotes.filter(e=>now-e.at<4000)
      if (!room.emotes.some(e=>e.by===token && now-e.at<1500)) {
        room.emotes.push({id:randomUUID(),by:token,name:(watcher || room.slots[seat]).name,emote:body.emote,at:now})
        room.emotes=room.emotes.slice(-8)
        save()
      }
      return [snapshot(room,seat,now,token)]
    }
    if (watcher && action==='leave') {
      room.watchers=room.watchers.filter(w=>w!==watcher)
      save()
      return [{}]
    }
    if (action==='sit') {
      if (!watcher) return error('Bạn đã có ghế.')
      if (room.game) return error('Hãy chờ ván này kết thúc.')
      if (room.slots.length>=room.capacity) return error('Phòng đã đủ người.')
      room.watchers=room.watchers.filter(w=>w!==watcher)
      room.slots.push({name:watcher.name,token,id:watcher.id})
      room.version++
      save()
      return [snapshot(room,room.slots.length-1,now)]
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
      const sameTurn = ['answer','skip','hint','reroll'].includes(action) && room.turnId && body.turnId===room.turnId
      if (body.version!==room.version && !sameTurn) return error('Lượt chơi đã thay đổi.')
      if (['settings','addBot','removeBot','shuffle'].includes(action)) {
        if (seat!==room.host || room.game) return error('Chỉ chủ phòng được sửa trong phòng chờ.',403)
        if (action==='settings') {
          if (!validSettings(settings) || capacity<room.slots.length) return error('Số ghế không thể ít hơn số người trong phòng.',400)
          if (membersOnly && room.slots.some(p=>!p.bot && !p.id?.startsWith('user:')))
            return error('Phòng còn khách chưa đăng nhập.')
          Object.assign(room,settings)
        } else if (action==='shuffle') {
          const owner=room.slots[room.host]
          for (let i=room.slots.length-1;i>0;i--) {
            const j=randomInt(i+1);
            [room.slots[i],room.slots[j]]=[room.slots[j],room.slots[i]]
          }
          room.host=room.slots.indexOf(owner)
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
          if (room.mode==='team' && (room.slots.length<4 || room.slots.length%2))
            return error('Chia đội cần số người chẵn, từ 4 người. Hãy thêm máy cho đủ.')
          const people=room.slots.map(({name,bot})=>({name,label:name,bot:!!bot}))
          const opening=room.language==='vi'?vietnamese.open(new Set()):pick(openings)
          room.game=room.mode==='race' ? createRace(people,opening) : createMatch(people,opening,room.lives,room.mode)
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
        if (!active(room) || (racing(room) ? !room.game.players[seat].lives : room.game.turn!==seat)) return error('Chưa đến lượt bạn.')
        if (racing(room) && answered(room.game,seat)) return error('Bạn đã trả lời vòng này.')
        if (action==='answer') {
          if (typeof body.word!=='string') return error('Cần nhập một từ.',400)
          if (room.language==='vi') {
            const answer=check(vi,[...room.game.used],body.word)
            if (answer.error) return [{error:answer.error,missing:answer.missing},400]
            body.word=answer.word
          } else {
            const invalid=validate(room.game,lexicon,body.word)
            if (invalid) return [{error:invalid,missing:invalid===NOT_FOUND?body.word.trim().toLowerCase():undefined},400]
            body.word=body.word.trim().toLowerCase()
          }
        }
        if (racing(room)) race(room,seat,action==='answer'?body.word:null,now)
        else play(room,action==='answer'?body.word:null,'Bỏ lượt',now)
      } else if (action==='hint' || action==='reroll') {
        const player=room.game?.players[seat]
        if (!active(room) || !player.lives || (racing(room) ? answered(room.game,seat) : room.game.turn!==seat)) return error('Chưa đến lượt bạn.')
        if (action==='reroll') {
          const next=reroll(room.game,lexicon,room.language==='vi'?vietnamese:null)
          if (racing(room) || next===room.game) return error('Bạn đã hết lượt đổi từ.')
          room.game=next
          setTurn(room,now)
        } else {
          if (!player.hints || room.hints[seat]) return error('Bạn đã hết gợi ý.')
          player.hints--
          room.hints[seat]=(room.language==='vi'?vietnamese:english).hint(room.game) || 'Không còn từ nào để gợi ý.'
        }
        room.version++
      } else return error('Yêu cầu không hợp lệ.',400)
    }
    save()
    return [snapshot(room,room.slots.findIndex(p=>p?.token===token),now)]
  }

  return (action,body,member,send,guest)=>{
    const id=member?'user:'+member:'guest:'+guest
    if (action==='ranking') return scores.ranking(body.language,body.mode,id,send)
    lexicon ||= makeLexicon(readFileSync(__dirname+'/../../../frontend/src/games/chain/dictionary.txt','utf8'),common)
    vi ||= dictionary(readFileSync(__dirname+'/../../../frontend/src/games/words/words.txt','utf8'))
    vietnamese ||= matchRules(vi)
    english ||= englishRules(lexicon)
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
