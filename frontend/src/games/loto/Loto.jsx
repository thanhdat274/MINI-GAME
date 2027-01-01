import React, { useEffect, useMemo, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import StartScreen, { Choices } from '../../StartScreen'
import SoundButton from '../../SoundButton'
import { errorText, post } from '../../site'
import { holdSeat, joinAny, startCode } from '../../rooms'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import { Entering, FindRoom } from '../../RoomLobby'
import Invite from '../ship/Invite'
import { CHECK, READY, advance, check, claim, clean, goals, missing, ready, settings, speeds, start, swap, view, waiting } from './rules.mjs'
import { callText } from './calls.mjs'
import { useAwake, useEffects, useVoice } from './voice'
import { Now, Numbers, Settings, Speed, Ticket, VoiceButton } from './parts'
import Caller, { savedCall } from './Caller'
import './loto.css'

const path = 'lo-to'
const crowd = ['Cô Ba', 'Chú Tư', 'Bà Năm', 'Anh Hai', 'Bé Na', 'Dì Út', 'Bác Tám', 'Cậu Tí', 'Chị Mận', 'Ông Sáu', 'Bé Bi', 'Cô Lụa', 'Chú Bảy', 'Mợ Chín', 'Anh Cò',
  'Chị Sen', 'Bà Mười', 'Bé Tôm', 'Dì Hai', 'Chú Mít', 'Cô Đào', 'Anh Tèo', 'Bác Ba', 'Chị Cúc', 'Bé Bơ', 'Ông Tư', 'Cô Mai', 'Chú Chín', 'Dì Sáu']
function stored() {
  try { const s = JSON.parse(read('loto-setup')); return { ...clean(s), size: [3, 5, 10, 20, 30].includes(s.size) ? s.size : 10, rich: s.rich !== false } }
  catch { return { ...settings, size: 10, rich: true } }
}
// Dấu trên vé chỉ nằm ở máy này. Tải lại trang giữa ván trong phòng thì lấy lại.
function keptMarks(key) {
  try { const s = JSON.parse(sessionStorage.getItem('loto-marks')); return new Set(s.key === key ? s.marks : []) } catch { return new Set() }
}
const several = list => list.length > 3 ? list.slice(0, 3).join(', ') + ` và ${list.length - 3} người nữa` : list.join(', ')

export default function Loto({ player }) {
  const [code, room] = useState(() => startCode('loto'))
  const [page, go] = useState(code ? 'enter' : 'menu'), [kind, choose] = useState('solo')
  const [config, setup] = useState(stored), [resume, setResume] = useState(true)
  const [s, set] = useState(null), [error, warn] = useState(''), [busy, wait] = useState(false), [now, time] = useState(Date.now())
  const [marks, setMarks] = useState(() => new Set()), [note, tell] = useState(''), [paused, setPaused] = useState(false)
  const local = useRef(null), state = useRef(null), offset = useRef(0), seq = useRef(0), pending = useRef(false), request = useRef(), best = useRef(Infinity)
  const held = useRef(0), heard = useRef({}), noteTimer = useRef()
  const voice = useVoice(), sound = useEffects()
  const recordKey = c => 'loto-best:' + JSON.stringify([player.type, player.name, c.tickets, c.goal])

  // Giờ của ván: online theo máy chủ, chơi một mình thì đứng lại khi tạm dừng.
  const clock = () => held.current || Date.now() + offset.current
  function change(v) {
    const next = { ...config, ...v }
    setup(next); save('loto-setup', JSON.stringify(next))
  }
  function hint(text) {
    clearTimeout(noteTimer.current)
    tell(text)
    noteTimer.current = setTimeout(() => tell(''), 4000)
  }
  function menu() {
    seq.current++; local.current = null; state.current = null; held.current = 0; offset.current = 0; best.current = Infinity; pending.current = false
    set(null); go('menu'); wait(false); setPaused(false); holdSeat('loto', ''); room(''); warn(''); tell('')
    window.speechSynthesis?.cancel()
    if (location.search.includes('phong=')) history.replaceState(null, '', '/' + path)
  }
  function update(g) { state.current = g; set(g); time(clock()) }
  function refresh() {
    const g = local.current, t = clock()
    if (!g) return
    advance(g, t)
    update({ ...view(g, 0, t), names: g.names, me: 0, host: 0, wins: g.wins })
  }
  function solo() {
    const n = kind === 'alone' ? 1 : config.size, old = local.current
    offset.current = 0; held.current = 0; setPaused(false)
    const g = start(n, config, Array.from({ length: n - 1 }, (_, i) => i + 1), Date.now(), (old?.match || 0) + 1)
    local.current = Object.assign(g, { names: old?.names || [player.nick || 'Bạn', ...crowd.slice(0, n - 1)], wins: old?.wins || Array(n).fill(0) })
    refresh()
  }
  async function send(op, patch = {}) {
    if (pending.current && !['leave', 'claim'].includes(op)) return
    const old = state.current, id = ++seq.current, sent = Date.now()
    if (op !== 'sync') { pending.current = true; wait(true) }
    try {
      const data = { code, ...(old ? { match: old.match } : { ...clean(config), size: 2 }), ...patch }
      const r = op === 'quick' ? await joinAny('loto', data) : await post('loto/' + op, data)
      if (id !== seq.current) return
      if (r.left === true) return menu() // Hết ván thì `left` là số ô còn thiếu của từng người.
      if (!old) { room(r.code); holdSeat('loto', r.code); history.replaceState(null, '', '/' + path + '?phong=' + r.code) }
      // Lệch giờ với máy chủ: tin lần đo có đường truyền nhanh.
      const trip = Date.now() - sent
      if (trip <= best.current + 40 || Math.abs(r.now - (sent + Date.now()) / 2 - offset.current) > trip) { best.current = Math.min(best.current, trip); offset.current = r.now - (sent + Date.now()) / 2 }
      update(r); warn('')
      if (op === 'claim') judged(r.note)
    } catch (e) {
      if (id !== seq.current) return
      if (!old || [403, 404].includes(e.status)) { menu(); go('online') }
      warn(errorText(e))
    } finally { if (id === seq.current) { pending.current = false; wait(false) } }
  }
  request.current = send

  const seen = useMemo(() => new Set(s?.called), [s?.called?.length, s?.match])
  const own = useMemo(() => s?.auto ? seen : marks, [s?.auto, seen, marks])
  const lack = s?.card ? missing(s.card, s.goal, own) : 9
  const hot = useMemo(() => new Set(s?.card ? waiting(s.card, s.goal, own) : []), [s?.card, s?.goal, own])
  const live = s?.phase === 'play' || s?.phase === 'check'
  const roundKey = s?.match ? (s.code || 'solo') + ':' + s.match : ''

  function tap(n) {
    if (s.auto || !live) return
    const next = new Set(marks)
    if (!next.delete(n)) next.add(n)
    sound.play(next.has(n) ? 'mark' : 'unmark')
    setMarks(next)
    if (s.code) try { sessionStorage.setItem('loto-marks', JSON.stringify({ key: roundKey, marks: [...next] })) } catch { /* Không lưu được thì chỉ mất dấu khi tải lại. */ }
  }
  function judged(result) {
    if (result === 'false') {
      sound.play('wrong')
      // Bỏ các dấu ở số chưa gọi để người chơi thấy mình sai chỗ nào.
      setMarks(m => new Set([...m].filter(n => state.current.called.includes(n))))
      hint('Chưa kín hàng! Bạn không được hô trong 3 số tiếp theo.')
    } else if (result === 'miss') { sound.play('wrong'); hint('Bạn còn sót số đã gọi mà chưa đánh dấu. Dò lại nhanh!') }
  }
  function kinh() {
    const list = [...marks].filter(n => s.card.flat().includes(n))
    if (s.code) return send('claim', { marks: list })
    judged(claim(local.current, 0, list, clock()))
    refresh()
  }
  const act = op => { if (s.code) send(op); else { op === 'swap' ? swap(local.current, 0, clock()) : ready(local.current, 0, clock()); refresh() } }
  function pause(on) {
    const g = local.current
    if (!g || on === Boolean(held.current)) return
    if (on) { held.current = clock(); window.speechSynthesis?.cancel() }
    else { offset.current = held.current - Date.now(); held.current = 0 }
    setPaused(on)
  }

  useEffect(() => { if (page === 'enter' && !state.current) send('join') }, [page])
  useEffect(() => { setMarks(roundKey && s.code ? keptMarks(roundKey) : new Set()); tell('') }, [roundKey])
  useEffect(() => () => clearTimeout(noteTimer.current), [])
  // Phòng online: hỏi lại máy chủ ngay sau khi tới giờ gọi số kế tiếp.
  useEffect(() => {
    if (!s?.code) return
    let stop = false, timer
    async function poll() {
      await request.current('sync')
      if (!stop) timer = setTimeout(poll, delay())
    }
    function delay() {
      const g = state.current
      if (!g || ['lobby', 'end'].includes(g.phase)) return 1200
      const due = g.phase === 'check' ? g.until : g.begin + g.called.length * speeds[g.speed][1]
      return Math.max(120, Math.min(1300, due - clock() + 60))
    }
    timer = setTimeout(poll, 300)
    return () => { stop = true; clearTimeout(timer) }
  }, [s?.code, s?.phase, s?.match])
  const running = s && !['lobby', 'end'].includes(s.phase) && !paused
  useAwake(Boolean(running))
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => local.current ? refresh() : time(clock()), 160)
    const hide = () => { if (document.hidden && local.current) pause(true) }
    document.addEventListener('visibilitychange', hide)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', hide) }
  }, [running])
  useEffect(() => { if (s) window.scrollTo(0, 0) }, [s?.phase === 'lobby', s?.match])

  useEffect(() => {
    if (!s || !live) return
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input,textarea,select,dialog')) return
      if (e.code === 'Space' && !paused && !s.winners.includes(s.me) && !(s.lock > 0)) {
        e.preventDefault()
        kinh()
      } else if (e.key.toLowerCase() === 'p' && !s.code) {
        e.preventDefault()
        pause(!paused)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [s, live, paused, marks])

  // Đọc số mới. Vừa mở lại trang thì chỉ đọc số cuối cùng.
  const count = s?.called?.length || 0, rich = config.rich && s?.speed < 2
  useEffect(() => {
    if (!count || !live) return
    if (heard.current.key === roundKey && heard.current.count === count) return
    heard.current = { key: roundKey, count }
    sound.play('call')
    voice.say(callText(s.called.at(-1), rich), s.speed === 2)
  }, [roundKey, count, live])
  useEffect(() => { if (lack === 1 && s?.phase === 'play') sound.play('near') }, [lack === 1])
  useEffect(() => {
    if (!s) return
    if (s.phase === 'check') { sound.play('kinh'); voice.say('Kinh! Kinh rồi!') }
    if (s.phase !== 'end') return
    const won = s.winners.includes(s.me)
    if (heard.current.over === roundKey) return
    heard.current.over = roundKey
    sound.play(won ? 'win' : 'lose')
    if (won) {
      const key = recordKey(s), old = Number(read(key))
      if (!old || count < old) save(key, String(count))
    }
    if (local.current) {
      s.winners.forEach(i => local.current.wins[i]++)
      if (s.names.length > 1) finishGame('loto', won ? 1 : s.winners.length ? -1 : 0)
      refresh()
    }
  }, [s?.phase, roundKey])

  if (!s && page === 'enter') return <Entering/>
  if (!s && page === 'online') return <main className="loto"><h2>Lô tô online</h2>
    <FindRoom code={code} type={room} busy={busy} request={send} back={menu}>{error && <p role="alert">{error}</p>}</FindRoom></main>
  if (!s && page === 'caller') return <Caller speed={config.speed} rich={config.rich} resume={resume} voice={voice} sound={sound} back={menu}/>
  if (!s) {
    const saved = kind === 'caller' && savedCall(), record = Number(read(recordKey(config)))
    return <StartScreen path={path} start={() => ['online', 'caller'].includes(kind) ? go(kind) : solo()}>
      <Choices title="Cách chơi" value={kind} onChange={choose} columns={2}
        options={[['solo', 'Đấu máy', 'Đua với cả xóm'], ['alone', 'Tự chơi', '1 người'], ['online', 'Online', '2–30 người'], ['caller', 'Người hô', 'Gọi số cho vé giấy']]}/>
      {kind === 'solo' && <Choices title="Số người chơi" value={config.size} onChange={size => change({ size })} options={[3, 5, 10, 20, 30].map(n => [n, String(n)])}/>}
      {saved && <Choices title={`Ván đang gọi dở · ${saved.count}/90 số`} value={resume} onChange={setResume} options={[[true, 'Gọi tiếp'], [false, 'Ván mới']]}/>}
      {kind === 'caller' ? <Speed value={config.speed} change={change}/> : kind === 'online'
        ? <p className="loto-note">Vào sảnh để tìm trận, tạo phòng hoặc nhập mã. Chủ phòng chọn luật trong phòng chờ.</p>
        : <Settings values={config} change={change}/>}
      {voice.ready ? <Choices title="Giọng gọi số" value={config.rich} onChange={rich => change({ rich })}
        options={[[true, 'Hô có vần', 'Trừ tốc độ Nhanh'], [false, 'Chỉ đọc số', 'Ngắn gọn']]}/>
        : <p className="loto-note">Thiết bị này chưa có giọng đọc tiếng Việt. Số vừa gọi vẫn hiện to kèm tiếng báo.</p>}
      {record > 0 && ['solo', 'alone'].includes(kind) && <p className="loto-note">🏅 Kỷ lục của bạn: Kinh sau {record} số</p>}
    </StartScreen>
  }

  const { phase, names, host, me } = s, boss = host === me, end = phase === 'end'
  const named = i => i === me ? 'Bạn' : names[i]
  const leave = async () => {
    if (['lobby', 'end'].includes(phase) || await askUser(s.code ? 'Rời phòng giữa ván sẽ tính là thua. Vẫn rời?' : 'Bỏ ván đang chơi?')) s.code ? send('leave') : menu()
  }
  const exit = <ModeButton onClick={leave}>{s.code ? 'Rời phòng' : '⚙ Đổi chế độ'}</ModeButton>
  const alert = error && <p role="alert" className="loto-error">{error}</p>
  if (phase === 'lobby') return <main className="loto loto-lobby">
    {alert}
    <h2>Phòng {s.code}</h2>
    <Invite code={s.code} path={path} people={names.map((name, i) => ({ name, tag: s.wins[i] > 0 && '🏆 ' + s.wins[i] }))} host={host} me={me} size={30} busy={busy} change={boss ? v => send('configure', v) : undefined}
      rules={[['Vé mỗi người', s.tickets, [1, 2, 3].map(n => [n, n + ' vé']), 'tickets'], ['Luật Kinh', s.goal, goals.map((g, i) => [i + 1, g[0]]), 'goal'], ['Tự đánh dấu', s.auto, true, 'auto'],
        ['Tốc độ gọi', s.speed, speeds.map((v, i) => [i, v[0] + ' · ' + v[1] / 1000 + ' giây']), 'speed'], ['Người tối thiểu', s.size, [2, 5, 10, 20, 30].map(n => [n, n + ' người']), 'size']]} note="Thiếu người thì máy bù chỗ trống."/>
    {boss ? <button className="primary" disabled={names.length < 2 || busy} onClick={() => send('start')}>{names.length < 2 ? 'Chờ thêm một người' : 'Phát vé'}</button>
      : <p className="loto-note">Đợi chủ phòng phát vé.</p>}
    {exit}
  </main>

  const gap = speeds[s.speed][1], prep = phase === 'ready'
  const part = prep ? (s.begin - now) / READY : phase === 'check' ? (s.until - now) / CHECK : live ? (s.begin + count * gap - now) / gap : 0
  const isReady = s.ready.includes(me), won = s.winners.includes(me)
  const mineWin = check(s.card, s.goal, seen).find(t => !t.left)?.rows || []
  const rest = names.length - s.bots.length
  const status = prep ? null : lack === 0 ? 'Kín rồi! Hô Kinh ngay!' : lack === 1 ? 'Chờ số ' + [...hot].join(', ') : `Còn thiếu ${lack} số`
  return <main className={'loto loto-play' + (end ? ' over' : '')}>
    {alert}
    <div className="loto-tools"><b>{s.code ? 'Phòng ' + s.code : names.length > 1 ? names.length + ' người' : 'Tự chơi'} · {goals[s.goal - 1][0]}</b>
      {!s.code && live && <button type="button" className="sound-toggle" aria-label={paused ? 'Chơi tiếp' : 'Tạm dừng'} onClick={() => pause(!paused)}>{paused ? '▶' : '⏸'}</button>}
      <VoiceButton voice={voice}/><SoundButton sound={sound}/></div>
    <div className="loto-top">
      <Now called={s.called} rich={rich} part={Math.max(0, Math.min(1, part))}>{prep ? `Gọi số sau ${Math.max(1, Math.ceil((s.begin - now) / 1000))} giây` : 'Chuẩn bị…'}</Now>
      {['check', 'end'].includes(phase) && <section className={'loto-result' + (won ? ' won' : '')} role="status">
        <h2>{!s.winners.length ? 'Hết 90 số, không ai Kinh' : end ? (won ? '🏆 Bạn Kinh rồi!' : '🏆 ' + several(s.winners.map(named)) + ' Kinh!') : '📣 ' + several(s.winners.map(named)) + ' hô KINH!'}</h2>
        <p>{phase === 'check' ? 'Đang dò vé. Ai cũng kín ở số này thì hô ngay!' : won ? `Kín sau ${count} số.${s.winners.length > 1 ? ' Cùng Kinh: ' + several(s.winners.filter(i => i !== me).map(named)) + '.' : ''}`
          : !s.auto && mineWin.length ? 'Vé của bạn cũng đã kín mà chưa kịp hô!' : `Bạn còn thiếu ${missing(s.card, s.goal, seen)} số.`}</p>
        <div className="loto-shown">{s.shown.filter(w => w.i !== me).slice(0, 2).map(w => { const at = Math.floor(w.rows[0] / 3) * 3
          return <Ticket key={w.i} rows={w.card.slice(at, at + 3)} index={0} tag={names[w.i]} tone={(w.i + s.match) % 5} marks={seen} win={w.rows.map(r => r - at)}/> })}</div>
        {end && <div className="loto-actions">{boss ? <>
          <button className="primary" disabled={busy} onClick={() => s.code ? send('start') : solo()}>Chơi lại</button>
          {s.code && <button disabled={busy} onClick={() => send('lobby')}>Về phòng chờ</button>}</> : <p className="loto-note">Chờ chủ phòng mở ván mới.</p>}</div>}
      </section>}
    </div>
    <div className="loto-table">
      <div className="loto-tickets">{Array.from({ length: s.tickets }, (_, t) => <Ticket key={t} index={t} rows={s.card.slice(t * 3, t * 3 + 3)} tone={(t + s.match) % 5}
        marks={own} called={seen} hot={live && !paused ? hot : null} win={end || won ? mineWin.filter(r => Math.floor(r / 3) === t).map(r => r % 3) : []} tap={!s.auto && live && !won ? tap : null}/>)}</div>
      <aside className="loto-side">
        {s.near.length > 0 && !end && <p className="loto-near">🔥 Đang chờ: {several(s.near.map(i => names[i]))}</p>}
        {s.foul && !end && count - s.foul.count < 3 && <p className="loto-foul">🙈 {named(s.foul.i)} vừa hô nhầm</p>}
        <Numbers called={s.called}/>
        {names.length > 1 && <details className="loto-numbers"><summary>{names.length} người chơi</summary>
          <ul className="loto-people">{names.map((n, i) => ({ n, i, left: s.left?.[i] })).sort((a, b) => (a.left ?? 0) - (b.left ?? 0) || a.i - b.i).map(({ n, i, left }) =>
            <li key={i} className={i === me ? 'me' : ''}>{n}{s.wins[i] > 0 && <b> 🏆{s.wins[i]}</b>}{end && <small>{left ? 'thiếu ' + left : 'kín'}</small>}</li>)}</ul></details>}
        {exit}
      </aside>
    </div>
    {paused && <div className="loto-pause"><button className="primary" onClick={() => pause(false)}>▶ Chơi tiếp</button></div>}
    {!end && <div className="loto-dock">
      {(note || status) && <p role="status" className={note ? 'bad' : lack < 2 ? 'hot' : ''}>{note || (s.lock ? `Hô nhầm: chờ ${s.lock} số nữa mới được hô` : status)}</p>}
      {prep ? <div className="loto-actions">
        <button disabled={isReady || busy} onClick={() => act('swap')}>🔄 Đổi vé</button>
        <button className="primary" disabled={isReady || busy} onClick={() => act('ready')}>{isReady ? `Đợi mọi người ${s.ready.length}/${rest}` : 'Gọi số luôn'}</button>
      </div> : <button className={'loto-kinh' + (lack === 0 && !won ? ' go' : '')} disabled={paused || won || s.lock > 0} onClick={kinh}>{won ? 'Đã Kinh!' : 'KINH!'}</button>}
    </div>}
  </main>
}
