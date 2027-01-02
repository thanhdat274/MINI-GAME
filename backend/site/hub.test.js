const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { createGame, current, legalMoves, play, result } = require('../../frontend/src/games/chess/rules.mjs')
const mates = require('./daily-mates.json')

const HOUR = 3600000
const setup = () => {
  const db = new DatabaseSync(':memory:'), time = { now: Date.UTC(2026, 11, 28, 3) }, clock = () => time.now
  for (const name of ['caro', 'ludo', 'ship', 'chain', 'chess']) require(`../games/${name}/${name}`)(db)
  const mods = { daily: require('./daily')(db, clock), hub: require('./hub')(db, clock), party: require('./party')(db, clock) }
  const call = (mod, action, who, body = {}) => {
    let out
    mods[mod](action, { type: 'guest', name: who, ...body }, null, (data, status = 200) => { out = { ...data, status } }, 'cookie-' + who)
    return out
  }
  const caro = (game, player, res) => db.prepare('INSERT INTO caro_scores(' + cols(db) + ') VALUES(' + cols(db).split(',').map(() => '?').join() + ')')
    .run(...cols(db).split(',').map(c => ({ game, player: 'guest:cookie-' + player, name: player, outcome: res, mode: 'room', finished: time.now })[c] ?? 0))
  return { db, time, call, caro }
}
const cols = db => db.prepare('PRAGMA table_info(caro_scores)').all().map(c => c.name).join()

test('chiếu hết mỗi ngày: đúng thì có sao, sai là hết lượt, không lộ đáp án', () => {
  const { call, time } = setup()
  const open = call('daily', 'start', 'An', { kind: 'mate' }), [, from, to] = mates[open.day % 366]
  assert.equal(open.answer, null)
  let now = call('daily', 'act', 'An', { kind: 'mate', day: open.day, from, to })
  assert.equal(now.moves.length, 2)
  const game = now.moves.reduce((g, [a, b, promo]) => play(g, { from: a, to: b, promo }), createGame(open.fen))
  const last = legalMoves(current(game)).find(m => result(play(game, m))?.reason === 'mate')
  time.now += 30000
  now = call('daily', 'act', 'An', { kind: 'mate', day: open.day, from: last.from, to: last.to, promo: last.promo })
  assert.deepEqual([now.over, now.score, now.seconds], [true, 1, 30])
  assert.equal(call('daily', 'list', 'An').stars, 1)
  call('daily', 'start', 'Bo', { kind: 'mate' })
  const wrong = legalMoves(current(createGame(open.fen))).find(m => m.from !== from || m.to !== to)
  const lost = call('daily', 'act', 'Bo', { kind: 'mate', day: open.day, from: wrong.from, to: wrong.to, promo: wrong.promo })
  assert.deepEqual([lost.over, lost.score, lost.answer], [true, 0, [from, to]])
  assert.equal(call('daily', 'act', 'Bo', { kind: 'mate', day: open.day, from, to }).score, 0)
  const board = call('daily', 'list', 'Bo').items.find(i => i.kind === 'mate').ranking
  assert.deepEqual(board.map(r => [r.name, r.position, r.mine]), [['An', 1, 0], ['Bo', 2, 1]])
  assert.ok(!JSON.stringify(board).includes('cookie'))
})

test('lật ảnh: cùng bàn cho mọi người và chỉ gửi lá đã lật', () => {
  const { call } = setup()
  const { day, size, shown } = call('daily', 'start', 'An', { kind: 'memory' })
  assert.deepEqual([size, shown], [16, {}])
  const at = [...Array(16).keys()], deck = []
  // Lật từng đôi để xem hết bàn; đôi trùng thì được giữ.
  let last
  for (const i of at) { last = call('daily', 'act', 'An', { kind: 'memory', day, index: i }); deck[i] = last.flipped.picture }
  for (const p of new Set(deck)) for (const i of at.filter(i => deck[i] === p && !last.found.includes(i))) last = call('daily', 'act', 'An', { kind: 'memory', day, index: i })
  assert.equal(last.over, true)
  assert.equal(last.score, -last.turns)
  call('daily', 'start', 'Bo', { kind: 'memory' })
  assert.equal(call('daily', 'act', 'Bo', { kind: 'memory', day, index: 3 }).flipped.picture, deck[3])
  assert.equal(call('daily', 'act', 'Bo', { kind: 'memory', day, index: 3 }).status, 400)
})

test('nối từ: từ sai không mất lượt, hết 90 giây tự chốt', () => {
  const { call, time } = setup()
  const { check, dictionary, options } = require('../../frontend/src/games/words/rules.mjs')
  const dict = dictionary(require('node:fs').readFileSync(__dirname + '/../../frontend/src/games/words/words.txt', 'utf8'))
  const open = call('daily', 'start', 'An', { kind: 'words' })
  assert.ok(call('daily', 'act', 'An', { kind: 'words', day: open.day, word: 'xxxx' }).notice)
  const word = options(dict, open.chain)[0]
  assert.ok(check(dict, open.chain, word).word)
  assert.equal(call('daily', 'act', 'An', { kind: 'words', day: open.day, word }).chain[1], word)
  time.now += 91000
  const end = call('daily', 'act', 'An', { kind: 'words', day: open.day, word: 'gì đó' })
  assert.deepEqual([end.over, end.score, end.seconds], [true, 1, 90])
})

test('đoán từ: cùng từ cho mọi người, giấu đáp án, mỗi ngày tối đa một sao', () => {
  const { call, time, db } = setup(), { LEVELS } = require('../../frontend/src/games/guess/rules.mjs')
  const word = (who, kind) => JSON.parse(db.prepare('SELECT state FROM daily_runs WHERE kind=? AND name=?').get(kind, who).state).word
  for (const level of Object.keys(LEVELS)) {
    const kind = 'guess-' + level, open = call('daily', 'start', 'An', { kind })
    assert.equal(open.answer, null)
    assert.ok(!('word' in open))
    assert.equal(call('daily', 'start', 'Bo', { kind }).shape.join(), open.shape.join())
    assert.equal(word('An', kind), word('Bo', kind))
    const done = call('daily', 'act', 'An', { kind, day: open.day, word: word('An', kind) })
    assert.deepEqual([done.over, done.score, done.answer], [true, 10, word('An', kind)])
  }
  const list = call('daily', 'list', 'An', { game: 'guess' })
  assert.deepEqual([list.items.length, list.stars], [4, 1])
  assert.equal(call('daily', 'list', 'An').items.length, 10)
  // Từ lạ báo nhẹ, không mất lượt; hết 6 lượt thì thua và mới thấy đáp án.
  const kind = 'guess-coThu', { day, shape } = call('daily', 'start', 'Bo', { kind })
  assert.ok(call('daily', 'act', 'Bo', { kind, day, word: shape.map(n => 'b'.repeat(n)).join(' ') }).notice)
  const wrong = LEVELS.coThu.words.map(([w]) => w).filter(w => w !== word('Bo', kind) && w.split(' ').map(p => p.length).join() === shape.join())
  let last
  for (const w of wrong.slice(0, 6)) last = call('daily', 'act', 'Bo', { kind, day, word: w })
  if (wrong.length >= 6) assert.deepEqual([last.over, last.score, last.won], [true, 0, false])
  // Cả danh sách được dùng hết rồi mới lặp.
  const seen = new Set(), size = LEVELS.mam.words.length
  time.now += (size - day % size) * 24 * HOUR
  for (let i = 0; i < size; i++, time.now += 24 * HOUR) {
    call('daily', 'start', 'Cu', { kind: 'guess-mam' })
    seen.add(JSON.parse(db.prepare("SELECT state FROM daily_runs WHERE kind='guess-mam' AND name='Cu' ORDER BY day DESC LIMIT 1").get().state).word)
  }
  assert.equal(seen.size, size)
})

test('Dò mìn chung: giấu mìn, trúng mìn hết lượt, dò sạch được sao', () => {
  const { call, db } = setup(), kind = 'mines'
  const an = call('daily', 'start', 'An', { kind }), bo = call('daily', 'start', 'Bo', { kind })
  assert.deepEqual(an.open, bo.open)
  assert.deepEqual([an.mines, 'state' in an], [null, false])
  const { mines } = JSON.parse(db.prepare("SELECT state FROM daily_runs WHERE kind='mines' AND name='An'").get().state)
  assert.equal(mines.length, 18)
  assert.equal(call('daily', 'act', 'An', { kind, day: an.day, open: [999] }).status, 400)
  const lost = call('daily', 'act', 'Bo', { kind, day: an.day, open: [mines[0]] })
  assert.deepEqual([lost.over, lost.hit, lost.score, lost.mines.length], [true, mines[0], Object.keys(bo.open).length, 18])
  const safe = Array.from({ length: 108 }, (_, i) => i).filter(i => !mines.includes(i))
  let last = an
  for (let i = 0; i < safe.length && !last.over; i += 8) last = call('daily', 'act', 'An', { kind, day: an.day, open: safe.slice(i, i + 8) })
  assert.deepEqual([last.over, last.score], [true, 90])
  assert.equal(call('daily', 'list', 'An').stars, 1)
  assert.equal(call('daily', 'list', 'Bo').stars, 0)
})

test('Sudoku mỗi ngày: chung đề, giấu đáp án, sai thì được sửa', () => {
  const { call, db } = setup(), kind = 'sudoku'
  const an = call('daily', 'start', 'An', { kind })
  assert.equal(an.puzzle, call('daily', 'start', 'Bo', { kind }).puzzle)
  assert.equal(an.solution, null)
  const { solution } = JSON.parse(db.prepare("SELECT state FROM daily_runs WHERE kind='sudoku' AND name='An'").get().state)
  const wrong = call('daily', 'act', 'An', { kind, day: an.day, board: '1'.repeat(81) })
  assert.deepEqual([wrong.over, Boolean(wrong.notice)], [false, true])
  assert.equal(call('daily', 'act', 'An', { kind, day: an.day, board: solution }).score, 1)
})

const stateOf = (db, kind, name) => JSON.parse(db.prepare('SELECT state FROM daily_runs WHERE kind=? AND name=?').get(kind, name).state)
test('Tranh số mỗi ngày: chung đề, chỉ gửi số gợi ý, sai thì được sửa', () => {
  const { call } = setup(), kind = 'nonogram'
  const an = call('daily', 'start', 'An', { kind })
  assert.deepEqual(an.clues, call('daily', 'start', 'Bo', { kind }).clues)
  assert.equal(an.board, null)
  assert.ok(!('grid' in an))
  assert.ok(call('daily', 'act', 'An', { kind, day: an.day, board: '0'.repeat(100) }).notice)
  assert.equal(call('daily', 'act', 'An', { kind, day: an.day, board: '2'.repeat(100) }).status, 400)
  // Suy luận từng hàng, từng cột chỉ từ số gợi ý.
  const { lineRuns } = require('../../frontend/src/games/nonogram/rules.mjs'), lines = {}
  for (let m = 0; m < 1024; m++) { const row = Array.from({ length: 10 }, (_, i) => m >> i & 1); (lines[lineRuns(row)] ||= []).push(row) }
  let rows = an.clues.rows.map(c => lines[c]), cols = an.clues.cols.map(c => lines[c])
  const trim = (a, b) => a.map((list, i) => list.filter(line => line.every((v, j) => b[j].some(other => other[i] === v))))
  for (let i = 0; i < 40; i++) { rows = trim(rows, cols); cols = trim(cols, rows) }
  assert.ok(rows.every(r => r.length === 1))
  const done = call('daily', 'act', 'An', { kind, day: an.day, board: rows.flat(2).join('') })
  assert.deepEqual([done.over, done.score], [true, 1])
})

test('Ô chữ mỗi ngày: giấu đáp án, mở gợi ý trừ điểm', () => {
  const { call, db } = setup(), kind = 'crossword'
  const an = call('daily', 'start', 'An', { kind })
  assert.deepEqual(an.entries, call('daily', 'start', 'Bo', { kind }).entries)
  assert.ok(an.entries.length >= 8 && an.answer === null && an.entries.every(e => !('answer' in e) && e.display === null))
  const { lettersOf } = require('../../frontend/src/games/crossword/daily.mjs'), right = lettersOf(stateOf(db, kind, 'An'))
  const at = [...right].findIndex(c => c !== '.'), dark = right.indexOf('.')
  assert.deepEqual(call('daily', 'act', 'An', { kind, day: an.day, hint: at }).hints, [[at, right[at]]])
  call('daily', 'act', 'An', { kind, day: an.day, hint: at }) // Gửi trùng không mất thêm điểm.
  assert.equal(call('daily', 'act', 'An', { kind, day: an.day, hint: dark }).status, 400)
  assert.ok(call('daily', 'act', 'An', { kind, day: an.day, letters: right.replace(/[A-Z]/g, 'Q') }).notice)
  const done = call('daily', 'act', 'An', { kind, day: an.day, letters: right })
  assert.deepEqual([done.score, done.answer], [9, right])
  assert.ok(done.entries.every(e => e.display))
  assert.equal(call('daily', 'act', 'Bo', { kind, day: an.day, letters: right }).score, 10)
  assert.equal(call('daily', 'list', 'An').items.find(i => i.kind === kind).ranking.find(r => r.mine).position, 2)
})

test('Rót nước mỗi ngày: máy chủ rót lại từng bước, ít bước hơn thì xếp trên', () => {
  const { call } = setup(), kind = 'watersort'
  const { findSolution } = require('../../frontend/src/games/watersort/rules.mjs')
  const an = call('daily', 'start', 'An', { kind }), moves = findSolution(an.tubes, 20000)
  assert.deepEqual(an.tubes, call('daily', 'start', 'Bo', { kind }).tubes)
  for (const bad of [[], 'x', [[0, 0]], moves.slice(0, -1), [[0, 1, 2]], Array(401).fill([0, 1])])
    assert.equal(call('daily', 'act', 'An', { kind, day: an.day, moves: bad }).status, 400)
  assert.equal(call('daily', 'act', 'An', { kind, day: an.day, moves }).score, -moves.length)
  assert.equal(call('daily', 'list', 'An').stars, 1)
})

test('bạn bè: kết bạn, tỉ số đối đầu, mời phòng và không lộ id', () => {
  const { call, caro, time } = setup()
  const an = call('hub', 'friends', 'An').code, bo = call('hub', 'friends', 'Bo').code
  assert.equal(call('hub', 'invite', 'An', { friend: bo, game: 'caro', room: 'ABC123' }).status, 403)
  assert.match(call('hub', 'add', 'An', { friend: bo }).notice, /Đã gửi/)
  assert.equal(call('hub', 'accept', 'An', { friend: bo }).status, 404)
  assert.deepEqual(call('hub', 'pulse', 'Bo', { place: 'caro' }).asks, [{ name: 'An', code: an }])
  call('hub', 'accept', 'Bo', { friend: an })
  caro('g1', 'An', 1); caro('g1', 'Bo', -1); caro('g2', 'An', 0); caro('g2', 'Bo', 0)
  const [friend] = call('hub', 'friends', 'An').friends
  assert.deepEqual([friend.online, friend.place, { ...friend.versus }], [true, 'caro', { won: 1, lost: 0, even: 1 }])
  assert.equal(call('hub', 'invite', 'An', { friend: bo, game: 'caro', room: '"><x' }).status, 400)
  call('hub', 'invite', 'An', { friend: bo, game: 'caro', room: 'ABC123' })
  const pulse = call('hub', 'pulse', 'Bo')
  assert.ok(pulse.online.some(f=>f.code===an))
  assert.deepEqual([pulse.invites[0].path, pulse.invites[0].name], ['/co-caro?phong=ABC123', 'An'])
  const home = call('hub', 'home', 'Bo')
  assert.ok(![friend, pulse, home].some(x => JSON.stringify(x).includes('cookie')))
  assert.deepEqual(home.top.map(t => [t.name, t.mine]), [['An', false], ['Bo', true]])
  assert.equal(home.profile.xp, 30)
  time.now += 6 * 60000
  assert.equal(call('hub', 'friends', 'An').friends[0].online, false)
  assert.equal(call('hub', 'pulse', 'Bo').invites.length, 0)
  assert.equal(call('hub', 'remove', 'An', { friend: bo }).friends.length, 0)
})

test('nhiệm vụ xong thì được sao đúng một lần', () => {
  const { call, db } = setup()
  const { day } = call('daily', 'start', 'An', { kind: 'words' })
  db.prepare('UPDATE daily_runs SET finished=started,score=0,seconds=1').run()
  const first = call('hub', 'home', 'An').profile, again = call('hub', 'home', 'An').profile
  assert.ok(day && first.missions.find(m => m.key === 'daily').done)
  assert.equal(first.stars, again.stars)
})

test('Đêm hội: xếp bàn, tự lấy kết quả, sang vòng và chọn vô địch', () => {
  const { call, caro, time } = setup()
  const { code } = call('party', 'create', 'An')
  for (const who of ['Bo', 'Cu']) assert.equal(call('party', 'join', who, { code }).status, 200)
  assert.equal(call('party', 'start', 'Bo', { code }).status, 403)
  call('party', 'plan', 'An', { code, plan: ['caro', 'caro', 'caro'] })
  let room = call('party', 'start', 'An', { code })
  assert.equal(room.rounds[0].tables.flatMap(t => t.seats).length, 3)
  const names = ['An', 'Bo', 'Cu'], met = new Set()
  for (let n = 0; n < 3; n++) {
    const [a, b] = room.rounds[n].tables.find(t => t.seats.length === 2).seats.toSorted()
    met.add(a + '' + b)
    assert.equal(call('party', 'open', names[a], { code, round: n, room: 'ABC12' + n }).rounds[n].tables.find(t => t.path).path, '/co-caro?phong=ABC12' + n)
    call('party', 'open', names[b], { code, round: n, room: 'ZZZZZZ' })
    time.now += 1000
    caro('g' + n, names[a], 1); caro('g' + n, names[b], -1)
    room = call('party', 'state', 'Cu', { code })
    assert.ok(room.rounds[n].tables.every(t => t.points))
    assert.match(room.rounds[n].tables.find(t => t.path).path, /ABC12/)
    room = call('party', 'next', 'An', { code, round: n })
    time.now += 1000
  }
  assert.equal(met.size, 3)
  assert.equal(room.phase, 'done')
  assert.deepEqual(room.champions, [0])
  assert.equal(room.members[0].points, 7)
  assert.ok(!JSON.stringify(room).includes('cookie'))
  time.now += 7 * HOUR
  assert.equal(call('party', 'state', 'An', { code }).status, 404)
})

test('Đêm hội mở rộng: hỗ trợ UNO, Kéo co, Đuổi hình, Đặt bom, chia bàn nhóm và chơi lại', () => {
  const { call } = setup()
  const { code } = call('party', 'create', 'An')
  for (const who of ['Bo', 'Cu', 'Di', 'Em']) assert.equal(call('party', 'join', who, { code }).status, 200)
  const planned = call('party', 'plan', 'An', { code, plan: ['rebus', 'tug', 'bomb', 'prism'] })
  assert.deepEqual(planned.plan, ['rebus', 'tug', 'bomb', 'prism'])
  let room = call('party', 'start', 'An', { code })
  // Vòng 1: rebus (cả 5 người chung 1 bàn).
  assert.equal(room.rounds[0].tables.length, 1)
  assert.equal(room.rounds[0].tables[0].seats.length, 5)
  // Sang vòng 2: tug (cả 5 người chung 1 bàn).
  room = call('party', 'next', 'An', { code, round: 0 })
  assert.equal(room.rounds[1].tables.length, 1)
  // Sang vòng 3: bomb (tối đa 4 người/bàn -> chia 2 bàn).
  room = call('party', 'next', 'An', { code, round: 1 })
  assert.equal(room.rounds[2].tables.length, 2)
  // Sang vòng 4: prism (UNO -> cả 5 người chung 1 bàn).
  room = call('party', 'next', 'An', { code, round: 2 })
  assert.equal(room.rounds[3].tables.length, 1)
  // Kết thúc và chơi Đêm hội mới (chỉ chủ hội mới restart được).
  room = call('party', 'next', 'An', { code, round: 3 })
  assert.equal(room.phase, 'done')
  assert.equal(call('party', 'restart', 'Bo', { code }).status, 403)
  const fresh = call('party', 'restart', 'An', { code })
  assert.deepEqual([fresh.phase, fresh.rounds.length, fresh.members.length], ['lobby', 0, 5])
})

test('đuổi hình mỗi ngày: cùng đề, máy chủ chấm, không lộ đáp án trước', () => {
  const { call, db, time } = setup()
  const { byId } = require('../../frontend/src/games/rebus/rules.mjs')
  const open = call('daily', 'start', 'An', { kind: 'rebus' }), { day } = open
  const { queue } = JSON.parse(db.prepare("SELECT state FROM daily_runs WHERE kind='rebus' AND name='An'").get().state)
  const act = (who, body) => call('daily', 'act', who, { kind: 'rebus', day, ...body })
  assert.equal(new Set(queue).size, 5)
  assert.ok(!JSON.stringify(open).includes(byId.get(queue[0]).answer) && !open.hint && !open.last)
  const wrong = act('An', { at: 0, value: 'sai bét' })
  assert.deepEqual([wrong.tries, wrong.at, wrong.hint, wrong.board], [1, 0, byId.get(queue[0]).hint, open.board])
  assert.deepEqual(act('An', { at: 0, value: byId.get(queue[0]).answer }).last, { answer: byId.get(queue[0]).answer, points: 7 })
  assert.equal(act('An', { at: 0, skip: true }).at, 1) // Gửi trùng không mất câu sau.
  assert.equal(act('An', { at: 1, value: '' }).status, 400)
  for (let i = 0; i < 3; i++) act('An', { at: 1, value: 'sai' })
  act('An', { at: 2, skip: true })
  act('An', { at: 3, value: byId.get(queue[3]).answer })
  const end = act('An', { at: 4, value: byId.get(queue[4]).answer })
  assert.deepEqual([end.over, end.score, end.log], [true, 27, [7, 0, 0, 10, 10]])
  assert.equal(end.review.length, 5)
  assert.equal(call('daily', 'list', 'An').stars, 1)
  assert.deepEqual(call('daily', 'start', 'Bo', { kind: 'rebus' }).board, open.board)
  time.now += 86400000
  call('daily', 'start', 'An', { kind: 'rebus' })
  const next = JSON.parse(db.prepare("SELECT state FROM daily_runs WHERE kind='rebus' AND name='An' ORDER BY day DESC LIMIT 1").get().state).queue
  if (Math.floor((day + 1) / 30) === Math.floor(day / 30)) assert.ok(!next.some(id => queue.includes(id)))
})

test('cờ thế Cờ tướng mỗi ngày: giấu đáp án, giải đúng nhận sao, đi sai thua', () => {
  const { call } = setup()
  const xqMates = require('./daily-xiangqi.json')
  const open = call('daily', 'start', 'An', { kind: 'xiangqi' })
  assert.equal(open.answer, null)
  const { answer: [from, to] } = xqMates[open.day % xqMates.length]
  const solved = call('daily', 'act', 'An', { kind: 'xiangqi', day: open.day, from, to })
  assert.deepEqual([solved.over, solved.score, solved.answer], [true, 1, [from, to]])
  assert.equal(call('daily', 'list', 'An').stars, 1)
})

test('Điểm danh 7 ngày, bỏ ngày, bấm lặp và sang chu kỳ tiếp theo',()=>{
  const {time,call}=setup()
  for(const [i,amount] of [1,1,2,1,2,2,5,1].entries()){
    assert.equal(call('hub','events','An').index,i%7)
    assert.equal(call('hub','checkin','An').added,amount)
    assert.equal(call('hub','checkin','An').added,0)
    assert.equal(call('hub','events','Bo').checked,false)
    time.now+=48*HOUR
  }
})

test('Cúp giới hạn 10 ván, chốt giải thứ Hai và nhiệm vụ bạn bè',()=>{
  const {time,call,caro}=setup()
  const view=()=>call('hub','events','An')
  assert.equal(view().current,null)
  const code=call('hub','friends','An').code
  call('hub','add','Bo',{friend:code})
  const match=i=>{caro('cup'+i,'An',1);caro('cup'+i,'Bo',-1);time.now++}
  match(0)
  assert.equal(view().shared,0)
  call('hub','add','An',{friend:call('hub','friends','Bo').code})
  time.now+=5*24*HOUR
  for(let i=1;i<=11;i++) match(i)
  assert.equal(view().shared,11)
  assert.equal(view().current.mine.score,30)
  assert.equal(view().added,0)
  time.now+=48*HOUR
  assert.equal(view().added,8)
  assert.equal(view().added,0)
  assert.equal(view().shared,0)
  assert.equal(call('hub','events','Bo').prize,0)
})
