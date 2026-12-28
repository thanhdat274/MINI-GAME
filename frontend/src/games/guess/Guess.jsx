import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { errorText, post } from '../../site'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import loss from '../caro/audio/loss.mp3'
import { LEVELS, TONES, act, begin, complete, ended, keyMarks, press, scoreOf, syllables, telex, toneOf, view } from './rules.mjs'
import './guess.css'

const files = { flip, match, miss, win, loss }
const roll = n => Math.floor(Math.random() * n)
const labels = { ok: 'đúng', tone: 'đúng chỗ, sai dấu', near: 'sai chỗ', no: 'không có' }
let known
// Từ điển chỉ tải khi chơi hai cấp cần kiểm tra từ.
const loadKnown = () => known ||= import('../words/words.txt?raw').then(m => syllables(m.default)).catch(err => { known = null; throw err })

export default function Guess({ player }) {
  const own = name => JSON.stringify(['guess', name, player.type, player.name])
  const [level, setLevel] = useState(() => Object.hasOwn(LEVELS, read(own('level')) || '') ? read(own('level')) : 'mam')
  const [today, setToday] = useState(() => location.hash.includes('?hom-nay'))
  const sound = useGameSounds('guess:sound', files)
  const { about } = LEVELS[level], Mode = today ? Today : Free
  return <main className="guess" onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="guess-top"><h1>Đoán từ</h1><SoundButton sound={sound}/></div>
    <div className="guess-levels" role="group" aria-label="Cấp độ">{Object.entries(LEVELS).map(([id, { name, icon, who }]) =>
      <button key={id} aria-pressed={id === level} onClick={() => { save(own('level'), id); setLevel(id) }}><i aria-hidden="true">{icon}</i><b>{name}</b><small>{who}</small></button>)}</div>
    <div className="guess-modes" role="group" aria-label="Chế độ">
      <button aria-pressed={!today} onClick={() => setToday(false)}>Chơi tự do</button>
      <button aria-pressed={today} onClick={() => setToday(true)}>Từ hôm nay</button>
    </div>
    <p className="guess-about">{about}</p>
    <Mode key={level + today} level={level} sound={sound} own={own}/>
  </main>
}

function cheer(sound, level, next, over) {
  if (over) sound.play(next.won ? 'win' : 'loss', 0.25)
  else sound.play(level === 'mam' ? 'miss' : 'flip')
}

function Free({ level, sound, own }) {
  const seenKey = own('seen-' + level), countKey = own('count-' + level)
  const fresh = () => {
    const all = LEVELS[level].words.map(([word]) => word)
    let seen = (read(seenKey) || '').split('|').filter(word => all.includes(word))
    if (seen.length >= all.length) seen = seen.slice(-1)
    const left = all.filter(word => !seen.includes(word)), word = left[roll(left.length)]
    save(seenKey, [...seen, word].join('|'))
    return begin(level, word, roll)
  }
  const [state, setState] = useState(fresh)
  const [round, setRound] = useState(0)
  const [notice, setNotice] = useState('')
  const [count, setCount] = useState(() => Number(read(countKey)) || 0)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (LEVELS[level].strict) loadKnown().catch(() => {}) }, [])
  const now = view(level, state), over = ended(level, state)
  async function move(body) {
    if (busy) return null
    setNotice('')
    setBusy(true)
    try {
      const next = structuredClone(state), done = act(level, next, body, LEVELS[level].strict && await loadKnown())
      if (done.error) { setNotice(done.error); return null }
      setState(next)
      const seen = view(level, next)
      if (body.word) cheer(sound, level, seen, ended(level, next))
      if (seen.won) { save(countKey, count + 1); setCount(count + 1) }
      return seen
    } catch { setNotice('Không tải được từ điển. Hãy thử lại.'); return null }
    finally { setBusy(false) }
  }
  return <>
    <Round key={round} now={now} over={over} score={scoreOf(state)} move={move} busy={busy} notice={notice} sound={sound}/>
    {over && <button className="guess-main" autoFocus onClick={() => { setState(fresh()); setNotice(''); setRound(round + 1) }}>Từ tiếp theo →</button>}
    <p className="guess-count">Đã đoán đúng {count} từ ở cấp {LEVELS[level].name}.</p>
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
    {run && <Round now={run} over={run.over} score={run.score} move={move} busy={busy} notice={notice} sound={sound}/>}
    {run?.over && <p className="guess-count">Từ mới có lúc 0 giờ. Muốn chơi thêm thì chọn Chơi tự do.</p>}
    {item && <section className="guess-rank"><h2>Xếp hạng hôm nay</h2>
      {item.ranking.length ? <ol className="site-rows">{item.ranking.map((row, i) => <li key={i} className={row.mine ? 'mine' : ''}>
        <strong>{row.position}</strong><b>{row.name}</b><data>{row.score ? row.score + ' điểm' : 'Chưa đoán ra'} · {row.seconds} giây</data></li>)}</ol>
        : <p>Hôm nay chưa ai chơi xong cấp này.</p>}</section>}
  </>
}

function Round(props) {
  const { now, over, score, notice } = props, Board = now.level === 'mam' ? Build : Grid
  return <section className="guess-round">
    {now.clue && (now.level === 'mam' ? <div className="guess-picture" role="img" aria-label="Hình gợi ý">{now.clue}</div>
      : <p className="guess-clue">💡 {now.clue}</p>)}
    <Board {...props}/>
    <p className="guess-note" role="status">{over ? now.won ? <>Đúng rồi! Từ là <b>{now.answer}</b>. Được {score} điểm.</> : <>Hết lượt. Từ cần tìm là <b>{now.answer}</b>.</> : notice}</p>
    {over && <Speak text={now.answer}/>}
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
  return voice ? <button onClick={() => {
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
      <div className="guess-chips">{now.tray.map((c, i) => <button key={i} disabled={slots.includes(i)} onClick={() => put(i)}>{c}</button>)}</div>
      <p className="guess-help" role="status">{wrong ? 'Gần đúng rồi! Chữ đúng chỗ được giữ lại, thử tiếp nhé.' : 'Chạm các chữ theo thứ tự.'}</p>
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

function Grid({ now, over, move, busy, sound }) {
  const [value, setValue] = useState('')
  const { shape, rows, limit, tray } = now, field = useRef(null), colors = keyMarks(rows)
  const typing = canType && !tray
  useEffect(() => { if (typing && !over) field.current?.focus({ preventScroll: true }) }, [])
  const tap = key => { if (!busy) { sound.play('flip'); setValue(press(value, key, shape)) } }
  async function send(e) {
    e?.preventDefault()
    const word = telex(value, shape)
    if (complete(word, shape) && await move({ word })) setValue('')
  }
  const total = shape.reduce((a, b) => a + b), last = value.split(' ').at(-1), ready = complete(value, shape)
  return <>
    <div className="guess-grid" style={{ '--n': total + (shape.length - 1) / 2 }}>
      {rows.map(({ text, marks }, i) => <div key={i} className="guess-row"><Tiles shape={shape} text={text} marks={marks}/></div>)}
      {!over && Array.from({ length: limit - rows.length }, (_, i) => <div key={'e' + i} className={'guess-row' + (i ? ' later' : ' current')} aria-hidden={i > 0}><Tiles shape={shape} text={i ? '' : value}/></div>)}
    </div>
    {!over && <form onSubmit={send}>
      {typing && <input ref={field} value={value} aria-label={`Gõ từ có ${shape.join(' và ')} chữ`} placeholder="Gõ từ rồi nhấn Enter" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={40}
        onChange={e => setValue(e.nativeEvent.isComposing ? e.target.value : telex(e.target.value, shape))}
        onCompositionEnd={e => setValue(telex(e.target.value, shape))}/>}
      <div className={'guess-keys' + (tray ? ' small' : '')} aria-label="Bàn phím chữ" role="group">
        {(tray ? [tray] : lines).map((line, i) => <div key={i}>{[...line].map(c => <button key={c} type="button" className={colors[c] || ''}
          aria-label={c + (colors[c] ? ', ' + labels[colors[c]] : '')} onClick={() => tap(c)}>{c}</button>)}</div>)}
        <div className="tones">{TONES.map(([tone, name, sample]) => <button key={tone} type="button" aria-pressed={toneOf(last) === tone} disabled={!last}
          aria-label={'Dấu ' + name} onClick={() => tap(tone)}><b>{sample}</b><small>{name}</small></button>)}</div>
        <div className="wide"><button type="button" disabled={!value} onClick={() => tap('back')}>⌫ Xóa</button>
          {now.level === 'la' && !now.hint && <button type="button" disabled={busy} onClick={() => move({ hint: true })}>💡 Gợi ý (−1 điểm)</button>}
          <button className="send" disabled={!ready || busy}>Đoán</button></div>
      </div>
    </form>}
    <ul className="guess-legend"><li><i className="ok"/>Đúng chỗ</li><li><i className="tone"/>Sai dấu</li><li><i className="near"/>Sai chỗ</li><li><i className="no"/>Không có</li></ul>
  </>
}
