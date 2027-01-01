import {botTurn} from '../botTurn.mjs'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { finishGame } from '../../results'
import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import BotSay from '../../site/BotSay'
import { CAST, byLevel } from '../../bots.mjs'
import { ordered, standing } from './standing.mjs'
import flip from './stone.wav'
import match from './stones.wav'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import draw from '../caro/audio/draw.mp3'
import Room, { hasSeat, inviteCode } from './Room'
import { Hint, Speed, Table, Ways, speeds, tell, useFilm, wayOf } from './Table'
import { SEATS, computerMove, moves, newGame, play, points, winner } from './rules.mjs'
import './mandarin.css'
import useRewards from './useRewards'

import { Daily, Rewards } from './Challenges.jsx'

const files = { flip, match, victory, loss, draw }
const levels = { easy: 'Dễ', medium: 'Vừa', hard: 'Khó' }
const pick = (table, key, fallback) => Object.hasOwn(table, read(key) || '') ? read(key) : fallback

const modes = { cpu: 'Đấu máy', local: 'Cùng máy', room: 'Phòng online', learn: 'Học chơi', daily: 'Đố mỗi ngày' }

export default function Mandarin({ player }) {
  const [mode, setMode] = useState(() => inviteCode() || hasSeat() ? 'room' : read('oaq:mode') === 'local' ? 'local' : 'cpu')
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [started, setStarted] = useState(mode === 'room')
  const [level, setLevel] = useState(() => pick(levels, 'oaq:level', 'easy'))
  const [protect, setProtect] = useState(() => read('oaq:protect') !== 'off')
  const [seats, setSeats] = useState(() => SEATS.find(n => String(n) === read('oaq:seats')) || 2)
  const [speed, setSpeed] = useState(() => pick(speeds, 'oaq:speed', 'normal'))
  const sound = useGameSounds('oaq:sound', files)
  const playing = useRef(false) // Ván trên máy đang dở thì hỏi trước khi bỏ.
  const { state, earn, equip } = useRewards(player)
  const pace = next => { setSpeed(next); save('oaq:speed', next) }
  const choose = next => {
    setMode(next)
    if (next === 'cpu' || next === 'local') save('oaq:mode', next)
  }
  async function leave() {
    const question = mode === 'room'
      ? hasSeat() && 'Bạn vẫn giữ chỗ trong phòng và đối thủ sẽ phải chờ. Ra ngoài chọn chế độ khác?'
      : playing.current && 'Bỏ ván đang chơi để chọn chế độ khác?'
    if (question && !await askUser(question)) return
    playing.current = false
    setStarted(false)
    window.scrollTo(0, 0)
  }
  if (!started) return <StartScreen path="o-an-quan" start={() => setStarted(true)}
    label={{ room: '🌐 Vào sảnh online', learn: '▶ Bắt đầu học', daily: '▶ Giải câu đố' }[mode]}>
    <Choices title="Chế độ chơi" options={Object.entries(modes)} value={mode} onChange={choose} columns={3}/>
    {(mode === 'cpu' || mode === 'local') && <Choices title="Số người" value={seats} columns={3}
      onChange={n => { setSeats(n); save('oaq:seats', n) }}
      options={SEATS.map(n => [n, n + ' người', { 2: 'Bàn dài 2 quan', 3: 'Bàn tam giác 3 quan', 4: 'Bàn vuông 4 quan' }[n]])}/>}
    {mode === 'cpu' && <Choices title="Độ khó" value={level} onChange={id => { setLevel(id); save('oaq:level', id) }}
      options={Object.entries(levels).map(([id, label]) => [id, CAST[byLevel[id]].icon + ' ' + label])}/>}
    {(mode === 'cpu' || mode === 'local') && <Choices title="Luật quan non" value={protect}
      onChange={v => { setProtect(v); save('oaq:protect', v ? 'on' : 'off') }}
      options={[[true, 'Cấm ăn quan non', 'Dưới 5 dân chưa được ăn'], [false, 'Ăn tự do', 'Ăn quan bất kỳ lúc nào']]}/>}
  </StartScreen>
  return <main className="oaq" data-style={state.style} onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="oaq-top"><h1>Ô ăn quan</h1><SoundButton sound={sound}/></div>
    <ModeButton onClick={leave}>⚙ Đổi chế độ · {modes[mode]}{mode === 'cpu' && ' · ' + levels[level]}{(mode === 'cpu' || mode === 'local') && seats > 2 && ' · ' + seats + ' người'}</ModeButton>
    <Rewards state={state} equip={equip}/>
    {mode === 'daily' ? <Daily key={state.day} day={state.day} sound={sound} earn={earn} solved={state.done.includes('puzzle')}/> :
      mode === 'learn' ? <Lesson sound={sound} exit={() => { choose('cpu'); leave() }}/> :
      mode === 'room' ? <Room earn={earn} sound={sound} speed={speed} setSpeed={pace}/>
      : <Local seats={seats} level={level} protect={protect} earn={earn} streak={state.streak} cpu={mode === 'cpu'} player={player} sound={sound} speed={speed} setSpeed={pace} playing={playing}/>}
  </main>
}

function Lesson({ sound, exit }) {
  const [step, setStep] = useState(0)
  const [chosen, select] = useState(0)
  const [note, say] = useState('')
  const [game, setGame] = useState(newGame)
  const names = ['Bạn', 'Bạn tập']
  const film = useFilm(sound, 'slow', (next, frames) => {
    setGame(next)
    say(tell(names, 0, next, frames))
    setStep(step + 1)
  })
  function advance() {
    const sample = newGame()
    sample.dan[2] = 1
    sample.dan[4] = 0
    sample.taken[1].dan = 9
    setGame(sample)
    say('')
    setStep(step + 1)
  }
  const active = film.frame ? [] : step === 1 ? [2] : step === 3 ? [1,2,3,5] : []
  function go(at, way) {
    if (!active.includes(at)) return
    if (step === 1 && (at !== chosen || way !== 'right')) {
      select(at)
      say('Thử mũi tên → để ăn 5 dân ở ô cuối hàng.')
      return
    }
    select(0)
    say('')
    film.roll(game, at, wayOf(at, way))
  }
  const prompts = [
    'Hàng dưới là của bạn. Chọn ô có dân để rải. Mỗi dân được 1 điểm, mỗi quan được 10 điểm.',
    chosen ? 'Bấm → để rải 1 dân vào ô thứ ba. Ô thứ tư trống, bạn sẽ ăn ô thứ năm.' : 'Trên bàn tập, chạm ô sáng thứ hai từ trái sang.',
    'Bạn vừa ăn 5 dân! Nếu sau ô vừa ăn lại có một ô trống rồi đến ô có quân, bạn có thể ăn tiếp.',
    'Đến lượt bạn tự thử. Chọn ô rồi chọn hướng, hoặc vuốt ngang. Gặp ô dân có quân sau khi rải hết thì bốc tiếp.',
    'Khi cả hai ô quan trống, mỗi bên thu dân còn lại trên hàng mình. Ai nhiều điểm hơn sẽ thắng.'
  ]
  return <>
    <section className="oaq-lesson" data-step={step}>
      <strong>Bài tập · {step + 1}/5</strong>
      <button onClick={exit}>{step === 4 ? 'Chơi thật' : 'Bỏ qua'}</button>
      <p role="status">{film.frame ? 'Quan sát các viên sỏi di chuyển…' : prompts[step]}</p>
      {note && <p>{note}</p>}
      {(step === 0 || step === 2) && <button onClick={advance}>{step ? 'Tự thử một nước' : 'Tập ăn quân'}</button>}
      {step === 4 && <button onClick={() => { setGame(newGame()); setStep(0); say('') }}>Học lại</button>}
    </section>
    <Table game={game} frame={film.frame} names={names} active={active} chosen={chosen}
      onChoose={at => { select(chosen === at ? 0 : at); say('') }} onPlay={go}/>
    {!!active.length && <Ways chosen={chosen} go={go}/>}
  </>
}

function Local({ seats, cpu, level, protect, player, sound, speed, setSpeed, playing, earn, streak }) {
  const [history, setHistory] = useState(() => [newGame({ protect, seats })])
  const [chosen, setChosen] = useState(0)
  const [news, setNews] = useState('')
  const result = useRef(null)

  const game = history.at(-1)
  const bot = cpu ? byLevel[level] : null
  const others = Object.keys(CAST).filter(id => id !== bot).slice(0, seats - 2)
  const cast = bot ? [null, bot, ...others] : []
  const names = Array.from({ length: seats }, (_, i) => !i ? player.nick : bot ? CAST[cast[i]].name : 'Người chơi ' + (i + 1))
  const film = useFilm(sound, speed, (next, frames) => {
    setNews(tell(names, game.turn, next, frames))
    const from = frames[0].at
    const right = (from + 1) % (6 * seats) === frames[1].at
    const replay = (game.replay || '') + String.fromCharCode(97 + 2 * from + Number(right))
    setHistory(h => [...h, { ...next, replay }])
    if (next.done) {
      const won = winner(next)
      finishGame('mandarin', Math.sign(won))
      if (cpu) earn(won > 0 ? 'win' : 'finish', undefined, null, { first: history[0].turn, protect, moves: replay })
      sound.play(!won ? 'draw' : cpu && won < 0 ? 'loss' : 'victory')
    }
  })
  const rolling = Boolean(film.frame)
  const thinking = cpu && !rolling && !game.done && game.turn > 0
  const active = rolling || thinking ? [] : [...new Set(moves(game).map(([at]) => at))]
  const started = history.length > 1 || rolling
  playing.current = started && !game.done

  function begin(from, dir) {
    if (!film.roll(game, from, dir)) return
    setChosen(0)
    setNews('')
  }
  const go = (at, way) => { if (active.includes(at)) begin(at, wayOf(at, way)) }
  function gainFor(way) {
    const frames=[]
    play(game,chosen,wayOf(chosen,way),frames)
    return frames.reduce((n,f)=>n+(f.gain||0),0)
  }
  function suggest() {
    const [at, dir] = computerMove(game, 'hard', { budget: 100 })
    const frames = []
    play(game, at, dir, frames)
    const gain = frames.reduce((sum, f) => sum + (f.gain || 0), 0)
    setChosen(at)
    setNews('Gợi ý ô ' + at + ' từ trái sang, rải ' + (dir === 1 ? 'phải →' : 'trái ←') +
      (gain ? ' để ăn ' + gain + ' điểm.' : '. Nước này chưa ăn ngay.'))
  }

  useEffect(() => {
    if (!thinking) return
    return botTurn(() => new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }),
      {game,level}, () => computerMove(game,level,{budget:80}), move => begin(...move),550)
  }, [thinking, game, level])

  useEffect(() => { if (game.done) result.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [game.done])

  function restart() {
    // Ván sau đổi người đi trước cho công bằng.
    setHistory([newGame({ protect, seats, first: game.done ? (history[0].turn + 1) % seats : 0 })])
    film.stop()
    setChosen(0)
    setNews('')
  }
  // Đấu máy thì lùi về lượt gần nhất của người chơi.
  const back = history.slice(0, -1).findLastIndex(g => !cpu || g.turn === 0)
  const undo = () => { setHistory(history.slice(0, back + 1)); setChosen(0); setNews('') }

  const won = game.done ? winner(game) : 0
  const drawn = game.done && game.taken.every((_, i) => winner(game, i) <= 0)
  const title = !game.done ? '' : !won || (drawn && !cpu) ? 'Hòa rồi!' : cpu ? (won > 0 ? 'Bạn thắng!' : 'Bạn thua!') : names[game.taken.findIndex((_, i) => winner(game, i) > 0)] + ' thắng!'
  const status = game.done ? title : rolling ? `${names[game.turn]} đang rải quân…` : thinking ? names[game.turn] + ' đang nghĩ…' :
    chosen ? 'Chọn hướng rải' : `Lượt của ${names[game.turn]}: chọn một ô có dân`
  const mood = game.done ? (!won ? 'draw' : won < 0 ? 'win' : 'lose') : history.length < 3 ? 'start' : 'play'

  return <>
    <Table game={game} frame={film.frame} names={names} icons={cast.map(id => id && CAST[id].icon)} over={game.done} active={active} chosen={chosen}
      onChoose={at => { setChosen(chosen === at ? 0 : at); if (news.startsWith('Gợi ý')) setNews('') }} onPlay={go}/>

    {game.done ? <section className="oaq-result" ref={result}>
      <h2>{title}</h2>
      {cpu && <p>Chuỗi thắng máy · {streak} ván</p>}
      <p>{standing(game, names)}</p>
      <p>{game.turns} lượt · {drawn ? (seats > 2 ? 'Đồng hạng nhất' : 'Hai bên bằng điểm') : 'Cách biệt ' + (points(game.taken[ordered(game)[0]]) - points(game.taken[ordered(game)[1]])) + ' điểm'}</p>
      <button className="primary" onClick={() => restart()}>Đấu lại ngay</button>
    </section> : <Ways seats={seats} chosen={chosen} go={go}/>}
    <p className="oaq-status" role="status">{status}{news && !rolling && <small>{news}</small>}
      {cpu && active.includes(chosen) && <small>{seats > 2 ? <>Ăn ngay · ↻ {gainFor(-1)} điểm · ↺ {gainFor(1)} điểm</> : <>Ăn ngay · ← Trái {gainFor('left')} điểm · Phải {gainFor('right')} điểm →</>}</small>}</p>
    {cpu && !game.done && <button className="oaq-suggest" disabled={!active.length} onClick={suggest}>✧ Gợi ý nước đi</button>}
    {!game.done && <Hint seats={seats}/>}
    <BotSay bot={bot} mood={mood} beat={Math.floor(history.length / 6)}/>

    <div className="oaq-tools">
      <button disabled={back < 0 || rolling || thinking || game.done} onClick={undo}>↶ Đi lại</button>
      <button onClick={async () => { if (!playing.current || await askUser('Bỏ ván đang chơi và bắt đầu ván mới?')) restart() }}>↻ Ván mới</button>
      <Speed value={speed} onChange={setSpeed}/>
    </div>
  </>
}
