import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { post, errorText } from '../../site'
import { holdSeat, joinAny, startCode } from '../../rooms'
import { Entering, FindRoom } from '../../RoomLobby'
import Invite from '../ship/Invite'
import { DIFFICULTIES, ENGINES } from './engine'

const levels = DIFFICULTIES.map(d => [d.id, d.label])
const engine = ENGINES.classic

export default function Duel({ difficulty, back }) {
  const [code, type] = useState(() => startCode('sudoku'))
  const [room, setRoom] = useState(null)
  const [entering, setEntering] = useState(!!code)
  const [board, setBoard] = useState([])
  const [selected, setSelected] = useState(-1)
  const [error, warn] = useState('')
  const [busy, lock] = useState(false)
  const live = useRef({})
  const match = useRef(0)
  live.current = { code: room?.code, match: room?.game?.match, board }

  function leaveToMenu() {
    holdSeat('sudoku', '')
    history.replaceState(null, '', '/sudoku')
    back()
  }
  function update(next) {
    setRoom(next)
    if (next.game && next.game.match !== match.current) {
      match.current = next.game.match
      // Tải lại trang giữa ván thì lấy lại các số đã điền.
      const saved = sessionStorage.getItem('sudoku:duel:' + next.code + ':' + next.game.match)
      setBoard(saved ? JSON.parse(saved) : [...next.game.puzzle])
      setSelected(next.game.puzzle.indexOf(0))
    }
  }
  async function send(op, patch = {}) {
    if (op !== 'sync') lock(true)
    const now = live.current
    try {
      const data = { code: patch.code || now.code || code, difficulty, match: now.match, board: now.board?.length ? now.board.join('') : undefined, ...patch }
      const next = op === 'quick' ? await joinAny('sudoku', data) : await post('sudoku/' + op, data)
      if (next.left) return leaveToMenu()
      type(next.code)
      holdSeat('sudoku', next.code)
      history.replaceState(null, '', '/sudoku?phong=' + next.code)
      update(next)
      warn('')
    } catch (e) {
      warn(errorText(e))
      if ([403, 404].includes(e.status)) { holdSeat('sudoku', ''); setRoom(null); type('') }
    } finally {
      if (op !== 'sync') lock(false)
      setEntering(false)
    }
  }
  const request = useRef(send)
  request.current = send
  useEffect(() => { if (code) request.current('join') }, [])
  useEffect(() => {
    if (!room?.code) return
    let stop = false, timer
    async function poll() {
      await request.current('sync')
      if (!stop) timer = setTimeout(poll, 1200)
    }
    timer = setTimeout(poll, 800)
    return () => { stop = true; clearTimeout(timer) }
  }, [room?.code])

  const game = room?.game
  const over = game && game.winner !== null
  function write(value) {
    if (!game || over || selected < 0 || game.puzzle[selected]) return
    const next = board.map((v, i) => i === selected ? value : v)
    setBoard(next)
    sessionStorage.setItem('sudoku:duel:' + room.code + ':' + game.match, JSON.stringify(next))
    live.current.board = next
    send('sync')
  }
  useEffect(() => {
    const onKey = e => {
      if (/^[1-9]$/.test(e.key)) write(Number(e.key))
      else if (e.key === 'Backspace' || e.key === 'Delete') write(0)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  async function leave() {
    if (game && !over && !await askUser('Rời trận đua? Bạn sẽ bị tính thua.')) return
    if (room) send('leave'); else leaveToMenu()
  }

  if (entering && !room) return <Entering />
  const conflicts = board.length ? engine.getConflicts(board) : new Set()
  const seconds = game ? Math.max(0, Math.floor(((game.ended || room.now) - game.started) / 1000)) : 0
  return <main className="sudoku sudoku-duel">
    {error && <p role="alert">{error}</p>}
    {!room ? <FindRoom code={code} type={type} busy={busy} request={op => send(op, op === 'join' ? { code } : {})} back={leaveToMenu} /> : !game ? <>
      <h2>Phòng {room.code}</h2>
      <Invite code={room.code} path="sudoku" people={room.names.map(name => ({ name }))} host={room.host} me={room.me} size={2} busy={busy}
        change={room.host === room.me ? v => send('configure', v) : undefined} rules={[['Độ khó', room.difficulty, levels, 'difficulty']]} note="Đua 2 người cùng một đề 9×9." />
      {room.host === room.me ? <button type="button" className="primary" disabled={busy || room.names.length < 2} onClick={() => send('go')}>Bắt đầu đua</button> : <p>Chờ chủ phòng bắt đầu</p>}
      <ModeButton onClick={leave}>Rời phòng</ModeButton>
    </> : <div className="sudoku-duel-play">
      <p className="sudoku-duel-score" role="status">{room.names.map((name, i) => <span key={i}><b>{i === room.me ? 'Bạn' : name}</b> {game.filled[i]}/81</span>)}<span>⏱ {seconds}s</span></p>
      <div className="sudoku-duel-board" role="grid" aria-label="Bàn Sudoku">
        {board.map((v, i) => <button key={i} type="button" role="gridcell" aria-label={`Hàng ${Math.floor(i / 9) + 1} cột ${i % 9 + 1}: ${v || 'trống'}`}
          className={[game.puzzle[i] ? 'given' : '', i === selected ? 'selected' : '', conflicts.has(i) ? 'conflict' : ''].join(' ')} onClick={() => setSelected(i)}>{v || ''}</button>)}
      </div>
      {over ? <div className="sudoku-duel-keys">
        <b role="status">{game.winner === room.me ? '🎉 Bạn thắng!' : room.names[game.winner] + ' giải xong trước.'}</b>
        {room.host === room.me ? <button type="button" className="primary" disabled={busy} onClick={() => send('go')}>Đua tiếp</button> : <span>Chờ chủ phòng mở ván mới</span>}
      </div> : <div className="sudoku-duel-keys">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(v => <button key={v} type="button" onClick={() => write(v)}>{v}</button>)}
        <button type="button" aria-label="Xóa ô" onClick={() => write(0)}>⌫</button>
      </div>}
      <ModeButton onClick={leave}>Rời phòng</ModeButton>
    </div>}
  </main>
}
