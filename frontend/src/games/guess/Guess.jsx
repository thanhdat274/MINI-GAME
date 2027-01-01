import { finishGame } from '../../results'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { errorText, post } from '../../site'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import loss from '../caro/audio/loss.mp3'
import { LEVELS, TONES, TOPICS, act, begin, complete, decodeCustom, encodeCustom, ended, keyMarks, press, scoreOf, shareText, syllables, telex, toneOf, view, wordsByTopic } from './rules.mjs'
import './guess.css'
import Show from './Show.jsx'

const files = { flip, match, miss, win, loss }
const roll = n => Math.floor(Math.random() * n)
const labels = { ok: 'đúng', tone: 'đúng chỗ, sai dấu', near: 'sai chỗ', no: 'không có' }
const MODES = [
  ['free', 'Chơi tự do'],
  ['today', 'Từ hôm nay'],
  ['blitz', '⚡ Đua 90s'],
  ['custom', '🎁 Đố bạn'],
  ['show', '🎡 Gameshow']
]
let known
// Từ điển chỉ tải khi chơi hai cấp cần kiểm tra từ.
const loadKnown = () => known ||= import('../words/words.txt?raw').then(m => syllables(m.default)).catch(err => { known = null; throw err })

function parseHashCustom() {
  const m = (location.pathname+location.search).match(/[?&]do=([A-Za-z0-9_-]+)/)
  return m ? decodeCustom(m[1]) : null
}

function readStats(key) {
  try {
    const data = JSON.parse(read(key) || 'null')
    if (data && typeof data.played === 'number') return data
  } catch {}
  return { played: 0, won: 0, streak: 0, best: 0, dist: [0, 0, 0, 0, 0, 0, 0, 0] }
}

export default function Guess({ player }) {
  const own = name => JSON.stringify(['guess', name, player.type, player.name])
  const [level, setLevel] = useState(() => Object.hasOwn(LEVELS, read(own('level')) || '') ? read(own('level')) : 'mam')
  const [incoming, setIncoming] = useState(parseHashCustom)
  const invite = new URLSearchParams(location.search).get('phong')?.match(/^\d{8}$/)?.[0]
  const [mode, setMode] = useState(() => invite ? 'show' : parseHashCustom() ? 'custom' : (location.pathname+location.search).includes('?hom-nay') ? 'today' : 'free')
  // Link đố bạn vào thẳng câu đố.
  const [started, setStarted] = useState(!!invite || mode === 'custom')
  const [topic, setTopic] = useState('all')
  const [hard, setHard] = useState(() => read(own('hard')) === '1')
  const playing = useRef(false) // Ván đang dở thì hỏi trước khi bỏ.
  const sound = useGameSounds('guess:sound', files)
  useEffect(() => {
    const onHash = () => {
      const c = parseHashCustom()
      if (c) { setIncoming(c); setMode('custom'); setStarted(true) }
    }
    window.addEventListener('popstate', onHash)
    return () => window.removeEventListener('popstate', onHash)
  }, [])
  async function leave() {
    if (playing.current && !await askUser('Bỏ ván đang chơi để chọn chế độ khác?')) return
    playing.current = false
    setStarted(false)
    window.scrollTo(0, 0)
  }
  const leveled = mode !== 'custom' && mode !== 'show', canHard = level === 'la' || level === 'coThu'
  if (!started) return <StartScreen path="doan-tu" start={() => setStarted(true)}
    label={{ custom: '🎁 Soạn câu đố', show: '🎡 Vào Gameshow' }[mode]}>
    <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} columns={3}/>
    {leveled && <Choices title="Cấp độ" value={level} onChange={id => { save(own('level'), id); setLevel(id) }} columns={2}
      options={Object.entries(LEVELS).map(([id, { name, icon, who }]) => [id, icon + ' ' + name, who])}/>}
    {mode === 'free' && <Choices title="Chủ đề" options={TOPICS.map(t => [t.id, t.icon + ' ' + t.name])} value={topic} onChange={setTopic} columns={2}/>}
    {mode === 'free' && canHard && <Choices title="Luật chơi" value={hard}
      onChange={v => { setHard(v); save(own('hard'), v ? '1' : '0') }}
      options={[[false, 'Thường', 'Đoán tự do'], [true, '⚔️ Khó', 'Phải dùng lại các chữ đã đoán đúng']]}/>}
    <p className="entry-note">{{
      today: 'Hôm nay ai chơi cấp này cũng đoán cùng một từ. Mỗi người một lần, tính cả thời gian.',
      blitz: 'Đoán càng nhiều từ càng tốt trong 90 giây. Mỗi từ đúng được thêm 10 giây và nhân điểm combo, tối đa ×4. Kỷ lục: ' + (Number(read(own('blitz-' + level))) || 0) + ' điểm.',
      custom: 'Chọn một từ, viết gợi ý rồi gửi link để bạn bè đoán.',
      show: 'Nhiều trò chữ nhỏ, đấu Bot, cùng máy và phòng online. Vào trong rồi chọn trò.'
    }[mode] || LEVELS[level].about}</p>
  </StartScreen>
  return <main className="guess" onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="guess-top"><h1>Đoán từ</h1><SoundButton sound={sound}/></div>
    <ModeButton onClick={leave}>⚙ Đổi chế độ · {MODES.find(([id]) => id === mode)[1]}{leveled && ' · ' + LEVELS[level].name}</ModeButton>
    {mode === 'show' && <Show invite={invite} sound={sound} own={own} playing={playing}/>}
    {mode === 'free' && <Free level={level} topic={topic} hard={hard && canHard} sound={sound} own={own} playing={playing}/>}
    {mode === 'today' && <Today level={level} sound={sound}/>}
    {mode === 'blitz' && <Blitz level={level} sound={sound} own={own} playing={playing}/>}
    {mode === 'custom' && <Custom incoming={incoming} onClearIncoming={() => setIncoming(null)} sound={sound}/>}
  </main>
}

function cheer(sound, level, next, over) {
  if (over) sound.play(next.won ? 'win' : 'loss', 0.25)
  else sound.play(level === 'mam' ? 'miss' : 'flip')
}

function Confetti({ active }) {
  if (!active) return null
  return <div className="guess-confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) =>
    <span key={i} style={{ '--i': i, '--x': `${(i * 19 + 7) % 92}%`, '--c': ['#ffda50', '#5fd6a4', '#7444eb', '#ff7b7b', '#8ccdf7'][i % 5] }}/>)}</div>
}

function ShareButton({ payload }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    const text = shareText(payload)
    try { await navigator.clipboard.writeText(text) } catch {
      const ta = document.createElement('textarea')
      ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return <button type="button" className="guess-share" onClick={copy}>{copied ? '✓ Đã chép kết quả!' : '📋 Chia sẻ kết quả'}</button>
}

function StatsPanel({ stats, level, onClose }) {
  const rate = stats.played ? Math.round((stats.won / stats.played) * 100) : 0
  const maxRows = LEVELS[level].limit || 6
  const slice = stats.dist.slice(0, maxRows)
  const peak = Math.max(1, ...slice)
  return <section className="guess-stats-modal" aria-label="Thống kê cá nhân">
    <div className="guess-stats-head">
      <h2>📊 Thống kê · {LEVELS[level].name}</h2>
      <button type="button" onClick={onClose} aria-label="Đóng">✕</button>
    </div>
    <div className="guess-stats-grid">
      <div><strong>{stats.played}</strong><small>Đã chơi</small></div>
      <div><strong>{rate}%</strong><small>Tỷ lệ thắng</small></div>
      <div><strong>🔥 {stats.streak}</strong><small>Chuỗi hiện tại</small></div>
      <div><strong>🏆 {stats.best}</strong><small>Chuỗi cao nhất</small></div>
    </div>
    {LEVELS[level].limit && <div className="guess-dist">
      <h3>Phân bổ số lượt đoán</h3>
      {slice.map((n, i) => <div key={i} className="guess-dist-row">
        <span>{i + 1}</span>
        <div className="guess-dist-bar"><i style={{ width: `${Math.max(8, Math.round((n / peak) * 100))}%` }}>{n}</i></div>
      </div>)}
    </div>}
  </section>
}

function Free({ level, topic, hard, sound, own, playing }) {
  const seenKey = own('seen-' + level), statsKey = own('stats-' + level)
  const [showStats, setShowStats] = useState(false)
  const [stats, setStats] = useState(() => readStats(statsKey))
  const [celebrate, setCelebrate] = useState(false)

  const fresh = () => {
    const pool = wordsByTopic(level, topic).map(([word]) => word)
    let seen = (read(seenKey) || '').split('|').filter(word => pool.includes(word))
    if (seen.length >= pool.length) seen = seen.slice(-1)
    const left = pool.filter(word => !seen.includes(word)), word = left[roll(left.length)]
    save(seenKey, [...seen, word].join('|'))
    return begin(level, word, roll)
  }

  const [state, setState] = useState(fresh)
  const [round, setRound] = useState(0)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (LEVELS[level].strict) loadKnown().catch(() => {}) }, [])
  const now = view(level, state), over = ended(level, state)
  playing.current = !over && now.rows.length > 0

  async function move(body) {
    if (busy) return null
    setNotice('')
    setBusy(true)
    try {
      const next = structuredClone(state), done = act(level, next, { ...body, hard }, LEVELS[level].strict && await loadKnown())
      if (done.error) { setNotice(done.error); return null }
      setState(next)
      const seen = view(level, next), isOver = ended(level, next)
      if (body.word) cheer(sound, level, seen, isOver)
      else sound.play('match', 0.2)
      if (isOver) {
        finishGame('guess', seen.won ? 1 : -1)
        const nextStats = { ...stats, dist: [...stats.dist] }
        nextStats.played += 1
        if (seen.won) {
          nextStats.won += 1
          nextStats.streak += 1
          if (nextStats.streak > nextStats.best) nextStats.best = nextStats.streak
          const idx = Math.min(nextStats.dist.length - 1, Math.max(0, seen.rows.length - 1))
          nextStats.dist[idx] = (nextStats.dist[idx] || 0) + 1
          setCelebrate(true)
        } else {
          nextStats.streak = 0
        }
        save(statsKey, JSON.stringify(nextStats))
        setStats(nextStats)
      }
      return seen
    } catch { setNotice('Không tải được từ điển. Hãy thử lại.'); return null }
    finally { setBusy(false) }
  }

  return <>
    <div className="guess-toolbar">
      <div className="guess-streak">🔥 Chuỗi: <b>{stats.streak}</b> <small>(Kỷ lục: {stats.best})</small></div>
      <div className="guess-toolbar-actions">
        <button type="button" className="guess-pill" onClick={() => setShowStats(s => !s)}>📊 Thống kê</button>
      </div>
    </div>
    {showStats && <StatsPanel stats={stats} level={level} onClose={() => setShowStats(false)}/>}
    <Round key={round} now={now} over={over} score={scoreOf(state)} move={move} busy={busy} notice={notice} sound={sound}
      allowPowerups celebrate={celebrate} streak={stats.streak}/>
    {over && <button className="guess-main" autoFocus onClick={() => { setState(fresh()); setNotice(''); setCelebrate(false); setRound(round + 1) }}>Từ tiếp theo →</button>}
    <p className="guess-count">Đã đoán đúng {stats.won}/{stats.played} từ ở cấp {LEVELS[level].name}.</p>
  </>
}

function Today({ level, sound }) {
  const kind = 'guess-' + level
  const [run, setRun] = useState(null)
  const [item, setItem] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const alive = useRef(true)
  const fail = err => alive.current && setError(errorText(err))
  const start = () => { setError(''); return post('daily/start', { kind }).then(data => alive.current && setRun(data), fail) }
  const load = () => { setError(''); return post('daily/list', { game: 'guess' }).then(data => {
    if (!alive.current) return
    const mine = data.items.find(i => i.kind === kind)
    setItem(mine)
    if (mine.started && !run) return start()
  }, fail) }
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false } }, [])
  async function move(body) {
    if (busy) return null
    setBusy(true)
    setNotice('')
    try {
      const next = await post('daily/act', { kind, day: run.day, ...body })
      if (!alive.current) return null
      if (next.notice) { setNotice(next.notice); return null }
      setRun(next)
      if (body.word) cheer(sound, level, next, next.over)
      if (next.over) load()
      return next
    } catch (err) { if (alive.current) setNotice(errorText(err)); return null }
    finally { if (alive.current) setBusy(false) }
  }
  return <>
    {error && <p role="alert">{error} <button onClick={load}>Thử lại</button></p>}
    {!item && !error && <p role="status">Đang tải…</p>}
    {item && !run && !item.started && <div className="guess-start">
      <p>Hôm nay ai chơi cấp này cũng đoán cùng một từ. Mỗi người một lần, tính cả thời gian.</p>
      <button className="guess-main" onClick={start}>Bắt đầu</button></div>}
    {run && <Round now={run} over={run.over} score={run.score} move={move} busy={busy} notice={notice} sound={sound} today celebrate={run.over && run.won}/>}
    {run?.over && <p className="guess-count">Từ mới có lúc 0 giờ. Muốn chơi thêm thì bấm Đổi chế độ rồi chọn Chơi tự do.</p>}
    {item && <section className="guess-rank"><h2>Xếp hạng hôm nay</h2>
      {item.ranking.length ? <ol className="site-rows">{item.ranking.map((row, i) => <li key={i} className={row.mine ? 'mine' : ''}>
        <strong>{row.position}</strong><b>{row.name}</b><data>{row.score ? row.score + ' điểm' : 'Chưa đoán ra'} · {row.seconds} giây</data></li>)}</ol>
        : <p>Hôm nay chưa ai chơi xong cấp này.</p>}</section>}
  </>
}

function Blitz({ level, sound, own, playing }) {
  const pickWord = () => {
    const list = LEVELS[level].words
    return begin(level, list[roll(list.length)][0], roll)
  }
  const bestKey = own('blitz-' + level)
  const [best, setBest] = useState(() => Number(read(bestKey)) || 0)
  const [phase, setPhase] = useState('play') // play | done
  playing.current = phase === 'play'
  const [left, setLeft] = useState(90)
  const [points, setPoints] = useState(0)
  const [solved, setSolved] = useState(0)
  const [combo, setCombo] = useState(0)
  const [round, setRound] = useState(0)
  const [state, setState] = useState(pickWord)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (LEVELS[level].strict) loadKnown().catch(() => {}) }, [])
  useEffect(() => {
    if (phase !== 'play') return
    const id = setInterval(() => setLeft(t => {
      if (document.querySelector('.cv-ask')) return t
      if (t <= 1) { setPhase('done'); return 0 }
      return t - 1
    }), 1000)
    return () => clearInterval(id)
  }, [phase])

  useEffect(() => {
    if (phase === 'play' && left>0 && left<=5) sound.play('flip')
  }, [phase,left])
  useEffect(() => {
    if (phase === 'done') finishGame('guess', solved > 0 ? 1 : -1)
  }, [phase])
  useEffect(() => {
    if (phase === 'done' && points > best) {
      setBest(points)
      save(bestKey, points)
    }
  }, [phase, points, best])

  function startBlitz() {
    setLeft(90); setPoints(0); setSolved(0); setCombo(0); setNotice('')
    setState(pickWord()); setRound(r => r + 1); setPhase('play')
  }

  function skipWord() {
    setCombo(0)
    setLeft(t => Math.max(0, t - 5))
    setState(pickWord()); setRound(r => r + 1); setNotice('Đã bỏ qua (−5 giây).')
  }

  async function move(body) {
    if (busy || phase !== 'play') return null
    setNotice(''); setBusy(true)
    try {
      const next = structuredClone(state), done = act(level, next, body, LEVELS[level].strict && await loadKnown())
      if (done.error) { setNotice(done.error); return null }
      setState(next)
      const seen = view(level, next), isOver = ended(level, next)
      if (body.word) cheer(sound, level, seen, isOver)
      if (isOver) {
        if (seen.won) {
          const nextCombo = combo + 1
          const gained = scoreOf(next) * Math.min(4, nextCombo)
          setCombo(nextCombo)
          setSolved(s => s + 1)
          setPoints(p => p + gained)
          setLeft(t => t + 10)
          setNotice(`+${gained} điểm (×${Math.min(4, nextCombo)}) · +10 giây!`)
        } else {
          setCombo(0)
          setNotice(`Hết lượt! Từ là “${seen.answer.toUpperCase()}”.`)
        }
        setTimeout(() => { setState(pickWord()); setRound(r => r + 1) }, 900)
      }
      return seen
    } catch { setNotice('Không tải được từ điển.'); return null }
    finally { setBusy(false) }
  }

  if (phase === 'done') return <div className="guess-start guess-round">
    <Confetti active={solved > 0}/>
    <h2>⏱️ Hết giờ!</h2>
    <p>Bạn đoán đúng <b>{solved} từ</b> và ghi được <b>{points} điểm</b>.</p>
    <p>🏆 Kỷ lục cấp {LEVELS[level].name}: <b>{Math.max(best, points)} điểm</b></p>
    <button className="guess-main" onClick={startBlitz}>Chơi lại ⚡</button>
  </div>

  const now = view(level, state), over = ended(level, state)
  return <>
    <div className="guess-blitz-bar">
      <span className={left <= 15 ? 'urgent' : ''}>⏱️ <b>{left}s</b></span>
      <span>⭐ <b>{points}đ</b></span>
      <span>✅ <b>{solved}</b></span>
      {combo > 1 && <span className={combo>=4?"combo gs-fire":"combo"}>🔥 ×{Math.min(4, combo)}</span>}
      <button type="button" className="guess-pill" onClick={skipWord}>Bỏ qua (−5s)</button>
    </div>
    <Round key={round} now={now} over={over} score={scoreOf(state)} move={move} busy={busy} notice={notice} sound={sound} hideActions/>
  </>
}

function Custom({ incoming, onClearIncoming, sound }) {
  const [word, setWord] = useState('')
  const [clue, setClue] = useState('')
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [err, setErr] = useState('')
  const [play, setPlay] = useState(incoming)
  const [state, setState] = useState(() => incoming ? begin(incoming.level, incoming.word, roll, incoming.clue) : null)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (incoming) {
      setPlay(incoming)
      setState(begin(incoming.level, incoming.word, roll, incoming.clue))
      setNotice('')
    }
  }, [incoming])

  function create(e) {
    e.preventDefault()
    setErr('')
    const code = encodeCustom(word, clue)
    if (!code) { setErr('Hãy nhập 1 hoặc 2 tiếng tiếng Việt hợp lệ (không có số/ký tự đặc biệt).'); return }
    const url = `${location.origin}/doan-tu?do=${code}`
    setLink(url)
    setCopied(false)
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(link) } catch {}
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  async function move(body) {
    if (busy || !state) return null
    setNotice(''); setBusy(true)
    try {
      const next = structuredClone(state), done = act(play.level, next, body, null)
      if (done.error) { setNotice(done.error); return null }
      setState(next)
      const seen = view(play.level, next)
      if (ended(play.level, next)) finishGame('guess', seen.won ? 1 : -1)
      if (body.word) cheer(sound, play.level, seen, ended(play.level, next))
      else sound.play('match', 0.2)
      return seen
    } finally { setBusy(false) }
  }

  if (play && state) {
    const now = view(play.level, state), over = ended(play.level, state)
    return <>
      <div className="guess-toolbar">
        <b>🎁 Thử thách từ bạn bè</b>
        <button type="button" className="guess-pill" onClick={() => { setPlay(null); setState(null); onClearIncoming() }}>Tạo từ đố mới</button>
      </div>
      <Round now={now} over={over} score={scoreOf(state)} move={move} busy={busy} notice={notice} sound={sound}
        allowPowerups custom celebrate={over && now.won}/>
    </>
  }

  return <section className="guess-round guess-custom">
    <h2>🎁 Tự tạo từ đố bạn bè</h2>
    <p>Nhập 1 từ (1 hoặc 2 tiếng) cùng câu gợi ý rồi gửi link cho bạn bè đoán thử!</p>
    <form onSubmit={create} className="guess-custom-form">
      <label>Từ đáp án (1–2 tiếng)
        <input value={word} onChange={e => setWord(e.target.value)} placeholder="Ví dụ: trà sữa, con mèo, bình yên…" maxLength={24} required/>
      </label>
      <label>Câu gợi ý (không bắt buộc)
        <input value={clue} onChange={e => setClue(e.target.value)} placeholder="Ví dụ: Món uống yêu thích của giới trẻ" maxLength={120}/>
      </label>
      {err && <p className="guess-note" role="alert">{err}</p>}
      <button className="guess-main">Tạo link đố bạn</button>
    </form>
    {link && <div className="guess-link-box">
      <input readOnly value={link} onFocus={e => e.target.select()}/>
      <div className="guess-link-actions">
        <button type="button" onClick={copyLink}>{copied ? '✓ Đã chép link!' : '📋 Sao chép link'}</button>
        <button type="button" onClick={() => {
          const decoded = decodeCustom(link.split('do=')[1])
          if (decoded) { setPlay(decoded); setState(begin(decoded.level, decoded.word, roll, decoded.clue)) }
        }}>Thử chơi ngay</button>
      </div>
    </div>}
  </section>
}

function Round(props) {
  const { now, over, score, notice, today, custom, celebrate, streak, hideActions } = props, Board = now.level === 'mam' ? Build : Grid
  return <section className="guess-round">
    <Confetti active={celebrate}/>
    {now.clue && (now.level === 'mam' ? <div className="guess-picture" role="img" aria-label="Hình gợi ý">{now.clue}</div>
      : <p className="guess-clue">💡 {now.clue}</p>)}
    {now.revealed && !over && <p className="guess-reveal-note">🔍 Gợi ý mở chữ: ô thứ <b>{now.revealed.index + 1}</b> là chữ <b>{now.revealed.char.toUpperCase()}</b></p>}
    <Board {...props}/>
    <p className="guess-note" role="status">{over ? now.won ? <>Đúng rồi! Từ là <b>{now.answer}</b>. Được {score} điểm.</> : <>Hết lượt. Từ cần tìm là <b>{now.answer}</b>.</> : notice}</p>
    {over && !hideActions && <div className="guess-end-actions">
      <Speak text={now.answer}/>
      <ShareButton payload={{ level: now.level, rows: now.rows, won: now.won, score, today, custom, streak }}/>
    </div>}
  </section>
}

// Chỉ hiện khi máy có giọng đọc tiếng Việt.
function Speak({ text }) {
  const find = () => window.speechSynthesis?.getVoices().find(v => /^vi\b/i.test(v.lang))
  const [voice, setVoice] = useState(find)
  useEffect(() => {
    const speech = window.speechSynthesis, update = () => setVoice(find())
    speech?.addEventListener?.('voiceschanged', update)
    return () => { speech?.removeEventListener?.('voiceschanged', update); speech?.cancel() }
  }, [])
  return voice ? <button type="button" onClick={() => {
    const line = new SpeechSynthesisUtterance(text)
    Object.assign(line, { voice, lang: voice.lang, rate: 0.8 })
    speechSynthesis.cancel()
    speechSynthesis.speak(line)
  }}>🔊 Nghe đọc</button> : null
}

// Cấp Mầm: chạm chữ để xếp vào ô.
function Build({ now, over, move, busy, sound }) {
  const size = now.shape[0], [slots, setSlots] = useState(() => Array(size).fill(null)), [wrong, setWrong] = useState(false)
  const free = slots.indexOf(null)
  async function put(chip) {
    if (over || busy || free < 0 || slots.includes(chip)) return
    const next = slots.with(free, chip)
    setSlots(next)
    setWrong(false)
    if (next.includes(null)) return sound.play('flip')
    const seen = await move({ word: next.map(i => now.tray[i]).join('') })
    if (seen?.won) return
    // Chữ đúng chỗ giữ lại, chữ sai trả về khay.
    const marks = seen?.rows.at(-1).marks
    setWrong(Boolean(seen))
    setTimeout(() => setSlots(next.map((chip, i) => marks?.[i] === 'ok' ? chip : null)), 550)
  }
  const letters = over ? [...now.answer] : slots.map(i => i === null ? '' : now.tray[i])
  return <>
    <div className={'guess-row' + (wrong && free < 0 ? ' shake' : '')} style={{ '--n': size }}>{letters.map((c, i) =>
      <button key={i} className={'guess-tile' + (over ? ' ok' : c ? ' typed' : '')} disabled={over || !c || free < 0} aria-label={c ? `Ô ${i + 1}: ${c}, chạm để bỏ` : `Ô ${i + 1} trống`}
        onClick={() => setSlots(slots.with(i, null))}>{c}</button>)}</div>
    {!over && <>
      <div className="guess-chips" onKeyDown={e=>{if(e.key==='Escape' && !busy && free>=0)setSlots(Array(size).fill(null))}}>{now.tray.map((c, i) => <button key={i} disabled={slots.includes(i)} onClick={() => put(i)}>{c}</button>)}</div>
      <p className="guess-help" role="status">{free>=0 && slots.some(i=>i!==null) && !busy && <button type="button" onClick={()=>{setSlots(Array(size).fill(null));setWrong(false)}}>Xếp lại</button>} {wrong ? 'Gần đúng rồi! Chữ đúng chỗ được giữ lại, thử tiếp nhé.' : 'Chạm các chữ theo thứ tự.'}</p>
    </>}
  </>
}

const lines = ['ăâđêôơư', 'qertyuiop', 'asdghkl', 'xcvbnm']
const canType = matchMedia('(any-pointer:fine)').matches

function Tiles({ shape, text, marks }) {
  const parts = text.split(' ')
  let at = 0
  return shape.map((size, p) => <span key={p} className="guess-part">{Array.from({ length: size }, (_, i) => {
    const char = [...parts[p] || ''][i] || '', mark = marks?.[at++]
    return <span key={i} className={'guess-tile ' + (mark || (char ? 'typed' : ''))} style={{ '--at': at }}
      {...mark ? { role: 'img', 'aria-label': `${char}: ${labels[mark]}` } : {}}>{char}</span>
  })}</span>)
}

function Grid({ now, over, move, busy, sound, allowPowerups }) {
  const [value, setValue] = useState('')
  const [showKeys, setShowKeys] = useState(true)
  const { shape, rows, limit, tray } = now, field = useRef(null), colors = keyMarks(rows, now.pruned)
  const typing = canType && !tray
  useEffect(() => { if (typing && !over) field.current?.focus({ preventScroll: true }) }, [])
  const tap = key => { if (!busy) { sound.play('flip'); setValue(press(value, key, shape)) } }
  async function send(e) {
    e?.preventDefault()
    const word = telex(value, shape)
    if (complete(word, shape) && await move({ word })) setValue('')
  }
  const total = shape.reduce((a, b) => a + b), last = value.split(' ').at(-1), ready = complete(value, shape)
  return <div className="guess-board-layout">
    <div className="guess-grid-col">
      <div className="guess-grid" style={{ '--n': total + (shape.length - 1) / 2 }}>
        {rows.map(({ text, marks }, i) => <div key={i} className="guess-row"><Tiles shape={shape} text={text} marks={marks}/></div>)}
        {!over && Array.from({ length: limit - rows.length }, (_, i) => <div key={'e' + i} className={'guess-row' + (i ? ' later' : ' current')} aria-hidden={i > 0}><Tiles shape={shape} text={i ? '' : value}/></div>)}
      </div>
    </div>
    <div className="guess-pad-col">
      {!over && <form onSubmit={send}>
        {typing && <div className="guess-type-row">
          <input ref={field} value={value} aria-label={`Gõ từ có ${shape.join(' và ')} chữ`} placeholder="Gõ từ rồi nhấn Enter" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={40}
            onChange={e => setValue(e.nativeEvent.isComposing ? e.target.value : telex(e.target.value, shape))}
            onCompositionEnd={e => setValue(telex(e.target.value, shape))}/>
          <button type="button" className="guess-pill guess-kb-toggle" aria-pressed={showKeys} onClick={() => setShowKeys(v => !v)}>
            {showKeys ? '⌨️ Ẩn phím' : '⌨️ Hiện phím'}
          </button>
        </div>}
        <div className={'guess-keys' + (tray ? ' small' : '')} aria-label="Bàn phím chữ" role="group">
          {(!typing || showKeys) && <>
            {(tray ? [tray] : lines).map((line, i) => <div key={i}>{[...line].map(c => <button key={c} type="button" className={colors[c] || ''}
              aria-label={c + (colors[c] ? ', ' + labels[colors[c]] : '')} onClick={() => tap(c)}>{c}</button>)}</div>)}
            <div className="tones">{TONES.map(([tone, name, sample]) => <button key={tone} type="button" aria-pressed={toneOf(last) === tone} disabled={!last}
              aria-label={'Dấu ' + name} onClick={() => tap(tone)}><b>{sample}</b><small>{name}</small></button>)}</div>
          </>}
          <div className="wide"><button type="button" disabled={!value} onClick={() => tap('back')}>⌫ Xóa</button>
            {now.level === 'la' && !now.hint && <button type="button" disabled={busy} onClick={() => move({ hint: true })}>💡 Gợi ý (−1)</button>}
            {allowPowerups && !now.revealed && <button type="button" disabled={busy} onClick={() => move({ reveal: true })}>🔍 Mở 1 chữ (−2)</button>}
            {allowPowerups && !tray && !now.pruned?.length && <button type="button" disabled={busy} onClick={() => move({ prune: true })}>✂️ Bỏ 4 chữ (−1)</button>}
            <button className="send" disabled={!ready || busy}>Đoán</button></div>
        </div>
      </form>}
      <ul className="guess-legend"><li><i className="ok"/>Đúng chỗ</li><li><i className="tone"/>Sai dấu</li><li><i className="near"/>Sai chỗ</li><li><i className="no"/>Không có</li></ul>
    </div>
  </div>
}
