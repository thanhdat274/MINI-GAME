const { randomInt, randomUUID } = require('node:crypto')
const { cleanSize, emptyGame, place, sizeOf, turnsOf } = require('../../../frontend/src/games/reversi/rules.mjs')
const SLOW = 120000 // Đối thủ im lặng quá mức này thì được nhận thắng.
module.exports = function createRooms(db, clock = Date.now) {
  const scores = require('./reversiScores')(db)
  db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS reversi_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL)')
  const get = db.prepare('SELECT state FROM reversi_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO reversi_rooms VALUES(?,?,?)')
  const expire = db.prepare('DELETE FROM reversi_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM reversi_rooms')
  const remove = db.prepare('DELETE FROM reversi_rooms WHERE code=?')
  // Tìm trận: chỉ ghép với phòng công khai mà người chờ vẫn đang mở trang.
  const waiting = db.prepare("SELECT code,state FROM reversi_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY json_extract(state,'$.updated')")
  const touch = db.prepare('UPDATE reversi_rooms SET updated=? WHERE code=? AND updated<?')
  const rooms = {
    clock,
    record: scores.record,
    get(code) {
      if (typeof code !== 'string') return
      const row = get.get(code, clock()-3600000)
      return row && JSON.parse(row.state)
    },
    set(code,room) { store.run(code,JSON.stringify(room),room.updated) },
    delete(code) { remove.run(code) },
    has(code) { return !!this.get(code) },
    get size() { expire.run(clock()-3600000); return count.get().n }
  }
  return (action, body, member, send, guest) => {
    const id = member ? 'user:'+member : 'guest:'+guest
    if (action === 'ranking') return scores.list(body.mode,id,send)
    if (['finish','create','join','quick'].includes(action)) {
      if (body.type && body.type !== (member ? 'user' : 'guest'))
        return send({error:'Phiên đã thay đổi. Hãy tải lại trang.'},409)
      const name = body.nick || member || (typeof body.name==='string' && body.name.trim())
      if (!name || name.length>20) return send({error:'Tên người chơi không hợp lệ.'},400)
      body.player = {id,name}
      if (action === 'finish') return scores.finish(body,body.player,send)
    }
    if (action === 'state') return reversi(rooms,action,body,member,(data,status)=>{
      const now = clock()
      if (!status && data.names.length < 2) touch.run(now,data.code,now-3000)
      return send(data,status)
    })
    body.open = action === 'quick' // Người gọi không tự đặt được.
    db.exec('BEGIN IMMEDIATE')
    let result
    try {
      if (action === 'quick') {
        const found = waiting.all(clock()-20000).find(row=>JSON.parse(row.state).players[0].id !== id)
        action = found ? 'join' : 'create'
        if (found) body.code = found.code
      }
      result = reversi(rooms,action,body,member,(...args)=>args)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
    return send(...result)
  }
}

// Người ngồi ghế nào cầm quân đen: ghế 0 ở ván đầu, sau đó hai người đổi nhau.
const seatOfBlack = room => room.first || 0
const inOrder = (room,list) => seatOfBlack(room) ? [list[1],list[0]] : list
const seated = room => inOrder(room,room.players).map((player,i)=>({...player,mark:i ? 'W' : 'B'}))
const isRanked = room => room.players?.length===2 && room.players[0].id!==room.players[1].id

function reversi(rooms, action, body, member, send) {
  const now = rooms.clock()
  const fail = (error, status=409) => send({error}, status)
  let {code, token, index, version} = body
  let room = rooms.get(code)
  if (action === 'create' || action === 'join') {
    const name = body.nick || member || (typeof body.name === 'string' && body.name.trim())
    if (!name || name.length > 20) return fail('Tên người chơi không hợp lệ.',400)
    if (action === 'create') {
      if (rooms.size >= 1000) return fail('Máy chủ đang đầy phòng.')
      do { code = String(randomInt(100000,1000000)) } while (rooms.has(code))
      room = {game:emptyGame(), names:[], tokens:[], version:0, again:[], players:[], round:randomUUID(), open:body.open, lobby:body.open, first:0, left:null, since:now}
    }
    if (!room) return fail('Không tìm thấy phòng. Kiểm tra lại mã.',404)
    if (room.names.length >= 2) return fail('Phòng đã đủ hai người.')
    token = randomUUID()
    room.names.push(name)
    room.players?.push(body.player)
    room.tokens.push(token)
    if (action === 'join') { room.open = false; room.since = now }
  }
  if (!room) return fail('Phòng đã đóng hoặc hết hạn.',404)
  const seat = room.tokens.indexOf(token)
  if (seat < 0) return fail('Bạn không thuộc phòng này.',403)
  const mark = seat === seatOfBlack(room) ? 'B' : 'W', full = room.names.length === 2
  const over = room.game.done || Boolean(room.left)
  const size = sizeOf(room.game.cells)
  // Bỏ ván khi cả hai đã đi thì tính thua, để thoát phòng không né được ván sắp thua.
  function quit(loser) {
    if (!room.game.done && turnsOf(room.game) > 1) {
      if (isRanked(room)) rooms.record('room:'+room.round,'room',seated(room),loser==='B' ? 'W' : 'B',size)
      room.forfeit = true
    }
    room.left = loser
  }
  if (action === 'leave') {
    // Người cuối cùng rời đi thì xóa phòng, còn không thì để đối thủ thấy kết quả.
    if (!full || room.left) { rooms.delete(code); return send({}) }
    quit(mark)
  } else if (action === 'claim') {
    if (!full || over || room.game.turn === mark || now-(room.since ?? room.updated) < SLOW) return fail('Đối thủ vẫn còn thời gian.')
    quit(room.game.turn)
  } else if (action === 'move') {
    if (!full || over || room.game.turn !== mark || version !== room.version)
      return fail('Chưa đến lượt bạn hoặc bàn cờ đã thay đổi.')
    const next = place(room.game,index)
    if (!next) return fail('Nước đi không hợp lệ.')
    room.game = next
    room.since = now
    if (next.done && isRanked(room)) rooms.record('room:'+room.round,'room',seated(room),next.winner,size)
  } else if (action === 'board') {
    // Chủ phòng riêng chọn cỡ bàn trong lúc chờ. Phòng tìm nhanh luôn là bàn chuẩn.
    if (full || room.open) return fail('Không đổi được cỡ bàn lúc này.')
    room.game = emptyGame(cleanSize(body.size))
  } else if (action === 'again') {
    if (!room.game.done || room.left) return fail(room.left ? 'Đối thủ đã rời phòng.' : 'Ván chơi chưa kết thúc.')
    if (!room.again.includes(mark)) room.again.push(mark)
    if (room.again.length === 2) {
      room.again = []
      room.game = emptyGame(size)
      room.round = randomUUID()
      room.first = 1-seatOfBlack(room) // Ván sau đổi người đi trước.
      room.since = now
    }
  } else if (!['state','create','join'].includes(action)) return fail('Yêu cầu không hợp lệ.',400)
  if (action !== 'state') {
    room.updated = now
    room.version++
    rooms.set(code, room)
  }
  if (action === 'leave') return send({})
  const {game, again} = room
  return send({code,token,mark:seat === seatOfBlack(room) ? 'B' : 'W',game,names:inOrder(room,room.names),again,ranked:isRanked(room),left:room.left || null,open:Boolean(room.open),
    forfeit:Boolean(room.forfeit),slowIn:Math.max(0,(room.since ?? room.updated)+SLOW-now),version:room.version})
}

