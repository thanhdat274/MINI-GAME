import {botTurn} from '../botTurn.mjs'
import { askUser } from '../../ask'
import { launch, saveView, viewOf } from '../../returnPlay'
import { finishGame } from '../../results'
import React, { useState, useEffect, useMemo, useRef } from 'react'
import { read, save } from '../../storage'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { createGame, current, play, undo, result, positionKey, shuffleBack, validBack, WHITE, BLACK } from './rules.mjs'
import { BOTS, LEVELS, chooseMove, rival } from './ai.mjs'
import { chessRequest } from './api'
import Looks from './Looks.jsx'
import Review from './Review.jsx'
import Table, { REASONS, sideName, sounds } from './Table'
import Puzzle, { PuzzleChoices, nextPuzzle } from './PuzzleGame'
import Room, { hasSeat, inviteCode } from './Room'
import './chess.css'


// Máy nghĩ trong worker riêng để bàn cờ không bị khựng. Trả về hàm hủy.
function think(game, level, done) {
  const pos = current(game)
  const options = { level, history: game.positions.slice(0, -1).map(positionKey) }
  return botTurn(() => new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }),
    {pos,options}, () => chooseMove(pos, { ...options, level: rival(level).time ? 'medium' : level }), done)
}

function load(key) {
  try {
    const data = JSON.parse(read(key))
    if (!data?.moves.length || !rival(data.level)) return null
    const back = validBack(data.back) ? data.back : undefined
    let game = createGame(undefined, back)
    for (const [from, to, promo] of data.moves) {
      const next = play(game, { from, to, promo })
      if (next === game) return null
      game = next
    }
    return { mode: data.mode === 'local' ? 'local' : 'bot', level: data.level, back,
      side: data.side === BLACK ? BLACK : WHITE, seed: data.seed, fair: data.fair === true, game: { ...game, resigned: data.resigned || 0 } }
  } catch { return null }
}

const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('')

export default function Chess({ player }) {
  const key = JSON.stringify(['chess', player.type, player.name])
  const [saved] = useState(() => load(key))
  const [view, showView] = useState(() => viewOf(player, 'co-vua'))
  const setView = next => { showView(next); saveView(player, 'co-vua', next) }
  const [online, setOnline] = useState(() => !!inviteCode() || (!launch('tiep') && hasSeat(player)))
  const [mode, setMode] = useState(() => online ? 'online' : saved && !launch('tiep') && !result(saved.game) ? 'resume' : saved?.mode || 'bot')
  const [level, setLevel] = useState(saved?.level || 'tho')
  const [fischer, setFischer] = useState(!!saved?.back)
  const [choice, setChoice] = useState(saved?.side || WHITE)
  // match giữ thiết lập của ván đang chơi, tách khỏi lựa chọn trên màn hình cài đặt.
  const [match, setMatch] = useState(saved && { mode: saved.mode, level: saved.level, side: saved.side, seed: saved.seed, fair: saved.fair, back: saved.back })
  const [game, setGame] = useState(saved?.game || null)
  const [playing, setPlaying] = useState(() => !!(launch('tiep') && saved && !result(saved.game)))
  const [flipped, setFlipped] = useState(playing && match?.mode === 'bot' && match.side === BLACK)
  const [hint, setHint] = useState(null)
  const [hinting, setHinting] = useState(false)
  const [resigning, setResigning] = useState(false)
  const [review, setReview] = useState(false)
  const [length, setLength] = useState(2)
  const [puzzle, setPuzzle] = useState(() => nextPuzzle(player, 2))
  const [solving, setSolving] = useState(0) // Mỗi lần mở một thế là một mã mới.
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
    const open = () => { if (inviteCode()) { setPlaying(false); setMode('online'); setOnline(true) } }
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
    // Cờ 960 là ván chơi thêm, không gửi máy chủ tính sao.
    const back = fischer ? shuffleBack() : undefined
    setMatch({ mode, level: next, side, back, seed: back ? '' : newSeed(), fair: true })
    setGame(createGame(undefined, back))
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
    setFischer(!!match.back)
    setPlaying(true)
  }
  const ended = useRef(false) // Máy có thể chiếu hết trong lúc hộp hỏi đang mở.
  ended.current = Boolean(over)
  async function change() {
    if (!over && game.moves.length && !await askUser('Dừng ván này để đổi chế độ? Ván được lưu, bạn chơi tiếp lúc nào cũng được.')) return
    clear()
    setMode(!ended.current && game.moves.length ? 'resume' : match.mode)
    setPlaying(false)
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

  const canUndo = game && (game.resigned || game.moves.length > (bot && match.side === BLACK ? 1 : 0))

  useEffect(() => {
    if (!playing || review) return
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input,textarea,select,dialog')) return
      const k = e.key.toLowerCase()
      if (k === 'z' && canUndo) { e.preventDefault(); takeBack() }
      else if (k === 'h' && myTurn && !hinting) { e.preventDefault(); askHint() }
      else if (k === 'f') { e.preventDefault(); setFlipped(v => !v) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, review, canUndo, myTurn, hinting, game, match])

  const ladder = Object.entries(BOTS), beaten = profile?.beaten || []
  if (!playing) {
    const looks = <Looks profile={profile} onChange={receive}/>
    if (online) return <Room player={player} fischer={fischer} sound={sound} view={view} setView={setView} look={look} looks={looks} onFinish={refresh}>
      <button type="button" className="mode-switch" onClick={() => setOnline(false)}>⚙ Đổi chế độ</button></Room>
    const unfinished = game?.moves.length > 0 && !over
    if (solving) return <Puzzle key={solving} length={length} index={puzzle} player={player} sound={sound} look={look} view={view} setView={setView}
      next={() => { setPuzzle(nextPuzzle(player, length, puzzle)); setSolving(solving + 1) }}
      leave={dirty => <><button type="button" className="mode-switch" onClick={async () => {
        if (dirty && !await askUser('Bỏ thế đang giải để ra ngoài chọn lại?')) return
        setPuzzle(nextPuzzle(player, length))
        setSolving(0)
      }}>⚙ Đổi chế độ</button><SoundButton sound={sound}/></>}/>
    return <StartScreen path="co-vua" label={{ resume: '▶ Chơi tiếp', online: '🌐 Vào sảnh online' }[mode]}
      start={mode === 'resume' ? resume : mode === 'puzzle' ? () => { sound.prepare(); setSolving(1) } : mode === 'online' ? () => { sound.prepare(); setOnline(true) } : () => start()}>
      <Choices title="Chế độ chơi" value={mode} onChange={setMode} columns={2} options={[
        ...(unfinished ? [['resume', 'Chơi tiếp', `${bot ? `Đấu với ${rival(match.level).name}` : 'Cùng máy'}${match.back ? ', Cờ 960' : ''}, ${game.moves.length} nước`]] : []),
        ['bot', 'Đấu máy', 'Leo bậc nhân vật'], ['local', 'Cùng máy', '2 người'], ['puzzle', 'Cờ thế', 'Chiếu hết trong 2, 3 nước'], ['online', 'Online', 'Tính Elo']]}/>
      {!['resume', 'puzzle'].includes(mode) && <Choices title="Kiểu cờ" value={fischer} onChange={setFischer} options={[
        [false, 'Cờ vua', 'Xếp quân quen thuộc'], [true, 'Cờ 960', 'Hàng quân sau xếp ngẫu nhiên']]}/>}
      <Choices title="Bàn cờ" value={view} onChange={setView} options={[['2d', 'Bàn 2D'], ['3d', 'Bàn 3D']]}/>
      {mode === 'puzzle' && <PuzzleChoices player={player} length={length} index={puzzle} onIndex={setPuzzle}
        onLength={next => { setLength(next); setPuzzle(nextPuzzle(player, next)) }}/>}
      {mode === 'bot' && <>
        <div className="entry-choices">
          <h2>Đối thủ máy</h2>
          <div className="chess-bots" role="group" aria-label="Nhân vật" style={{ '--columns': 2 }}>{ladder.map(([id, { name, icon, about }], i) => {
            const locked = i > 0 && !beaten.includes(ladder[i - 1][0])
            return <button type="button" key={id} aria-pressed={level === id} disabled={locked} onClick={() => setLevel(id)}>
              <i>{locked ? '🔒' : icon}</i><span><b>{name}{beaten.includes(id) && ' ✓'}</b>
                <small>{locked ? `Thắng ${ladder[i - 1][1].name} để mở` : about}</small></span></button>
          })}</div>
        </div>
        <p>{fischer ? 'Ván Cờ 960 không tính sao và không mở nhân vật mới.' : 'Thắng mà không đi lại và không dùng gợi ý thì mở được nhân vật kế tiếp.'}</p>
        <Choices title="Hoặc luyện tập tự do" value={level} onChange={setLevel} options={Object.entries(LEVELS).map(([id, { name }]) => [id, name])}/>
        <Choices title="Bạn cầm quân" value={choice} onChange={setChoice} options={[[WHITE, 'Trắng'], [BLACK, 'Đen'], [0, 'Ngẫu nhiên']]}/>
      </>}
      <div className="chess-entry-looks">{looks}</div>
    </StartScreen>
  }

  const foe = rival(match.level)
  const nameOf = side => bot ? (side === match.side ? player.nick : BOTS[match.level] ? `${foe.icon} ${foe.name}` : `Máy (${foe.name})`) : sideName(side)
  const status = over
    ? (over.winner ? `${nameOf(over.winner)} thắng` : 'Hòa cờ')
    : botTurn ? `${foe.says ? foe.name : 'Máy'} đang nghĩ…` : bot ? 'Đến lượt bạn' : `Đến lượt ${sideName(pos.turn)}`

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
    <button type="button" className="mode-switch" onClick={change}>⚙ Đổi chế độ</button>
    <SoundButton sound={sound}/>
  </Table>
}
