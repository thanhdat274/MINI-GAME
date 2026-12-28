const { randomInt, randomUUID } = require('node:crypto')
const { createGame, getLegalMoves, chooseBotMove } = require('../../../frontend/src/games/ludo/rules.mjs')
const { applyEvent, cleanSettings, eventMs, isForced, EMOTES, SEAT_ORDER } = require('../../../frontend/src/games/ludo/online.mjs')
const { hatIcon, WIN_POINTS } = require('../../../frontend/src/games/ludo/progress.mjs')

const hour = 3600000
const grace = 1500        // Lets a last-second request arrive.
const absentAfter = 90000 // Background tabs may only poll once a minute.
const maxMissed = 2       // Then the computer plays for this seat until its owner returns.
const emoteShown = 4000
const emotePause = 1500
const logKept = 40        // Pages that fall further behind jump to the current position.
const early = 20          // Leaving within this many events cancels the match without a result.
const botNames = ['Mít','Bắp','Kem','Cốm']

const playing = room => room.phase==='play'
const people = room => room.slots.filter(p=>!p.bot && !p.left)

module.exports = function ludoRooms(db, clock = Date.now, dice = () => randomInt(1,7)) {
  const scores = require('./ludoScores')(db)
  db.exec(`PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS ludo_rooms (
    code TEXT PRIMARY KEY, state TEXT NOT NULL, public INTEGER NOT NULL, updated INTEGER NOT NULL)`)
  const find = db.prepare('SELECT state FROM ludo_rooms WHERE code=? AND updated>?')
  const listed = db.prepare('SELECT state FROM ludo_rooms WHERE public=1 AND updated>? ORDER BY updated DESC LIMIT 40')
  const store = db.prepare(`INSERT INTO ludo_rooms VALUES(?,?,?,?)
    ON CONFLICT(code) DO UPDATE SET state=excluded.state,public=excluded.public,updated=excluded.updated`)
  const remove = db.prepare('DELETE FROM ludo_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM ludo_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM ludo_rooms')

  const read = (code,now) => {
    const row = typeof code==='string' && find.get(code,now-hour)
    return row ? JSON.parse(row.state) : null
  }
  const save = (room,now) => store.run(room.code,JSON.stringify(room),Number(!room.settings.privateRoom),now)

  function freeColor(room) {
    return SEAT_ORDER.find(color=>!room.slots.some(p=>p.color===color))
  }
  function seatPlayer(room,{id,name},token,now) {
    room.slots.push({id,name,token,color:freeColor(room),seen:now})
    room.host ||= token
  }
  // The room belongs to the first person still in it.
  function rehost(room) {
    if (!people(room).some(p=>p.token===room.host)) room.host = people(room)[0]?.token || null
  }

  function schedule(room,time) {
    const {game} = room
    if (!playing(room)) { room.next = null; return }
    const slot = room.slots[game.turn]
    const pause = game.skipped ? 600 : 0
    if (slot.bot || slot.left || slot.auto) room.next = {at:time+pause+480,auto:true}
    else if (game.phase==='move' && isForced(getLegalMoves(game,game.dice))) room.next = {at:time+420,auto:true}
    else room.next = {at:time+pause+room.settings.limit*1000,auto:false}
  }

  function record(room,winner,time) {
    if (!room.ranked) return
    const {options} = room.settings
    room.slots.forEach((slot,seat)=>{
      if (slot.bot) return
      // A seat finished by the computer earns no win.
      const won = seat===winner && (!slot.left || slot.done) && !slot.auto
      const {stats,pawns} = room.game.players[seat]
      slot.gain = scores.record(room.round,room.mode,{id:slot.id,name:slot.name,won,...stats,
        points:won ? WIN_POINTS[room.mode==='bot' ? options.botLevel : 'room'] : 0,
        homes:pawns.filter(p=>p.zone==='home').length},time)
    })
  }

  // Applies one event at `time` and plans what follows once the pages have shown it.
  function push(room,event,time) {
    const shownAt = Math.max(time,room.busy)+eventMs(room.game,event)
    room.game = applyEvent(room.game,event)
    room.seq++
    room.log = [...room.log,{n:room.seq,...event}].slice(-logKept)
    room.busy = shownAt
    room.version++
    if (room.game.phase==='over') {
      room.phase = 'over'
      record(room,room.game.winner,time)
    }
    schedule(room,shownAt)
  }

  function step(room,time) {
    const {game} = room
    if (game.phase==='roll') push(room,{type:'roll',value:dice()},time)
    else push(room,{type:'move',move:chooseBotMove(game,getLegalMoves(game,game.dice))},time)
  }

  // Nothing runs between requests, so every request first catches up with the clock.
  function catchUp(room,now) {
    let changed = false
    while (playing(room) && now>=room.next.at+(room.next.auto ? 0 : grace)) {
      const {at,auto} = room.next
      const slot = room.slots[room.game.turn]
      if (!auto && ++slot.missed>=maxMissed) slot.auto = true
      step(room,at)
      changed = true
    }
    if (!playing(room)) {
      const present = room.slots.filter(p=>p.bot || p.left || now-p.seen<absentAfter)
      if (present.length!==room.slots.length) {
        if (room.phase==='lobby') room.slots = present
        else for (const slot of room.slots) if (!present.includes(slot)) quit(slot)
        rehost(room)
        room.version++
        changed = true
      }
    }
    return changed
  }

  function quit(slot) {
    slot.left = true
    slot.token = null
  }

  function begin(room,now) {
    room.slots = room.slots.filter(p=>!p.left).sort((a,b)=>a.color-b.color)
    for (const slot of room.slots) Object.assign(slot,{missed:0,auto:false,done:false,gain:null,hat:slot.bot ? '' : hatIcon(scores.look(slot.id).hat)})
    const game = createGame(room.slots.map(p=>({colorIdx:p.color,name:p.name,isBot:p.bot,hat:p.hat})),room.settings.options)
    const turn = randomInt(room.slots.length)
    const ids = people(room).map(p=>p.id)
    Object.assign(room,{phase:'play',round:randomUUID(),seq:0,log:[],busy:now,
      mode:ids.length>1 ? 'room' : 'bot',ranked:new Set(ids).size===ids.length,
      game:{...game,turn,message:`${room.slots[turn].name} đi trước. Hãy tung xúc xắc!`}})
    schedule(room,now)
  }

  function leave(room,seat,now) {
    const slot = room.slots[seat]
    if (room.phase==='lobby') room.slots.splice(seat,1)
    else {
      const rivals = people(room).filter(p=>p!==slot)
      const finished = room.game.finished
      quit(slot)
      if (playing(room)) {
        slot.done = finished.includes(seat) // Leaving after reaching home costs nothing.
        const last = rivals.length<2 && !finished.length
        if (last && room.seq<early) room.ranked = false
        if (rivals.length) push(room,{type:'leave',seat,winner:last ? room.slots.indexOf(rivals[0]) : null},now)
        else record(room,finished[0] ?? null,now) // Only computers remain, so the match ends here.
      }
    }
    rehost(room)
    room.version++
  }

  const social = (room,now) => ({
    emotes:room.emotes.filter(e=>now-e.at<emoteShown).map(({id,name,seat,emote})=>({id,name,seat,emote})),
    watchers:room.watchers.map(w=>w.name),
    // Only a person's choice has a visible countdown.
    remaining:room.next && !room.next.auto ? Math.max(0,room.next.at-now) : null
  })

  function view(room,token,now) {
    const {code,settings,phase,version,round,seq,log,game,mode,ranked} = room
    return {code,token,settings,phase,version,round,seq,log,game,mode,ranked,...social(room,now),
      seat:room.slots.findIndex(p=>p.token===token),host:room.slots.findIndex(p=>p.token && p.token===room.host),
      slots:room.slots.map(p=>({name:p.name,color:p.color,bot:!!p.bot,left:!!p.left,auto:!!p.auto,points:p.bot ? 0 : p.points})),
      gain:room.slots.find(p=>p.token===token)?.gain || null}
  }

  function run(action,body,player,isMember,now) {
    const fail = (error,status=409) => [{error},status]
    const enter = room => {
      const token = randomUUID()
      seatPlayer(room,player,token,now)
      room.slots.at(-1).points = scores.look(player.id).points
      room.version++
      save(room,now)
      return [view(room,token,now)]
    }
    const make = settings => {
      expire.run(now-hour)
      if (count.get().n>=1000) return fail('Máy chủ đang đầy phòng.')
      let code
      do { code = String(randomInt(100000,1000000)) } while (read(code,now))
      return enter({code,settings,phase:'lobby',version:0,round:null,host:null,slots:[],watchers:[],emotes:[],
        game:null,next:null,seq:0,log:[],busy:0,mode:null,ranked:false})
    }
    const open = room => room.phase==='lobby' && room.slots.length<room.settings.capacity

    if (action==='list' || action==='quick') {
      const rooms = listed.all(now-absentAfter).map(row=>JSON.parse(row.state))
        .filter(room=>room.phase!=='over' && people(room).some(p=>now-p.seen<absentAfter))
      if (action==='list') return [rooms.map(room=>({code:room.code,name:people(room)[0].name,count:room.slots.filter(p=>!p.left).length,
        capacity:room.settings.capacity,options:room.settings.options,membersOnly:room.settings.membersOnly,playing:playing(room)}))]
      const room = rooms.find(r=>open(r) && (!r.settings.membersOnly || isMember) && !r.slots.some(p=>p.id===player.id))
      if (room) return enter(room)
    }
    if (action==='create' || action==='quick') {
      const settings = cleanSettings(body.settings)
      if (!settings) return fail('Luật phòng không hợp lệ.',400)
      if (action==='quick') settings.privateRoom = false
      if (settings.membersOnly && !isMember) return fail('Hãy đăng nhập để tạo phòng chặn khách.')
      return make(settings)
    }

    const room = read(body.code,now)
    if (!room) return fail(action==='join' || action==='watch' ? 'Không tìm thấy phòng. Kiểm tra lại mã.' : 'Phòng đã đóng hoặc hết hạn.',404)
    let changed = catchUp(room,now)
    const done = (token,data) => {
      if (changed) room.version++
      if (!people(room).length) remove.run(room.code)
      else if (changed) save(room,now)
      return [data || view(room,token,now)]
    }
    const refuse = (error,status) => { done(); return fail(error,status) }
    if (action==='join' || action==='watch') {
      if (room.settings.membersOnly && !isMember) return refuse('Phòng này chỉ dành cho tài khoản đã đăng nhập.',403)
      if (!people(room).length) return refuse('Phòng đã đóng.',404)
      if (action==='join') {
        if (room.phase!=='lobby') return refuse('Phòng đang chơi. Bấm “Xem” để vào xem trước.')
        return open(room) ? enter(room) : refuse('Phòng đã đủ người.')
      }
      room.watchers = room.watchers.filter(w=>now-w.seen<absentAfter)
      if (room.watchers.length>=30) return refuse('Phòng đã đủ khán giả.')
      const token = randomUUID()
      room.watchers.push({...player,token,seen:now})
      changed = true
      return done(token)
    }

    const {token} = body
    const seat = typeof token==='string' ? room.slots.findIndex(p=>p.token===token) : -1
    const slot = room.slots[seat]
    const watcher = !slot && typeof token==='string' && room.watchers.find(w=>w.token===token)
    if (!slot && !watcher) return refuse('Bạn không còn trong phòng.',403)
    const me = slot || watcher
    if (now-me.seen>5000 || action!=='state') {
      me.seen = now
      room.watchers = room.watchers.filter(w=>now-w.seen<absentAfter)
      // Polling must not make every page reload the whole room, so the version stays.
      if (!changed) save(room,now)
    }
    if (action==='state') {
      if (!changed && body.version===room.version) return [{unchanged:true,...social(room,now)}]
      return done(token)
    }
    if (action==='emote') {
      if (!EMOTES.includes(body.emote)) return refuse('Biểu cảm không hợp lệ.',400)
      room.emotes = room.emotes.filter(e=>now-e.at<emoteShown)
      if (!room.emotes.some(e=>e.by===token && now-e.at<emotePause)) {
        room.emotes = [...room.emotes,{id:randomUUID(),by:token,name:me.name,seat,emote:body.emote,at:now}].slice(-8)
        changed = true
      }
      return done(token)
    }
    if (action==='leave') {
      if (watcher) room.watchers = room.watchers.filter(w=>w!==watcher)
      else leave(room,seat,now)
      changed = true
      return done(token,{})
    }
    if (action==='sit') {
      if (!watcher) return refuse('Bạn đã có ghế.')
      if (!open(room)) return refuse(room.phase==='lobby' ? 'Phòng đã đủ người.' : 'Hãy chờ ván này kết thúc.')
      room.watchers = room.watchers.filter(w=>w!==watcher)
      seatPlayer(room,watcher,token,now)
      room.slots.at(-1).points = scores.look(watcher.id).points
      changed = true
      return done(token)
    }
    if (watcher) return refuse('Khán giả chỉ được xem.',403)

    if (action==='roll' || action==='move') {
      const {game} = room
      if (!playing(room) || game.turn!==seat || game.phase!==action || body.round!==room.round || body.seq!==room.seq)
        return refuse('Lượt chơi đã thay đổi.')
      const move = action==='move' && getLegalMoves(game,game.dice).find(m=>m.pawnIdx===body.pawn)
      if (action==='move' && !move) return refuse('Ngựa này không đi được.')
      slot.missed = 0
      slot.auto = false
      push(room,move ? {type:'move',move} : {type:'roll',value:dice()},now)
      changed = true
      return done(token)
    }
    if (action==='back') {
      if (!playing(room) || !slot.auto) return done(token)
      slot.missed = 0
      slot.auto = false
      if (room.game.turn===seat) schedule(room,Math.max(now,room.busy))
      changed = true
      return done(token)
    }
    if (action==='color') {
      if (room.phase!=='lobby') return refuse('Ván đã bắt đầu.')
      if (![0,1,2,3].includes(body.color) || room.slots.some(p=>p!==slot && !p.bot && p.color===body.color)) return refuse('Màu này đã có người chọn.')
      const bot = room.slots.find(p=>p.bot && p.color===body.color)
      if (bot) bot.color = slot.color // A computer swaps colours with you.
      slot.color = body.color
      changed = true
      return done(token)
    }

    if (!['settings','addBot','kick','start','lobby'].includes(action)) return refuse('Yêu cầu không hợp lệ.',400)
    if (token!==room.host) return refuse('Chỉ chủ phòng làm được việc này.',403)
    if (playing(room)) return refuse('Ván đang diễn ra.')
    if (action==='lobby') {
      if (room.phase==='lobby') return done(token)
      room.slots = room.slots.filter(p=>!p.left)
      for (const p of room.slots) if (!p.bot) p.points = scores.look(p.id).points
      Object.assign(room,{phase:'lobby',game:null,next:null,round:null,log:[],seq:0})
    } else if (action==='start') {
      if (room.slots.filter(p=>!p.left).length<2) return refuse('Cần ít nhất hai người. Hãy mời bạn hoặc thêm máy.')
      begin(room,now)
    } else if (room.phase!=='lobby') return refuse('Hãy về phòng chờ trước.')
    else if (action==='settings') {
      const settings = cleanSettings(body.settings)
      if (!settings) return refuse('Luật phòng không hợp lệ.',400)
      if (settings.capacity<room.slots.length) return refuse('Số ghế không thể ít hơn số người trong phòng.')
      if (settings.membersOnly && people(room).some(p=>!p.id.startsWith('user:'))) return refuse('Phòng còn khách chưa đăng nhập.')
      room.settings = settings
    } else if (action==='addBot') {
      if (!open(room)) return refuse('Phòng đã đủ người.')
      const name = botNames.find(n=>!room.slots.some(p=>p.bot && p.name===n))
      room.slots.push({name,bot:true,color:freeColor(room)})
    } else {
      // The colour names the seat, because indexes shift when people come and go.
      const target = room.slots.find(p=>p.color===body.color)
      if (!target || target===slot) return refuse('Không tìm thấy người này.')
      room.slots = room.slots.filter(p=>p!==target)
    }
    changed = true
    return done(token)
  }

  return (action,body,member,send,guest) => {
    const id = member ? 'user:'+member : 'guest:'+guest
    if (action==='ranking') {
      const [mode,period] = String(body.mode).split('-')
      if (!['room','bot'].includes(mode) || ![undefined,'week'].includes(period)) return send({},400)
      return send(scores.list(mode,id,clock(),period==='week'))
    }
    if (action==='profile') return send(scores.profile(id,clock()))
    if (action==='hat') return scores.wear(id,body.hat) ? send(scores.profile(id,clock())) : send({error:'Bạn chưa mở khóa phụ kiện này.'},409)
    let player
    if (['create','quick','join','watch'].includes(action)) {
      if (body.type!==(member ? 'user' : 'guest')) return send({error:'Phiên đã thay đổi. Hãy tải lại trang.'},409)
      const name = body.nick || member || (typeof body.name==='string' && body.name.trim())
      if (!name || name.length>20) return send({error:'Tên người chơi không hợp lệ.'},400)
      player = {id,name}
    }
    db.exec('BEGIN IMMEDIATE')
    let result
    try {
      result = run(action,body,player,!!member,clock())
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return send(...result)
  }
}
