// Thử thách mỗi ngày: ai cũng nhận cùng một đề, mỗi người một lượt. Máy chủ giữ đáp án và tự chấm.
const { createHash, randomUUID } = require('node:crypto')
const { readFileSync } = require('node:fs')
const { createGame, current, legalMoves, play, result } = require('../../frontend/src/games/chess/rules.mjs')
const xq = require('../../frontend/src/games/xiangqi/rules.mjs')
const { check, dictionary, options, starters, tail } = require('../../frontend/src/games/words/rules.mjs')
const { DAILY, DAILY_MINES, WORD_SECONDS, dayOf } = require('../../frontend/src/progress.mjs')
const guess = require('../../frontend/src/games/guess/rules.mjs')
const rebus = require('../../frontend/src/games/rebus/rules.mjs')
const mines = require('../../frontend/src/games/mines/game.mjs')
const sudoku = require('../../frontend/src/games/sudoku/engine.js')
const nonogram = require('../../frontend/src/games/nonogram/rules.mjs')
const { generatePuzzle } = require('../../frontend/src/games/nonogram/puzzles.mjs')
const { dailyCrossword, lettersOf } = require('../../frontend/src/games/crossword/daily.mjs')
const water = require('../../frontend/src/games/watersort/rules.mjs')
const plays = require('./plays')
const who = require('../core/who')
const mates = require('./daily-mates.json')
const xqMates = require('./daily-xiangqi.json')
const PAIRS = 8, PICTURES = 24, STAR_WORDS = 5

module.exports = function daily(db, clock = Date.now) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_runs (
      day INTEGER NOT NULL, kind TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL, state TEXT NOT NULL,
      score INTEGER, seconds INTEGER, started INTEGER NOT NULL, finished INTEGER, PRIMARY KEY(player,day,kind)
    );
    CREATE INDEX IF NOT EXISTS daily_rank ON daily_runs(day,kind,score);
    CREATE TABLE IF NOT EXISTS daily_seed (one INTEGER PRIMARY KEY CHECK(one=1), seed TEXT NOT NULL);
  `)
  const stars = require('./stars')(db)
  // Bàn lật ảnh suy ra từ khóa riêng của máy chủ, nên đọc mã nguồn không đoán được.
  db.prepare('INSERT OR IGNORE INTO daily_seed VALUES(1,?)').run(randomUUID())
  const { seed } = db.prepare('SELECT seed FROM daily_seed').get()
  const get = db.prepare('SELECT * FROM daily_runs WHERE player=? AND day=? AND kind=?')
  const start = db.prepare('INSERT INTO daily_runs(day,kind,player,name,state,started) VALUES(?,?,?,?,?,?)')
  const save = db.prepare('UPDATE daily_runs SET state=?,score=?,seconds=?,finished=? WHERE player=? AND day=? AND kind=?')
  const award = db.prepare('INSERT OR IGNORE INTO site_stars VALUES(?,?,?)')
  const ranking = db.prepare(`WITH r AS (
      SELECT player,name,score,seconds,finished,rank() OVER (ORDER BY score DESC,seconds) AS position FROM daily_runs WHERE day=? AND kind=? AND finished IS NOT NULL)
    SELECT name,score,seconds,position,player=? AS mine,player NOT LIKE 'user:%' AS guest FROM r WHERE position<=10 OR mine ORDER BY position,finished LIMIT 30`)
  let dict
  const words = () => dict ||= dictionary(readFileSync(__dirname + '/../../frontend/src/games/words/words.txt', 'utf8'))
  // Số ngẫu nhiên theo ngày, giống nhau cho mọi người.
  const rolls = text => {
    let block = '', n = 0
    return max => {
      if (block.length < 8) block += createHash('sha256').update(seed + ':' + text + ':' + n++).digest('hex')
      const value = parseInt(block.slice(0, 8), 16)
      block = block.slice(8)
      return value % max
    }
  }
  const shuffled = (list, roll) => {
    for (let i = list.length - 1; i > 0; i--) { const j = roll(i + 1); [list[i], list[j]] = [list[j], list[i]] }
    return list
  }

  const kinds = {
    mate: {
      begin: () => ({ moves: [] }),
      game(day, state) {
        const [fen] = mates[day % mates.length]
        return state.moves.reduce((game, [from, to, promo]) => play(game, { from, to, promo }), createGame(fen))
      },
      view(day, state, over) {
        const [fen, from, to] = mates[day % mates.length]
        return { fen, moves: state.moves, answer: over ? [from, to] : null }
      },
      act(day, state, body) {
        const [, from, to] = mates[day % mates.length], before = kinds.mate.game(day, state)
        const move = { from: body.from, to: body.to, promo: body.promo || 0 }
        let game = play(before, move)
        if (game === before) return { error: 'Nước đi không hợp lệ.' }
        state.moves.push([move.from, move.to, move.promo])
        if (state.moves.length === 3) return { score: Number(result(game)?.reason === 'mate') }
        if (move.from !== from || move.to !== to) return { score: 0 }
        // Bên thua chọn nước để lại ít cách chiếu hết nhất.
        const escapes = legalMoves(current(game)).map(reply => {
          const after = play(game, reply)
          return [legalMoves(current(after)).filter(m => result(play(after, m))?.reason === 'mate').length, reply]
        }).sort((a, b) => a[0] - b[0])
        const reply = escapes[0][1]
        state.moves.push([reply.from, reply.to, reply.promo || 0])
        return {}
      },
      star: score => score > 0
    },
    xiangqi: {
      begin: () => ({ moves: [] }),
      game(day, state) {
        const puzzle = xqMates[day % xqMates.length]
        const board = Array(90).fill(0)
        for (const [p, r, c] of puzzle.pieces) board[r * 9 + c] = p
        let g = { handicap: 'none', giver: xq.RED, positions: [{ board, turn: xq.RED, quiet: 0 }], moves: [], resigned: 0, agreed: false }
        for (const [from, to] of state.moves) g = xq.play(g, { from, to })
        return g
      },
      view(day, state, over) {
        const { name, pieces, answer } = xqMates[day % xqMates.length]
        return { name, pieces, moves: state.moves, answer: over ? answer : null }
      },
      act(day, state, body) {
        const before = kinds.xiangqi.game(day, state)
        const move = { from: body.from, to: body.to }
        const next = xq.play(before, move)
        if (next === before) return { error: 'Nước đi không hợp lệ.' }
        state.moves.push([move.from, move.to])
        return { score: Number(xq.result(next)?.winner === xq.RED) }
      },
      star: score => score > 0
    },
    memory: {
      begin(day) {
        const roll = rolls('memory' + day)
        const pictures = shuffled(Array.from({ length: PICTURES }, (_, i) => i), roll).slice(0, PAIRS)
        return { deck: shuffled([...pictures, ...pictures], roll), found: [], open: -1, turns: 0 }
      },
      view: (day, { deck, found, open, turns }) => ({ size: deck.length, found, turns, open,
        shown: Object.fromEntries([...found, ...open < 0 ? [] : [open]].map(i => [i, deck[i]])) }),
      act(day, state, { index }) {
        const { deck, found, open } = state
        if (!Number.isInteger(index) || index < 0 || index >= deck.length || found.includes(index) || index === open) return { error: 'Không lật được lá này.' }
        const flipped = { index, picture: deck[index] }
        if (open < 0) { state.open = index; return { flipped } }
        state.open = -1
        state.turns++
        if (deck[open] === deck[index]) found.push(open, index)
        return { flipped, score: found.length === deck.length ? -state.turns : undefined }
      },
      star: () => true
    },
    words: {
      begin(day) {
        const dict = words(), good = starters.filter(w => dict.words.has(w) && options(dict, [w]).length >= 5)
        return { chain: [good[day % good.length]] }
      },
      view: (day, { chain }) => ({ chain }),
      act(day, state, { word }) {
        if (typeof word !== 'string' || word.length > 40) return { error: 'Từ không hợp lệ.' }
        const found = check(words(), state.chain, word)
        if (found.error) return { error: found.error, soft: true }
        state.chain.push(found.word)
        // Máy luôn chọn từ còn nhiều đường nối nhất, để ai cũng gặp cùng một đối thủ.
        const left = w => options(words(), [...state.chain, w]).length
        const reply = options(words(), state.chain).map(w => [left(w), w]).sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1))[0]
        if (reply) state.chain.push(reply[1])
        return reply?.[0] ? {} : { score: count(state) }
      },
      star: score => score >= STAR_WORDS
    },
    rebus: {
      // Đi hết mỗi bậc rồi mới lặp lại câu cũ.
      begin: day => ({ tries: 0, log: [], queue: rebus.DAILY_REBUS.picks.flatMap(([level, n]) => {
        const pack = rebus.packOf(level).map(p => p.id), cycle = Math.floor(pack.length / n), from = day % cycle * n
        return shuffled(pack, rolls('rebus-' + level + Math.floor(day / cycle))).slice(from, from + n)
      }) }),
      view(day, { queue, log, tries }, over) {
        const show = p => ({ scene: p.scene, icons: p.parts.map(x => x.icon) })
        const all = queue.map(id => rebus.byId.get(id)), at = log.length
        if (over) return { log, at, tries, review: all.map(p => ({ ...show(p), words: p.parts.map(x => x.word), answer: p.answer, hint: p.hint })) }
        const roll = rolls('rebus-board' + day + ':' + at), { byLetter, sizes, tiles } = rebus.board(all[at], () => roll(2 ** 32) / 2 ** 32)
        return { log, at, tries, picture: show(all[at]), board: { byLetter, sizes, tiles }, hint: tries ? all[at].hint : null,
          last: at ? { answer: all[at - 1].answer, points: log[at - 1] } : null }
      },
      act(day, state, { value, skip, at }) {
        if (at !== state.log.length) return {} // Gửi trùng cho câu đã xong.
        if (!skip && (typeof value !== 'string' || !value.trim() || value.length > 80)) return { error: 'Đáp án không hợp lệ.' }
        const right = !skip && rebus.isRight(rebus.byId.get(state.queue[at]), value), { points } = rebus.DAILY_REBUS
        if (!right && !skip && ++state.tries < points.length) return {}
        state.log.push(right ? points[state.tries] : 0)
        state.tries = 0
        return state.log.length === state.queue.length ? { score: state.log.reduce((a, b) => a + b, 0) } : {}
      },
      star: score => score > 0
    },
    mines: {
      // Ô giữa mở sẵn, cả bàn suy luận ra được. Chỉ gửi vị trí mìn khi đã xong lượt.
      begin(day) {
        const roll = rolls('mines' + day)
        const game = mines.move(mines.fresh(DAILY_MINES, true), 58, false, 0, () => roll(2 ** 32) / 2 ** 32)
        const pick = key => game.cells.flatMap((c, i) => c[key] ? [i] : [])
        return { mines: pick('mine'), open: pick('open') }
      },
      cells({ mines: buried, open }) {
        const cells = Array.from({ length: DAILY_MINES.cols * DAILY_MINES.rows }, () => ({ count: 0 }))
        for (const i of buried) { cells[i].mine = true; for (const j of mines.around(DAILY_MINES, i)) cells[j].count++ }
        for (const i of open) cells[i].open = true
        return cells
      },
      view(day, state, over) {
        const cells = kinds.mines.cells(state)
        return { open: Object.fromEntries(state.open.map(i => [i, cells[i].count])), hit: state.hit ?? null, mines: over ? state.mines : null }
      },
      act(day, state, { open }) {
        const cells = kinds.mines.cells(state)
        if (!Array.isArray(open) || !open.length || open.length > 8 || !open.every(i => Number.isInteger(i) && cells[i])) return { error: 'Ô không hợp lệ.' }
        let game = { level: DAILY_MINES, status: 'playing', cells }
        for (const i of open) if (!game.cells[i].open) game = mines.move(game, i, false, 0)
        state.open = game.cells.flatMap((c, i) => c.open ? [i] : [])
        if (game.status === 'lost') state.hit = open.find(i => game.cells[i].hit)
        return game.status === 'playing' ? {} : { score: state.open.length }
      },
      star: score => score === DAILY_MINES.cols * DAILY_MINES.rows - DAILY_MINES.mines
    },
    sudoku: {
      begin(day) {
        const roll = rolls('sudoku' + day), { puzzle, solution } = sudoku.generatePuzzle('medium', () => roll(2 ** 32) / 2 ** 32)
        return { puzzle: puzzle.join(''), solution: solution.join('') }
      },
      view: (day, { puzzle, solution }, over) => ({ puzzle, solution: over ? solution : null }),
      act(day, state, { board }) {
        if (typeof board !== 'string' || !/^[1-9]{81}$/.test(board)) return { error: 'Hãy điền đủ các ô.' }
        return board === state.solution ? { score: 1 } : { error: 'Còn ô chưa đúng, bạn xem lại nhé.', soft: true }
      },
      star: () => true
    },
    nonogram: {
      // Đề nào cũng suy luận ra được một đáp án duy nhất, nên chỉ cần đối chiếu với số gợi ý.
      begin(day) {
        const roll = rolls('nonogram' + day)
        return { clues: nonogram.computeClues(generatePuzzle(nonogram.DAILY_SIZE, () => roll(2 ** 32) / 2 ** 32).grid), board: null }
      },
      view: (day, { clues, board }) => ({ clues, board }),
      act(day, state, { board }) {
        const n = nonogram.DAILY_SIZE
        if (typeof board !== 'string' || board.length !== n * n || /[^01]/.test(board)) return { error: 'Bài làm không hợp lệ.' }
        const rows = Array.from({ length: n }, (_, r) => Array.from(board.slice(r * n, (r + 1) * n), Number))
        if (!nonogram.fitsClues(rows, state.clues)) return { error: 'Còn hàng hoặc cột chưa khớp số.', soft: true }
        state.board = board
        return { score: 1 }
      },
      star: () => true
    },
    crossword: {
      // Mở một chữ gợi ý mất 1 trong 10 điểm.
      begin: day => ({ ...dailyCrossword(day, (list, text) => shuffled(list, rolls('crossword-' + text))), hints: [] }),
      view(day, { size, entries, hints }, over) {
        const letters = lettersOf({ size, entries })
        return { size, hints: hints.map(i => [i, letters[i]]), answer: over ? letters : null,
          entries: entries.map(({ answer, display, ...e }) => ({ ...e, length: answer.length, display: over ? display : null })) }
      },
      act(day, state, { hint, letters }) {
        const right = lettersOf(state), score = () => 10 - state.hints.length
        if (hint !== undefined) {
          if (!Number.isInteger(hint) || !right[hint] || right[hint] === '.') return { error: 'Ô không hợp lệ.' }
          if (state.hints.includes(hint)) return {}
          if (score() <= 1) return { error: 'Bạn đã dùng hết lượt gợi ý.', soft: true }
          state.hints.push(hint)
          return {}
        }
        if (typeof letters !== 'string' || letters.length !== right.length) return { error: 'Bài làm không hợp lệ.' }
        return letters === right ? { score: score() } : { error: 'Còn ô chưa đúng, bạn xem lại nhé.', soft: true }
      },
      star: () => true
    },
    watersort: {
      // Người chơi được đi lại và làm lại thoải mái, chỉ tính các bước trong bài nộp.
      begin(day) {
        const roll = rolls('watersort' + day)
        return { tubes: water.dailyTubes(() => roll(2 ** 32) / 2 ** 32), moves: [] }
      },
      view: (day, { tubes, moves }) => ({ tubes, moves }),
      act(day, state, { moves }) {
        if (!Array.isArray(moves) || !moves.length || moves.length > water.DAILY_MOST ||
          !moves.every(m => Array.isArray(m) && m.length === 2 && m.every(Number.isInteger))) return { error: 'Bài làm không hợp lệ.' }
        const end = water.replay(state.tubes, moves)
        if (!end || !water.isSolved(end)) return { error: 'Các ống chưa tách hết màu.' }
        state.moves = moves
        return { score: -moves.length }
      },
      star: () => true
    }
  }
  // Đoán từ: mỗi cấp một từ chung trong ngày. Đi hết danh sách mới lặp lại từ cũ.
  let known
  for (const level of Object.keys(guess.LEVELS)) {
    const { words: list, strict } = guess.LEVELS[level], kind = 'guess-' + level
    kinds[kind] = {
      begin(day) {
        const order = shuffled(list.map(([word]) => word), rolls(kind + Math.floor(day / list.length)))
        return guess.begin(level, order[day % list.length], rolls(kind + ':' + day))
      },
      view: (day, state) => guess.view(level, state),
      act: (day, state, body) => guess.act(level, state, body, strict && (known ||= guess.syllables(readFileSync(__dirname + '/../../frontend/src/games/words/words.txt', 'utf8')))),
      star: score => score > 0,
      prize: 'daily-guess' // Cả bốn cấp chung một sao mỗi ngày.
    }
  }
  const guessKinds = Object.keys(guess.LEVELS).map(level => 'guess-' + level)
  const count = ({ chain }) => Math.floor(chain.length / 2)

  function finish(run, state, score, now) {
    run.score = score
    run.seconds = Math.max(0, Math.round((now - run.started) / 1000))
    run.finished = now
    if (kinds[run.kind].star(score)) award.run(run.player, run.day, kinds[run.kind].prize || 'daily-' + run.kind)
    save.run(JSON.stringify(state), run.score, run.seconds, now, run.player, run.day, run.kind)
    plays(db).rewardStreak(run.player, now)
  }
  // Hết 90 giây thì chốt điểm, kể cả khi người chơi đã đóng trang.
  function settle(run, now) {
    if (run?.kind === 'words' && !run.finished && now - run.started >= WORD_SECONDS * 1000) {
      const state = JSON.parse(run.state)
      finish(run, state, count(state), run.started + WORD_SECONDS * 1000)
    }
    return run
  }
  const view = (run, day, now) => {
    if (!run) return null
    const over = Boolean(run.finished)
    return { ...kinds[run.kind].view(day, JSON.parse(run.state), over), over, score: run.score, seconds: run.seconds,
      elapsed: now - run.started }
  }

  function run(action, body, { id, name }) {
    const fail = (error, status = 409) => [{ error }, status]
    const now = clock(), day = dayOf(now)
    if (action === 'list') return [{ day, stars: stars(id), items: (body.game === 'guess' ? guessKinds : Object.keys(DAILY)).map(kind => {
      const row = settle(get.get(id, day, kind), now)
      return { kind, started: Boolean(row), over: Boolean(row?.finished), score: row?.score ?? null, seconds: row?.seconds ?? null, ranking: ranking.all(day, kind, id) }
    }) }]
    const { kind } = body
    if (!Object.hasOwn(kinds, kind)) return fail('Thử thách không hợp lệ.', 400)
    if (action === 'start') {
      let row = settle(get.get(id, day, kind), now)
      if (!row) {
        start.run(day, kind, id, name, JSON.stringify(kinds[kind].begin(day)), now)
        row = get.get(id, day, kind)
      }
      return [{ day, ...view(row, day, now) }]
    }
    if (action !== 'act') return fail('Yêu cầu không hợp lệ.', 400)
    // Bắt đầu trước nửa đêm vẫn được làm tiếp đề của hôm đó.
    if (![day, day - 1].includes(body.day)) return fail('Thử thách này đã qua ngày.')
    const row = settle(get.get(id, body.day, kind), now)
    if (!row) return fail('Bạn chưa bắt đầu thử thách này.')
    if (row.finished) return [{ day: body.day, ...view(row, body.day, now) }]
    const state = JSON.parse(row.state), done = kinds[kind].act(body.day, state, body)
    if (done.error) return done.soft ? [{ day: body.day, ...view(row, body.day, now), notice: done.error }] : fail(done.error, 400)
    if (done.score !== undefined) finish(row, state, done.score, now)
    else save.run(row.state = JSON.stringify(state), null, null, null, id, row.day, kind)
    row.state = JSON.stringify(state)
    return [{ day: body.day, ...view(row, body.day, now), flipped: done.flipped }]
  }

  return (action, body, member, send, guest) => {
    const player = who(body, member, guest)
    if (player.error) return send({ error: player.error }, player.status)
    db.exec('BEGIN IMMEDIATE')
    let reply
    try { reply = run(action, body, player); db.exec('COMMIT') } catch (err) { db.exec('ROLLBACK'); throw err }
    return send(...reply)
  }
}
