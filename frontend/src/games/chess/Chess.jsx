import React, { useState, useEffect, useMemo, useRef } from 'react'
import { read, save } from '../../storage'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import { createGame, current, play, undo, result, positionKey, WHITE, BLACK } from './rules.mjs'
import { LEVELS, chooseMove } from './ai.mjs'
import Table, { REASONS, ViewSwitch, sideName, sounds } from './Table'
import Room, { hasSeat, inviteCode } from './Room'
import './chess.css'


// Máy nghĩ trong worker riêng để bàn cờ không bị khựng. Trả về hàm hủy.
function think(game, level, done) {
  const pos = current(game)
  const options = { level, history: game.positions.slice(0, -1).map(positionKey) }
  const started = Date.now()
  let timer
  const finish = move => { timer = setTimeout(() => done(move), Math.max(0, 500 - (Date.now() - started))) }
  const worker = new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }) => { worker.terminate(); finish(data) }
  worker.onerror = () => {
    worker.terminate()
    finish(chooseMove(pos, { ...options, level: level === 'hard' ? 'medium' : level }))
  }
  worker.postMessage({ pos, options })
  return () => { worker.terminate(); clearTimeout(timer) }
}

function load(key) {
  try {
    const data = JSON.parse(read(key))
    if (!data?.moves.length || !LEVELS[data.level]) return null
    let game = createGame()
    for (const [from, to, promo] of data.moves) {
      const next = play(game, { from, to, promo })
      if (next === game) return null
      game = next
    }
    return { mode: data.mode === 'local' ? 'local' : 'bot', level: data.level,
      side: data.side === BLACK ? BLACK : WHITE, game: { ...game, resigned: data.resigned || 0 } }
  } catch { return null }
}

export default function Chess({ player, initialMode = '2d' }) {
  const key = JSON.stringify(['chess', player.type, player.name])
  const [saved] = useState(() => load(key))
  const [view, setView] = useState(initialMode)
  const [mode, setMode] = useState(() => inviteCode() || hasSeat(player) ? 'online' : saved?.mode || 'bot')
  const [level, setLevel] = useState(saved?.level || 'medium')
  const [choice, setChoice] = useState(saved?.side || WHITE)
  // match giữ thiết lập của ván đang chơi, tách khỏi lựa chọn trên màn hình cài đặt.
  const [match, setMatch] = useState(saved && { mode: saved.mode, level: saved.level, side: saved.side })
  const [game, setGame] = useState(saved?.game || null)
  const [playing, setPlaying] = useState(false)
  const [flipped, setFlipped] = useState(false)
  const [hint, setHint] = useState(null)
  const [hinting, setHinting] = useState(false)
  const [resigning, setResigning] = useState(false)
  const sound = useGameSounds('chessSound', sounds)
  const cancelHint = useRef(null)

  const pos = game && current(game)
  const over = useMemo(() => game && result(game), [game])
  const bot = match?.mode === 'bot'
  const botTurn = playing && bot && !over && pos.turn !== match.side
  const myTurn = playing && !over && !botTurn

  useEffect(() => {
    if (!game?.moves.length) return
    save(key, JSON.stringify({ ...match, resigned: game.resigned, moves: game.moves.map(m => [m.from, m.to, m.promo]) }))
  }, [game, match])
  useEffect(() => {
    if (!botTurn) return
    return think(game, match.level, move => commit(game, move))
  }, [game, botTurn])
  useEffect(() => () => cancelHint.current?.(), [])
  useEffect(() => {
    // Mở link mời khi đang ở sẵn trang này thì chuyển sang phòng online.
    const open = () => { if (inviteCode()) { setPlaying(false); setMode('online') } }
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [])

  function clear() {
    cancelHint.current?.()
    cancelHint.current = null
    setHint(null)
    setHinting(false)
    setResigning(false)
  }
  function chime(end) {
    sound.play(!end.winner ? 'draw' : bot && end.winner !== match.side ? 'loss' : 'win', 0.15)
  }
  function commit(from, move) {
    const next = play(from, move)
    if (next === from) return
    clear()
    setGame(next)
    sound.play('move')
    const end = result(next)
    if (end) chime(end)
  }
  function start() {
    const side = choice || (Math.random() < 0.5 ? WHITE : BLACK)
    sound.prepare()
    clear()
    setMatch({ mode, level, side })
    setGame(createGame())
    setFlipped(mode === 'bot' && side === BLACK)
    setPlaying(true)
  }
  function resume() {
    sound.prepare()
    clear()
    setFlipped(bot && match.side === BLACK)
    // Bỏ lựa chọn vừa đổi để "Chơi ván nữa" giữ đúng thiết lập của ván này.
    setMode(match.mode)
    setLevel(match.level)
    setChoice(match.side)
    setPlaying(true)
  }
  function takeBack() {
    // Đấu máy: lùi về đúng lượt gần nhất của người chơi.
    const count = bot && pos.turn === match.side && !game.resigned ? 2 : 1
    clear()
    setGame(undo(game, game.resigned ? 0 : count))
  }
  function askHint() {
    clear()
    setHinting(true)
    cancelHint.current = think(game, 'hard', move => { setHint(move); setHinting(false) })
  }
  function resign() {
    if (!resigning) { setResigning(true); return }
    clear()
    const loser = bot ? match.side : pos.turn
    setGame({ ...game, resigned: loser })
    chime({ winner: -loser })
  }

  if (!playing) {
    const option = (value, now, set, label) =>
      <button type="button" key={label} aria-pressed={now === value} onClick={() => set(value)}>{label}</button>
    const opponents = <>
      <h2>Bàn cờ</h2>
      <ViewSwitch view={view} setView={setView}/>
      <h2>Đối thủ</h2>
      <div className="chess-options" role="group" aria-label="Đối thủ">
        {option('bot', mode, setMode, 'Đấu máy')}{option('local', mode, setMode, 'Hai người cùng máy')}{option('online', mode, setMode, 'Phòng online')}
      </div>
    </>
    if (mode === 'online') return <Room player={player} sound={sound} view={view} setView={setView}>{opponents}</Room>
    return <main className="chess-page">
      <section className="chess-setup">
        <h1>Cờ vua</h1>
        {game?.moves.length > 0 && !over && <div className="chess-resume">
          <p>Bạn có ván đang dở: {bot ? `đấu máy mức ${LEVELS[match.level].name}` : 'hai người cùng máy'}, đã đi {game.moves.length} nước.</p>
          <button type="button" onClick={resume}>Chơi tiếp</button>
        </div>}
        {opponents}
        {mode === 'bot' && <>
          <h2>Độ khó</h2>
          <div className="chess-options" role="group" aria-label="Độ khó">
            {Object.entries(LEVELS).map(([id, { name }]) => option(id, level, setLevel, name))}
          </div>
          <h2>Bạn cầm quân</h2>
          <div className="chess-options" role="group" aria-label="Màu quân">
            {option(WHITE, choice, setChoice, 'Trắng')}{option(BLACK, choice, setChoice, 'Đen')}{option(0, choice, setChoice, 'Ngẫu nhiên')}
          </div>
        </>}
        <button type="button" className="chess-start" onClick={start}>Bắt đầu ván mới</button>
      </section>
    </main>
  }

  const nameOf = side => bot ? (side === match.side ? player.name : `Máy (${LEVELS[match.level].name})`) : sideName(side)
  const status = over
    ? (over.winner ? `${nameOf(over.winner)} thắng` : 'Hòa cờ')
    : botTurn ? 'Máy đang nghĩ…' : bot ? 'Đến lượt bạn' : `Đến lượt ${sideName(pos.turn)}`
  const canUndo = game.resigned || game.moves.length > (bot && match.side === BLACK ? 1 : 0)

  return <Table game={game} over={over} view={view} setView={setView} flipped={flipped} active={myTurn} hint={hint}
    nameOf={nameOf} status={status} onMove={move => commit(game, move)}
    detail={over ? REASONS[over.reason] : hint && 'Gợi ý được tô vàng trên bàn cờ.'}
    lead={over && <button type="button" className="chess-start" onClick={start}>Chơi ván nữa</button>}>
    <button type="button" disabled={!canUndo} onClick={takeBack}>Đi lại</button>
    <button type="button" disabled={!myTurn || hinting} onClick={askHint}>{hinting ? 'Đang tìm…' : 'Gợi ý'}</button>
    <button type="button" onClick={() => setFlipped(!flipped)}>Xoay bàn</button>
    <button type="button" disabled={!!over || !game.moves.length} className={resigning ? 'danger' : ''} onClick={resign}>
      {resigning ? 'Chắc chắn?' : 'Đầu hàng'}</button>
    <button type="button" onClick={() => { clear(); setPlaying(false) }}>Cài đặt</button>
    <SoundButton sound={sound}/>
  </Table>
}
