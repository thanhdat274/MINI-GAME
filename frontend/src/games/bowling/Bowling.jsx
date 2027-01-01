import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { CAST, byLevel } from '../../bots.mjs'
import { finishGame } from '../../results'
import { post } from '../../site'
import { read, save } from '../../storage'
import BotSay from '../../site/BotSay'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import useGameSounds from '../../useGameSounds'
import Field, { Score, Sheet } from './Field'
import Online, { hasSeat, inviteCode } from './Room'
import { LENGTHS, LEVELS, LIVES, STAGES, TRIES, bowl, botShot, cleanShot, countOf, frameAt, labelOf, maskOf, newMatch, simulate, spareRack, sparePoints, sparesOf, stageStars, strikesOf, totalOf } from './rules.mjs'
import { files } from './sound.mjs'
import './bowling.css'

const GOOD = 10 // Một mình: trung bình từ 10 điểm mỗi lượt là đạt.
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n)
const stats = sheet => `${strikesOf(sheet)} strike, ${sparesOf(sheet)} spare`

export default function Bowling({ player }) {
  const [mode, setMode] = useState('bot')
  const [level, setLevel] = useState('easy')
  const [frames, setFrames] = useState(5)
  const [people, setPeople] = useState(2)
  const [size, setSize] = useState(2)           // Số người trong phòng online.
  const [loading, setLoading] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [online, setOnline] = useState(() => Boolean(inviteCode() || hasSeat()))
  const [match, setMatch] = useState(() => newMatch())
  const [round, setRound] = useState(0)
  const [flight, setFlight] = useState(null)
  const [news, setNews] = useState('')
  const [say, setSay] = useState({ mood: 'start', beat: 0 })
  const [record, setRecord] = useState(false)
  const [shared, setShared] = useState(null)    // Kỷ lục chung: { busy } | { best, position } | { error, retry }
  const run = useRef(null)                      // Ván một mình: { ticket, shots }
  const lastFirst = useRef(1)
  const key = id => JSON.stringify(['bowling-v1', player.type, player.name, id])
  const [stars, setStars] = useState(() => { try { return JSON.parse(read(key('stages'))) || {} } catch { return {} } })
  const [stage, setStage] = useState(() => Math.max(0, STAGES.findIndex(s => !stars[s.id])))
  const [task, setTask] = useState({ tries: 0, over: '' })  // over: '' | 'won' | 'lost'
  const [hunt, setHunt] = useState({ n: 0, pins: [1], cleared: 0, run: 0, points: 0, lives: LIVES }) // Dọn ky lẻ
  const sound = useGameSounds('bowling:sound', files)
  const me = player.nick || player.name, bot = CAST[byLevel[level]], loose = mode === 'spares', puzzle = mode === 'stages' || loose, at = STAGES[stage]
  const names = mode === 'solo' ? [me] : mode === 'bot' ? [me, bot.icon + ' ' + bot.name] : Array.from({ length: people }, (_, i) => 'Người ' + (i + 1))
  const bestOf = n => Number(read(key('best-' + n))) || 0
  const winsOf = id => Number(read(key('bot-' + id))) || 0

  async function begin(index = stage) {
    let ticket = null
    if (mode === 'solo') {
      if (loading) return
      // Máy chủ mở lượt để chấm kỷ lục chung. Mất mạng vẫn chơi được.
      setLoading(true)
      ticket = await Promise.race([post('bowling/solo', { frames }).catch(() => null), new Promise(done => setTimeout(done, 2500, null))])
      setLoading(false)
    }
    run.current = { ticket, shots: [] }
    lastFirst.current = 1 - lastFirst.current // Đổi người ném trước sau mỗi ván.
    setStage(index)
    setTask({ tries: 0, over: '' })
    setHunt({ n: 0, pins: spareRack(0), cleared: 0, run: 0, points: 0, lives: LIVES })
    setMatch(newMatch({ frames, players: names.length, first: mode === 'bot' ? lastFirst.current : 0 }))
    setRound(n => n + 1)
    setPaused(false)
    setFlight(null); setShared(null); setRecord(false)
    setNews(loose ? 'Dọn hết các ky đang đứng bằng một lần ném.' : puzzle ? STAGES[index].hint : 'Ngắm lệch khỏi ky đầu một chút, vào khe giữa ky 1 và ky 3, dễ được strike hơn.')
    setSay({ mood: 'start', beat: Math.floor(Math.random() * 9) })
  }
  async function start() {
    if (loading) return
    sound.prepare()
    if (mode === 'online') return setOnline(true)
    await begin()
    setPlaying(true)
    window.scrollTo(0, 0)
  }
  const busy = loose ? hunt.lives > 0 && (hunt.n > 0 || flight) : !puzzle && !match.done && (match.n > 0 || flight)
  async function leave() {
    if (busy && !await askUser('Bỏ ván đang chơi để đổi chế độ?')) return
    sound.stop()
    setFlight(null)
    setPlaying(false)
    window.scrollTo(0, 0)
  }
  async function again() { if (!busy || await askUser('Bỏ ván đang chơi và bắt đầu ván mới?')) begin() }
  async function submit(game) {
    if (!game.ticket) return setShared({ error: 'Không kết nối được máy chủ nên ván này không vào bảng chung.' })
    setShared({ busy: true })
    let next
    try { next = await post('bowling/score', { id: game.ticket.id, shots: game.shots }) }
    catch (err) { next = { error: err.status ? err.message : 'Chưa gửi được điểm lên bảng chung.', retry: !err.status } }
    if (run.current === game) setShared(next)
  }

  function fire(shot, mine = true) {
    if (flight) return
    const next = bowl(match, shot, true)
    if (!next) return
    // Gửi số đã làm tròn cho gọn. Máy chủ chấm lại từ đúng những số này.
    if (mode === 'solo') run.current.shots.push([next.shot.x, next.shot.a, next.shot.p, next.shot.s])
    setFlight({ ...next, mine })
  }
  function landed() {
    const { match: next, by, kind, down } = flight, good = kind === 'strike' || kind === 'spare'
    setFlight(null)
    setMatch(next)
    setNews(kind === 'late' ? names[by] + ' hết giờ, mất một lần ném.' : `${names[by]}: ${good || !down || kind === 'split' ? labelOf(flight) : `đổ ${down} ky.`}`)
    if (mode === 'bot') {
      if (next.done) setSay({ mood: next.winners.length > 1 ? 'draw' : next.winners[0] ? 'win' : 'lose', beat: next.n })
      else if (good || kind === 'gutter') setSay({ mood: good === Boolean(by) ? 'good' : 'bad', beat: next.n })
    }
    if (!next.done) return
    const points = totalOf(next.sheet[0]), tie = next.winners.length > 1 && next.winners.includes(0)
    const res = mode === 'solo' ? Number(points >= frames * GOOD) : tie ? 0 : next.winners[0] === 0 ? 1 : -1
    finishGame('bowling', res)
    sound.play(res > 0 || mode === 'local' ? 'win' : 'miss')
    if (mode === 'solo') {
      submit(run.current)
      if (points > bestOf(frames)) { setRecord(true); save(key('best-' + frames), String(points)) }
    }
    if (mode === 'bot' && res > 0) save(key('bot-' + level), String(winsOf(level) + 1))
  }

  // Thử thách: phải dọn hết trong một lần ném, có ba lần thử.
  function fireStage(shot) {
    const clean = !flight && (loose ? hunt.lives > 0 : !task.over) && cleanShot(shot)
    if (!clean) return
    const before = maskOf(loose ? hunt.pins : at.pins), sim = simulate(before, clean, true), down = countOf(before) - countOf(sim.left)
    setFlight({ sim, shot: clean, by: 0, before, left: sim.left, down, mine: true, kind: !sim.left ? 'spare' : down ? 'open' : sim.gutter ? 'gutter' : 'zero' })
  }
  function landedLoose() {
    const won = !flight.left, lives = hunt.lives - (won ? 0 : 1), run = won ? hunt.run + 1 : 0, cleared = hunt.cleared + (won ? 1 : 0)
    const gain = won ? sparePoints(hunt.pins, hunt.run) : 0, points = hunt.points + gain
    setNews(won ? `Dọn sạch! +${gain} điểm${run > 1 ? `, ${run} thế liền` : ''}.` : `Còn ${countOf(flight.left)} ky. ${lives ? `Còn ${lives} mạng.` : ''}`)
    setFlight(null)
    setHunt({ n: hunt.n + 1, pins: lives ? spareRack(cleared, Math.random, hunt.pins) : hunt.pins, cleared, run, points, lives })
    if (won) sound.play('win')
    if (lives) return
    finishGame('bowling', cleared >= 6 ? 1 : -1)
    if (points > bestOf('spares')) { setRecord(true); save(key('best-spares'), String(points)) }
  }
  function landedStage() {
    const tries = task.tries + 1, won = !flight.left
    setFlight(null)
    setTask({ tries, over: won ? 'won' : tries >= TRIES ? 'lost' : '' })
    setNews(won ? '' : `Còn ${countOf(flight.left)} ky. ${at.hint}`)
    if (!won) return
    sound.play('win')
    if (!stars[at.id]) finishGame('bowling', 1) // Mỗi chặng chỉ tính một lần.
    const saved = { ...stars, [at.id]: Math.max(stars[at.id] || 0, stageStars(tries)) }
    setStars(saved)
    save(key('stages'), JSON.stringify(saved))
  }

  // Máy ngắm một lúc rồi ném.
  const botTurn = playing && !paused && mode === 'bot' && !flight && !match.done && match.turn === 1
  useEffect(() => {
    if (!botTurn) return
    const timer = setTimeout(() => fire(botShot(match.standing, level), false), 900 + Math.random() * 600)
    return () => clearTimeout(timer)
  }, [botTurn, match])

  useEffect(() => {
    if (!playing || match.done || puzzle) return
    const onKey = e => {
      if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !document.querySelector('dialog[open]') && !e.target.closest?.('input,select,textarea')) {
        e.preventDefault()
        setPaused(p => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, match.done, puzzle])

  if (online) return <Online sound={sound} choice={{ frames, size }} back={() => { setMode('online'); setOnline(false); window.scrollTo(0, 0) }}/>
  if (!playing) return <StartScreen path="bowling" start={start} label={mode === 'online' ? '🌐 Vào sảnh online' : loading ? 'Đang chuẩn bị…' : undefined}>
    <Choices title="Chế độ" value={mode} onChange={next => loading || setMode(next)} columns={2} options={[
      ['bot', '🤖 Đấu máy', 'Ba mức độ khó'], ['solo', '🎯 Một mình', 'Phá kỷ lục'],
      ['stages', '🧩 Thử thách', `${STAGES.length} thế ky khó`], ['spares', '🧹 Dọn ky lẻ', 'Ba mạng, càng lúc càng khó'], ['local', '👥 Cùng máy', '2–4 người thay phiên'], ['online', '🌐 Chơi online', '2–4 người']]}/>
    {mode === 'bot' && <Choices title="Độ khó" value={level} onChange={setLevel} options={LEVELS.map(l => [l.id, l.name])}/>}
    {mode === 'local' && <Choices title="Số người" value={people} onChange={setPeople} options={[2, 3, 4].map(n => [n, n + ' người'])}/>}
    {mode === 'online' && <Choices title="Số người trong phòng" value={size} onChange={setSize} options={[2, 3, 4].map(n => [n, n + ' người'])}/>}
    {loose ? <p className="entry-note">Mỗi thế ky chỉ được ném một lần. Trượt {LIVES} lần là hết ván. 🏆 Kỷ lục: {bestOf('spares')} điểm</p> : puzzle ? <>
      <div className="entry-choices">
        <h2>Chặng · {Object.values(stars).reduce((a, b) => a + b, 0)}/{STAGES.length * 3} ⭐</h2>
        <div role="group" aria-label="Chặng" className="bw-stages" style={{ '--columns': 3 }}>{STAGES.map((s, i) => {
          const open = i === 0 || stars[s.id] || stars[STAGES[i - 1].id]
          return <button type="button" key={s.id} disabled={!open} aria-pressed={i === stage} onClick={() => setStage(i)}>
            {open ? '' : '🔒 '}{i + 1}. {s.name}<small>{stars[s.id] ? starText(stars[s.id]) : open ? 'Ky ' + s.pins.join(', ') : 'Xong chặng trước'}</small></button>
        })}</div>
      </div>
      <p className="entry-note">Đổ hết ky trong một lần ném. Xong ngay lần đầu được 3 sao.</p>
    </> : <Choices title="Độ dài ván" value={frames} onChange={next => loading || setFrames(next)} options={LENGTHS}/>}
    {mode === 'solo' && <p className="entry-note">🏆 Kỷ lục {frames} lượt: {bestOf(frames)}/{frames * 30} · <a href="/bang-xep-hang/ky-luc">Xem kỷ lục chung</a></p>}
    {mode === 'bot' && <p className="entry-note">🏆 Số ván thắng mức {LEVELS.find(l => l.id === level).name}: {winsOf(level)}</p>}
  </StartScreen>

  const bar = <div className="bw-bar">
    <ModeButton onClick={leave}>⚙ Đổi chế độ</ModeButton>
    {!puzzle && !match.done && <button className="mode-switch" onClick={() => setPaused(p => !p)}>{paused ? '▶ Tiếp tục' : '⏸ Dừng'}</button>}
    <button className="mode-switch" onClick={again}>{puzzle && !loose ? 'Làm lại' : 'Ván mới'}</button>
    <SoundButton sound={sound}/>
  </div>
  if (loose) return <main className="bowling">
    {bar}
    <div className="bw-stage"><div><b>Thế {hunt.cleared + LIVES - hunt.lives + (hunt.lives ? 1 : 0)} · {hunt.points} điểm</b><br/><small>Dọn ky {hunt.pins.join(', ')} trong một lần ném</small></div>
      <span className="bw-tries" role="img" aria-label={`Còn ${hunt.lives} mạng`}>{'❤️'.repeat(hunt.lives)}</span></div>
    <Field id={round + ':' + hunt.n} standing={maskOf(hunt.pins)} by={0} flight={flight} can={hunt.lives > 0} sound={sound} onShot={fireStage} onLanded={landedLoose}>
      {!hunt.lives && <div className="bw-end" role="alert">
        <h2>{hunt.points} điểm</h2>
        <p>Dọn được {hunt.cleared} thế ky. {record ? '🎉 Kỷ lục mới!' : `Kỷ lục: ${bestOf('spares')} điểm.`}</p>
        <button className="primary" onClick={() => begin()}>Chơi lại</button>
      </div>}
    </Field>
    <p className="bw-news" role="status">{news}</p>
  </main>
  if (puzzle) return <main className="bowling">
    {bar}
    <div className="bw-stage"><div><b>Chặng {stage + 1}. {at.name}</b><br/><small>Dọn ky {at.pins.join(', ')} trong một lần ném</small></div>
      <span className="bw-tries" role="img" aria-label={`Còn ${TRIES - task.tries} lần thử`}>{'🎳'.repeat(TRIES - task.tries)}</span></div>
    <Field id={round + ':' + task.tries} standing={maskOf(at.pins)} by={0} flight={flight} can={!task.over} sound={sound} onShot={fireStage} onLanded={landedStage}>
      {task.over && <div className="bw-end" role="alert">
        <h2>{task.over === 'won' ? stage === STAGES.length - 1 ? 'Xong chặng cuối! 🏆' : 'Dọn sạch! 🎉' : 'Hết lượt thử'}</h2>
        <p>{task.over === 'won' ? <><span aria-hidden="true">{starText(stageStars(task.tries))}</span> {stageStars(task.tries)}/3 sao</> : at.hint}</p>
        {task.over === 'won' && stage < STAGES.length - 1 && <button className="primary" onClick={() => begin(stage + 1)}>Chặng sau: {STAGES[stage + 1].name} ▶</button>}
        <button className={task.over === 'lost' ? 'primary' : ''} onClick={() => begin()}>{task.over === 'won' ? 'Chơi lại chặng này' : 'Thử lại'}</button>
      </div>}
    </Field>
    <p className="bw-news" role="status">{news}</p>
  </main>

  const turn = match.done ? null : match.turn
  return <main className="bowling">
    {bar}
    <Score match={match} names={names} turn={turn}/>
    <Field id={round + ':' + match.n} standing={match.standing} by={match.turn} flight={flight} can={!match.done && !botTurn} paused={paused} timed={mode === 'bot' || mode === 'local'}
      note={botTurn ? bot.name + ' đang ngắm…' : ''} sound={sound} onShot={fire} onLanded={landed}>
      {paused && !match.done && <div className="bw-end" role="alert">
        <h2>Đang tạm dừng</h2>
        <p>Nhấn P để tiếp tục ván đấu.</p>
        <button className="primary" onClick={() => setPaused(false)}>▶ Tiếp tục</button>
      </div>}
      {match.done && <div className="bw-end" role="alert">
        <h2>{mode === 'solo' ? totalOf(match.sheet[0]) + ' điểm' : match.winners.length > 1 ? 'Hòa nhau!' : mode === 'bot' ? match.winners[0] ? bot.name + ' thắng!' : 'Bạn thắng! 🏆' : names[match.winners[0]] + ' thắng! 🏆'}</h2>
        <p>{mode === 'solo' ? `${record ? '🎉 Kỷ lục mới! ' : `Kỷ lục: ${bestOf(match.frames)}. `}${stats(match.sheet[0])}.` : names.map((n, p) => `${n}: ${totalOf(match.sheet[p])}`).join(' · ')}</p>
        {mode === 'bot' && <p>Bạn có {stats(match.sheet[0])}.</p>}
        {mode === 'solo' && shared && <p role="status">{shared.busy ? 'Đang ghi vào bảng kỷ lục chung…' : shared.error || (!shared.position ? 'Chưa có điểm nên không vào bảng chung.' : `Hạng ${shared.position} kỷ lục chung ${match.frames} lượt, thành tích ${shared.best} điểm.`)}</p>}
        {shared?.retry && <button onClick={() => submit(run.current)}>Gửi lại điểm</button>}
        <button className="primary" disabled={loading} onClick={() => begin()}>{loading ? 'Đang chuẩn bị…' : 'Chơi lại'}</button>
      </div>}
    </Field>
    <p className="bw-news" role="status">{news}{!match.done && !flight && mode === 'local' && match.n > 0 ? ` Tới lượt ${names[match.turn]}, lượt ${frameAt(match) + 1}.` : ''}</p>
    {mode === 'bot' && <BotSay bot={byLevel[level]} mood={say.mood} beat={say.beat}/>}
    {match.players > 1 && <Sheet match={match} names={names}/>}
  </main>
}
