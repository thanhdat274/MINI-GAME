import React, { useEffect, useRef, useState } from 'react'
import { askUser } from '../../ask'
import { errorText, post } from '../../site'
import { keyOf, seatOf } from '../../rooms'
import { later, retryDelay } from '../../later'
import SoundButton from '../../SoundButton'
import Invite from '../ship/Invite'
import Field, { Score, Sheet } from './Field'
import { bowl, dropOut, labelOf, totalOf } from './rules.mjs'
import { COLORS } from './scene.mjs'

export const inviteCode = () => (location.pathname + location.search).match(/^\/bowling\?phong=(\d{6})$/)?.[1]
export const hasSeat = () => Boolean(seatOf('bowling'))
const POLL = 850

export default function Room({ sound, choice, back }) {
  const [seat, setSeat] = useState(() => seatOf('bowling'))
  const [room, setRoom] = useState(null)
  const [shown, setShown] = useState(null)     // { round, match }: ván đang hiện, có thể chậm hơn máy chủ vài lần ném.
  const [flight, setFlight] = useState(null)
  const [code, setCode] = useState(() => inviteCode() || '')
  const [news, setNews] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const sending = useRef(false), cheered = useRef(null)
  const me = room?.seat ?? 0
  const names = (room?.names || []).map((n, i) => n && (i === me ? n + ' (bạn)' : n))

  function forget() {
    try { sessionStorage.removeItem(keyOf('bowling')) } catch {}
    setSeat(null); setRoom(null); setShown(null); setFlight(null); setOffline(false); setNews('')
  }
  const receive = state => setRoom(old => !old || old.version <= state.version ? state : old)

  useEffect(() => {
    if (!seat) return
    let active = true, timer, failures = 0
    async function refresh() {
      if (!sending.current) try {
        const state = await post('bowling/state', seat)
        failures = 0
        if (!active) return
        setOffline(false)
        if (!sending.current) receive(state)
      } catch (err) {
        if (!active) return
        if ([403, 404].includes(err.status)) { forget(); return setError(err.status === 403 ? 'Bạn không còn trong phòng này (bỏ lỡ 3 lần ném liền thì mất ghế).' : 'Phòng đã đóng. Bạn có thể tạo hoặc vào phòng khác.') }
        failures++
        setOffline(true)
      }
      if (active) timer = later(refresh, retryDelay(POLL, failures))
    }
    refresh()
    return () => { active = false; timer?.() }
  }, [seat])

  // Diễn lại từng cú ném máy chủ đã nhận mà máy này chưa hiện.
  useEffect(() => {
    if (!room || flight) return
    const { round, game } = room
    if (!shown || shown.round !== round) { setShown({ round, match: game }); return setNews('') }
    if (game.n === shown.match.n) {
      // Có người rời phòng: không có cú ném nào nhưng lượt đã đổi.
      if (JSON.stringify(game) !== JSON.stringify(shown.match)) setShown({ round, match: game })
      return
    }
    if (game.n < shown.match.n) return
    const move = room.log.find(m => m.n === shown.match.n)
    // Người rời phòng giữa chừng làm đổi lượt, nên bỏ họ ra trước khi diễn tiếp.
    const from = move && move.out.reduce(dropOut, shown.match)
    const next = move && from.turn === move.by && bowl(from, move.shot, true)
    if (next && game.n - shown.match.n <= 3) setFlight({ ...next, mine: false })
    else setShown({ round, match: game })
  }, [room, shown, flight])

  function landed() {
    const { match, by, kind, down } = flight
    setFlight(null)
    setShown(old => ({ ...old, match }))
    setNews(kind === 'late' ? names[by] + ' hết giờ, mất một lần ném.' : `${names[by]}: ${kind === 'open' ? `đổ ${down} ky.` : labelOf(flight)}`)
  }
  // Bóng của mình lăn ngay, không chờ máy chủ.
  function fire(shot) {
    const next = bowl(shown.match, shot, true)
    if (!next) return
    setFlight({ ...next, mine: true })
    act('throw', { n: shown.match.n, shot: next.shot })
  }

  async function act(action, body) {
    if (sending.current) { // Đang gửi việc khác thì chờ, đừng làm mất cú ném.
      if (action === 'throw') setTimeout(() => act(action, body), 150)
      return
    }
    sending.current = true
    setBusy(true); setError('')
    try {
      const state = await post('bowling/' + action, { ...seat, ...body })
      if (action === 'leave') return forget()
      if (!seat) {
        const mine = { code: state.code, token: state.token }
        try { sessionStorage.setItem(keyOf('bowling'), JSON.stringify(mine)) } catch {}
        setSeat(mine)
      }
      receive(state)
    } catch (err) {
      if (action === 'leave' && [403, 404].includes(err.status)) return forget()
      if (seat && [403, 404].includes(err.status)) forget()
      if (action === 'throw') { setFlight(null); setShown(null) } // Máy chủ không nhận: hiện lại đúng theo máy chủ.
      setError(errorText(err))
    } finally { sending.current = false; setBusy(false) }
  }
  useEffect(() => {
    const invited = inviteCode()
    if (!invited) return
    history.replaceState(null, '', '/bowling')
    if (!seat) act('join', { code: invited })
    else if (seat.code !== invited) setError(`Bạn đang ở phòng ${seat.code}. Hãy rời phòng này rồi mở lại link mời.`)
  }, [])

  const match = shown?.match, waiting = room?.phase === 'lobby'
  const settled = Boolean(match) && !flight && shown.round === room.round && match.n >= room.game.n
  const over = Boolean(room) && settled && room.game.done
  const winners = room?.game.winners || [], won = winners.includes(me), tie = winners.length > 1
  useEffect(() => {
    if (!over || cheered.current === room.round) return
    cheered.current = room.round
    sound.play(won ? 'win' : 'miss')
  }, [over])

  async function exit() {
    if (seat) {
      if (!await askUser(room && !waiting && !over ? 'Rời phòng giữa ván sẽ bị tính thua. Vẫn rời?' : 'Rời phòng này?')) return
      await act('leave')
      if (hasSeat()) return
    }
    back()
  }
  const bar = <div className="bw-bar"><button className="mode-switch" onClick={exit}>⚙ Đổi chế độ</button><SoundButton sound={sound}/></div>
  const alerts = <>{offline && <p className="bw-note" role="alert">Mất kết nối, đang thử lại…</p>}{error && <p className="bw-note" role="alert">{error}</p>}</>

  if (!room) return <main className="bowling">{bar}<section className="bw-card bw-lobby">
    <h1>{seat ? 'Đang kết nối lại…' : 'Bowling online'}</h1>
    {seat ? <button onClick={forget}>Quay lại chọn phòng</button> : <>
      <button className="primary" disabled={busy} onClick={() => { sound.prepare(); act('quick', choice) }}>🎳 Tìm trận nhanh</button>
      <button disabled={busy} onClick={() => act('create', choice)}>＋ Tạo phòng riêng</button>
      <p>Phòng bạn mở: {choice.size} người · {choice.frames} lượt</p>
      <form onSubmit={e => { e.preventDefault(); act('join', { code }) }}>
        <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="Nhập mã 6 số" aria-label="Mã phòng" inputMode="numeric" autoComplete="off"/>
        <button disabled={busy || code.length !== 6}>Vào phòng</button>
      </form>
    </>}
    {alerts}
  </section></main>

  if (waiting) {
    const count = names.filter(Boolean).length
    return <main className="bowling">{bar}<section className="bw-card">
      <h1>Đang chờ người chơi…</h1>
      <p className="bw-note">{room.capacity} người · {room.game.frames} lượt. Đủ người là vào ván.</p>
      <ul className="bw-seats">{Array.from({ length: room.capacity }, (_, i) => <li key={i} style={{ '--team': COLORS[i] }} className={names[i] ? '' : 'bw-empty'}>{names[i] || 'Ghế trống'}</li>)}</ul>
      {room.capacity > 2 && (room.host ? <button className="primary bw-go" disabled={busy || count < 2} onClick={() => { sound.prepare(); act('start') }}>{count < 2 ? 'Cần ít nhất 2 người' : `▶ Bắt đầu với ${count} người`}</button>
        : <p className="bw-note">Chủ phòng có thể bắt đầu sớm.</p>)}
      {alerts}<Invite code={room.code} path="bowling"/>
    </section></main>
  }

  const can = settled && !over && !busy && !offline && match.turn === me && !match.out[me]
  return <main className="bowling">
    {bar}
    {match && <><Score match={match} names={names} turn={over ? null : match.turn} focus={me}/>
      <Field id={shown.round + ':' + match.n} standing={match.standing} by={match.turn} flight={flight} can={can} timed="server"
        note={over ? '' : match.turn === me ? 'Chờ máy chủ…' : names[match.turn] + ' đang ngắm…'} sound={sound} onShot={fire} onLanded={landed}>
        {over && <div className="bw-end" role="alert">
          <h2>{won ? tie ? 'Hòa ở vị trí đầu!' : 'Bạn thắng! 🏆' : winners.map(p => names[p]).join(', ') + ' thắng!'}</h2>
          <p>{names.map((n, p) => `${n}: ${match.out[p] ? 'đã rời' : totalOf(match.sheet[p])}`).join(' · ')}</p>
          <p>{room.counted ? 'Đã tính vào bảng xếp hạng.' : 'Ván này không tính xếp hạng.'}</p>
          {room.present > 1 ? <button className="primary" disabled={busy || room.again.includes(me)} onClick={() => act('again')}>
            {room.again.includes(me) ? 'Chờ mọi người đồng ý…' : room.again.length ? 'Có người muốn chơi lại!' : 'Chơi lại'}</button> : <p>Mọi người khác đã rời phòng.</p>}
          <button disabled={busy} onClick={() => act('leave')}>Rời phòng</button>
        </div>}
      </Field>
      <p className="bw-news" role="status">{over ? '' : (news || `Phòng ${room.code}.`) + (flight ? '' : match.turn === me ? ' Tới lượt bạn.' : ` Tới lượt ${names[match.turn]}.`)}</p>
      {alerts}<Sheet match={match} names={names}/></>}
  </main>
}
