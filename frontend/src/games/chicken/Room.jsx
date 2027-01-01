import React, { useEffect, useRef, useState } from 'react'
import { askUser } from '../../ask'
import { errorText, post } from '../../site'
import { keyOf, seatOf } from '../../rooms'
import SoundButton from '../../SoundButton'
import { Choices } from '../../StartScreen'
import Invite from '../ship/Invite'
import EmotePicker, { Reaction } from '../ship/Emotes'
import { emotes } from '../ship/rules.mjs'
import { connect, ticker } from '../bomb/net.js'
import { ruleOf } from '../../weekly.mjs'
import { DT, LEVELS, ROOM_MODES, WEEKLY, isOver, outcomeOf } from './rules.mjs'
import { createGuest, createHost } from './online.mjs'
import { Banner, RocketButton, Facts, Hud, Stage, levelOptions, modeOptions, weekOption, useControls, useFit, useSound, useTicking } from './parts'

export const inviteCode = () => (location.pathname + location.search).match(/^\/ban-ga\?phong=(\d{6})$/)?.[1]
export const hasSeat = () => Boolean(seatOf('chicken'))
// Không tạo sự kiện popstate, nếu không cả trang trò chơi sẽ dựng lại.
const clearLink = () => history.replaceState(null, '', '/ban-ga')
const SAVE = 'ga-host-v2'

export default function Online({ sound, setup, back }) {
  const [seat, setSeat] = useState(() => seatOf('chicken'))
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = useRef(keyOf('chicken')).current
  const joined = useRef(false)
  const sit = next => {
    try { next ? sessionStorage.setItem(key, JSON.stringify(next)) : sessionStorage.removeItem(key) } catch {}
    setSeat(next)
  }
  async function enter(action, body) {
    if (busy) return
    setBusy(true); setError('')
    try {
      const { code, token } = await post('chicken/' + action, body)
      sit({ code, token })
    } catch (err) { setError(errorText(err)) }
    clearLink()
    setBusy(false)
  }
  useEffect(() => {
    const invited = inviteCode()
    if (!invited || joined.current) return
    joined.current = true
    if (seat?.code === invited) return clearLink()
    if (seat) { post('chicken/leave', seat).catch(() => {}); sit(null) }
    enter('join', { code: invited })
  }, [])

  if (seat) return <Room key={seat.token} seat={seat} sound={sound} gone={message => { sit(null); setError(message) }}
    leave={() => { post('chicken/leave', seat).catch(() => {}); sit(null); back() }}/>
  return <main className="ga">
    <div className="ga-bar"><button className="mode-switch" onClick={back}>⚙ Đổi chế độ</button></div>
    <section className="ga-card ga-lobby">
      <h1>Bắn gà vũ trụ online</h1>
      <p>Hai người, mỗi người một máy, cùng lái tàu bắn gà.</p>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy} onClick={() => enter('quick', { settings: setup })}>⚡ Tìm trận nhanh</button>
      <button disabled={busy} onClick={() => enter('create', { settings: setup })}>Tạo phòng rủ bạn bè</button>
      <form onSubmit={e => { e.preventDefault(); enter('join', { code }) }}>
        <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="off" placeholder="Mã phòng 6 số" aria-label="Mã phòng 6 số"/>
        <button disabled={busy || code.length !== 6}>Vào phòng</button>
      </form>
      {busy && <p role="status">Đang vào phòng…</p>}
    </section>
  </main>
}

const finalOf = ({ match, game: { s: { score, cleared, kills } } }) => ({ match, score, cleared, kills })
function savedState(code, match) {
  try {
    const old = JSON.parse(sessionStorage.getItem(SAVE))
    return old?.code === code && old.match === match ? old.state : undefined
  } catch { return undefined }
}

function Room({ seat, sound, gone, leave }) {
  const [room, setRoom] = useState(null)
  const [duel, setDuel] = useState(null) // Trận đang chạy trên máy này.
  const [trouble, setTrouble] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const net = useRef(null), live = useRef(null)
  useEffect(() => {
    net.current = connect({
      game: 'chicken', seat, onTrouble: setTrouble, onGone: gone, onPacket: (pid, d) => live.current?.game.receive(pid, d),
      onRoom(next) {
        const host = next.host === next.me, here = next.phase === 'play' && next.roster.some(p => p.pid === next.me)
        const now = live.current
        if (!here) live.current = null
        else if (now?.match !== next.match || now.game.host !== host) {
          const base = { roster: next.roster, settings: next.settings, match: next.match, me: next.me }
          live.current = { match: next.match, room: next, game: host ? createHost({ ...base, saved: savedState(next.code, next.match) }) : createGuest(base) }
        }
        setDuel(live.current)
        setRoom(next)
      }
    })
    return () => net.current.stop()
  }, [])
  const act = async (action, body) => {
    if (busy) return
    setBusy(true); setError('')
    try { await net.current.call(action, body) } catch (err) { setError(errorText(err)) }
    setBusy(false)
  }
  async function quit() {
    const game = live.current?.game
    if (!await askUser(!game ? 'Rời phòng để chọn chế độ khác?' : game.host ? 'Rời trận đang chơi? Trận dừng ở đây và tính điểm đến lúc này.' : 'Rời trận đang chơi? Trận này sẽ không được tính cho bạn.')) return
    if (game?.host) await net.current.call('finish', finalOf(live.current)).catch(() => {})
    leave()
  }
  const bar = <div className="ga-bar">
    <button className="mode-switch" onClick={quit}>⚙ Đổi chế độ</button>
    {duel && <PauseButton game={duel.game}/>}
    <SoundButton sound={sound}/>
    {duel && <EmotePicker send={emote => duel.game.emote(emotes.indexOf(emote))}/>}
  </div>
  const notice = <>{trouble && <p role="alert">Mất kết nối máy chủ. Đang thử lại…</p>}{error && <p role="alert">{error}</p>}</>
  if (!room) return <main className="ga">{bar}<p role="status">Đang vào phòng…</p>{notice}</main>
  return <main className="ga">{bar}
    {duel ? <Duel key={duel.match + ':' + duel.game.host} duel={duel} net={net.current} enabled={sound.enabled} notice={notice}/>
      : <Waiting room={room} act={act} busy={busy} notice={notice}/>}
  </main>
}

function PauseButton({ game }) {
  useTicking()
  return <button className="mode-switch" onClick={() => { game.paused = !game.paused }}>{game.paused ? '▶ Tiếp tục' : '⏸ Dừng'}</button>
}

function Duel({ duel: { match, room, game }, net, enabled, notice }) {
  const [faces, setFaces] = useState({})
  const sound = useSound(enabled)
  const names = room.roster.map(p => p.name)
  const idle = () => Boolean(game.pausedBy()) || !game.s || isOver(game.s)
  const hold = () => { if (game.s && !isOver(game.s)) game.paused = true }
  const controls = useControls({ solo: true, ship: () => game.s?.ships[game.seat], idle, away: hold, pause: () => { game.paused = !game.paused } })
  useTicking()
  useFit()
  useEffect(() => {
    let last = performance.now(), left = 0, count = 0, savedAt = 0, sending = false, askAt = 0
    const stop = ticker(() => {
      const now = performance.now()
      left = Math.min(.25, left + (now - last) / 1000)
      last = now
      while (left >= DT) {
        left -= DT
        game.tick(controls.read()[0])
        if (++count % (game.host ? 3 : 2)) continue
        const packet = game.packet()
        if (packet) net.send(packet)
      }
      if (!game.host) return
      if (now - savedAt > 1000) {
        savedAt = now
        try { sessionStorage.setItem(SAVE, JSON.stringify({ code: room.code, match, state: JSON.parse(game.save()) })) } catch { /* Tải lại trang sẽ chơi lại từ đầu. */ }
      }
      // Chờ khách nhận gói cuối rồi mới báo kết quả.
      if (game.after > 1.2 && !sending && now > askAt) {
        sending = true
        net.call('finish', finalOf({ match, game })).catch(() => { askAt = performance.now() + 2000 }).finally(() => { sending = false })
      }
    }, 12)
    return stop
  }, [])
  function frame() {
    if (document.querySelector('dialog[open]')) hold()
    const events = game.events()
    for (const e of events) if (e.type === 'emote' && emotes[e.face]) setFaces(old => ({ ...old, [e.id]: <Reaction key={Math.random()} emote={emotes[e.face]}/> }))
    return { s: game.show(), events, names, still: Boolean(game.pausedBy()) || game.count > 0 }
  }
  const s = game.s, holder = game.pausedBy(), over = s && isOver(s)
  const lost = !game.host && game.silent > 2.5
  return <>
    {s ? <Hud s={s} names={names} seat={game.seat} faces={faces}/> : <p role="status">Đang nối với chủ phòng…</p>}
    <Stage frame={frame} controls={controls} sound={sound}>
      {s && !over && <Banner s={s} count={holder ? 0 : game.count}/>}
      {s && !over && !holder && <RocketButton id={0} p={s.ships[game.seat]} controls={controls} side="right"/>}
      {over ? <div className="ga-end" role="alert"><h2>{s.phase === 'won' ? '🏆 Vũ trụ bình yên rồi!' : 'Đàn gà thắng rồi!'}</h2><p>Đang chốt kết quả…</p></div>
        : lost ? <div className="ga-end" role="alert"><h2>Mất tín hiệu của bạn chơi</h2><p>Đang chờ nối lại…</p></div>
        : holder && <div className="ga-end" role="alert"><h2>Đang tạm dừng</h2>{game.paused ? <button onClick={() => { game.paused = false }}>▶ Tiếp tục</button>
          : <p>{room.roster.find(p => p.pid === holder)?.name} đang tạm dừng.</p>}</div>}
    </Stage>
    {notice}
    <p className="ga-keys"><kbd>W A S D</kbd> hoặc mũi tên để bay, giữ <kbd>Space</kbd> để bắn, <kbd>E</kbd> phóng tên lửa. Dùng chuột: giữ chuột trái để bắn, chuột phải phóng tên lửa. <kbd>P</kbd> tạm dừng cả hai.</p>
  </>
}

function Waiting({ room, act, busy, notice }) {
  const { slots, last, settings } = room, host = room.host === room.me, weekly = settings.mode === 'weekly' && WEEKLY[ruleOf(WEEKLY)],
    nameOf = s => ROOM_MODES[s.mode] + (s.mode === 'weekly' ? '' : ' · ' + LEVELS[s.level].name), here = slots.filter(p => p.online || p.pid === room.me).length
  return <section className="ga-card">
    {last && <div className="ga-result" role="status">
      <h2>{last.mode !== 'endless' && outcomeOf('campaign', last.cleared) > 0 ? '🏆 Phá đảo chiến dịch!' : 'Hết trận!'}</h2>
      <Facts {...last}/>
      <p>{nameOf(last)}. {last.mode === 'weekly' ? 'Thử thách tuần không vào bảng xếp hạng.' : last.scored ? 'Đã ghi vào bảng xếp hạng.' : last.cleared ? 'Trận này không vào bảng xếp hạng.' : 'Qua ít nhất một đợt mới được ghi bảng xếp hạng.'}</p>
    </div>}
    <h1>Phòng {room.code}</h1>
    {notice}
    <ul className="ga-seats">{slots.map(p => <li key={p.pid}><div><b>{p.name}</b>
      <small>{[p.pid === room.host && '👑 Chủ phòng', p.pid === room.me && 'Bạn', !p.online && p.pid !== room.me && 'Tạm vắng'].filter(Boolean).join(' · ')}</small></div>
      {host && p.pid !== room.me && <button aria-label={'Mời ' + p.name + ' ra'} disabled={busy} onClick={() => act('kick', { pid: p.pid })}>✕</button>}</li>)}
      {slots.length < 2 && <li className="ga-empty">Đang chờ người thứ hai…</li>}</ul>
    {host ? <button className="primary ga-go" disabled={busy || here < 2} onClick={() => act('start')}>{here < 2 ? 'Chờ thêm người…' : last ? 'Chơi lại' : '▶ Bắt đầu'}</button>
      : <p className="ga-note" role="status">Đang chờ chủ phòng bắt đầu…</p>}
    {host ? <>
      <Choices title="Hành trình" value={settings.mode} onChange={mode => act('settings', { settings: { mode } })} columns={3} options={[...modeOptions, weekOption]}/>
      {!weekly && <Choices title="Độ khó" value={settings.level} onChange={level => act('settings', { settings: { level } })} options={levelOptions}/>}
      <Choices title="Ai vào được" value={room.public} onChange={open => act('settings', { public: open })} options={[[false, '🔒 Có mã hoặc link'], [true, '🌍 Mọi người']]}/>
    </> : <p className="ga-note">{nameOf(settings)}</p>}
    {weekly && <p className="ga-note">{weekly[0]} <b>{weekly[1]}</b> · {weekly[2]}. Độ khó Vừa.</p>}
    <Invite code={room.code} path="ban-ga"/>
  </section>
}
