import { useEffect, useRef } from 'react'
import { read, save } from './storage'
import { GAMES, roomLink } from './progress.mjs'
import { ROOM_GAMES, seatOf } from './rooms'
import { createGame, play, result } from './games/chess/rules.mjs'
import { replay, result as xiangqiResult } from './games/xiangqi/rules.mjs'
import { cleanSize, replay as replayReversi } from './games/reversi/rules.mjs'
import { validSave, directions, slide } from './games/stars/rules.mjs'

const key = (tag, p) => JSON.stringify([tag, p.type, p.name])
const parse = k => { try { return JSON.parse(read(k)) } catch { return null } }
export const sudokuKey = p => key('sudoku:state', p)
export const launch = action => new URLSearchParams(location.search).has(action)

export function recent(p) {
  const list = parse(key('recent', p))
  return Array.isArray(list) ? [...new Set(list.filter(path => typeof path === 'string').map(basePath))] : []
}

// Cờ vua và cá ngựa có bàn 2D, 3D: link cũ mang đuôi -2d, -3d, còn lại nhớ bàn dùng lần trước.
export const basePath = path => path.replace(/^(co-vua|ca-ngua)-(2d|3d)$/, '$1')
export const saveView = (p, path, view) => save(key(path,p), view)
export const viewOf = (p, path) => location.pathname.match(/-(2d|3d)$/)?.[1] || (read(key(path,p)) === '3d' ? '3d' : '2d')

export function remember(p, path) {
  const base = basePath(path)
  save(key('recent', p), JSON.stringify([base, ...recent(p).filter(item => item !== base)].slice(0, 6)))
  if (base !== path) saveView(p, base, path.slice(-2))
}

export const localKey = (id,p) => key('unfinished-'+id,p)
export function localGame(id,p) {
  const g = parse(localKey(id,p))
  if (id==='caro') return Array.isArray(g?.moves) && g.moves.length && g.moves.length<=225 &&
    g.moves.every(i=>Number.isInteger(i)&&i>=0&&i<225) && typeof g.seed==='string' ? g : null
  if (id==='reversi') return Array.isArray(g?.moves) && g.moves.length && /^[a-f0-9]{32}$/.test(g.seed) &&
    replayReversi(g.moves,cleanSize(g.size))?.at(-1).done===false ? g : null
  if (!Array.isArray(g?.cells) || !g.level || !['playing','paused'].includes(g.status)) return null
  if (id==='mines') return g.cells.length===g.level.cols*g.level.rows && g.cells.every(c=>c && typeof c.count==='number') ? g : null
  return g.left>0 && g.cells.length===g.cols*g.rows ? g : null
}

// Lưu khi thao tác hoặc rời trang, không ghi bộ nhớ theo từng nhịp đồng hồ.
export function useBoardSave(id, player, playing, game) {
  const slot = localKey(id,player)
  const latest = useRef(game)
  useEffect(()=>{ latest.current = game },[game])
  useEffect(()=>{
    if (!playing) return
    function persist(){
      const board = latest.current
      if (!['playing','paused'].includes(board.status)) return save(slot,'')
      const data = id==='mines' ? {...board,elapsed:Date.now()-board.start} : board
      save(slot,JSON.stringify(data))
    }
    persist()
    window.addEventListener('pagehide',persist)
    return ()=>{ window.removeEventListener('pagehide',persist); persist() }
  },[slot,id,playing,game.status,game.turn,game.cells])
  const wasPlaying = useRef(false)
  useEffect(()=>{
    if (wasPlaying.current && !playing) save(slot,'')
    wasPlaying.current = playing
  },[playing,slot])
}

export function unfinished(p) {
  const list = []
  function add(game, note, code) {
    const path = GAMES[game].path
    const href = code ? game === 'guess' ? roomLink(game,code) : '/' + path : '/' + path + '?tiep'
    list.push({game, path, note, href})
  }
  const caro = localGame('caro',p), mines = localGame('mines',p), link = localGame('link',p)
  if (caro) add('caro',caro.moves.length+' nước')
  const reversi = localGame('reversi',p)
  if (reversi) add('reversi',reversi.moves.length+' nước')
  if (mines) add('mines',mines.level.name+' · '+mines.level.mines+' mìn')
  if (link) add('link',link.score+' điểm · '+Math.ceil(link.left/1000)+' giây')
  // Hai trò dưới đây tự kiểm lại bản lưu khi mở.
  const sokoban = parse(JSON.stringify(['sokoban','game',p.type,p.name]))
  if (/^(easy|medium|hard)-\d+$/.test(sokoban?.level) && typeof sokoban.moves === 'string' && sokoban.moves) add('sokoban',sokoban.moves.length+' bước')
  const escape = parse(JSON.stringify(['escape','game',p.type,p.name]))
  if (Array.isArray(escape?.open) && escape.open.length) add('escape','Đã lục '+escape.open.length+' chỗ')
  const stars = parse(key('stars-v1',p))
  if (validSave(stars) && stars.moves && (stars.continued || Math.max(...stars.cells)<2048) &&
      (stars.stars===3 || directions.some(d=>slide(stars.cells,d))))
    add('stars', stars.score+' điểm · '+stars.moves+' lượt')
  const sudoku = parse(sudokuKey(p))
  if (sudoku && !sudoku.won && ['puzzle','solution','board','notes'].every(k=>[36,81].includes(sudoku[k]?.length)&&sudoku[k].length===sudoku.board.length))
    add('sudoku', sudoku.board.filter(Boolean).length+'/'+sudoku.board.length+' ô')
  const chess = parse(key('chess',p))
  if (Array.isArray(chess?.moves) && chess.moves.length && !chess.resigned) {
    try {
      let board = createGame()
      for (const [from,to,promo] of chess.moves) {
        const next = play(board,{from,to,promo})
        if (next === board) throw Error('Nước đi không hợp lệ')
        board = next
      }
      if (!result(board)) add('chess',chess.moves.length+' nước')
    } catch { /* Bỏ qua bản lưu không đọc được. */ }
  }
  const xiangqi = parse(key('xiangqi',p))
  if (Array.isArray(xiangqi?.moves) && xiangqi.moves.length) {
    try {
      const board = replay(xiangqi.moves,xiangqi)
      if (board && !xiangqiResult(board)) add('xiangqi',xiangqi.moves.length+' nước')
    } catch { /* Bỏ qua bản lưu không đọc được. */ }
  }
  const ludo = parse(JSON.stringify(['ludo','match',p.type,p.name]))
  if (['roll','move'].includes(ludo?.phase) && ludo.players?.[ludo.turn])
    add('ludo','Lượt '+ludo.players[ludo.turn].name)
  for (const game of ROOM_GAMES) {
    const code = seatOf(game)?.code
    if (typeof code === 'string' && /^(?:[A-Z0-9]{6}|\d{8})$/.test(code))
      add(game,'Phòng '+code,code)
  }
  const order = recent(p)
  const index = item => order.includes(item.path) ? order.indexOf(item.path) : Infinity
  return list.sort((a,b)=>index(a)-index(b))
}
