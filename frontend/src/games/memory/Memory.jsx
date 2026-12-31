import React, { useState, useEffect, useRef } from 'react'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import './memory.css'
import Ranking from './Ranking'
import { clock, memoryRequest } from './scores'
import useSounds from './useSounds'
import BackToLibrary from '../../BackToLibrary'
import { levels, themes, pickPictures, shuffle } from './pictures'

import Duel from './Duel'
import { minds, specials } from './duelRules.mjs'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'

export function CardBack() {
  return <svg viewBox="0 0 100 100" aria-hidden="true">
    <path fill="#d6bcff" d="M16 12l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM84 68l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>
    <g transform="rotate(-12 50 50)" stroke="#28194d" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
      <path fill="#ffdb50" d="M50 17L61 38 85 42 68 59 72 82 50 71 28 82 32 59 15 42 39 38Z"/>
      <path fill="none" d="M42 48v4m16-4v4m-13 7q5 6 10 0"/>
    </g>
  </svg>
}

function Stats({ seconds, turns, pairs, size }) {
  return <dl className="memory-stats">
    <div><dt>Thời gian</dt><dd>{clock(seconds)}</dd></div>
    <div><dt>Lượt lật</dt><dd>{turns}</dd></div>
    <div><dt>Cặp đúng</dt><dd>{pairs}/{size}</dd></div>
  </dl>
}

function Result({ stats, record, restart, close, status, saving, sound }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    const timer = setTimeout(() => dialog.showModal(), 600)
    return () => clearTimeout(timer)
  }, [])
  return <dialog ref={ref} className="memory-result" aria-labelledby="result-title" onClose={close}>
    <SoundButton sound={sound}/>
    <button aria-label="Đóng kết quả" className="dismiss" onClick={() => ref.current.close()}>×</button>
    <div className="trophy" aria-hidden="true">✦ 🏆 ✦</div>
    <h2 id="result-title">{stats.turns === stats.size ? 'Hoàn hảo!' : 'Thắng rồi!'}</h2>
    <p>{record ? 'Kỷ lục mới trên máy này!' : 'Bạn đã tìm đủ tất cả các cặp hình.'}</p>
    <Stats {...stats}/>
    <p>Chuỗi tốt nhất: {stats.chain} cặp · {Math.round(stats.size/stats.turns*100)}% lượt đúng</p>
    <p role="status">{status}</p>
    {!saving && <Ranking size={stats.size}/>}
    <button className="primary" onClick={() => restart()}>↻ Chơi lại</button>
    <BackToLibrary/>
  </dialog>
}

export default function Memory({ player }) {
  const [size, setSize] = useState(6)
  const [theme, setTheme] = useState(() => {
    const saved = read('memory:theme')
    return themes.includes(saved) ? saved : themes[0]
  })
  const [round, setRound] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [mode, setMode] = useState('solo')
  const [level, setLevel] = useState('easy')
  const [special, setSpecial] = useState(true)
  if (!playing) return <StartScreen path="lat-anh" start={() => setPlaying(true)}>
    <Choices title="Chế độ" value={mode} onChange={setMode} columns={3} options={[
      ['solo', '🧠 Một mình', 'Có xếp hạng'], ['bot', '🤖 Đấu máy', 'Ai nhớ giỏi hơn'], ['local', '👥 Cùng máy', 'Hai người']]}/>
    {mode === 'bot' && <Choices title="Độ khó" value={level} onChange={setLevel} options={minds.map(m => [m.id, m.name, m.note])}/>}
    <Choices title="Số cặp hình" options={levels.map(n => [n, n + ' cặp'])} value={size} onChange={setSize} columns={3}/>
    <Choices title="Bộ hình" options={themes.map(name => [name, name])} value={theme} columns={3}
      onChange={name => { save('memory:theme', name); setTheme(name) }}/>
    {mode !== 'solo' && <Choices title="Thẻ đặc biệt" value={special} onChange={setSpecial}
      options={[[true, 'Có', Object.values(specials).map(s => s[0]).join(' ')], [false, 'Không', 'Chỉ có các cặp hình']]}/>}
  </StartScreen>
  if (mode !== 'solo') return <Duel key={round} player={player} bot={mode === 'bot' ? level : null} size={size} theme={theme} special={special}
    first={round % 2} leave={() => { setPlaying(false); window.scrollTo(0, 0) }} restart={() => setRound(round + 1)}/>
  return <Game key={round} player={player} size={size} theme={theme}
    leave={() => { setPlaying(false); window.scrollTo(0, 0) }} restart={() => setRound(round + 1)}/>
}

function Game({ player, size, restart, leave, theme }) {
  const sound = useSounds()
  const key = JSON.stringify(['memory', player.type, player.name, size])
  const [pictures] = useState(() => pickPictures(theme, size))
  const [deck, setDeck] = useState(() => shuffle([...pictures, ...pictures]))
  const columns = size <= 8 ? 4 : size === 10 ? 5 : 6
  const game = useRef({moves:[]})
  const [busy,setBusy] = useState(false)
  const [status,setStatus] = useState('')
  const [previousBest] = useState(() => Number(read(key)))
  const [matched, setMatched] = useState([])
  const [run,setRun]=useState({now:0,best:0})
  const [open, setOpen] = useState([])
  const [turns, setTurns] = useState(0)
  const [start, setStart] = useState(null)
  const [paused, setPaused] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const won = matched.length === size
  const record = won && (!previousBest || turns < previousBest)
  const best = record ? turns : previousBest
  const stats = { seconds, turns, pairs: matched.length, size, chain:run.best }

  function togglePause() {
    if (start === null || won) return
    if (paused) {
      setStart(performance.now())
      setPaused(false)
    } else {
      const totalMs = elapsed + (performance.now() - start)
      setElapsed(totalMs)
      setSeconds(Math.floor(totalMs / 1000))
      setPaused(true)
    }
  }

  useEffect(() => {
    if (start === null || won || paused) return
    const timer = setInterval(() => setSeconds(Math.floor((elapsed + (performance.now() - start)) / 1000)), 200)
    return () => clearInterval(timer)
  }, [start, won, paused, elapsed])

  useEffect(() => {
    if (open.length !== 2 || paused) return
    const timer = setTimeout(() => setOpen([]), 950)
    return () => clearTimeout(timer)
  }, [open, paused])

  async function flip(index) {
    if (busy || paused || open.length === 2 || won) return
    sound.play('flip')
    if (start === null) {
      setBusy(true)
      try {
        const round = await memoryRequest('start', {size,...player})
        game.current.id = round.id
        setDeck(round.deck.map(n => pictures[n]))
      } catch (error) {
        setStatus(error.message + ' Ván này chỉ lưu trên máy.')
      } finally {
        setBusy(false)
      }
      setStart(performance.now())
    }
    game.current.moves.push(index)
    if (!open.length) return setOpen([index])
    setTurns(turns + 1)
    if (deck[open[0]] !== deck[index]) {
      setRun(prev=>({...prev,now:0}))
      sound.play('miss', 0.23)
      return setOpen([...open, index])
    }
    setRun(prev=>({now:prev.now+1,best:Math.max(prev.best,prev.now+1)}))
    sound.play('match', 0.23)
    setOpen([])
    setMatched([...matched, deck[index]])
    if (matched.length + 1 === size) {
      sound.play('win', 0.65)
      setSeconds(Math.floor((performance.now() - start) / 1000))
      if (!previousBest || turns + 1 < previousBest) save(key, turns + 1)
      if (game.current.id) {
        setBusy(true)
        setStatus('Đang lưu kết quả…')
        try {
          const result = await memoryRequest('finish', game.current)
          setSeconds(result.seconds)
          setStatus('Đã lưu · Hạng tốt nhất của bạn #' + result.position)
        } catch (error) {
          setStatus('Chưa lưu lên bảng xếp hạng. ' + error.message)
        } finally {
          setBusy(false)
        }
      }
    }
  }

  return <main className="memory">
    <aside>
      <small>✦ TRÍ NHỚ · 1 NGƯỜI</small>
      <h1>Lật ảnh</h1>
      <p>Lật hai thẻ mỗi lượt. Tìm đủ các cặp hình giống nhau với ít lượt nhất!</p>
      <button className="mode-switch" onClick={async () => {
        if (start === null || won || await askUser('Bỏ ván đang chơi để chọn lại?')) leave()
      }}>⚙ Đổi chế độ · {size} cặp · {theme}</button>
      <Stats {...stats}/>
      <div className="memory-actions">
        <button id="restart" onClick={() => restart()}>↻ Chơi lại</button>
        <div id="best">🏆 {best ? 'Kỷ lục · ' + best + ' lượt' : 'Chưa có kỷ lục'}</div>
      </div>
      <Ranking size={size}/>
      {status && <p role="status">{status}</p>}
    </aside>
    <section aria-label="Bàn lật ảnh">
      <div id="score"><b>{player.nick}</b>
        <div className="pair-meter" aria-hidden="true">{Array.from({length:size}, (_,i) =>
          <i key={i} className={i < matched.length ? 'filled' : ''}/>)}</div>
        <button type="button" className="memory-pause-btn" disabled={start === null || won} aria-pressed={paused} onClick={togglePause}>
          {paused ? '▶' : '⏸'}
        </button>
        <SoundButton sound={sound}/>
      </div>
      <div className="memory-board-wrap">
        <div id="board" style={{'--columns': columns,'--memory-rows': Math.ceil(deck.length/columns)}}>{deck.map((picture,i) => {
          const pair = matched.includes(picture)
          const visible = !paused && (pair || open.includes(i))
          return <button key={i} className={pair && !paused ? 'pair' : ''} disabled={busy || paused || visible || open.length === 2}
            aria-pressed={visible} aria-label={visible ? picture : 'Thẻ ' + (i+1)} onClick={() => flip(i)}>
            <span className="card-turn" aria-hidden="true">
              <span className="card-back"><CardBack/></span>
              <span className="card-face">{picture}</span>
            </span>
          </button>
        })}</div>
        {paused && !won && <div className="memory-paused-overlay" role="status">
          <p>⏸ Đang tạm dừng</p>
          <button type="button" className="primary" onClick={togglePause}>▶ Tiếp tục</button>
        </div>}
      </div>
      <div className="hint" role="status">{won ? 'Đã tìm đủ các cặp hình!' : start === null ?
        'Lật thẻ đầu tiên để bắt đầu tính giờ' : run.now>1 ? '🔥 '+run.now+' cặp liên tiếp · Còn '+(size-matched.length)+' cặp' : 'Đã tìm thấy ' + matched.length + ' trong ' + size + ' cặp'}</div>
    </section>
    {won && !dismissed && <Result sound={sound} stats={stats} record={record} restart={restart} status={status} saving={busy} close={() => setDismissed(true)}/>}
  </main>
}

