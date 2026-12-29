import React, { useEffect, useRef, useState } from 'react'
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
import { LEVELS, PERFECT, RANGES, RULES, botShot, ruleNote, innersOf, newMatch, rangeOf, shoot, totalOf } from './rules.mjs'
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
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [online, setOnline] = useState(() => Boolean(inviteCode() || hasSeat()))
  const [match, setMatch] = useState(() => newMatch())
  const [flight, setFlight] = useState(null)
  const [news, setNews] = useState('')
  const [say, setSay] = useState({ mood: 'start', beat: 0 })
  const [record, setRecord] = useState(false)
  const lastFirst = useRef(1)
  const round = useRef(null)                    // Lượt Tính điểm: { ticket, shots }
  useEffect(() => { let active = true; post('archery/gear').then(g => active && setGear(g), () => {}); return () => { active = false } }, [])
  const sound = useGameSounds('archery:sound', files)
  const bot = CAST[byLevel[level]]
  const names = mode === 'solo' ? [player.nick || player.name] : mode === 'bot' ? [player.nick || player.name, bot.icon + ' ' + bot.name] : ['Người 1', 'Người 2']
  const key = id => JSON.stringify(['archery-v1', player.type, player.name, id])
  const bestOf = id => Number(read(key(id))) || 0
  const wonOf = id => Number(read(key('bot-' + id))) || 0

  // Máy chủ phát gió cho lượt Tính điểm. Mất mạng thì vẫn chơi được, chỉ không vào bảng kỷ lục chung.
  async function begin() {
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
    setMatch(newMatch({ range, rule: mode === 'solo' ? 'solo' : rule, seed: ticket ? ticket.seed : Math.floor(Math.random() * 1e9), first: mode === 'solo' ? 0 : lastFirst.current }))
    setFlight(null)
    setRecord(false)
    setNews(rangeOf(range).gust ? 'Nhìn cờ và chỉ số gió, ngắm lệch về phía ngược gió.' : 'Trong nhà không có gió, cứ ngắm thẳng tâm.')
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
  function leave() {
    if (busy && !window.confirm('Bỏ trận đang chơi để đổi chế độ?')) return
    sound.stop()
    setFlight(null)
    setPlaying(false)
    window.scrollTo(0, 0)
  }
  function again() { if (!busy || window.confirm('Bỏ trận đang chơi và bắt đầu trận mới?')) begin() }

  function fire(shot, mine = true) {
    if (flight) return
    const next = shoot(match, shot)
    if (!next) return
    if (mode === 'solo') round.current.shots[match.n] = shot
    setFlight({ ...next, shot, by: match.turn, mine })
  }
  function landed() {
    const { match: next, hit, by, ended } = flight
    setFlight(null)
    setMatch(next)
    setNews(ended ? endNews(next, ended, names) : hit.x === null ? names[by] + ' hết giờ, mất một mũi.' : `${names[by]}: ${hit.score ? hit.score + ' điểm' : 'trượt bia'}.`)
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
    if (mode === 'bot' && good) save(key('bot-' + level), String(wonOf(level) + 1))
  }

  // Máy ngắm một lúc rồi bắn.
  const botTurn = playing && mode === 'bot' && !flight && !match.done && match.turn === 1
  useEffect(() => {
    if (!botTurn) return
    const timer = setTimeout(() => fire(botShot(match, level), false), 1100 + Math.random() * 800)
    return () => clearTimeout(timer)
  }, [botTurn, match])

  if (online) return <Online sound={sound} choice={{ range, rule, team: size === 2 }} back={() => { setMode('online'); setOnline(false); window.scrollTo(0, 0) }}/>
  if (!playing) return <StartScreen path="ban-cung" start={start} label={mode === 'online' ? '🌐 Vào sảnh online' : loading ? 'Đang chuẩn bị…' : undefined}>
    <Choices title="Chế độ" value={mode} onChange={next => loading || setMode(next)} columns={2} options={[
      ['bot', '🤖 Đấu máy', 'Lần lượt từng mũi'], ['solo', '🎯 Tính điểm', `15 mũi, phá kỷ lục`],
      ['local', '👥 Cùng máy', 'Hai người thay phiên'], ['online', '🌐 Chơi online', 'Tìm trận hoặc mời bạn']]}/>
    {mode === 'bot' && <Choices title="Độ khó" value={level} onChange={setLevel} options={LEVELS.map(l => [l.id, l.name])}/>}
    {mode === 'online' && <Choices title="Thể thức" value={size} onChange={setSize} options={[[1, '1 – 1', 'Đấu tay đôi'], [2, '2 – 2', 'Đấu đội, thiếu người có máy']]}/>}
    <Choices title="Cự ly" value={range} onChange={next => loading || setRange(next)} columns={2} options={RANGES.map(r => [r.id, r.name, r.note])}/>
    {mode !== 'solo' && <Choices title="Luật tính thắng" value={rule} onChange={setRule} options={RULES.map(([id, name]) => [id, name, ruleNote(id, mode === 'online' ? size : 1)])}/>}
    {mode === 'solo' && <p className="entry-note">🏆 Kỷ lục {rangeOf(range).name}: {bestOf(range)}/{PERFECT} · <a href="/bang-xep-hang/ky-luc">Xem kỷ lục chung</a></p>}
    {mode === 'bot' && <p className="entry-note">🏆 Số trận thắng mức {LEVELS.find(l => l.id === level).name}: {wonOf(level)}</p>}
    <p className="entry-note"><a href="/cua-hang">🏹 Đổi mẫu cung và mũi tên ở Cửa hàng</a></p>
  </StartScreen>

  const can = !match.done && !botTurn
  return <main className="archery">
    <div className="ac-bar">
      <button className="mode-switch" onClick={leave}>⚙ Đổi chế độ</button>
      <button className="mode-switch" onClick={again}>Ván mới</button>
      <SoundButton sound={sound}/>
    </div>
    <Score match={match} names={names} turn={match.done ? null : match.turn}/>
    <Field match={match} flight={flight} can={can} timed={mode !== 'solo'} gears={mode === 'local' ? [gear, gear] : [gear]} sound={sound} onShot={fire} onLanded={landed}>
      {match.done && <div className="ac-end" role="alert">
        <h2>{mode === 'solo' ? `${match.points[0]}/${PERFECT} điểm` : mode === 'bot' ? match.winner ? bot.name + ' thắng!' : 'Bạn thắng! 🏆' : names[match.winner] + ' thắng! 🏆'}</h2>
        <p>{mode === 'solo' ? (record ? '🎉 Kỷ lục mới! ' : `Kỷ lục: ${bestOf(match.range)}. `) + `${innersOf(match, 0)} mũi trúng vòng X.`
          : `Tỉ số ${match.points[0]} – ${match.points[1]}` + (match.rule === 'set' ? ` · Tổng điểm ${totalOf(match, 0)} – ${totalOf(match, 1)}` : '') + (match.ends.at(-1).off ? ' · Thắng nhờ mũi phân định' : '')}</p>
        {mode === 'solo' && shared && <p role="status">{shared.busy ? 'Đang ghi vào bảng kỷ lục chung…' : shared.error || (!shared.position ? 'Chưa có điểm nên không vào bảng chung.' : `Hạng ${shared.position} kỷ lục chung ${rangeOf(match.range).name}, thành tích ${shared.best} điểm.`)}</p>}
        {shared?.retry && <button onClick={() => submit(round.current)}>Gửi lại điểm</button>}
        <button className="primary" disabled={loading} onClick={begin}>{loading ? 'Đang chuẩn bị…' : 'Chơi lại'}</button>
      </div>}
    </Field>
    <p className="ac-news" role="status">{news}</p>
    {mode === 'bot' && <BotSay bot={byLevel[level]} mood={say.mood} beat={say.beat}/>}
    <Sheet match={match} names={names}/>
  </main>
}
