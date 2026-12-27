const { randomInt, randomUUID } = require('node:crypto')
const { cleanFleet, cleanRules, computerShot, emotes, fleets, randomFleet, report } = require('../frontend/src/games/ship/rules.mjs')

const hour = 3600000
const countdown = 8000
const placing = 60000
const grace = 1000        // Lets a last-second request arrive.
const awayAfter = 10000   // Shown to the opponent, and hides a room from quick play.
const absentAfter = 75000 // Background tabs may only poll once a minute.
const maxMissed = 3
const emotePause = 1500
const emoteShown = 5000   // Older reactions are not sent, so a reload does not repeat them.
const running = ['countdown','placing','battle']

module.exports = function createShips(db, clock = Date.now) {
  const scores = require('./shipScores')(db)
  db.exec(`PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS ship_rooms (
    code TEXT PRIMARY KEY, state TEXT NOT NULL, open INTEGER NOT NULL, updated INTEGER NOT NULL)`)
  const find = db.prepare('SELECT state FROM ship_rooms WHERE code=? AND updated>?')
  const waiting = db.prepare('SELECT state FROM ship_rooms WHERE open=1 AND updated>? ORDER BY rowid')
  const store = db.prepare('INSERT INTO ship_rooms VALUES(?,?,?,?) ON CONFLICT(code) DO UPDATE SET state=excluded.state,open=excluded.open,updated=excluded.updated')
  const remove = db.prepare('DELETE FROM ship_rooms WHERE code=?')
  const expire = db.prepare('DELETE FROM ship_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM ship_rooms')

  const read = (code,now) => {
    const row = typeof code==='string' && find.get(code,now-hour)
    return row ? JSON.parse(row.state) : null
  }
  const save = (room,now) => store.run(room.code,JSON.stringify(room),Number(room.phase==='lobby' && !room.private),now)
  const ranked = room => room.bot || (room.players.length===2 && room.players[0].id!==room.players[1].id)

  function finish(room,winner,reason,now) {
    // Leaving before the first shot cancels the match without points.
    if (room.phase==='battle' && ranked(room))
      scores.record(room.round,room.bot ? 'bot' : 'room',room.bot ? room.players.slice(0,1) : room.players,winner,now)
    else if (room.phase!=='battle') winner = null
    Object.assign(room,{phase:'done',until:0,winner,reason})
  }

  function begin(room,phase,now) {
    Object.assign(room,{phase,until:now+(phase==='placing' ? placing : countdown),round:randomUUID(),
      boards:[{ships:null,shots:[]},{ships:null,shots:[]}],turn:0,missed:[0,0],winner:null,reason:'',again:[],last:null})
    if (room.bot) room.boards[1].ships = randomFleet(room.rules)
  }

  function giveTurn(room,seat,now) {
    room.turn = seat
    room.until = room.rules.limit ? now+room.rules.limit*1000 : 0
    room.botAt = room.bot && seat===1 ? now+900+randomInt(700) : 0
  }

  function startBattle(room,now) {
    for (const board of room.boards) board.ships ||= randomFleet(room.rules)
    room.phase = 'battle'
    giveTurn(room,randomInt(2),now)
  }

  function shoot(room,seat,cell,now) {
    const {size,again} = room.rules, target = room.boards[1-seat]
    if (!Number.isInteger(cell) || cell<0 || cell>=size*size || target.shots.includes(cell)) return false
    target.shots.push(cell)
    room.missed[seat] = 0
    room.last = {seat:1-seat,cell}
    const {hits,sunk} = report(target,size)
    if (sunk.length===fleets[size].length) finish(room,seat,'sunk',now)
    else giveTurn(room,again && hits.includes(cell) ? seat : 1-seat,now)
    return true
  }

  // Nothing runs between requests, so every request first catches up with the clock.
  function tick(room,now) {
    if (!running.includes(room.phase)) return false
    const absent = room.bot ? -1 : room.seen.findIndex(time=>now-time>absentAfter)
    if (absent>=0) finish(room,1-absent,'absent',now)
    else if (room.phase==='countdown' && now>=room.until) begin(room,'placing',now)
    else if (room.phase==='placing' && now>=room.until+2*grace) startBattle(room,now)
    else if (room.phase==='battle' && room.botAt && now>=room.botAt)
      shoot(room,1,computerShot(report(room.boards[0],room.rules.size),room.rules),now)
    else if (room.phase==='battle' && room.until && now>=room.until+grace) {
      if (++room.missed[room.turn]>=maxMissed) finish(room,1-room.turn,'timeout',now)
      else giveTurn(room,1-room.turn,now)
    } else return false
    return true
  }

  function view(room,seat,now) {
    const {code,rules,private:hidden,members,names,phase,version,round,turn,missed,winner,reason,again,left,bot} = room
    const result = {code,seat,rules,private:hidden,members,names,phase,version,round,bot,
      remaining:room.until ? Math.max(0,room.until-now) : null}
    if (phase==='lobby') return result
    const foe = room.boards[1-seat]
    return {...result,
      mine:turn===seat,missed:missed[seat],last:room.last && {own:room.last.seat===seat,cell:room.last.cell},
      ready:room.boards.map(board=>!!board.ships),
      own:{...report(room.boards[seat],rules.size),ships:room.boards[seat].ships},
      // Unsunk enemy ships must never leave the server before the match ends.
      foe:{...report(foe,rules.size),ships:phase==='done' && winner!==null ? foe.ships : null},
      emotes:(room.emotes || []).map(e=>e && now-e.at<emoteShown ? {id:e.at,emote:e.emote} : null),
      won:winner===null ? null : winner===seat,reason,again:again.map(s=>s===seat),
      left:left!==null,ranked:!!ranked(room),away:!bot && now-room.seen[1-seat]>awayAfter}
  }

  function run(action,body,player,isMember,now) {
    const fail = (error,status=409) => [{error},status]
    const enter = room => {
      const token = randomUUID()
      room.players.push(player)
      room.names.push(player.name)
      room.tokens.push(token)
      room.seen = room.tokens.map(()=>now)
      if (room.tokens.length===2) begin(room,'countdown',now)
      room.version++
      save(room,now)
      return [{...view(room,room.tokens.length-1,now),token}]
    }

    if (['create','quick','join'].includes(action)) {
      if (action==='join') {
        const room = read(body.code,now)
        if (!room) return fail('Không tìm thấy phòng. Kiểm tra lại mã.',404)
        if (room.phase!=='lobby') return fail('Phòng đã đủ hai người.')
        if (room.members && !isMember) return fail('Phòng này chỉ nhận người chơi có tài khoản.')
        return enter(room)
      }
      const rules = cleanRules(body.rules), members = body.members===true
      if (!rules) return fail('Luật chơi không hợp lệ.',400)
      if (members && !isMember) return fail('Hãy đăng nhập để tạo phòng chặn vãng lai.')
      if (action==='quick') {
        const open = waiting.all(now-awayAfter).map(row=>JSON.parse(row.state)).filter(room=>
          room.players[0].id!==player.id && (!room.members || isMember) && (!members || room.players[0].id.startsWith('user:')))
        const same = open.find(room=>JSON.stringify(room.rules)===JSON.stringify(rules))
        if (open.length) return enter(same || open[0])
      }
      expire.run(now-hour)
      if (count.get().n>=1000) return fail('Máy chủ đang đầy phòng.')
      let code
      do { code = String(randomInt(100000,1000000)) } while (read(code,now))
      return enter({code,rules,members,private:action==='create' && body.private===true,phase:'lobby',until:0,version:0,
        players:[],names:[],tokens:[],seen:[],left:null,bot:false,botAt:0,again:[]})
    }

    const room = read(body.code,now)
    if (!room) return fail('Phòng đã đóng hoặc hết hạn.',404)
    const seat = typeof body.token==='string' ? room.tokens.indexOf(body.token) : -1
    if (seat<0) return fail('Bạn không thuộc phòng này.',403)
    const stale = now-room.seen[seat]>3000
    if (stale || action!=='state') room.seen[seat] = now
    let changed = tick(room,now), error

    if (action==='leave') {
      if (room.phase==='lobby' || room.bot || room.left!==null) {
        if (room.phase==='battle') finish(room,1-seat,'left',now)
        remove.run(room.code)
        return [{}]
      }
      if (running.includes(room.phase)) finish(room,1-seat,'left',now)
      room.left = seat
      room.tokens[seat] = null
      changed = true
    } else if (action==='rules' || action==='bot') {
      const rules = cleanRules(body.rules)
      if (room.phase!=='lobby') error = 'Trận đấu đã bắt đầu.'
      else if (action==='rules' && !rules) error = 'Luật chơi không hợp lệ.'
      else {
        changed = true
        if (action==='rules') room.rules = rules
        else {
          room.bot = true
          room.names.push('Máy')
          begin(room,'placing',now)
        }
      }
    } else if (action==='ready') {
      const ships = cleanFleet(body.ships,room.rules)
      if (room.phase!=='placing' || room.boards[seat].ships) error = 'Đã hết thời gian xếp tàu.'
      else if (!ships) error = 'Vị trí tàu không hợp lệ.'
      else {
        changed = true
        room.boards[seat].ships = ships
        if (room.boards[1-seat].ships) startBattle(room,now)
      }
    } else if (action==='shot') {
      if (room.phase!=='battle' || room.turn!==seat || body.round!==room.round) error = 'Chưa đến lượt bạn.'
      else if (!shoot(room,seat,body.cell,now)) error = 'Ô này không bắn được.'
      else changed = true
    } else if (action==='emote') {
      room.emotes ||= [null,null]
      if (!emotes.includes(body.emote) || room.bot || !['placing','battle','done'].includes(room.phase)) error = 'Không gửi được biểu cảm.'
      else if (now-(room.emotes[seat]?.at ?? 0)<emotePause) error = 'Chờ một chút rồi gửi tiếp.'
      else {
        changed = true
        room.emotes[seat] = {emote:body.emote,at:now}
      }
    } else if (action==='again') {
      if (room.phase!=='done') error = 'Trận đấu chưa kết thúc.'
      else if (room.left!==null) error = 'Đối thủ đã rời phòng.'
      else if (!room.again.includes(seat)) {
        changed = true
        room.again.push(seat)
        if (room.bot || room.again.length===2) begin(room,'placing',now)
      }
    } else if (action!=='state') return fail('Yêu cầu không hợp lệ.',400)

    if (changed) room.version++
    if (changed || stale) save(room,now)
    if (error) return fail(error)
    return [action==='leave' ? {} : view(room,seat,now)]
  }

  return (action,body,member,send,guest) => {
    const id = member ? 'user:'+member : 'guest:'+guest
    if (action==='ranking') return ['room','bot'].includes(body.mode) ? send(scores.list(body.mode,id)) : send({},400)
    let player
    if (['create','quick','join'].includes(action)) {
      if (body.type!==(member ? 'user' : 'guest')) return send({error:'Phiên đã thay đổi. Hãy tải lại trang.'},409)
      const name = member || (typeof body.name==='string' && body.name.trim())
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
