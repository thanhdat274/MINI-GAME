import React, { useEffect, useMemo, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { botTurn } from '../botTurn.mjs'
import { askUser } from '../../ask'
import { launch, localGame, localKey } from '../../returnPlay'
import { cellName, cleanSize, computerMove, cornersOf, emptyGame, hint, other, place, replay, sizeOf, turningPoint } from './rules.mjs'
import Room, { hasSeat, inviteCode } from './Room'
import { Board, PIECES, Players, Result } from './Table'
import Ranking from './Ranking'
import { read, save } from '../../storage'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import BotSay from '../../site/BotSay'
import { CAST, byLevel } from '../../bots.mjs'
import B from '../caro/audio/cross.mp3'
import W from '../caro/audio/ring.mp3'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import draw from '../caro/audio/draw.mp3'
import './reversi.css'

const files = { B, W, victory, loss, draw }
const modes = [[0, 'Đấu máy'], [1, 'Cùng máy'], [2, 'Phòng online']]
const levels = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' }
const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('')
const newWorker = () => new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' })
const boards = [[6, '6 × 6', 'Ván nhanh'], [8, '8 × 8', 'Bàn chuẩn'], [10, '10 × 10', 'Ván dài']]
const HINTS = 3

// Máy vui khi chiếm góc hoặc lật nhiều quân, buồn khi bạn làm được như vậy.
function moodOf(game, me, turns) {
  if (game.done) return !game.winner ? 'draw' : game.winner === me ? 'lose' : 'win'
  if (turns < 3) return 'start'
  if (cornersOf(sizeOf(game.cells)).includes(game.last) || game.flips.length > 6) return game.cells[game.last] === me ? 'bad' : 'good'
  return 'play'
}

function Local({ restored, size, cpu, player, sound, level, side, marks, onToggleMarks, opponent, playing }) {
  const [history, setHistory] = useState(() => replay(restored?.moves || [], size) || [emptyGame(size)])
  const [hints, setHints] = useState(() => restored?.hints ?? HINTS)
  const [seed, setSeed] = useState(() => restored?.seed || newSeed())
  const [tip, setTip] = useState(-1)
  const [at, setAt] = useState(null) // Đang xem lại tới nước thứ mấy.
  const [practice, setPractice] = useState(null)
  const [verdict, setVerdict] = useState(undefined) // undefined: đang tìm nước thua.
  const [saved, setSaved] = useState('')
  const [retry, setRetry] = useState(0)

  const game = history.at(-1), turns = history.length - 1
  const mode = cpu ? level : 'local'
  const bot = cpu ? byLevel[level] : null
  const guest = opponent.trim() || 'Người chơi 2'
  const rival = bot ? CAST[bot].name : guest
  const names = side === 'B' ? [player.nick, rival] : [rival, player.nick]
  const name = piece => names[piece === 'B' ? 0 : 1]
  const thinking = cpu && !game.done && game.turn !== side
  playing.current = turns > 0 && !game.done

  function restart() {
    setHistory([emptyGame(size)])
    setHints(HINTS)
    setSeed(newSeed())
    setTip(-1)
    setAt(null)
    setPractice(null)
    setVerdict(undefined)
    setSaved('')
  }
  async function again() {
    if (!playing.current || await askUser('Bỏ ván đang chơi để chơi ván mới?')) restart()
  }

  useEffect(() => {
    save(localKey('reversi', player), playing.current ? JSON.stringify({
      seed, size, cpu, level, side, marks, hints, opponent, moves: history.slice(1).map(g => g.last)
    }) : '')
  }, [history, seed, size, cpu, level, side, marks, hints, opponent, player])

  useEffect(() => {
    if (!thinking) return
    return botTurn(newWorker, { game, level, seed }, () => computerMove(game, level, seed), index => {
      const next = place(game, index)
      if (next) setHistory(h => h.at(-1) === game ? [...h, next] : h)
    }, turns ? 950 : 500)
  }, [game, thinking, level, seed])

  useEffect(() => {
    if (!game.done) return
    let active = true
    setSaved('pending')
    fetch('/api/reversi/finish', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ ...player, mode, size, seed, side, opponent: guest, moves: history.slice(1).map(g => g.last) })
    }).then(async res => {
      const data = await res.json()
      if (!res.ok || !data.saved) throw new Error(data.error)
      if (active) setSaved('ok')
    }).catch(() => { if (active) setSaved('failed') })
    return () => { active = false }
  }, [game, retry, player.name, player.type])

  // Tìm nước thua chạy nền vì phải tính lại cả ván.
  const reviewing = at !== null
  useEffect(() => {
    if (!reviewing || verdict !== undefined) return
    return botTurn(newWorker, { history }, () => turningPoint(history), found => {
      setVerdict(found)
      if (found) setAt(found.at)
    }, 0)
  }, [reviewing, verdict, history])

  // Đấu máy thì lùi về đúng lượt gần nhất của mình, kể cả khi có bên bị mất lượt.
  const backTo = useMemo(() => cpu ? history.findLastIndex((g, i) => i < turns && g.turn === side) : turns - 1, [history])
  useEffect(() => {
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input,textarea,select,dialog')) return
      const k = e.key.toLowerCase()
      if (reviewing && !practice) {
        if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); setAt(at - 1) }
        else if (e.key === 'ArrowRight' && at < turns) { e.preventDefault(); setAt(at + 1) }
        return
      }
      if (k === 'z' && !game.done && backTo >= 0) { e.preventDefault(); setTip(-1); setHistory(history.slice(0, backTo + 1)) }
      else if (k === 'h' && !game.done && hints && !thinking && tip < 0) { e.preventDefault(); setTip(hint(game)); setHints(hints - 1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [reviewing, practice, at, turns, game, backTo, history, hints, thinking, tip])
  const review = () => setAt(turns)
  const shown = practice?.at(-1) ?? (reviewing ? history[at] : game)
  // Đứng ở ngay trước hoặc sau nước thua thì chỉ luôn nước nên đi.
  const better = verdict && (at === verdict.at || at === verdict.at - 1) ? verdict.better : -1
  const passed = game.passed && !game.done ? name(game.passed) + ' hết nước đi. ' : ''
  const status = game.done ? (game.winner ? (cpu && game.winner === side ? 'Bạn' : name(game.winner)) + ' thắng!' : 'Hòa cờ!') :
    passed + (thinking ? name(game.turn) + ' đang nghĩ…' : (cpu ? 'Đến lượt bạn' : 'Lượt của ' + name(game.turn)) + ' · Quân ' + PIECES[game.turn].toLowerCase())
  const notice = saved === 'ok' ? 'Đã lưu kết quả' : saved === 'failed' ?
    <button onClick={() => setRetry(retry + 1)}>Chưa lưu được · Thử lại</button> : 'Đang lưu kết quả…'

  return <>
    <div className="rv-top">
      <Players game={shown} names={names} mark={cpu ? side : null}/>
      <p className="rv-turn" role="status">{practice ? shown.done ? 'Hết lượt thử' : 'Thử nước đi · Quân ' + PIECES[shown.turn].toLowerCase() :
        reviewing ? 'Xem lại · Nước ' + at + '/' + turns : status}</p>
    </div>
    <Board game={shown} sound={sound} mark={cpu ? side : null} marks={marks} tip={practice ? -1 : reviewing ? better : tip}
      disabled={thinking || (reviewing && !practice)} onMove={i => {
        const next = place(shown, i)
        if (!next) return
        if (practice) return setPractice([...practice, next])
        setTip(-1)
        setHistory([...history, next])
      }}/>
    <div className="rv-side">
      {!game.done && <div className="rv-row">
        <button disabled={backTo < 0} onClick={() => { setTip(-1); setHistory(history.slice(0, backTo + 1)) }}>↶ Đi lại</button>
        <button disabled={!hints || thinking || tip >= 0} onClick={() => { setTip(hint(game)); setHints(hints - 1) }}>💡 Gợi ý ({hints})</button>
        <button onClick={again}>↻ Ván mới</button>
      </div>}
      {!game.done && <button type="button" className="rv-marks" onClick={onToggleMarks}>🎯 Chấm ô đi được: {marks ? 'Bật' : 'Tắt'}</button>}
      {game.done && !practice && <div className="rv-row">
        <button className="primary" onClick={restart}>↻ Chơi lại</button>
        {reviewing ? <button onClick={() => setAt(null)}>Đóng xem lại</button> : <button onClick={review}>🔎 Xem lại ván</button>}
      </div>}
      {practice && <div className="rv-review">
        <p>Thử cả hai bên từ nước {at}. Kết quả gốc được giữ nguyên.</p>
        <div className="rv-row">
          <button disabled={practice.length === 1} onClick={() => setPractice(practice.slice(0, -1))}>Lùi một nước</button>
          <button onClick={() => setPractice(null)}>Về ván gốc</button>
        </div>
      </div>}
      {reviewing && !practice && <div className="rv-review">
        <input type="range" min="0" max={turns} value={at} aria-label="Chọn nước đi để xem" onChange={e => setAt(+e.target.value)}/>
        <div className="rv-row">
          <button aria-label="Nước trước" disabled={!at} onClick={() => setAt(at - 1)}>◀</button>
          <button aria-label="Nước sau" disabled={at === turns} onClick={() => setAt(at + 1)}>▶</button>
          <button disabled={at === turns} onClick={() => setPractice([history[at]])}>Thử từ đây</button>
        </div>
        <p role="status">{verdict === undefined ? 'Đang tìm nước thua…' : !game.winner ? 'Ván hòa, không có nước thua.' :
          !verdict ? 'Không thấy nước nào sai lớn. Bên thắng hơn dần từng chút.' :
          <>Nước {verdict.at} của {name(history[verdict.at - 1].turn)} (ô {cellName(history[verdict.at].last, size)}) thiệt nhất ván. Nên đi ô {cellName(verdict.better, size)}{better >= 0 && at === verdict.at - 1 ? ', ô đang viền sáng' : ''}.</>}</p>
        {verdict && at !== verdict.at - 1 && <button onClick={() => setAt(verdict.at - 1)}>Xem nước nên đi</button>}
      </div>}
      {bot && !reviewing && <BotSay bot={bot} mood={moodOf(game, side, turns)} beat={game.done ? 0 : Math.floor(turns / 6)}/>}
      {game.done && <p role="status">{notice}</p>}
      <Ranking mode={mode} size={size}/>
    </div>
    {game.done && !reviewing && <Result sound={sound} game={game} names={names} bad={cpu && game.winner === other(side)}
      mode={(cpu ? 'Đấu máy · ' + levels[level] : 'Hai người cùng máy') + ' · ' + size + ' × ' + size} title={cpu && game.winner === other(side) ? 'Bạn thua!' : status}>
      <p role="status">{notice}</p>
      <button className="primary" onClick={restart}>↻ Chơi lại</button>
      <button onClick={review}>🔎 Xem lại ván</button>
    </Result>}
  </>
}

export default function Reversi({ player }) {
  const [restored, setRestored] = useState(() => launch('tiep') && localGame('reversi', player))
  const [mode, setMode] = useState(() => restored ? (restored.cpu ? 0 : 1) : inviteCode() || hasSeat(player) ? 2 : 0)
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [started, setStarted] = useState(!!restored || mode === 2 || launch('nhanh'))
  const [level, setLevel] = useState(() => [restored?.level, read('reversi:level')].find(id => Object.hasOwn(levels, id ?? '')) || 'medium')
  const [size, setSize] = useState(() => cleanSize(restored ? restored.size : read('reversi:size')))
  const [side, setSide] = useState(() => (restored?.side || read('reversi:side')) === 'W' ? 'W' : 'B')
  const [marks, setMarks] = useState(() => restored ? restored.marks !== false : read('reversi:marks') !== 'false')
  const opponentKey = 'reversi:opponent:' + player.type + ':' + player.name
  const [opponent, setOpponent] = useState(() => restored?.opponent || read(opponentKey) || '')
  const playing = useRef(false) // Ván trên máy đang dở thì hỏi trước khi bỏ.
  const sound = useGameSounds('reversi:sound', files)

  function exit() {
    playing.current = false
    if (mode !== 2) save(localKey('reversi', player), '')
    setRestored(null)
    setStarted(false)
    window.scrollTo(0, 0)
  }
  async function leave() {
    const question = mode === 2
      ? hasSeat(player) && 'Bạn vẫn giữ chỗ trong phòng và đối thủ sẽ phải chờ. Ra ngoài chọn chế độ khác?'
      : playing.current && 'Bỏ ván đang chơi để chọn chế độ khác?'
    if (!question || await askUser(question)) exit()
  }

  if (!started) return <StartScreen path="co-lat" start={() => setStarted(true)} label={mode === 2 ? '🌐 Vào sảnh online' : undefined}>
    <Choices title="Chế độ chơi" options={modes} value={mode} onChange={setMode}/>
    {mode === 0 && <Choices title="Độ khó" options={Object.entries(levels)} value={level} onChange={id => { setLevel(id); save('reversi:level', id) }}/>}
    {mode !== 2 && <Choices title="Cỡ bàn" options={boards} value={size} onChange={n => { setSize(n); save('reversi:size', n) }}/>}
    {mode !== 2 && <Choices title="Bạn cầm quân" options={[['B', '⚫ Đen', 'Đi trước'], ['W', '⚪ Trắng', 'Đi sau']]}
      value={side} onChange={id => { setSide(id); save('reversi:side', id) }}/>}
    {mode === 1 && <div className="entry-choices">
      <h2>Tên người chơi cùng</h2>
      <input type="text" className="entry-name" aria-label="Tên người chơi cùng" maxLength={20} value={opponent} placeholder="Người chơi 2"
        onChange={e => { setOpponent(e.target.value); save(opponentKey, e.target.value) }}/>
    </div>}
    <Choices title="Đánh dấu ô đi được" options={[[true, 'Hiện', 'Dễ chơi hơn'], [false, 'Ẩn', 'Tự tìm nước đi']]}
      value={marks} onChange={value => { setMarks(value); save('reversi:marks', value) }}/>
    <Ranking mode={[level, 'local', 'room'][mode]} size={mode === 2 ? 8 : size}/>
  </StartScreen>

  return <main className={'rv' + (mode !== 2 && size === 10 ? ' rv-big' : '')} onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="rv-head">
      <h1>Cờ lật</h1><SoundButton sound={sound}/>
      <ModeButton onClick={leave}>⚙ Đổi chế độ · {modes[mode][1]}{mode === 0 && ' · ' + levels[level]}{mode !== 2 && ' · ' + size + ' × ' + size}</ModeButton>
    </div>
    {mode === 2 ? <Room sound={sound} player={player} exit={exit} marks={marks}/> :
      <Local restored={restored} size={size} sound={sound} cpu={mode === 0} player={player} level={level} side={side} marks={marks}
        onToggleMarks={() => { const next = !marks; setMarks(next); save('reversi:marks', next) }} opponent={opponent} playing={playing}/>}
  </main>
}
