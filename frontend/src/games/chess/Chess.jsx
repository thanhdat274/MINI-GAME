import { launch } from '../../returnPlay'
import { finishGame } from '../../results'
import React, { useState, useEffect, useMemo, useRef } from 'react'
import { read, save } from '../../storage'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import { createGame, current, play, undo, result, positionKey, WHITE, BLACK } from './rules.mjs'
import { BOTS, LEVELS, chooseMove, rival } from './ai.mjs'
import { chessRequest } from './api'
import Looks from './Looks.jsx'
import Review from './Review.jsx'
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
    finish(chooseMove(pos, { ...options, level: rival(level).time ? 'medium' : level }))
  }
  worker.postMessage({ pos, options })
  return () => { worker.terminate(); clearTimeout(timer) }
}

function load(key) {
  try {
    const data = JSON.parse(read(key))
    if (!data?.moves.length || !rival(data.level)) return null
    let game = createGame()
    for (const [from, to, promo] of data.moves) {
      const next = play(game, { from, to, promo })
      if (next === game) return null
      game = next
    }
    return { mode: data.mode === 'local' ? 'local' : 'bot', level: data.level,
      side: data.side === BLACK ? BLACK : WHITE, seed: data.seed, fair: data.fair === true, game: { ...game, resigned: data.resigned || 0 } }
  } catch { return null }
}

const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('')

export default function Chess({ player, initialMode = '2d' }) {
  const key = JSON.stringify(['chess', player.type, player.name])
  const [saved] = useState(() => load(key))
  const [view, setView] = useState(initialMode)
  const [mode, setMode] = useState(() => inviteCode() || (!launch('tiep') && hasSeat(player)) ? 'online' : saved?.mode || 'bot')
  const [level, setLevel] = useState(saved?.level || 'tho')
  const [choice, setChoice] = useState(saved?.side || WHITE)
  // match giữ thiết lập của ván đang chơi, tách khỏi lựa chọn trên màn hình cài đặt.
  const [match, setMatch] = useState(saved && { mode: saved.mode, level: saved.level, side: saved.side, seed: saved.seed, fair: saved.fair })
  const [game, setGame] = useState(saved?.game || null)
  const [playing, setPlaying] = useState(() => !!(launch('tiep') && saved && !result(saved.game)))
  const [flipped, setFlipped] = useState(playing && match?.mode === 'bot' && match.side === BLACK)
  const [hint, setHint] = useState(null)
  const [hinting, setHinting] = useState(false)
  const [resigning, setResigning] = useState(false)
  const [review, setReview] = useState(false)
  const [reward, setReward] = useState(null)
  const lookKey = JSON.stringify(['chessLook', player.type, player.name])
  const [profile, setProfile] = useState(null)
  const [look, setLook] = useState(() => { try { return JSON.parse(read(lookKey)) || {} } catch { return {} } })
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

  function receive(next) {
    setProfile(next)
    const worn = { board: next.board, pieces: next.pieces }
    setLook(worn)
    save(lookKey, JSON.stringify(worn))
  }
  const refresh = () => chessRequest('profile').then(receive, () => {})
  useEffect(() => { refresh() }, [])
  function report() {
    const { seed } = match
    setReward(null)
    chessRequest('bot', { seed, rival: match.level, side: match.side, fair: match.fair, resigned: !!game.resigned,
      moves: game.moves.map(m => [m.from, m.to, m.promo]) })
      .then(next => { receive(next); setReward({ seed, ...next }) }, err => setReward({ seed, failed: !err.status }))
  }
  // Máy chủ bỏ qua ván đã nhận nên gửi lại không được thêm sao.
  useEffect(() => { if (over && bot && match.seed && game.moves.length >= 4) report() }, [over])
  useEffect(() => {
    // Mở link mời khi đang ở sẵn trang này thì chuyển sang phòng online.
    const open = () => { if (inviteCode()) { setPlaying(false); setMode('online') } }
    window.addEventListener('popstate', open)
    return () => window.removeEventListener('popstate', open)
  }, [])

  function clear() {
    cancelHint.current?.()
    cancelHint.current = null
    setHint(null)
    setHinting(false)
    setResigning(false)
  }
  function chime(end) {
    if (!bot) finishGame('chess', !end.winner ? 0 : end.winner === WHITE ? 1 : -1)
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
  function start(next = level) {
    setReview(false)
    setLevel(next)
    const side = choice || (Math.random() < 0.5 ? WHITE : BLACK)
    sound.prepare()
    clear()
    setReward(null)
    setMatch({ mode, level: next, side, seed: newSeed(), fair: true })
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
    setMatch({ ...match, fair: false })
    setGame(undo(game, game.resigned ? 0 : count))
  }
  function askHint() {
    clear()
    setHinting(true)
    if (match.fair) setMatch({ ...match, fair: false })
    cancelHint.current = think(game, 'hard', move => { setHint(move); setHinting(false) })
  }
  function resign() {
    if (!resigning) { setResigning(true); return }
    clear()
    const loser = bot ? match.side : pos.turn
    setGame({ ...game, resigned: loser })
    chime({ winner: -loser })
  }

  const ladder = Object.entries(BOTS), beaten = profile?.beaten || []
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
    if (mode === 'online') return <Room player={player} sound={sound} view={view} setView={setView}
      look={look} looks={<Looks profile={profile} onChange={receive}/>} onFinish={refresh}>{opponents}</Room>
    return <main className="chess-page">
      <section className="chess-setup">
        <h1>Cờ vua</h1>
        {game?.moves.length > 0 && !over && <div className="chess-resume">
          <p>Bạn có ván đang dở: {bot ? `đấu với ${rival(match.level).name}` : 'hai người cùng máy'}, đã đi {game.moves.length} nước.</p>
          <button type="button" onClick={resume}>Chơi tiếp</button>
        </div>}
        {opponents}
        {mode === 'bot' && <>
          <h2>Chọn đối thủ máy</h2>
          <div className="chess-bots" role="group" aria-label="Nhân vật">{ladder.map(([id, { name, icon, about }], i) => {
            const locked = i > 0 && !beaten.includes(ladder[i - 1][0])
            return <button type="button" key={id} aria-pressed={level === id} disabled={locked} onClick={() => setLevel(id)}>
              <i>{locked ? '🔒' : icon}</i><span><b>{name}{beaten.includes(id) && ' ✓'}</b>
                <small>{locked ? `Thắng ${ladder[i - 1][1].name} để mở` : about}</small></span></button>
          })}</div>
          <p>Thắng mà không đi lại và không dùng gợi ý thì mở được nhân vật kế tiếp.</p>
          <h2>Hoặc luyện tập tự do</h2>
          <div className="chess-options" role="group" aria-label="Độ khó">
            {Object.entries(LEVELS).map(([id, { name }]) => option(id, level, setLevel, name))}
          </div>
          <h2>Bạn cầm quân</h2>
          <div className="chess-options" role="group" aria-label="Màu quân">
            {option(WHITE, choice, setChoice, 'Trắng')}{option(BLACK, choice, setChoice, 'Đen')}{option(0, choice, setChoice, 'Ngẫu nhiên')}
          </div>
        </>}
        <button type="button" className="chess-start" onClick={() => start()}>Bắt đầu ván mới</button>
        <div className="chess-actions"><Looks profile={profile} onChange={receive}/></div>
      </section>
    </main>
  }

  const foe = rival(match.level)
  const nameOf = side => bot ? (side === match.side ? player.nick : BOTS[match.level] ? `${foe.icon} ${foe.name}` : `Máy (${foe.name})`) : sideName(side)
  const status = over
    ? (over.winner ? `${nameOf(over.winner)} thắng` : 'Hòa cờ')
    : botTurn ? `${foe.says ? foe.name : 'Máy'} đang nghĩ…` : bot ? 'Đến lượt bạn' : `Đến lượt ${sideName(pos.turn)}`
  const canUndo = game.resigned || game.moves.length > (bot && match.side === BLACK ? 1 : 0)

  if (review && over) return <Review game={game} over={over} nameOf={nameOf} flipped={flipped} view={view} setView={setView} look={look}
    onClose={() => setReview(false)}/>

  const says = bot && foe.says && (over ? over.winner && foe.says[over.winner === match.side ? 2 : 1] : game.moves.length < 3 && foe.says[0])
  const prize = over && reward?.seed === match.seed && reward
  return <Table look={look} bubbleOf={side => says && side !== match.side && <span className="chess-says">{says}</span>}
    game={game} over={over} view={view} setView={setView} flipped={flipped} active={myTurn} hint={hint}
    nameOf={nameOf} status={status} onMove={move => commit(game, move)}
    detail={over ? REASONS[over.reason] : hint && 'Gợi ý được tô vàng trên bàn cờ.'}
    lead={over && <>
      {prize && prize.failed && <div className="chess-resume"><p>Chưa gửi được kết quả lên máy chủ.</p><button type="button" onClick={report}>Gửi lại</button></div>}
      {prize && (prize.gained > 0 || prize.unlocked) && <p className="chess-prize" role="status">
        {prize.gained > 0 && <b>+{prize.gained} ⭐ </b>}
        {prize.unlocked === 'all' ? 'Bạn đã thắng mọi nhân vật!' : prize.unlocked && `Đã mở ${BOTS[prize.unlocked].icon} ${BOTS[prize.unlocked].name}.`}</p>}
      {prize?.unlocked && prize.unlocked !== 'all' && <button type="button" className="chess-start" onClick={() => start(prize.unlocked)}>Đấu với {BOTS[prize.unlocked].name}</button>}
      <button type="button" className={prize?.unlocked && prize.unlocked !== 'all' ? 'chess-wide' : 'chess-start'} onClick={() => start()}>Chơi ván nữa</button>
      <button type="button" className="chess-better" onClick={() => setReview(true)}>Xem lại ván và nước sai</button>
    </>}>
    <button type="button" disabled={!canUndo} onClick={takeBack}>Đi lại</button>
    <button type="button" disabled={!myTurn || hinting} onClick={askHint}>{hinting ? 'Đang tìm…' : 'Gợi ý'}</button>
    <button type="button" onClick={() => setFlipped(!flipped)}>Xoay bàn</button>
    <button type="button" disabled={!!over || !game.moves.length} className={resigning ? 'danger' : ''} onClick={resign}>
      {resigning ? 'Chắc chắn?' : 'Đầu hàng'}</button>
    <button type="button" onClick={() => { clear(); setPlaying(false) }}>Cài đặt</button>
    <SoundButton sound={sound}/>
  </Table>
}
