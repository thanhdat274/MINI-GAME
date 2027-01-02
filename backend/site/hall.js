const { XP } = require('../../frontend/src/hall/levels.mjs')
const { weekStart } = require('../../frontend/src/games/ship/progress.mjs')
const plays = require('./plays')

// Bảng xếp hạng chung. Chỉ đọc kết quả các trò đã lưu, nên phải tạo sau các mô-đun trò chơi.
const boards = ['chess','xiangqi','caro','reversi','mandarin','marbles','bida','archery','bowling','ludo','ship','chain-en','chain-vi','snake','rebus','tug','chicken','typhu','claw','auction','park','escape','climb','pirates','pets','badminton','siege','rail','robot','blind','dodge','volley','submarine','rescue','moving','bridge','timber','festival','loto','tienlen','mind','relay','detective','defuse','lion','haunt','spot','beat','props','chase','stick','moto','dash','ink','penguin','color','wolves','fishing','tower','hotel','kitchen','race','zombie','football','orchard','ocean','blocks','danhchuyen','dacau','nemlon','covay','xidach','dicewars','deckrogue','watersort','rushhour','mahjong','flowfree','basketball','breakout','pinball','crossword','quiz','codenames','meowboom','baucua']
const pointBoards = [...boards, 'memory', 'guess', 'sudoku', 'mines', 'stars', 'link', 'sokoban']
const sizes = [4,6,8,10,12,15,18]
const TOP = 10, RECORD_TOP = 5

module.exports = function createHall(db,clock=Date.now) {
  // Ván cùng máy không tính điểm. Chiến dịch Bắn tàu chỉ cho kinh nghiệm.
  const xp = won => `CASE ${won} WHEN 1 THEN ${XP.win} WHEN 0 THEN ${XP.draw} ELSE ${XP.loss} END`
  const hasSnake = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='snake_scores'").get())
  const hasRebus = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='rebus_scores'").get())
  const hasMarbles = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='marbles_scores'").get())
  const hasArchery = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='archery_scores'").get())
  const hasBowling = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='bowling_scores'").get())
  const hasTug = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='tug_scores'").get())
  const hasChicken = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='chicken_scores'").get())
  const hasXiangqi = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='xiangqi_scores'").get())
  const hasReversi = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='reversi_scores'").get())
  const hasResults = Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='game_results'").get())
  db.exec(`
    CREATE TEMP VIEW IF NOT EXISTS hall_plays AS
      SELECT 'chess' AS board, game, player, name, finished, outcome, max(0,outcome*2+1) AS points, outcome=1 AS tie, 1 AS ranked, ${xp('outcome')} AS xp FROM chess_scores
      UNION ALL SELECT 'caro', game, player, name, finished, outcome, max(0,outcome*2+1), outcome=1, 1, ${xp('outcome')} FROM caro_scores WHERE mode<>'local'
      UNION ALL SELECT 'mandarin', game, player, name, finished, outcome, max(0,outcome*2+1), outcome=1, 1, ${xp('outcome')} FROM mandarin_scores
      UNION ALL SELECT 'ludo', game, player, name, finished, won*2-1, points, 0, 1, ${xp('won*2-1')} FROM ludo_scores
      UNION ALL SELECT 'ship', game, player, name, finished, won*2-1, points, 0, mode<>'campaign', ${xp('won*2-1')} FROM ship_scores
      UNION ALL SELECT 'chain-'||language, game, player, name, finished, won*2-1, won, words, 1, ${xp('won*2-1')} FROM chain_scores WHERE mode<>'local'
      UNION ALL SELECT 'memory', game, player, name, finished, 1, size%100, 0, 1, size%100*${XP.pair} FROM memory_results
      UNION ALL SELECT 'sudoku',game,player,name,finished,1,points,0,1,${XP.win} FROM sudoku_games WHERE finished IS NOT NULL
      UNION ALL SELECT 'guess',kind||day,player,name,finished,CASE WHEN score>0 THEN 1 ELSE -1 END,score,score>0,1,${xp('CASE WHEN score>0 THEN 1 ELSE -1 END')} FROM daily_runs WHERE kind LIKE 'guess-%' AND finished IS NOT NULL
      UNION ALL SELECT 'guess',w.code,w.player,w.name,coalesce(t.played,0),1,1,1,1,${XP.win} FROM wordwins w LEFT JOIN wordtime t USING(code)${hasSnake ? `
      UNION ALL SELECT 'snake', id, player_id, player_name, played_at, CASE WHEN won=1 THEN 1 ELSE -1 END, score, kills, 1, ${xp('CASE WHEN won=1 THEN 1 ELSE -1 END')} FROM snake_scores` : ''}${hasRebus ? `
      UNION ALL SELECT 'rebus', game, player, name, finished, outcome, points, outcome=1, 1, ${xp('outcome')} FROM rebus_scores` : ''}${hasMarbles ? `
      UNION ALL SELECT 'marbles', game, player, name, finished, outcome, max(0,outcome*2+1), outcome=1, 1, ${xp('outcome')} FROM marbles_scores` : ''}${hasArchery ? `
      UNION ALL SELECT 'archery', game, player, name, finished, outcome, max(0,outcome*2+1), outcome=1, 1, ${xp('outcome')} FROM archery_scores` : ''}${hasBowling ? `
      UNION ALL SELECT 'bowling', game, player, name, finished, outcome, max(0,outcome*2+1), outcome=1, 1, ${xp('outcome')} FROM bowling_scores` : ''}${hasTug ? `
      UNION ALL SELECT 'tug', game, player, name, finished, outcome, max(0,outcome*2+1), outcome=1, 1, ${xp('outcome')} FROM tug_scores` : ''}${hasReversi ? `
      UNION ALL SELECT 'reversi', game, player, name, finished, outcome, max(0,outcome*2+1), outcome=1, 1, ${xp('outcome')} FROM reversi_scores WHERE mode<>'local'` : ''}${hasXiangqi ? `
      UNION ALL SELECT 'xiangqi', game, player, name, finished, outcome, max(0,outcome*2+1), outcome=1, 1, ${xp('outcome')} FROM xiangqi_scores` : ''}${hasChicken ? `
      UNION ALL SELECT 'chicken', game, player, name, finished, outcome, max(0,outcome*2+1), outcome=1, 1, ${xp('outcome')} FROM chicken_scores` : ''}${hasResults ? `
      UNION ALL SELECT src, game, player, name, finished, res, max(0,res*2+1), res=1, 1, ${xp('res')} FROM game_results WHERE src IN ('mines','stars','link','sokoban','bida','typhu','claw','auction','park','escape','climb','pirates','pets','badminton','siege','rail','robot','blind','dodge','volley','submarine','rescue','moving','bridge','timber','festival','loto','tienlen','mind','relay','detective','defuse','lion','haunt','spot','beat','props','chase','stick','moto','dash','ink','penguin','color','wolves','fishing','tower','hotel','kitchen','race','zombie','football','orchard','ocean','blocks','danhchuyen','dacau','nemlon','covay','xidach','dicewars','deckrogue','watersort','rushhour','mahjong','flowfree','basketball','breakout','pinball','crossword','quiz','codenames','meowboom','baucua')` : ''}
  `)
  const guest = "player NOT LIKE 'user:%' AS guest"

  // Tên hiển thị là tên ở ván mới nhất: SQLite lấy cột name theo dòng có max(finished).
  const points = db.prepare(`
    WITH stats AS (
      SELECT player, name, max(finished) AS latest, sum(points) AS value, sum(tie) AS tie,
        sum(outcome=1) AS wins, sum(outcome=-1) AS losses, count(*) AS games
      FROM hall_plays WHERE board=$board AND ranked AND finished>=$since GROUP BY player HAVING sum(points)>0
    ), ranked AS (
      SELECT *, rank() OVER w AS position, row_number() OVER (w ROWS UNBOUNDED PRECEDING) AS n
      FROM stats WINDOW w AS (ORDER BY value DESC, tie DESC, losses)
    )
    SELECT name, player=$player AS mine, ${guest}, value, wins, losses, games, position
    FROM ranked WHERE n<=${TOP} OR mine ORDER BY n`)
  // Chưa có bảng Elo thì Cờ vua và Cờ tướng xếp theo điểm như các trò khác.
  const elo = game => db.prepare('SELECT 1 FROM sqlite_master WHERE name=?').get(game+'_ratings') && db.prepare(`
    WITH ranked AS (
      SELECT *, rank() OVER w AS position, row_number() OVER (w ROWS UNBOUNDED PRECEDING) AS n
      FROM ${game}_ratings WINDOW w AS (ORDER BY rating DESC, wins DESC, losses)
    )
    SELECT name, player=$player AS mine, ${guest}, rating AS value, wins, losses, wins+losses+draws AS games, position
    FROM ranked WHERE n<=${TOP} OR mine ORDER BY n`)
  const ratings = {chess:elo('chess'),xiangqi:elo('xiangqi')}
  const levels = db.prepare(`
    WITH stats AS (
      SELECT player, name, max(finished) AS latest, sum(xp) AS value, count(*) AS games
      FROM hall_plays WHERE board=$board GROUP BY player
    ), ranked AS (
      SELECT *, rank() OVER w AS position, row_number() OVER (w ROWS UNBOUNDED PRECEDING) AS n
      FROM stats WINDOW w AS (ORDER BY value DESC)
    )
    SELECT name, player=$player AS mine, ${guest}, value, games, position
    FROM ranked WHERE n<=20 OR mine ORDER BY n`)

  // Mỗi người chỉ giữ thành tích tốt nhất. `source` trả về player, name, value, detail, finished.
  const best = (source,order='DESC') => db.prepare(`
    WITH tries AS (${source}), own AS (
      SELECT *, row_number() OVER (PARTITION BY player ORDER BY value ${order}, detail, finished) AS attempt FROM tries
    ), ranked AS (
      SELECT *, rank() OVER (ORDER BY value ${order}, detail) AS position,
        row_number() OVER (ORDER BY value ${order}, detail, finished, player) AS n
      FROM own WHERE attempt=1
    )
    SELECT name, player=$player AS mine, ${guest}, value, detail, position
    FROM ranked WHERE n<=${RECORD_TOP} OR mine ORDER BY n`)
  // Các ván thắng liền nhau có cùng hiệu của hai số thứ tự.
  const streak = board => best(`
    SELECT player, name, count(*) AS value, 0 AS detail, max(finished) AS finished FROM (
      SELECT *, row_number() OVER (PARTITION BY player ORDER BY finished, game)
        - row_number() OVER (PARTITION BY player, outcome ORDER BY finished, game) AS run
      FROM hall_plays WHERE board='${board}' AND ranked
    ) WHERE outcome=1 GROUP BY player, run HAVING count(*)>=2`)
  const chain = language => best(`SELECT player, name, words AS value, 0 AS detail, finished FROM chain_scores
    WHERE language='${language}' AND mode<>'local' AND words>0`)
  const records = {
    streak:Object.fromEntries(boards.map(board=>[board,streak(board)])),
    memory:Object.fromEntries(sizes.map(size=>[size,
      best(`SELECT player, name, turns AS value, seconds AS detail, finished FROM memory_results WHERE size=${size}`,'ASC')])),
    words:{en:chain('en'),vi:chain('vi')},
    ship:{
      combo:best("SELECT player, name, combo AS value, 0 AS detail, finished FROM ship_scores WHERE mode<>'campaign' AND combo>1"),
      accuracy:best(`SELECT player, name, CAST(round(hits*100.0/shots) AS INTEGER) AS value, 0 AS detail, finished
        FROM ship_scores WHERE mode<>'campaign' AND won=1 AND shots>=10`)
    },
    ...hasArchery && {archery:Object.fromEntries(['r18','r50','r70','move'].map(range=>[range,
      best(`SELECT player, name, score AS value, -inners AS detail, finished FROM archery_records WHERE range='${range}'`)]))},
    bowling:Object.fromEntries([10,5,3].map(frames=>[frames,hasBowling
      ? best(`SELECT player, name, score AS value, -strikes AS detail, finished FROM bowling_records WHERE frames=${frames}`) : {all:()=>[]}])),
    ludo:{kicks:best('SELECT player, name, kicks AS value, 0 AS detail, finished FROM ludo_scores WHERE kicks>0')},
    chicken:Object.fromEntries(['easy','medium','hard'].map(level=>[level,hasChicken
      ? best(`SELECT player, name, score AS value, -cleared AS detail, finished FROM chicken_scores WHERE level='${level}'`) : {all:()=>[]}]))
  }

  // `path` là phần sau /hall/: points/week, points/all, levels/<trò>, records.
  return function handle(path,member,send,guestId) {
    const player = member ? 'user:'+member : 'guest:'+guestId
    const [kind,choice] = path.split('/')
    if (kind==='points' && ['week','all'].includes(choice)) {
      const week = weekStart(clock())
      return send({
        resetAt:week+7*86400000,
        boards:pointBoards.map(board=>ratings[board] && choice==='all'
          ? {board,unit:'Elo',rows:ratings[board].all({$player:player})}
          : {board,unit:board.startsWith('chain') ? 'thắng' : 'điểm',
            rows:points.all({$board:board,$since:choice==='week' ? week : 0,$player:player})})
      })
    }
    if (kind==='levels' && pointBoards.includes(choice)) return send(levels.all({$board:choice,$player:player}))
    if (kind==='season' && choice===undefined) return send(plays(db).seasonBoard(clock(), player))
    if (kind==='records' && choice===undefined) return send(Object.fromEntries(Object.entries(records).map(([key,group])=>
      [key,Object.fromEntries(Object.entries(group).map(([name,query])=>[name,query.all({$player:player})]))])))
    return send({},404)
  }
}
