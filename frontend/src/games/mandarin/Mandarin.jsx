import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import BotSay from '../../site/BotSay'
import { CAST, byLevel } from '../../bots.mjs'
import flip from '../ludo/audio/hop.wav'
import match from '../memory/audio/match.mp3'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import draw from '../caro/audio/draw.mp3'
import Room, { hasSeat, inviteCode } from './Room'
import { Hint, Speed, Table, Ways, speeds, tell, useFilm, wayOf } from './Table'
import { computerMove, moves, newGame, points, winner } from './rules.mjs'
import './mandarin.css'

const files = { flip, match, victory, loss, draw }
const levels = { easy: 'Dễ', medium: 'Vừa', hard: 'Khó' }
const pick = (table, key, fallback) => Object.hasOwn(table, read(key) || '') ? read(key) : fallback

const modes = { cpu: 'Đấu máy', local: 'Cùng máy', room: 'Phòng online' }

export default function Mandarin({ player }) {
  const [mode, setMode] = useState(() => inviteCode() || hasSeat() ? 'room' : read('oaq:mode') === 'local' ? 'local' : 'cpu')
  const [speed, setSpeed] = useState(() => pick(speeds, 'oaq:speed', 'normal'))
  const sound = useGameSounds('oaq:sound', files)
  const playing = useRef(false) // Ván trên máy đang dở thì hỏi trước khi bỏ.
  const pace = next => { setSpeed(next); save('oaq:speed', next) }
  const choose = next => {
    if (next === mode || (playing.current && !window.confirm('Bỏ ván đang chơi?'))) return
    playing.current = false
    setMode(next)
    if (next !== 'room') save('oaq:mode', next)
  }
  return <main className="oaq" onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="oaq-top"><h1>Ô ăn quan</h1><SoundButton sound={sound}/></div>
    <div className="oaq-modes" role="group" aria-label="Chế độ chơi">{Object.entries(modes).map(([id, label]) =>
      <button key={id} aria-pressed={mode === id} onClick={() => choose(id)}>{label}</button>)}</div>
    {mode === 'room' ? <Room sound={sound} speed={speed} setSpeed={pace}/>
      : <Local key={mode} cpu={mode === 'cpu'} player={player} sound={sound} speed={speed} setSpeed={pace} playing={playing}/>}
  </main>
}

function Local({ cpu, player, sound, speed, setSpeed, playing }) {
  const [level, setLevel] = useState(() => pick(levels, 'oaq:level', 'easy'))
  const [protect, setProtect] = useState(() => read('oaq:protect') !== 'off')
  const [history, setHistory] = useState(() => [newGame({ protect })])
  const [chosen, setChosen] = useState(0)
  const [news, setNews] = useState('')
  const result = useRef(null)

  const game = history.at(-1)
  const bot = cpu ? byLevel[level] : null
  const names = [player.name, bot ? CAST[bot].name : 'Người chơi 2']
  const film = useFilm(sound, speed, (next, frames) => {
    setNews(tell(names, game.turn, next, frames))
    setHistory(h => [...h, next])
    if (next.done) {
      const won = winner(next)
      sound.play(!won ? 'draw' : cpu && won < 0 ? 'loss' : 'victory')
    }
  })
  const rolling = Boolean(film.frame)
  const thinking = cpu && !rolling && !game.done && game.turn === 1
  const active = rolling || thinking ? [] : [...new Set(moves(game).map(([at]) => at))]
  const started = history.length > 1 || rolling
  playing.current = started && !game.done

  function begin(from, dir) {
    if (!film.roll(game, from, dir)) return
    setChosen(0)
    setNews('')
  }
  const go = (at, way) => { if (active.includes(at)) begin(at, wayOf(at, way)) }

  useEffect(() => {
    if (!thinking) return
    const timer = setTimeout(() => begin(...computerMove(game, level)), 550)
    return () => clearTimeout(timer)
  }, [thinking, game, level])

  useEffect(() => { if (game.done) result.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [game.done])

  function restart(options = {}) {
    // Ván sau đổi người đi trước cho công bằng.
    setHistory([newGame({ protect, first: game.done ? 1 - history[0].turn : 0, ...options })])
    film.stop()
    setChosen(0)
    setNews('')
  }
  const change = apply => {
    if (started && !game.done && !window.confirm('Bắt đầu ván mới với lựa chọn này?')) return
    apply()
  }
  // Đấu máy thì lùi về lượt gần nhất của người chơi.
  const back = history.slice(0, -1).findLastIndex(g => !cpu || g.turn === 0)
  const undo = () => { setHistory(history.slice(0, back + 1)); setChosen(0); setNews('') }

  const won = game.done ? winner(game) : 0
  const title = !game.done ? '' : !won ? 'Hòa rồi!' : cpu ? (won > 0 ? 'Bạn thắng!' : 'Bạn thua!') : names[won > 0 ? 0 : 1] + ' thắng!'
  const status = game.done ? title : rolling ? `${names[game.turn]} đang rải quân…` : thinking ? names[1] + ' đang nghĩ…' :
    chosen ? 'Chọn hướng rải' : `Lượt của ${names[game.turn]}: chọn một ô có dân`
  const mood = game.done ? (!won ? 'draw' : won < 0 ? 'win' : 'lose') : history.length < 3 ? 'start' : 'play'

  return <>
    {cpu && <div className="oaq-modes levels" role="group" aria-label="Độ khó của máy">
      {Object.entries(levels).map(([id, label]) => <button key={id} aria-pressed={level === id}
        onClick={() => level !== id && change(() => { setLevel(id); save('oaq:level', id); restart({ first: 0 }) })}>{CAST[byLevel[id]].icon} {label}</button>)}
    </div>}

    <Table game={game} frame={film.frame} names={names} icons={[null, bot && CAST[bot].icon]} over={game.done} active={active} chosen={chosen}
      onChoose={at => setChosen(chosen === at ? 0 : at)} onPlay={go}/>

    {game.done ? <section className="oaq-result" ref={result}>
      <h2>{title}</h2>
      <p>{names[0]} {points(game.taken[0])} – {points(game.taken[1])} {names[1]}</p>
      <button className="primary" onClick={() => restart()}>Chơi ván mới</button>
    </section> : <Ways chosen={chosen} go={go}/>}
    <p className="oaq-status" role="status">{status}{news && !rolling && <small>{news}</small>}</p>
    <Hint/>
    <BotSay bot={bot} mood={mood} beat={Math.floor(history.length / 6)}/>

    <div className="oaq-tools">
      <button disabled={back < 0 || rolling || thinking || game.done} onClick={undo}>↶ Đi lại</button>
      <button onClick={() => change(() => restart())}>↻ Ván mới</button>
      <Speed value={speed} onChange={setSpeed}/>
      <label><input type="checkbox" checked={protect} onChange={e => {
        const on = e.target.checked
        change(() => { setProtect(on); save('oaq:protect', on ? 'on' : 'off'); restart({ protect: on, first: 0 }) })
      }}/> Cấm ăn quan non</label>
    </div>
  </>
}
