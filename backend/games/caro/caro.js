const { randomInt, randomUUID } = require('node:crypto')
const { emptyGame, place } = require('../../../frontend/src/games/caro/rules.mjs')
module.exports = function createRooms(db) {
  const scores = require('./caroScores')(db)
  db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS caro_rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL)')
  const get = db.prepare('SELECT state FROM caro_rooms WHERE code=? AND updated>?')
  const store = db.prepare('INSERT OR REPLACE INTO caro_rooms VALUES(?,?,?)')
  const expire = db.prepare('DELETE FROM caro_rooms WHERE updated<=?')
  const count = db.prepare('SELECT count(*) AS n FROM caro_rooms')
  const remove = db.prepare('DELETE FROM caro_rooms WHERE code=?')
  // Tìm trận: chỉ ghép với phòng công khai mà người chờ vẫn đang mở trang.
  const waiting = db.prepare("SELECT code,state FROM caro_rooms WHERE updated>? AND json_extract(state,'$.open')=1 ORDER BY json_extract(state,'$.updated')")
  const touch = db.prepare('UPDATE caro_rooms SET updated=? WHERE code=? AND updated<?')
  const rooms = {
    record: scores.record,
    get(code) {
      if (typeof code !== 'string') return
      const row = get.get(code, Date.now()-3600000)
      return row && JSON.parse(row.state)
    },
    set(code,room) { store.run(code,JSON.stringify(room),room.updated) },
    delete(code) { remove.run(code) },
    has(code) { return !!this.get(code) },
    get size() { expire.run(Date.now()-3600000); return count.get().n }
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
    if (action === 'state') return caro(rooms,action,body,member,(data,status)=>{
      const now = Date.now()
      if (!status && data.names.length < 2) touch.run(now,data.code,now-3000)
      return send(data,status)
    })
    body.open = action === 'quick' // Người gọi không tự đặt được.
    db.exec('BEGIN IMMEDIATE')
    let result
    try {
      if (action === 'quick') {
        const found = waiting.all(Date.now()-20000).find(row=>JSON.parse(row.state).players[0].id !== id)
        action = found ? 'join' : 'create'
        if (found) body.code = found.code
      }
      result = caro(rooms,action,body,member,(...args)=>args)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
    return send(...result)
  }
}

function caro(rooms,action, body, member, send) {
  const fail = (error, status=409) => send({error}, status)
  let {code, token, index, version} = body
  let room = rooms.get(code)
  if (action === 'create' || action === 'join') {
    const name = body.nick || member || (typeof body.name === 'string' && body.name.trim())
    if (!name || name.length > 20) return fail('Tên người chơi không hợp lệ.',400)
    if (action === 'create') {
      if (rooms.size >= 1000) return fail('Máy chủ đang đầy phòng.')
      do { code = String(randomInt(100000,1000000)) } while (rooms.has(code))
      room = {game:emptyGame(body.block===true), names:[], tokens:[], version:0, again:[], players:[], round:randomUUID(), open:body.open, lobby:body.open}
    }
    if (!room) return fail('Không tìm thấy phòng. Kiểm tra lại mã.',404)
    if (room.names.length >= 2) return fail('Phòng đã đủ hai người.')
    token = randomUUID()
    room.names.push(name)
    room.players?.push(body.player)
    room.tokens.push(token)
    if (action === 'join') room.open = false
  }
  if (!room) return fail('Phòng đã đóng hoặc hết hạn.',404)
  const seat = room.tokens.indexOf(token)
  if (seat < 0) return fail('Bạn không thuộc phòng này.',403)
  const mark = seat === 0 ? 'X' : 'O'
  if (action === 'leave') {
    rooms.delete(code)
    return send({})
  }
  if (action === 'move') {
    if (room.names.length !== 2 || room.game.turn !== mark || version !== room.version)
      return fail('Chưa đến lượt bạn hoặc bàn cờ đã thay đổi.')
    const next = place(room.game,index)
    if (!next) return fail('Nước đi không hợp lệ.')
    room.game = next
    if (next.done && room.players?.length===2 && room.players[0].id!==room.players[1].id)
      rooms.record('room:'+room.round,'room',room.players,next)
  } else if (action === 'again') {
    if (!room.game.done) return fail('Ván chơi chưa kết thúc.')
    if (!room.again.includes(mark)) room.again.push(mark)
    if (room.again.length === 2) {
      room.again = []
      room.game = emptyGame(room.game.block)
      room.round = randomUUID()
    }
  } else if (!['state','create','join'].includes(action)) return fail('Yêu cầu không hợp lệ.',400)
  if (action !== 'state') {
    room.updated = Date.now()
    room.version++
    rooms.set(code, room)
  }
  const {game, names, again} = room
  const ranked = room.players?.length===2 && room.players[0].id!==room.players[1].id
  return send({code,token,mark,game,names,again,ranked,version:room.version})
}

