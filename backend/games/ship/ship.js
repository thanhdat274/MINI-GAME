const { randomInt, randomUUID } = require('node:crypto')
const { bombArea, cellsOf, cleanFleet, cleanRules, computerShot, crateEnergy, driftShips, emotes, fleets, hideItems, levels, maxEnergy, radarArea, randomFleet, report, skills,
  startEnergy, winsNeeded } = require('../../../frontend/src/games/ship/rules.mjs')
const { afloat, matchStats, winPoints } = require('../../../frontend/src/games/ship/progress.mjs')
const { stageRules, stageStars, stages } = require('../../../frontend/src/games/ship/campaign.mjs')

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

  // Grade points and ship colours shown to both players.
  const dress = room => { room.looks = room.players.map(({id})=>scores.look(id)) }

  // The seat that won the whole series. Leaving halfway gives it to the other player.
  function champion(room) {
    const score = room.score || [0,0], won = score.findIndex(wins=>wins>=winsNeeded(room.rules))
    return won>=0 ? won : room.left!==null && (room.rules.series || 1)>1 ? 1-room.left : null
  }

  function finish(room,winner,reason,now) {
    // Leaving before the first shot cancels the match without points.
    if (room.phase==='battle' && ranked(room)) {
      const {size} = room.rules, boards = room.boards.map(board=>report(board,size))
      room.gains = scores.record(room.round,room.campaign ? 'campaign' : room.bot ? 'bot' : 'room',room.bot ? room.players.slice(0,1) : room.players,winner,now,
        room.campaign ? 0 : winPoints[room.bot ? room.level || 'normal' : 'room'],
        [0,1].map(seat=>({...matchStats(boards[1-seat]),remaining:afloat(boards[seat],size)})))
      if (room.campaign && winner===0) {
        room.gains[0].stars = stageStars(afloat(boards[0],size))
        scores.conquer(room.players[0].id,room.campaign,room.gains[0].stars)
      }
    } else if (room.phase!=='battle') winner = null
    room.score ||= [0,0]
    if (winner!==null) room.score[winner]++
    Object.assign(room,{phase:'done',until:0,winner,reason})
    dress(room)
  }

  function begin(room,phase,now) {
    Object.assign(room,{phase,until:now+(phase==='placing' ? placing : countdown),round:randomUUID(),
      boards:[0,1].map(()=>({ships:null,shots:[],bombs:[],blocks:[],scans:[],items:[],shield:false})),turn:0,
      energy:[startEnergy,startEnergy],used:false,skip:[false,false],log:[],storms:0,stormAt:0,gains:null,missed:[0,0],winner:null,reason:'',again:[],last:null})
    dress(room)
    if (room.bot) room.boards[1].ships = randomFleet(room.rules)
    if (room.campaign) {
      const {energy=startEnergy,shield=false} = stages[room.campaign-1]
      room.energy[1] = energy
      room.boards[1].shield = shield
    }
  }

  function giveTurn(room,seat,now) {
    if (room.turn!==seat) room.used = false
    room.turn = seat
    room.until = room.rules.limit ? now+room.rules.limit*1000 : 0
    room.botAt = room.bot && seat===1 ? now+900+randomInt(700) : 0
  }

  // A player who struck a mine sits out once, which starts a new turn for the other.
  function passTurn(room,seat,now) {
    const next = 1-seat
    if (!room.skip?.[next]) return giveTurn(room,next,now)
    room.skip[next] = false
    room.used = false
    giveTurn(room,seat,now)
  }

  function startBattle(room,now) {
    for (const board of room.boards) {
      board.ships ||= randomFleet(room.rules)
      if (room.rules.events) board.items = hideItems(board.ships,room.rules.size)
    }
    if (room.rules.events) room.stormAt = 12+randomInt(8)
    room.phase = 'battle'
    giveTurn(room,randomInt(2),now)
  }

  const onBoard = (cell,size) => Number.isInteger(cell) && cell>=0 && cell<size*size
  const charge = (room,seat,amount) => { room.energy[seat] = Math.min(maxEnergy,room.energy[seat]+amount) }

  function weather(room) {
    if (!room.stormAt || room.log.length<room.stormAt) return
    for (const board of room.boards) board.ships = driftShips(board,room.rules)
    room.storms++
    room.stormAt = room.storms<(room.rules.storms || 1) ? room.log.length+10+randomInt(5) : 0
  }

  function shoot(room,seat,cell,now,bomb=false) {
    const {size,again,ammo} = room.rules, target = room.boards[1-seat]
    if (!onBoard(cell,size)) return false
    const cells = (bomb ? bombArea(cell,size) : [cell]).filter(c=>!target.shots.includes(c))
    if (!cells.length) return false
    const before = report(target,size).sunk.length
    const {hits,sunk} = report({...target,shots:[...target.shots,...cells]},size), struck = cells.filter(c=>hits.includes(c))
    room.missed[seat] = 0
    room.last = {seat:1-seat,cell}
    if (struck.length && target.shield) {
      target.shield = false
      target.blocks.push({at:target.shots.length,cell,bomb})
      room.log?.push({to:1-seat,cell,blocked:true})
      weather(room)
      passTurn(room,seat,now)
      return true
    }
    room.log?.push({to:1-seat,cell,...(bomb && {count:cells.length})})
    if (bomb) target.bombs.push({at:target.shots.length,cell,count:cells.length})
    // Hits come last, so a bomb that strikes keeps a combo going.
    target.shots.push(...cells.filter(c=>!struck.includes(c)),...struck)
    if (room.rules.mode==='skill') {
      if (!bomb) charge(room,seat,struck.length)
      charge(room,1-seat,sunk.length-before) // Losing a ship helps its owner to come back.
    }
    for (const item of target.items || []) if (cells.includes(item.cell)) {
      if (item.kind==='crate') charge(room,seat,crateEnergy)
      else room.skip[seat] = true
    }
    if (sunk.length===fleets[size].length) finish(room,seat,'sunk',now)
    else if (ammo && seat===0 && target.shots.length>=ammo) finish(room,1,'ammo',now)
    else {
      weather(room)
      if (again && struck.length) giveTurn(room,seat,now)
      else passTurn(room,seat,now)
    }
    return true
  }

  function useSkill(room,seat,skill,cell,now) {
    const {mode,size} = room.rules, cost = Object.hasOwn(skills,skill) && skills[skill].cost
    if (mode!=='skill' || !cost || room.used) return false
    if (room.energy[seat]<cost || (skill==='shield' ? room.boards[seat].shield : !onBoard(cell,size))) return false
    if (skill==='bomb' && bombArea(cell,size).every(c=>room.boards[1-seat].shots.includes(c))) return false
    room.energy[seat] -= cost
    room.used = true
    room.missed[seat] = 0
    if (skill==='shield') room.boards[seat].shield = true
    else if (skill==='radar') room.boards[1-seat].scans.push(cell)
    else shoot(room,seat,cell,now,true)
    return true
  }

  function playBot(room,now) {
    const level = room.level || 'normal', cell = computerShot(report(room.boards[0],room.rules.size),room.rules,level)
    if (level!=='easy') {
      if (useSkill(room,1,'bomb',cell,now)) return
      if (randomInt(3)===0 && useSkill(room,1,'shield',null,now)) {
        room.botAt = now+900
        return
      }
    }
    shoot(room,1,cell,now)
  }

  // Nothing runs between requests, so every request first catches up with the clock.
  function tick(room,now) {
    if (!running.includes(room.phase)) return false
    const absent = room.bot ? -1 : room.seen.findIndex(time=>now-time>absentAfter)
    if (absent>=0) finish(room,1-absent,'absent',now)
    else if (room.phase==='countdown' && now>=room.until) begin(room,'placing',now)
    else if (room.phase==='placing' && now>=room.until+2*grace) startBattle(room,now)
    else if (room.phase==='battle' && room.botAt && now>=room.botAt)
      playBot(room,now)
    else if (room.phase==='battle' && room.until && now>=room.until+grace) {
      if (++room.missed[room.turn]>=maxMissed) finish(room,1-room.turn,'timeout',now)
      else passTurn(room,room.turn,now)
    } else return false
    return true
  }

  function view(room,seat,now) {
    const {code,rules,private:hidden,members,names,phase,version,round,turn,missed,winner,reason,again,left,bot} = room
    const looks = [0,1].map(s=>room.looks?.[s] || null)
    const result = {code,seat,rules,private:hidden,members,names,looks,phase,version,round,bot,level:room.level,campaign:room.campaign || 0,
      remaining:room.until ? Math.max(0,room.until-now) : null}
    if (phase==='lobby') return result
    const foe = room.boards[1-seat], score = room.score || [0,0], best = champion(room), skill = rules.mode==='skill'
    const seen = board => {
      const shown = report(board,rules.size)
      if (rules.fog && board===foe && phase!=='done') shown.sunk = []
      if (rules.events) shown.items = (board.items || []).filter(item=>board.shots.includes(item.cell))
      if (!skill) return shown
      const intact = (board.ships || []).flatMap((ship,i)=>cellsOf(ship,fleets[rules.size][i],rules.size)).filter(c=>!board.shots.includes(c))
      // A scan only ever tells how many unhit ship cells its area holds.
      return {...shown,bombs:board.bombs,blocks:board.blocks,shield:board.shield,
        scans:board.scans.map(cell=>({cell,left:radarArea(cell,rules.size).filter(c=>intact.includes(c)).length}))}
    }
    return {...result,
      mine:turn===seat,missed:missed[seat],last:room.last && {own:room.last.seat===seat,cell:room.last.cell},
      ready:room.boards.map(board=>!!board.ships),
      ...(skill && {energy:[room.energy[seat],room.energy[1-seat]],used:room.used}),
      ...(rules.events && {skip:[room.skip[seat],room.skip[1-seat]],storms:room.storms}),
      score:[score[seat],score[1-seat]],champion:best===null ? null : best===seat,
      ...(phase==='done' && winner!==null && room.log && {history:room.log.map(({to,...strike})=>({own:to===seat,...strike}))}),
      own:{...seen(room.boards[seat]),ships:room.boards[seat].ships},
      // Unsunk enemy ships must never leave the server before the match ends.
      foe:{...seen(foe),ships:phase==='done' && winner!==null ? foe.ships : null},
      emotes:(room.emotes || []).map(e=>e && now-e.at<emoteShown ? {id:e.at,emote:e.emote} : null),
      won:winner===null ? null : winner===seat,reason,again:again.map(s=>s===seat),
      gain:room.gains?.[seat] || null,left:left!==null,ranked:!!ranked(room),away:!bot && now-room.seen[1-seat]>awayAfter}
  }

  function run(action,body,player,isMember,now) {
    const fail = (error,status=409) => [{error},status]
    const enter = room => {
      const token = randomUUID()
      room.players.push(player)
      room.names.push(player.name)
      room.tokens.push(token)
      room.seen = room.tokens.map(()=>now)
      if (room.campaign) {
        room.names.push(stages[room.campaign-1].foe)
        begin(room,'placing',now)
      } else if (room.tokens.length===2) begin(room,'countdown',now)
      dress(room)
      room.version++
      save(room,now)
      return [{...view(room,room.tokens.length-1,now),token}]
    }

    if (['create','quick','join','campaign'].includes(action)) {
      if (action==='join') {
        const room = read(body.code,now)
        if (!room) return fail('Không tìm thấy phòng. Kiểm tra lại mã.',404)
        if (room.phase!=='lobby') return fail('Phòng đã đủ hai người.')
        if (room.members && !isMember) return fail('Phòng này chỉ nhận người chơi có tài khoản.')
        return enter(room)
      }
      const {stage} = body, solo = action==='campaign'
      if (solo && (!Number.isInteger(stage) || !stages[stage-1] || (stage>1 && !scores.campaign(player.id).some(s=>s.stage===stage-1))))
        return fail('Bạn chưa mở màn này.')
      const rules = solo ? stageRules(stage) : cleanRules(body.rules), members = !solo && body.members===true
      if (!rules) return fail('Luật chơi không hợp lệ.',400)
      if (members && !isMember) return fail('Hãy đăng nhập để tạo phòng chặn vãng lai.')
      if (action==='quick') {
        const open = waiting.all(now-awayAfter).map(row=>JSON.parse(row.state)).filter(room=>
          room.players[0].id!==player.id && (room.rules.mode || 'classic')===rules.mode && (!room.members || isMember) && (!members || room.players[0].id.startsWith('user:')))
        const same = open.find(room=>JSON.stringify(room.rules)===JSON.stringify(rules))
        if (open.length) return enter(same || open[0])
      }
      expire.run(now-hour)
      if (count.get().n>=1000) return fail('Máy chủ đang đầy phòng.')
      let code
      do { code = String(randomInt(100000,1000000)) } while (read(code,now))
      return enter({code,rules,members,private:action==='create' && body.private===true,phase:'lobby',until:0,version:0,
        players:[],names:[],tokens:[],seen:[],left:null,bot:solo,botAt:0,again:[],
        score:[0,0],...(solo && {campaign:stage,level:stages[stage-1].level})})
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
      const rules = cleanRules(body.rules), level = body.level ?? 'normal'
      if (room.phase!=='lobby') error = 'Trận đấu đã bắt đầu.'
      else if (action==='rules' && !rules) error = 'Luật chơi không hợp lệ.'
      else if (action==='bot' && !Object.hasOwn(levels,level)) error = 'Mức máy không hợp lệ.'
      else {
        changed = true
        if (action==='rules') room.rules = rules
        else {
          room.bot = true
          room.level = level
          room.names.push('Máy '+levels[level])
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
    } else if (action==='skill') {
      if (room.phase!=='battle' || room.turn!==seat || body.round!==room.round) error = 'Chưa đến lượt bạn.'
      else if (!useSkill(room,seat,body.skill,body.cell,now)) error = 'Chưa dùng được kỹ năng này.'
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
        if (room.bot || room.again.length===2) {
          if (champion(room)!==null) room.score = [0,0]
          begin(room,'placing',now)
        }
      }
    } else if (action!=='state') return fail('Yêu cầu không hợp lệ.',400)

    if (changed) room.version++
    if (changed || stale) save(room,now)
    if (error) return fail(error)
    return [action==='leave' ? {} : view(room,seat,now)]
  }

  return (action,body,member,send,guest) => {
    const id = member ? 'user:'+member : 'guest:'+guest
    if (action==='ranking') {
      const [mode,period] = String(body.mode).split('-')
      if (!['room','bot'].includes(mode) || ![undefined,'week'].includes(period)) return send({},400)
      return send(scores.list(mode,id,clock(),period==='week'))
    }
    if (action==='profile') return send(scores.profile(id,clock()))
    if (action==='skin') return scores.wear(id,body.skin) ? send(scores.profile(id,clock())) : send({error:'Bạn chưa mở khóa màu tàu này.'},409)
    let player
    if (['create','quick','join','campaign'].includes(action)) {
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
