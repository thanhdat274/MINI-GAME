import { useEffect, useRef } from 'react'
import { read, save } from './storage'
import { GAMES, roomLink } from './progress.mjs'
import { ROOM_GAMES, seatOf } from './rooms'
import { createGame, play, result } from './games/chess/rules.mjs'
import { replay, result as xiangqiResult } from './games/xiangqi/rules.mjs'
import { validSave, directions, slide } from './games/stars/rules.mjs'

const key = (tag, p) => JSON.stringify([tag, p.type, p.name])
const parse = k => { try { return JSON.parse(read(k)) } catch { return null } }
export const sudokuKey = p => key('sudoku:state', p)
export const launch = action => new URLSearchParams(location.search).has(action)

export function recent(p) {
  const list = parse(key('recent', p))
  return Array.isArray(list) ? list.filter(path => typeof path === 'string') : []
}

export function remember(p, path) {
  const list = [path, ...recent(p).filter(item => item !== path)].slice(0, 6)
  save(key('recent', p), JSON.stringify(list))
  if (/-(2d|3d)$/.test(path)) save(key(path.slice(0,-3),p), path.slice(-2))
}

export const localKey = (id,p) => key('unfinished-'+id,p)
export function localGame(id,p) {
  const g = parse(localKey(id,p))
  if (id==='caro') return Array.isArray(g?.moves) && g.moves.length && g.moves.length<=225 &&
    g.moves.every(i=>Number.isInteger(i)&&i>=0&&i<225) && typeof g.seed==='string' ? g : null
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
    let path = GAMES[game].path
    if (path.endsWith('-2d') && read(key(path.slice(0,-3),p)) === '3d')
      path = path.replace(/2d$/, '3d')
    const href = code ? game === 'guess' ? roomLink(game,code) : '/' + path : '/' + path + '?tiep'
    list.push({game, path, note, href})
  }
  const caro = localGame('caro',p), mines = localGame('mines',p), link = localGame('link',p)
  if (caro) add('caro',caro.moves.length+' nước')
  if (mines) add('mines',mines.level.name+' · '+mines.level.mines+' mìn')
  if (link) add('link',link.score+' điểm · '+Math.ceil(link.left/1000)+' giây')
  const stars = parse(key('stars-v1',p))
  if (validSave(stars) && stars.moves && (stars.continued || Math.max(...stars.cells)<2048) &&
      (stars.stars===3 || directions.some(d=>slide(stars.cells,d))))
    add('stars', stars.score+' điểm · '+stars.moves+' lượt')
  const sudoku = parse(sudokuKey(p))
  if (sudoku && !sudoku.won && ['puzzle','solution','board','notes'].every(k=>sudoku[k]?.length===81))
    add('sudoku', sudoku.board.filter(Boolean).length+'/81 ô')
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
