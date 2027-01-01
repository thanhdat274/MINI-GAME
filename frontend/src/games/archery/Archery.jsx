import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { CAST, byLevel } from '../../bots.mjs'
import { finishGame } from '../../results'
import { read, save } from '../../storage'
import BotSay from '../../site/BotSay'
import { post } from '../../site'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import useGameSounds from '../../useGameSounds'
import Field, { Score, Sheet, endNews } from './Field'
import Online, { hasSeat, inviteCode } from './Room'
import { CAREER, LEVELS, PERFECT, RANGES, RULES, botShot, careerStars, ruleNote, innersOf, newMatch, rangeOf, shoot, totalOf } from './rules.mjs'
import { files } from './sound.mjs'
import './archery.css'

const GOOD = 120 // Tính điểm một mình: từ mức này coi là đạt.

export default function Archery({ player }) {
  const [mode, setMode] = useState('bot')
  const [level, setLevel] = useState('easy')
  const [range, setRange] = useState('r18')
  const [rule, setRule] = useState('set')
  const [size, setSize] = useState(1)           // Số người mỗi bên khi chơi online.
  const [gear, setGear] = useState({})          // Mẫu cung tên đã mua đang dùng.
  const [loading, setLoading] = useState(false)
  const [shared, setShared] = useState(null)    // Kỷ lục chung: { busy } | { best, position } | { error, retry }
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [online, setOnline] = useState(() => Boolean(inviteCode() || hasSeat()))
  const [match, setMatch] = useState(() => newMatch())
  const [flight, setFlight] = useState(null)
  const [news, setNews] = useState('')
  const [say, setSay] = useState({ mood: 'start', beat: 0 })
  const [record, setRecord] = useState(false)
  // Sự nghiệp: số sao của từng chặng, chặng đang chọn là chặng đầu tiên chưa thắng.
  const careerKey = JSON.stringify(['archery-v1', player.type, player.name, 'career'])
  const [stars, setStars] = useState(() => { try { return JSON.parse(read(careerKey)) || {} } catch { return {} } })
  const [stage, setStage] = useState(() => Math.max(0, CAREER.findIndex(s => !stars[s.id])))
  const foe = CAREER[stage]
  const lastFirst = useRef(1)
  const round = useRef(null)                    // Lượt Tính điểm: { ticket, shots }
  useEffect(() => { let active = true; post('archery/gear').then(g => active && setGear(g), () => {}); return () => { active = false } }, [])
  const sound = useGameSounds('archery:sound', files)
  const bot = CAST[byLevel[level]]
  const names = mode === 'solo' ? [player.nick || player.name] : mode === 'bot' ? [player.nick || player.name, bot.icon + ' ' + bot.name] : mode === 'career' ? [player.nick || player.name, foe.icon + ' ' + foe.foe] : ['Người 1', 'Người 2']
  const key = id => JSON.stringify(['archery-v1', player.type, player.name, id])
  const bestOf = id => Number(read(key(id))) || 0
  const wonOf = id => Number(read(key('bot-' + id))) || 0

  // Máy chủ phát gió cho lượt Tính điểm. Mất mạng thì vẫn chơi được, chỉ không vào bảng kỷ lục chung.
  async function begin(index = stage) {
    let ticket = null
    if (mode === 'solo') {
      if (loading) return
      setLoading(true)
      ticket = await Promise.race([post('archery/solo', { range }).catch(() => null), new Promise(done => setTimeout(done, 2500, null))])
      setLoading(false)
    }
    round.current = { ticket, shots: [] }
    setShared(null)
    lastFirst.current = 1 - lastFirst.current // Đổi người bắn trước sau mỗi trận.
    const at = mode === 'career' ? CAREER[index] : { range, rule: mode === 'solo' ? 'solo' : rule }
    setStage(index)
    setMatch(newMatch({ range: at.range, rule: at.rule, seed: ticket ? ticket.seed : Math.floor(Math.random() * 1e9), first: mode === 'solo' ? 0 : lastFirst.current }))
    setFlight(null)
    setPaused(false)
    setRecord(false)
    setNews((mode === 'career' ? `${at.place}: ${at.note} ` : '') + (rangeOf(at.range).gust ? 'Nhìn cờ và chỉ số gió, ngắm lệch về phía ngược gió.' : 'Trong nhà không có gió, cứ ngắm thẳng tâm.'))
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
  async function submit(run) {
    if (!run.ticket) return setShared({ error: 'Không kết nối được máy chủ nên lượt này không vào bảng chung.' })
    setShared({ busy: true })
    let next
    try { next = await post('archery/score', { id: run.ticket.id, shots: run.shots }) }
    catch (err) { next = { error: err.status ? err.message : 'Chưa gửi được điểm lên bảng chung.', retry: !err.status } }
    if (round.current === run) setShared(next)
  }
  const busy = !match.done && (match.n > 0 || flight)
  async function leave() {
    if (busy && !await askUser('Bỏ trận đang chơi để đổi chế độ?')) return
    sound.stop()
    setFlight(null)
    setPlaying(false)
    window.scrollTo(0, 0)
  }
  async function again() { if (!busy || await askUser('Bỏ trận đang chơi và bắt đầu trận mới?')) begin() }

  function fire(shot, mine = true) {
    if (flight) return
    const next = shoot(match, shot)
    if (!next) return
    if (mode === 'solo') round.current.shots[match.n] = shot
    setFlight({ ...next, shot, by: match.turn, mine })
  }
  function correction(hit) {
    if (hit.x === null || hit.score >= 10) return ''
    const horizontal = Math.abs(hit.x) >= Math.abs(hit.y)
    const direction = horizontal ? (hit.x > 0 ? 'trái' : 'phải') : (hit.y > 0 ? 'xuống' : 'lên')
    return ' Chỉnh ' + direction + (hit.score >= 8 ? ' một chút.' : '.')
  }
  function landed() {
    const { match: next, hit, by, ended } = flight
    setFlight(null)
    setMatch(next)
    setNews((ended ? endNews(next, ended, names) : hit.x === null ? names[by] + ' hết giờ, mất một mũi.' : `${names[by]}: ${hit.score ? hit.score + ' điểm' : 'trượt bia'}.`) + (by === 0 && !next.done && mode !== 'local' && match.range !== 'move' ? correction(hit) : ''))
    if (mode === 'bot') {
      if (next.done) setSay({ mood: next.winner ? 'win' : 'lose', beat: next.n })
      else if (hit.score >= 10 || hit.score < 5) setSay({ mood: (hit.score >= 10) === Boolean(by) ? 'good' : 'bad', beat: next.n })
    }
    if (!next.done) return
    const good = mode === 'solo' ? next.points[0] >= GOOD : mode === 'local' || !next.winner
    finishGame('archery', good ? 1 : mode === 'solo' ? 0 : -1)
    sound.play(good ? 'win' : 'miss')
    if (mode === 'solo') submit(round.current)
    if (mode === 'solo' && next.points[0] > bestOf(next.range)) { setRecord(true); save(key(next.range), String(next.points[0])) }
    if (mode === 'career' && good) setStars(old => {
      const saved = { ...old, [foe.id]: Math.max(old[foe.id] || 0, careerStars(next)) }
      save(careerKey, JSON.stringify(saved))
      return saved
    })
    if (mode === 'bot' && good) save(key('bot-' + level), String(wonOf(level) + 1))
  }

  // Máy ngắm một lúc rồi bắn.
  const versus = mode === 'bot' || mode === 'career'
  const botTurn = playing && !paused && versus && !flight && !match.done && match.turn === 1
  useEffect(() => {
    if (!botTurn) return
    const timer = setTimeout(() => fire(botShot(match, mode === 'career' ? foe.spread : level), false), 1100 + Math.random() * 800)
    return () => clearTimeout(timer)
  }, [botTurn, match])

  useEffect(() => {
    if (!playing || match.done) return
    const onKey = e => {
      if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !document.querySelector('dialog[open]') && !e.target.closest?.('input,select,textarea')) {
        e.preventDefault()
        setPaused(p => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, match.done])

  if (online) return <Online sound={sound} choice={{ range, rule, team: size === 2 }} back={() => { setMode('online'); setOnline(false); window.scrollTo(0, 0) }}/>
  if (!playing) return <StartScreen path="ban-cung" start={start} label={mode === 'online' ? '🌐 Vào sảnh online' : loading ? 'Đang chuẩn bị…' : undefined}>
    <Choices title="Chế độ" value={mode} onChange={next => loading || setMode(next)} columns={2} options={[
      ['bot', '🤖 Đấu máy', 'Lần lượt từng mũi'], ['solo', '🎯 Tính điểm', `15 mũi, phá kỷ lục`],
      ['career', '🏅 Sự nghiệp', 'Từ sân làng tới Olympic'], ['local', '👥 Cùng máy', 'Hai người thay phiên'], ['online', '🌐 Chơi online', 'Tìm trận hoặc mời bạn']]}/>
    {mode === 'bot' && <Choices title="Độ khó" value={level} onChange={setLevel} options={LEVELS.map(l => [l.id, l.name])}/>}
    {mode === 'online' && <Choices title="Thể thức" value={size} onChange={setSize} options={[[1, '1 – 1', 'Đấu tay đôi'], [2, '2 – 2', 'Đấu đội, thiếu người có máy']]}/>}
    {mode === 'career' && <>
      <div className="entry-choices">
        <h2>Chặng đường · {Object.values(stars).reduce((a, b) => a + b, 0)}/{CAREER.length * 3} ⭐</h2>
        <div role="group" aria-label="Chặng đường" className="ac-career" style={{ '--columns': 2 }}>{CAREER.map((s, i) => {
          const open = i === 0 || stars[CAREER[i - 1].id]
          return <button type="button" key={s.id} disabled={!open} aria-pressed={i === stage} onClick={() => setStage(i)}>
            {open ? s.icon : '🔒'} {i + 1}. {s.place}<small>{stars[s.id] ? '★'.repeat(stars[s.id]) + '☆'.repeat(3 - stars[s.id]) : open ? 'Gặp ' + s.foe : 'Thắng chặng trước'}</small></button>
        })}</div>
      </div>
      <p className="entry-note">{foe.icon} {foe.foe}: {foe.note} {rangeOf(foe.range).name} · {RULES.find(([id]) => id === foe.rule)[1]}</p>
    </>}
    {mode !== 'career' && <Choices title="Cự ly" value={range} onChange={next => loading || setRange(next)} columns={2} options={RANGES.map(r => [r.id, r.name, r.note])}/>}
    {mode !== 'solo' && mode !== 'career' && <Choices title="Luật tính thắng" value={rule} onChange={setRule} options={RULES.map(([id, name]) => [id, name, ruleNote(id, mode === 'online' ? size : 1)])}/>}
    {mode === 'solo' && <p className="entry-note">🏆 Kỷ lục {rangeOf(range).name}: {bestOf(range)}/{PERFECT} · <a href="/bang-xep-hang/ky-luc">Xem kỷ lục chung</a></p>}
    {mode === 'bot' && <p className="entry-note">🏆 Số trận thắng mức {LEVELS.find(l => l.id === level).name}: {wonOf(level)}</p>}
    <p className="entry-note entry-link"><a href="/cua-hang">🏹 Đổi mẫu cung và mũi tên ở Cửa hàng</a></p>
  </StartScreen>

  const can = !match.done && !botTurn
  return <main className="archery">
    <div className="ac-bar">
      <ModeButton onClick={leave}>⚙ Đổi chế độ</ModeButton>
      {!match.done && <button className="mode-switch" onClick={() => setPaused(p => !p)}>{paused ? '▶ Tiếp tục' : '⏸ Dừng'}</button>}
      <button className="mode-switch" onClick={again}>Ván mới</button>
      <SoundButton sound={sound}/>
    </div>
    <Score match={match} names={names} turn={match.done ? null : match.turn}/>
    <Field match={match} flight={flight} can={can} paused={paused} timed={mode !== 'solo'} gears={mode === 'local' ? [gear, gear] : [gear]} sound={sound} onShot={fire} onLanded={landed}>
      {paused && !match.done && <div className="ac-end" role="alert">
        <h2>Đang tạm dừng</h2>
        <p>Nhấn P để tiếp tục trận đấu.</p>
        <button className="primary" onClick={() => setPaused(false)}>▶ Tiếp tục</button>
      </div>}
      {match.done && <div className="ac-end" role="alert">
        <h2>{mode === 'solo' ? `${match.points[0]}/${PERFECT} điểm` : versus ? match.winner ? (mode === 'career' ? foe.foe : bot.name) + ' thắng!' : mode === 'career' && stage === CAREER.length - 1 ? 'Huy chương vàng Olympic! 🥇' : 'Bạn thắng! 🏆' : names[match.winner] + ' thắng! 🏆'}</h2>
        <p>{mode === 'solo' ? (record ? '🎉 Kỷ lục mới! ' : `Kỷ lục: ${bestOf(match.range)}. `) + `${innersOf(match, 0)} mũi trúng vòng X.`
          : `Tỉ số ${match.points[0]} – ${match.points[1]}` + (match.rule === 'set' ? ` · Tổng điểm ${totalOf(match, 0)} – ${totalOf(match, 1)}` : '') + (match.ends.at(-1).off ? ' · Thắng nhờ mũi phân định' : '')}</p>
        {mode === 'career' && <p>{match.winner ? 'Thử lại chặng này nhé.' : <><span aria-hidden="true">{'★'.repeat(careerStars(match)) + '☆'.repeat(3 - careerStars(match))}</span> {careerStars(match)}/3 sao. {careerStars(match) < 3 && `Trung bình ${careerStars(match) + 7} điểm mỗi mũi được ${careerStars(match) + 1} sao.`}</>}</p>}
        {mode === 'solo' && shared && <p role="status">{shared.busy ? 'Đang ghi vào bảng kỷ lục chung…' : shared.error || (!shared.position ? 'Chưa có điểm nên không vào bảng chung.' : `Hạng ${shared.position} kỷ lục chung ${rangeOf(match.range).name}, thành tích ${shared.best} điểm.`)}</p>}
        {shared?.retry && <button onClick={() => submit(round.current)}>Gửi lại điểm</button>}
        <button className="primary" disabled={loading} onClick={() => begin()}>{loading ? 'Đang chuẩn bị…' : 'Chơi lại'}</button>
        {mode === 'career' && !match.winner && stage < CAREER.length - 1 && <button className="primary" onClick={() => begin(stage + 1)}>Chặng sau: {CAREER[stage + 1].place} ▶</button>}
      </div>}
    </Field>
    <p className="ac-news" role="status">{news}</p>
    {mode === 'bot' && <BotSay bot={byLevel[level]} mood={say.mood} beat={say.beat}/>}
    <Sheet match={match} names={names}/>
  </main>
}
