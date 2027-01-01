import {botTurn} from '../botTurn.mjs'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { launch } from '../../returnPlay'
import { finishGame, gameId } from '../../results'
import { read, save } from '../../storage'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import BotSay from '../../site/BotSay'
import { CAST } from '../../bots.mjs'
import { RED, BLACK, HANDICAPS, P, createGame, current, play, replay, result, shuffleDeal, undo, validDeal } from './rules.mjs'
import { LEVELS, acceptsDraw, chooseMove } from './ai.mjs'
import { chooseDark } from './dark.mjs'
import Table, { FACES, REASONS, moveSounds, sideName, sounds } from './Table'
import Puzzle, { LENGTHS, PuzzleChoices, nextPuzzle } from './PuzzleGame'
import Review from './Review.jsx'
import Room, { hasSeat, inviteCode } from './Room'
import './xiangqi.css'

const MODES = [['bot', 'Đấu máy'], ['local', 'Cùng máy'], ['puzzle', 'Cờ thế'], ['online', 'Phòng online']]
const RULES = [[false, 'Cờ tướng', 'Bày quân ngửa như thường lệ'], [true, 'Cờ úp', 'Quân úp và trộn chỗ, đi mới lật']]
const modeName = Object.fromEntries(MODES)

// Máy nghĩ trong worker riêng để bàn cờ không bị khựng. Trả về hàm hủy.
function think(game, level, done) {
  return botTurn(() => new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }),
    {game,options:{level}}, () => game.deal ? chooseDark(game, { level, time: 300 }) : chooseMove(game, { level: LEVELS[level].time ? 'medium' : level }), done)
}

function load(key) {
  try {
    const { mode, level, side, handicap, giver, id, moves, deal = null } = JSON.parse(read(key))
    if (!['bot', 'local'].includes(mode) || !Object.hasOwn(LEVELS, level) || !Object.hasOwn(HANDICAPS, handicap) || deal && !validDeal(deal) || !moves.length) return null
    const game = replay(moves, { handicap, giver, deal })
    return game && !result(game) ? { match: { mode, level, side, handicap, giver, id, deal }, game } : null
  } catch { return null }
}

function Local({ match, first, storeKey, player, sound, face, faceButton, playing, restart }) {
  const [game, setGame] = useState(first)
  const [flipped, setFlipped] = useState(match.mode === 'bot' && match.side === BLACK)
  const [hint, setHint] = useState(null)
  const [hinting, setHinting] = useState(false)
  const [resigning, setResigning] = useState(false)
  const [note, setNote] = useState('')
  const [review, setReview] = useState(false)
  const cancelHint = useRef(null)
  const pos = current(game), over = useMemo(() => result(game), [game])
  const bot = match.mode === 'bot', foe = CAST[LEVELS[match.level].bot]
  const botTurn = bot && !over && pos.turn !== match.side, myTurn = !over && !botTurn
  playing.current = game.moves.length > 0 && !over

  useEffect(() => {
    save(storeKey, game.moves.length && !over ? JSON.stringify({ ...match, moves: game.moves.map(m => [m.from, m.to]) }) : '')
  }, [game])
  useEffect(() => botTurn ? think(game, match.level, move => commit(game, move)) : undefined, [game, botTurn])
  useEffect(() => () => cancelHint.current?.(), [])

  function clear() {
    cancelHint.current?.()
    cancelHint.current = null
    setHint(null)
    setHinting(false)
    setResigning(false)
    setNote('')
  }
  function update(next) {
    clear()
    setGame(next)
    const end = result(next)
    if (!end) return
    // Cùng một mã ván nên đi lại rồi thắng thua lần nữa cũng chỉ ghi một kết quả.
    finishGame('xiangqi', end.winner * (bot ? match.side : RED), match.id)
    sound.play(!end.winner ? 'draw' : bot && end.winner !== match.side ? 'loss' : 'win', 0.15)
  }
  function commit(from, move) {
    const next = play(from, move)
    if (next === from) return
    moveSounds(sound, next, result(next))
    update(next)
  }
  function takeBack() {
    clear()
    // Đấu máy: lùi về đúng lượt gần nhất của người chơi.
    setGame(undo(game, game.resigned || game.agreed ? 0 : bot && pos.turn === match.side ? 2 : 1))
  }
  function askHint() {
    clear()
    setHinting(true)
    cancelHint.current = think(game, 'hard', move => { setHint(move); setHinting(false) })
  }
  async function askDraw() {
    if (!bot) { if (await askUser('Cả hai bên cùng đồng ý hòa?')) update({ ...game, agreed: true }); return }
    if (acceptsDraw(game, -match.side)) return update({ ...game, agreed: true })
    clear()
    setNote(game.moves.length < 40 ? `${foe.name} chưa muốn hòa sớm vậy. Hãy đi thêm vài nước.` : `${foe.name} đang có lợi nên không nhận hòa.`)
  }
  function resign() {
    if (!resigning) { setResigning(true); return }
    update({ ...game, resigned: bot ? match.side : pos.turn })
  }

  const nameOf = side => !bot ? 'Bên ' + sideName(side) : side === match.side ? player.nick : `${foe.icon} ${foe.name}`
  const status = over ? (over.winner ? (bot && over.winner === match.side ? 'Bạn thắng!' : `${nameOf(over.winner)} thắng`) : 'Hòa cờ')
    : botTurn ? `${foe.name} đang nghĩ…` : bot ? 'Đến lượt bạn' : `Đến lượt bên ${sideName(pos.turn)}`
  const big = [...game.moves].slice(-2).reverse().find(m => m.captured && Math.abs(m.captured) !== P)
  const mood = over ? (!over.winner ? 'draw' : over.winner === match.side ? 'lose' : 'win') : game.moves.length < 4 ? 'start'
    : big ? (big.captured * match.side > 0 ? 'good' : 'bad') : 'play'
  const canUndo = !!(game.resigned || game.agreed) || game.moves.length > (bot && game.positions[0].turn !== match.side ? 1 : 0)
  useEffect(() => {
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input,textarea,select,dialog')) return
      const k = e.key.toLowerCase()
      if (k === 'z' && canUndo && !match.deal) { e.preventDefault(); takeBack() }
      else if (k === 'h' && myTurn && !hinting) { e.preventDefault(); askHint() }
      else if (k === 'f') { e.preventDefault(); setFlipped(v => !v) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canUndo, myTurn, hinting, game, match])
  if (review && over) return <Review game={game} over={over} me={bot ? match.side : 0} nameOf={nameOf} flipped={flipped} face={face} faceButton={faceButton} onClose={() => setReview(false)}/>
  return <Table game={game} me={bot ? match.side : 0} over={over} face={face} flipped={flipped} active={myTurn} hint={hint} nameOf={nameOf} status={status}
    detail={over ? REASONS[over.reason] + '.' : note || (match.deal && !game.moves.length && 'Quân úp đi theo chỗ đang đứng, đi xong thì lật ra.') || (hint && 'Nước gợi ý được khoanh trên bàn cờ.') ||
      (match.handicap !== 'none' && !game.moves.length && `Bên ${sideName(match.giver)} chấp ${HANDICAPS[match.handicap]}.`)}
    onMove={move => commit(game, move)}
    lead={<>
      {bot && <BotSay bot={LEVELS[match.level].bot} mood={mood} beat={over ? 0 : Math.floor(game.moves.length / 8)}/>}
      {over && <button type="button" className="primary xq-wide" onClick={restart}>↻ Chơi lại</button>}
      {over && !match.deal && game.moves.length > 1 && <button type="button" className="xq-better" onClick={() => setReview(true)}>Xem lại ván và nước sai</button>}
    </>}>
    {!match.deal && <button type="button" disabled={!canUndo} onClick={takeBack}>↶ Đi lại</button>}
    <button type="button" disabled={!myTurn || hinting} onClick={askHint}>{hinting ? 'Đang tìm…' : '💡 Gợi ý'}</button>
    <button type="button" disabled={!myTurn || !game.moves.length} onClick={askDraw}>Xin hòa</button>
    <button type="button" disabled={!!over || !game.moves.length} className={resigning ? 'danger' : ''} onClick={resign}>{resigning ? 'Chắc chắn?' : 'Đầu hàng'}</button>
    <button type="button" onClick={() => setFlipped(!flipped)}>Xoay bàn</button>
    {faceButton}
    <SoundButton sound={sound}/>
    {!over && <button type="button" disabled={!game.moves.length} onClick={async () => { if (await askUser('Bỏ ván đang chơi để bắt đầu ván mới?')) restart() }}>↻ Ván mới</button>}
  </Table>
}

export default function Xiangqi({ player }) {
  const key = JSON.stringify(['xiangqi', player.type, player.name]), setupKey = JSON.stringify(['xiangqi-setup', player.type, player.name])
  const [saved, setSaved] = useState(() => load(key))
  const [setup, setSetup] = useState(() => {
    let old = {}
    try { old = JSON.parse(read(setupKey)) || {} } catch {}
    const pick = (value, list, other) => list.includes(value) ? value : other
    return { mode: pick(old.mode, MODES.map(([id]) => id), 'bot'), dark: old.dark === true, length: pick(old.length, LENGTHS, 2), level: pick(old.level, Object.keys(LEVELS), 'easy'),
      side: pick(old.side, [RED, BLACK, 0], RED), handicap: pick(old.handicap, Object.keys(HANDICAPS), 'none'), face: pick(old.face, ['han', 'viet'], 'han') }
  })
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [online, setOnline] = useState(() => !!inviteCode() || !launch('tiep') && hasSeat(player))
  const [puzzle, setPuzzle] = useState(() => nextPuzzle(player, setup.length))
  const [resuming, setResuming] = useState(true)
  const [ready, setReady] = useState(() => !online && (launch('tiep') && saved ? { ...saved, key: 0 } : launch('nhanh') ? fresh({ ...setup, mode: 'bot' }) : null))
  const playing = useRef(false)
  const sound = useGameSounds('xiangqi:sound', sounds)

  function change(patch) {
    const next = { ...setup, ...patch }
    setSetup(next)
    save(setupKey, JSON.stringify(next))
  }
  function fresh({ mode, level, side, handicap, dark }) {
    const mine = mode === 'local' ? RED : side || (Math.random() < 0.5 ? RED : BLACK)
    const giver = mode === 'local' ? RED : -mine // Đấu máy thì máy chấp, cùng máy thì bên Đỏ chấp.
    const id = gameId(), deal = dark ? shuffleDeal() : null, chosen = dark ? 'none' : handicap
    return { match: { mode, level, side: mine, handicap: chosen, giver, id, deal }, game: createGame({ handicap: chosen, giver, deal }), key: id }
  }
  useEffect(() => {
    // Mở link mời khi đang ở sẵn trang này thì chuyển sang phòng.
    const open = () => { if (inviteCode()) setOnline(true) }
    window.addEventListener('popstate', open)
    return () => window.removeEventListener('popstate', open)
  }, [])

  const canResume = saved && resuming
  function start() {
    sound.prepare()
    if (canResume) setReady({ ...saved, key: saved.match.id })
    else if (setup.mode === 'online') setOnline(true)
    else if (setup.mode === 'puzzle') openPuzzle(puzzle)
    else setReady(fresh(setup))
  }
  function openPuzzle(index) {
    setPuzzle(index)
    setReady({ match: { mode: 'puzzle' }, key: setup.length + '-' + index + '-' + Date.now() })
  }
  async function leave() {
    const question = online ? hasSeat(player) && 'Bạn vẫn giữ chỗ trong phòng và đối thủ sẽ phải chờ. Ra ngoài chọn chế độ khác?'
      : playing.current && ready.match.mode === 'puzzle' ? 'Bỏ thế đang giải để ra ngoài chọn lại?'
      : playing.current && 'Dừng ván đang chơi để chọn chế độ khác? Ván được lưu để chơi tiếp.'
    if (question && !await askUser(question)) return
    playing.current = false
    setOnline(false)
    setReady(null)
    setSaved(load(key))
    setPuzzle(nextPuzzle(player, setup.length))
    setResuming(true)
    window.scrollTo(0, 0)
  }

  const options = [
    !canResume && setup.mode === 'bot' && (setup.side ? 'Cầm ' + sideName(setup.side) : 'Màu ngẫu nhiên'),
    !canResume && ['bot', 'local'].includes(setup.mode) && !setup.dark && (setup.handicap === 'none' ? 'Không chấp' : 'Chấp ' + HANDICAPS[setup.handicap]),
    FACES.find(([id]) => id === setup.face)[1]
  ]
  if (!online && !ready) return <StartScreen path="co-tuong" start={start}
    label={canResume ? '▶ Chơi tiếp' : setup.mode === 'online' ? '🌐 Vào sảnh online' : undefined}>
    {saved && <Choices title="Ván đang dở" value={resuming} onChange={setResuming} options={[
      [true, 'Chơi tiếp', `${saved.match.deal ? 'Cờ úp · ' : ''}${saved.match.mode === 'bot' ? 'Đấu máy ' + LEVELS[saved.match.level].name : 'Cùng máy'} · ${saved.game.moves.length} nước`], [false, 'Ván mới', 'Chọn lại chế độ']]}/>}
    {!canResume && <>
      <Choices title="Chế độ chơi" options={MODES} value={setup.mode} onChange={mode => change({ mode })}/>
      {setup.mode !== 'puzzle' && <Choices title="Kiểu cờ" options={RULES} value={setup.dark} onChange={dark => change({ dark })}/>}
      {setup.mode === 'bot' && <Choices title="Độ khó" columns={2} value={setup.level} onChange={level => change({ level })}
          options={Object.entries(LEVELS).map(([id, { name, bot }]) => [id, name, CAST[bot].icon + ' ' + CAST[bot].name])}/>}
      {setup.mode === 'puzzle' && <PuzzleChoices player={player} length={setup.length} index={puzzle} onIndex={setPuzzle}
        onLength={length => { change({ length }); setPuzzle(nextPuzzle(player, length)) }}/>}
    </>}
    <details className="xq-more">
      <summary><span>Tùy chọn thêm<small>{options.filter(Boolean).join(' · ')}</small></span></summary>
      {!canResume && setup.mode === 'bot' && <Choices title="Bạn cầm quân" value={setup.side} onChange={side => change({ side })} options={[[RED, 'Đỏ', 'Đi trước'], [BLACK, 'Đen', 'Đi sau'], [0, 'Ngẫu nhiên']]}/>}
      {!canResume && ['bot', 'local'].includes(setup.mode) && !setup.dark && <Choices title={setup.mode === 'bot' ? 'Máy chấp bạn' : 'Bên Đỏ chấp bên Đen'} columns={4} options={Object.entries(HANDICAPS)}
        value={setup.handicap} onChange={handicap => change({ handicap })}/>}
      <Choices title="Mặt quân cờ" options={FACES} value={setup.face} onChange={face => change({ face })}/>
    </details>
  </StartScreen>

  const faceButton = <button type="button" title="Đổi mặt quân" onClick={() => change({ face: setup.face === 'han' ? 'viet' : 'han' })}>{setup.face === 'han' ? 'Chữ Hán' : 'Chữ Việt'}</button>
  const mode = online ? 'online' : ready.match.mode
  return <main className="xq-page">
    <div className="xq-heading">
      <h1>{!online && ready.match.deal ? 'Cờ úp' : 'Cờ tướng'}</h1>
      <ModeButton onClick={leave}>⚙ Đổi chế độ · {modeName[mode]}{mode === 'bot' && ' · ' + LEVELS[ready.match.level].name}{mode === 'puzzle' && ' · ' + setup.length + ' nước'}</ModeButton>
    </div>
    {online ? <Room player={player} dark={setup.dark} sound={sound} face={setup.face} faceButton={faceButton}/>
      : mode === 'puzzle' ? <Puzzle key={ready.key} length={setup.length} index={puzzle} player={player} sound={sound} face={setup.face} faceButton={faceButton}
        playing={playing} next={() => openPuzzle(nextPuzzle(player, setup.length, puzzle))}/>
      : <Local key={ready.key} match={ready.match} first={ready.game} storeKey={key} player={player} sound={sound} face={setup.face} faceButton={faceButton}
        playing={playing} restart={() => setReady(fresh({ ...ready.match, dark: !!ready.match.deal, side: ready.match.mode === 'bot' && setup.side === 0 ? 0 : ready.match.side }))}/>}
  </main>
}
