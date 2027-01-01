import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { post, errorText } from '../../site'
import { holdSeat, joinAny, startCode } from '../../rooms'
import { askUser } from '../../ask'
import StartScreen, { Choices } from '../../StartScreen'
import { Entering, FindRoom } from '../../RoomLobby'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import Invite from '../ship/Invite'
import { BACK, BIKES, BRAKE, FRONT, GAS, MAX_UP, MODES, NITRO, ONLINE, STAGES, THEMES, TPS, UPGRADES, coinTotal, rank, starsOf, teamOf, upgradeCost } from './rules.mjs'
import { createRun } from './engine.mjs'
import { painter, TEAMS } from './draw.mjs'
import { createSound } from './sound.mjs'
import { better, levelsOf, loadGarage, nextStage, saveGarage, takeBike, unlocked, upgrade } from './save.mjs'
import './moto.css'

const path = 'dua-xe-dia-hinh', TITLE = 'Đua xe địa hình'
const KEYS = { ArrowUp: GAS, KeyW: GAS, ArrowDown: BRAKE, KeyS: BRAKE, ArrowLeft: BACK, KeyA: BACK, ArrowRight: FRONT, KeyD: FRONT, Space: NITRO }
const PADS = [[BACK, '↶', 'Ngả sau'], [FRONT, '↷', 'Chúi trước'], [NITRO, '🔥', 'Nitro'], [BRAKE, '🛑', 'Phanh'], [GAS, '⛽', 'Ga']]
const LEVELS = [[.15, 'Dễ'], [.5, 'Vừa'], [.95, 'Khó']]
const clockText = ticks => { const s = Math.max(0, ticks) / TPS; return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') }
const said = { crash: () => '💥 Ngã xe!', wheelie: e => `Bốc đầu +${e.points}`, air: e => `Bay xa +${e.points}`,
  back: e => `${e.count > 1 ? e.count + ' vòng lộn sau' : 'Lộn sau'} +${e.points}`, front: e => `${e.count > 1 ? e.count + ' vòng lộn trước' : 'Lộn trước'} +${e.points}` }
const scoreOf = (mode, s) => mode === 'coins' ? `${s.coins} xu` : mode === 'tricks' ? `${s.score} điểm` :
  s.left ? 'Bỏ cuộc' : ['race', 'team', 'adventure'].includes(mode) && s.done && !s.out ? clockText(s.done) : `${Math.floor(s.far)} m`

function Garage({ garage, change }) {
  const levels = levelsOf(garage)
  return <details className="moto-garage">
    <summary>🔧 Xe: <b>{BIKES[garage.bike].name}</b> · 🪙 {garage.coins}</summary>
    <div className="moto-bikes" role="group" aria-label="Chọn xe">{BIKES.map((b, i) => {
      const own = garage.own.includes(i)
      return <button type="button" key={b.name} aria-pressed={garage.bike === i} disabled={!own && garage.coins < b.price} onClick={() => change(takeBike(garage, i))}>
        <i style={{ background: b.color }}/>{b.name}<small>{b.note}{!own && ` · 🔒 ${b.price} xu`}</small></button>
    })}</div>
    <p>Nâng cấp {BIKES[garage.bike].name}, chỉ dùng khi chơi một mình</p>
    <div className="moto-bikes" role="group" aria-label="Nâng cấp xe">{UPGRADES.map((u, i) => {
      const full = levels[i] >= MAX_UP, cost = upgradeCost(levels[i])
      return <button type="button" key={u.id} disabled={full || garage.coins < cost} onClick={() => change(upgrade(garage, i))}>
        {u.icon} {u.name}<small>Cấp {levels[i]}/{MAX_UP}{full ? ' · Tối đa' : ` · 🪙 ${cost}`}</small></button>
    })}</div>
  </details>
}

// Đường đua, bảng thông số và nút lái. `live` chứa ván đang chạy, `clock` là giờ của ván.
function Track({ live, clock, sound, onDone, over, paused, onPause, onRestart }) {
  const canvas = useRef(), pads = useRef(), held = useRef(new Map()), keys = useRef(0), done = useRef(onDone)
  const hooks = useRef({ onPause, onRestart }); hooks.current = { onPause, onRestart }
  const [view, show] = useState(null)
  done.current = onDone
  const heard = useRef(sound); heard.current = sound
  useEffect(() => {
    pads.current?.scrollIntoView({ block: 'nearest' }) // Màn ngang thấp: kéo cho thấy cả đường đua lẫn nút lái.
    const pen = painter(canvas.current), noise = createSound()
    let frame, before = performance.now(), run, seen, beat, coins, crash, next = 0, note = null, ended
    const play = (name, touch) => { if (heard.current.enabled) noise.play(name); if (touch) heard.current.play(touch) }
    function render(now) {
      frame = requestAnimationFrame(render)
      const dt = Math.min(.05, (now - before) / 1000)
      before = now
      if (!live.current) return
      if (run !== live.current) { run = live.current; pen.reset(); seen = run.riders[run.me].s.ev?.t; beat = 9; coins = run.riders[run.me].s.coins; note = null; ended = false; next = 0 }
      if (!run.frozen && !run.userPaused) {
        let mask = keys.current
        for (const bit of held.current.values()) mask |= bit
        const at = clock()
        run.frame(at, mask)
        const { s } = run.riders[run.me], wait = Math.ceil((run.begin() - at) / 1000)
        if (wait !== beat) { if (wait < beat && wait >= 0 && wait < 4) play(wait ? 'beep' : 'go'); beat = wait }
        if (s.coins > coins) play('coin')
        coins = s.coins
        if (s.ev && s.ev.t !== seen) {
          seen = s.ev.t
          if (said[s.ev.kind]) note = { text: said[s.ev.kind](s.ev).replace(run.match.mode === 'tricks' ? '' : / \+\d+$/, ''), until: now + 1300 }
          if (s.ev.kind === 'crash') play('crash', 'hit')
          else if (said[s.ev.kind]) play('trick')
        }
        if (heard.current.enabled && !s.done && !document.hidden) noise.engine(s.vx, s.m & GAS && !s.crash, s.m & NITRO && s.n > 0)
        else noise.quiet()
        if (s.done && !ended) { ended = true; play(s.out ? 'over' : 'finish'); done.current(run) }
      } else noise.quiet()
      const me = run.riders[run.me].s, all = run.riders
      // Xong phần mình thì xem người dẫn đầu còn đang chạy.
      const focus = me.done && !run.frozen ? run.order().find(i => !all[i].s.done) ?? run.me : run.me
      pen.paint({ match: run.match, me: run.me, riders: all, tick: Math.min(run.tick, run.frozen ? run.stopped ?? run.tick : run.tick), focus }, dt)
      if (now > next) {
        next = now + 120
        const limit = run.match.limit
        show({ wait: beat, place: run.order().indexOf(run.me) + 1, of: all.length, coins: me.coins, score: me.score, far: Math.floor(me.far), nitro: me.n, done: !!me.done,
          time: ['coins', 'tricks'].includes(run.match.mode) ? limit - run.tick : me.done || run.tick, note: note && note.until > now ? note.text : '' })
      }
    }
    frame = requestAnimationFrame(render)
    const typing = e => e.target.closest?.('input,select,textarea,dialog') || document.querySelector('dialog[open]')
    const press = e => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return
      if (!e.repeat && (e.code === 'KeyP' || e.code === 'Escape') && !live.current?.online) { e.preventDefault(); hooks.current.onPause?.(); return }
      if (!e.repeat && e.code === 'KeyR' && !live.current?.online) { e.preventDefault(); hooks.current.onRestart?.(); return }
      if (!KEYS[e.code]) return
      e.preventDefault(); keys.current |= KEYS[e.code]
    }
    const free = e => { if (KEYS[e.code]) keys.current &= ~KEYS[e.code] }
    const drop = () => { keys.current = 0; held.current.clear() }
    const onModal = e => { if (e.detail?.open && !live.current?.online) { drop(); hooks.current.onPause?.(true) } }
    window.addEventListener('keydown', press); window.addEventListener('keyup', free); window.addEventListener('blur', drop); window.addEventListener('choivui:modal', onModal)
    return () => { cancelAnimationFrame(frame); noise.close(); window.removeEventListener('keydown', press); window.removeEventListener('keyup', free); window.removeEventListener('blur', drop); window.removeEventListener('choivui:modal', onModal) }
  }, [])
  const mode = live.current?.match.mode
  return <>
    <div className="moto-stage">
      <canvas ref={canvas} aria-label="Đường đua xe địa hình"/>
      {view && <div className="moto-hud">
        {mode !== 'free' && <b>⏱ {clockText(view.time)}</b>}
        {view.of > 1 && <b>🏁 {view.place}/{view.of}</b>}
        <b>🪙 {view.coins}</b>
        {mode === 'tricks' && <b>⭐ {view.score}</b>}
        {(mode === 'survival' || mode === 'free') && <b>{view.far} m</b>}
      </div>}
      {view && <div className="moto-nitro" role="meter" aria-label="Nitro" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(view.nitro)}><i style={{ width: view.nitro + '%' }}/></div>}
      {!paused && view?.wait > 0 && view.wait < 4 && <strong className="moto-count">{view.wait}</strong>}
      {!paused && view?.note && <p className="moto-note" role="status">{view.note}</p>}
      {paused && !over && <div className="moto-pause"><h2>Tạm dừng</h2><button type="button" className="primary" onClick={() => onPause?.(false)}>▶ Tiếp tục</button><button type="button" onClick={() => onRestart?.()}>↻ Chơi lại (R)</button></div>}
      {view?.done && live.current?.online && !live.current.frozen && <p className="moto-note">Bạn đã xong, đợi mọi người…</p>}
    </div>
    {!over && <div className="moto-pads" ref={pads}>{PADS.map(([bit, icon, label]) =>
      <button type="button" key={bit} className={bit === GAS ? 'moto-gas' : ''} aria-label={label} onContextMenu={e => e.preventDefault()}
        onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); held.current.set(e.pointerId, bit) }}
        onPointerUp={e => held.current.delete(e.pointerId)} onPointerCancel={e => held.current.delete(e.pointerId)} onLostPointerCapture={e => held.current.delete(e.pointerId)}>
        <span aria-hidden="true">{icon}</span><small>{label}</small></button>)}</div>}
  </>
}

function Results({ mode, riders, names, order, teams, me }) {
  return <>
    {teams && <p className="moto-teams">{TEAMS.map(([name, color], i) => <b key={name} style={{ background: color }}>Đội {name} {teams[i]}</b>)}</p>}
    <ol className="moto-rank">{order.map(i => <li key={i} aria-current={i === me ? 'true' : undefined}>
      {teams && <i style={{ background: TEAMS[teamOf(i)][1] }}/>}<span>{i === me ? 'Bạn' : names[i]}</span><b>{scoreOf(mode, riders[i])}</b></li>)}</ol>
  </>
}

export default function Moto({ player }) {
  const [code, room] = useState(() => startCode('moto'))
  const [page, go] = useState(code ? 'enter' : 'menu')
  const [garage, setGarage] = useState(() => loadGarage(player))
  const [mode, setMode] = useState('adventure'), [stage, setStage] = useState(() => nextStage(loadGarage(player)))
  const [rival, setRival] = useState('bot'), [level, setLevel] = useState(.5), [count, setCount] = useState(6), [theme, setTheme] = useState(0)
  const [s, set] = useState(null) // Trạng thái phòng online.
  const [end, setEnd] = useState(null), [error, warn] = useState(''), [busy, wait] = useState(false), [playing, setPlaying] = useState(0), [paused, setPaused] = useState(false)
  const live = useRef(null), offset = useRef(0), begin = useRef(0), last = useRef(0), pause = useRef(null), seq = useRef(0), pending = useRef(false), net = useRef(null), own = useRef(garage), paid = useRef('')
  const sound = useGameSounds('moto-sound', {})
  const online = mode !== 'adventure' && mode !== 'free' && rival === 'online'
  const change = g => { if (g) { own.current = g; setGarage(g); saveGarage(player, g) } }

  function togglePause(force) {
    if (live.current?.online || end || !live.current) return
    const next = typeof force === 'boolean' ? force : !live.current.userPaused
    live.current.userPaused = next
    setPaused(next)
  }

  // Chơi một mình thì đồng hồ dừng khi ẩn trang, đang tạm dừng hoặc có hộp hỏi.
  function clock() {
    if (live.current?.online) return Date.now() + offset.current
    const now = Date.now()
    const still = document.hidden || !!live.current?.userPaused || !!document.querySelector('dialog[open]')
    if (pause.current !== null) { if (still) return pause.current - begin.current; begin.current += now - pause.current; pause.current = null }
    else if (still) pause.current = now
    // Trang bị treo lâu thì không bắt xe chạy bù.
    if (last.current && now - last.current > 400) begin.current += now - last.current - 16
    last.current = now
    return now - begin.current
  }

  function solo(at = stage, kind = mode) {
    const racers = kind === 'adventure' || kind === 'free' ? 1 : kind === 'team' ? Math.max(4, count) : count
    const g = own.current, seed = 1 + Math.floor(Math.random() * 2 ** 30)
    begin.current = Date.now() + 3200; pause.current = null; last.current = 0; setPaused(false)
    live.current = createRun({ config: { mode: kind, seed, stage: at, ...kind === 'free' && { theme } }, level, begin: () => 0, up: levelsOf(g),
      names: Array.from({ length: racers }, (_, i) => i ? 'Máy ' + i : 'Bạn'), bikes: Array.from({ length: racers }, (_, i) => i ? i % BIKES.length : g.bike) })
    setStage(at); setEnd(null); warn(''); go('play'); setPlaying(n => n + 1)
    sound.prepare(); window.scrollTo(0, 0)
  }

  function soloDone(run) {
    const { match } = run, states = run.settle(), mine = states[0], g = own.current, result = rank(match.mode, states)
    const place = result.order.indexOf(0) + 1, won = match.mode === 'team' ? result.winner === 0 : place === 1
    let stars = 0, bonus = 0
    const nextG = { ...g, best: { ...g.best }, stars: [...g.stars] }
    if (match.mode === 'adventure') {
      stars = starsOf(match.stage, mine, match.track)
      bonus = Math.max(0, stars - (g.stars[match.stage] || 0)) * 30
      nextG.stars = STAGES.map((_, i) => Math.max(g.stars[i] || 0, i === match.stage ? stars : 0))
    } else if (states.length > 1 && won) bonus = 20 + Math.round(level * 40)
    const value = { survival: Math.floor(mine.far), coins: mine.coins, tricks: mine.score, free: Math.floor(mine.far) }[match.mode]
    const record = value !== undefined && better(g, match.mode, value)
    if (record) nextG.best[match.mode] = value
    nextG.coins += mine.coins + bonus
    change(nextG)
    const happy = match.mode === 'adventure' ? stars > 0 : states.length > 1 && won
    if (happy) sound.play('win')
    setTimeout(() => {
      if (live.current !== run) return
      run.stopped = run.tick; run.frozen = true
      setEnd({ mode: match.mode, stage: match.stage, riders: states, names: run.riders.map(r => r.name), ...result, me: 0, stars, bonus, record, value, happy, total: match.track.length ? coinTotal(match.track) : 0 })
    }, 1100)
  }

  // ---------- Online ----------
  function menu(to = 'menu') {
    seq.current++; pending.current = false; live.current = null
    set(null); setEnd(null); go(to); wait(false); warn('')
    holdSeat('moto', ''); room('')
    if (location.search.includes('phong=')) history.replaceState(null, '', '/' + path)
  }
  function update(r) {
    offset.current = r.now - Date.now()
    if (r.phase === 'lobby') live.current = null
    else {
      let run = live.current
      if (!run || run.key !== r.code + '-' + r.match) {
        run = createRun({ config: { mode: r.mode, seed: r.seed }, names: r.names, bikes: r.bikes, me: r.me, level: r.level, begin: () => r.begin,
          humans: r.names.map((_, i) => i).filter(i => !r.bots.includes(i)) })
        Object.assign(run, { key: r.code + '-' + r.match, online: true })
        if (r.phase === 'end') { run.frozen = true; run.stopped = 0 }
        live.current = run
        setPlaying(n => n + 1)
      }
      if (!run.frozen) run.accept(r.riders)
      if (r.phase === 'end') {
        const key = run.key, mine = r.riders[r.me]
        if (!run.frozen) { run.stopped = run.tick; run.frozen = true }
        // Tải lại trang không được cộng xu lần nữa.
        if (paid.current !== key && sessionStorage.getItem('moto-paid') !== key) {
          paid.current = key; sessionStorage.setItem('moto-paid', key)
          const won = r.winner === (r.mode === 'team' ? teamOf(r.me) : r.me), bonus = won ? 40 : 10
          change({ ...own.current, coins: own.current.coins + mine.coins + bonus })
          if (won) sound.play('win')
        }
      }
    }
    set(r)
  }
  async function send(op, extra) {
    if (pending.current) return
    if (op !== 'sync') { pending.current = true; wait(true) }
    const id = ++seq.current, first = !net.current?.s, run = live.current
    try {
      const base = { bike: own.current.bike, ...first && { mode: online ? mode : 'race' }, ...extra }
      const sync = op === 'sync' && run && !run.frozen && net.current.s?.phase === 'play' ? { match: net.current.s.match, ...run.packet() } : {}
      const r = op === 'quick' ? await joinAny('moto', base) : await post('moto/' + op, { code: net.current.code, ...base, ...sync })
      if (id !== seq.current) return
      if (r.left) return menu()
      if (first) { room(r.code); holdSeat('moto', r.code); history.replaceState(null, '', '/' + path + '?phong=' + r.code); go('room') }
      update(r); warn('')
    } catch (err) {
      if (id !== seq.current) return
      if (first || [403, 404].includes(err.status)) menu('online')
      warn(errorText(err))
    } finally { if (id === seq.current) { pending.current = false; wait(false) } }
  }
  net.current = { s, send, code }
  useEffect(() => { if (page === 'enter') send('join') }, [])
  const many = s && s.names.length - (s.bots?.length || 0) > 4
  useEffect(() => {
    if (!s) return
    let stop = false, t
    async function poll() {
      await net.current.send('sync')
      if (!stop) t = setTimeout(poll, s.phase === 'play' ? many ? 900 : 450 : 1200)
    }
    t = setTimeout(poll, 400)
    return () => { stop = true; clearTimeout(t) }
  }, [s?.code, s?.phase, s?.match, many])
  async function leave() {
    if (s) {
      if (!await askUser(s.phase === 'play' ? 'Bỏ ván đang đua? Bạn sẽ bị tính thua.' : 'Rời phòng này?')) return
      return send('leave')
    }
    if (!end && live.current && !await askUser('Bỏ ván đang chơi?')) return
    menu()
  }
  // Tự do và Sinh tồn: dừng sớm vẫn nhận xu đã nhặt.
  function stopFree() { const run = live.current, me = run?.riders[0].s; if (me && !me.done) { me.done = Math.max(1, me.t); me.out = true; soloDone(run) } }

  if (page === 'enter') return <Entering/>
  if (page === 'online') return <main className="moto"><h1>{TITLE}</h1>
    <FindRoom code={code} type={room} busy={busy} request={send} back={() => menu()}>
      <p>{MODES[mode]?.icon} {MODES[mode]?.room || MODES[mode]?.name} · 2–12 người. Phòng chưa đủ 4 xe sẽ có thêm máy.</p>{error && <p role="alert">{error}</p>}</FindRoom></main>
  if (page === 'menu') return <StartScreen path={path} start={() => online ? go('online') : solo()}>
    <Choices title="Chế độ" value={mode} onChange={setMode} options={Object.entries(MODES).map(([id, m]) => [id, `${m.icon} ${m.name}`, m.note])} columns={4}/>
    {mode === 'adventure' && <div className="moto-stages" role="group" aria-label="Chọn màn">{STAGES.map((st, i) =>
      <button type="button" key={st.name} disabled={!unlocked(garage, i)} aria-pressed={stage === i} onClick={() => setStage(i)}>
        <b>{unlocked(garage, i) ? THEMES[st.theme].icon : '🔒'} {i + 1}. {st.name}</b><small aria-label={(garage.stars[i] || 0) + ' sao'}>{'★'.repeat(garage.stars[i] || 0)}{'☆'.repeat(3 - (garage.stars[i] || 0))}</small></button>)}</div>}
    {mode === 'free' && <Choices title="Khung cảnh" value={theme} onChange={setTheme} options={THEMES.map((t, i) => [i, `${t.icon} ${t.name}`])}/>}
    {MODES[mode].online && <Choices title="Chơi với" value={rival} onChange={setRival} options={[['bot', '🤖 Máy'], ['online', '🌐 Online', '2–12 người']]}/>}
    {MODES[mode].online && rival === 'bot' && <>
      <Choices title="Độ khó" value={level} onChange={setLevel} options={LEVELS}/>
      <Choices title="Số tay đua" value={count} onChange={setCount} options={[4, 6, 8, 12].map(n => [n, String(n)])}/>
    </>}
    {garage.best[mode] > 0 && <p>🏆 Kỷ lục của bạn: {garage.best[mode]} {{ coins: 'xu', tricks: 'điểm' }[mode] || 'm'}</p>}
    <Garage garage={garage} change={change}/>
  </StartScreen>

  const bar = <div className="moto-bar">
    <b>{s ? `Phòng ${s.code}` : ''} {MODES[live.current?.match.mode || s?.room].icon} {live.current?.match.mode === 'adventure' ? `Màn ${stage + 1}: ${STAGES[stage].name}` : MODES[live.current?.match.mode || s?.room][s ? 'room' : 'name'] || MODES[live.current?.match.mode || s?.room].name}</b>
    <SoundButton sound={sound}/>
    {!s && !end && live.current && <button type="button" aria-label="Tạm dừng" onClick={() => togglePause()}>{paused ? '▶' : '⏸'}</button>}
    {!s && !end && ['free', 'survival'].includes(live.current?.match.mode) && <button onClick={stopFree}>Kết thúc</button>}
    <ModeButton disabled={busy && !!s} onClick={leave}>⚙ Đổi chế độ</ModeButton>
  </div>
  const pickMode = <Choices title="Chế độ của phòng" value={s?.room} onChange={m => { set({ ...s, room: m }); send(s.phase === 'lobby' ? 'setup' : 'sync', { mode: m }) }}
    options={ONLINE.map(id => [id, `${MODES[id].icon} ${MODES[id].room || MODES[id].name}`, MODES[id].note])} columns={3}/>
  if (s?.phase === 'lobby') return <main className="moto">{bar}
    {error && <p role="alert">{error}</p>}
    <Invite code={s.code} path={path} people={s.names.map((name, i) => ({ name, tag: BIKES[s.bikes[i]].name }))} host={s.host} me={s.me} size={12} busy={busy}
      change={s.me === s.host ? v => { set({ ...s, ...v }); send('setup', { mode: v.room }) } : undefined}
      rules={[['Chế độ', s.room, ONLINE.map(id => [id, `${MODES[id].icon} ${MODES[id].room || MODES[id].name}`]), 'room']]} note={MODES[s.room].note + '.'}/>
    <Choices title="Xe của bạn" value={garage.bike} onChange={i => { change(takeBike(own.current, i)); send('setup', { bike: i }) }} options={garage.own.map(i => [i, BIKES[i].name, BIKES[i].note])}/>
    {s.me === s.host ? <button className="primary" disabled={busy || s.names.length < 2} onClick={() => { sound.prepare(); send('start', { mode: s.room }) }}>{s.names.length < 2 ? 'Đợi thêm người…' : 'Xuất phát'}</button>
      : <p>Đợi chủ phòng xuất phát…</p>}
  </main>

  const done = s?.phase === 'end' ? { ...s, happy: s.winner === (s.mode === 'team' ? teamOf(s.me) : s.me) } : end
  const headline = !done ? '' : done.mode === 'adventure' ? done.stars ? 'Về đích!' : 'Hết giờ rồi!' : done.mode === 'free' ? 'Dạo chơi xong!' :
    done.mode === 'team' ? done.happy ? 'Đội bạn thắng!' : 'Đội bạn thua' : done.winner < 0 ? 'Hòa!' : done.happy ? 'Bạn về nhất!' : `Bạn đứng thứ ${done.order.indexOf(done.me) + 1}`
  return <main className="moto">{bar}
    {error && <p role="alert">{error}</p>}
    <Track key={playing} live={live} clock={clock} sound={sound} over={!!done} paused={paused} onPause={togglePause} onRestart={() => solo(stage, live.current?.match.mode || mode)} onDone={run => { if (!run.online) soloDone(run) }}/>
    {!done && <small className="moto-hint keys-only">W/↑ Ga · S/↓ Phanh · A/D hoặc ←/→ Nghiêng · Space Nitro{!s ? ' · P/Esc tạm dừng · R chơi lại' : ''}</small>}
    {done && <section className="moto-end" ref={el => el?.scrollIntoView({ block: 'nearest' })}>
      <h2>{headline}</h2>
      {done.mode === 'adventure' && <p className="moto-stars" aria-label={done.stars + ' sao'}>{'★'.repeat(done.stars)}{'☆'.repeat(3 - done.stars)}</p>}
      {done.mode === 'adventure' && <p>⏱ {clockText(done.riders[0].done)} (mốc {clockText(STAGES[done.stage].par * TPS)}) · 🪙 {done.riders[0].coins}/{done.total} (cần {Math.ceil(done.total * .75)})</p>}
      {done.record && <p>🏆 Kỷ lục mới: {done.value}</p>}
      {done.order.length > 1 && <Results {...done}/>}
      {!s && <p>Nhận 🪙 {done.riders[0].coins + done.bonus}{done.bonus > 0 && ` (thưởng ${done.bonus})`}. Bạn có {garage.coins} xu.</p>}
      {!s && done.mode === 'adventure' && done.stars > 0 && done.stage + 1 < STAGES.length && <button className="primary" onClick={() => solo(done.stage + 1)}>Màn tiếp theo ▶</button>}
      {!s && <button className={done.mode === 'adventure' && done.stars ? '' : 'primary'} onClick={() => solo(done.stage, done.mode)}>Chơi lại</button>}
      {s && (s.me === s.host ? <>{pickMode}<button className="primary" disabled={busy} onClick={() => send('start', { mode: s.room })}>Chơi lại</button></> : <p>Đợi chủ phòng mở ván mới…</p>)}
    </section>}
  </main>
}
