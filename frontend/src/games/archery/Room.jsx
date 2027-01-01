import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { errorText, post } from '../../site'
import { keyOf, seatOf } from '../../rooms'
import SoundButton from '../../SoundButton'
import Invite from '../ship/Invite'
import Field, { Score, Sheet, endNews } from './Field'
import { RULES, rangeOf, shoot, shooterOf, totalOf } from './rules.mjs'
import { later, retryDelay } from '../../later'

export const inviteCode = () => (location.pathname + location.search).match(/^\/ban-cung\?phong=(\d{6})$/)?.[1]
export const hasSeat = () => Boolean(seatOf('archery'))
const POLL = 850

export default function Room({ sound, choice, back }) {
  const [seat, setSeat] = useState(() => seatOf('archery'))
  const [room, setRoom] = useState(null)
  const [shown, setShown] = useState(null)     // { round, match }: ván đang hiện, có thể chậm hơn máy chủ vài mũi.
  const [flight, setFlight] = useState(null)
  const [code, setCode] = useState(() => inviteCode() || '')
  const [news, setNews] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const sending = useRef(false), cheered = useRef(null)
  const me = room?.seat ?? 0
  const side = me % 2, team = room?.size === 2
  // people: tên từng ghế. names: tên hai bên, đấu đội thì là tên đội.
  const people = (room?.names || []).map((n, i) => n && (i === me ? n + ' (bạn)' : n))
  const names = team ? ['Đội đỏ', 'Đội xanh'].map((n, i) => i === side ? n + ' (bạn)' : n) : [people[0] || '…', people[1] || 'Chờ đối thủ']

  function forget() {
    try { sessionStorage.removeItem(keyOf('archery')) } catch {}
    setSeat(null); setRoom(null); setShown(null); setFlight(null); setOffline(false); setNews('')
  }
  const receive = state => setRoom(old => !old || old.version <= state.version ? state : old)

  useEffect(() => {
    let failures = 0
    if (!seat) return
    let active = true, timer
    async function refresh() {
      if (!sending.current) try {
        const state = await post('archery/state', seat)
        failures = 0
        if (!active) return
        setOffline(false)
        if (!sending.current) receive(state)
      } catch (err) {
        if (!active) return
        if ([403, 404].includes(err.status)) { forget(); return setError(err.status === 403 ? 'Bạn không còn trong phòng này (bỏ lỡ 3 mũi liền thì mất ghế).' : 'Phòng đã đóng. Bạn có thể tạo hoặc vào phòng khác.') }
        failures++
        setOffline(true)
      }
      if (active) timer = later(refresh, retryDelay(POLL, failures))
    }
    refresh()
    return () => { active = false; timer?.() }
  }, [seat])

  // Diễn lại từng mũi tên máy chủ đã nhận mà máy này chưa hiện.
  useEffect(() => {
    if (!room || flight) return
    const { round, game } = room
    if (!shown || shown.round !== round) { setShown({ round, match: game }); return setNews('') }
    if (game.n <= shown.match.n) return
    const move = room.log.find(m => m.n === shown.match.n), next = move && shoot(shown.match, move.shot)
    if (next && game.n - shown.match.n <= 3) setFlight({ ...next, shot: move.shot, by: shown.match.turn, who: move.by, mine: false })
    else setShown({ round, match: game })
  }, [room, shown, flight])

  function landed() {
    const { match, hit, who, ended } = flight
    setFlight(null)
    setShown(old => ({ ...old, match }))
    setNews(ended ? endNews(match, ended, names) : hit.x === null ? people[who] + ' hết giờ, mất một mũi.' : `${people[who]}: ${hit.score ? hit.score + ' điểm' : 'trượt bia'}.`)
  }
  // Mũi của mình bay ngay, không chờ máy chủ.
  function fire(shot) {
    const next = shoot(shown.match, shot)
    if (!next) return
    setFlight({ ...next, shot, by: side, who: me, mine: true })
    act('shoot', { n: shown.match.n, shot })
  }

  async function act(action, body) {
    if (sending.current) { // Đang gửi việc khác thì chờ, đừng làm mất mũi tên.
      if (action === 'shoot') setTimeout(() => act(action, body), 150)
      return
    }
    sending.current = true
    setBusy(true); setError('')
    try {
      const state = await post('archery/' + action, { ...seat, ...body })
      if (action === 'leave') return forget()
      if (!seat) {
        const mine = { code: state.code, token: state.token }
        try { sessionStorage.setItem(keyOf('archery'), JSON.stringify(mine)) } catch {}
        setSeat(mine)
      }
      receive(state)
    } catch (err) {
      if (action === 'leave' && err.status === 404) return forget()
      if (seat && [403, 404].includes(err.status)) forget()
      if (action === 'shoot') { setFlight(null); setShown(null) } // Máy chủ không nhận: hiện lại đúng theo máy chủ.
      setError(errorText(err))
    } finally { sending.current = false; setBusy(false) }
  }
  useEffect(() => {
    const invited = inviteCode()
    if (!invited) return
    history.replaceState(null, '', '/ban-cung')
    if (!seat) act('join', { code: invited })
    else if (seat.code !== invited) setError(`Bạn đang ở phòng ${seat.code}. Hãy rời phòng này rồi mở lại link mời.`)
  }, [])

  const match = shown?.match, waiting = room?.phase === 'lobby', shooter = match && !match.done ? shooterOf(match) : null
  const settled = Boolean(match) && !flight && shown.round === room.round && match.n >= room.game.n
  const over = Boolean(room) && settled && (room.game.done || room.left !== null)
  const won = room && (room.game.done ? room.game.winner === side : room.left !== side)
  useEffect(() => {
    if (!over || cheered.current === room.round) return
    cheered.current = room.round
    sound.play(won ? 'win' : 'miss')
  }, [over])

  async function exit() {
    if (seat) {
      if (!await askUser(room && !waiting && !over ? 'Rời phòng giữa trận sẽ bị tính thua. Vẫn rời?' : 'Rời phòng này?')) return
      await act('leave')
      if (hasSeat()) return
    }
    back()
  }
  const bar = <div className="ac-bar"><ModeButton onClick={exit}>⚙ Đổi chế độ</ModeButton><SoundButton sound={sound}/></div>
  const alerts = <>{offline && <p className="ac-note" role="alert">Mất kết nối, đang thử lại…</p>}{error && <p className="ac-note" role="alert">{error}</p>}</>

  if (!room) return <main className="archery">{bar}<section className="ac-card ac-lobby">
    <h1>{seat ? 'Đang kết nối lại…' : 'Bắn cung online'}</h1>
    {seat ? <button onClick={forget}>Quay lại chọn phòng</button> : <>
      <button className="primary" disabled={busy} onClick={() => { sound.prepare(); act('quick', choice) }}>🎯 Tìm trận nhanh</button>
      <button disabled={busy} onClick={() => act('create', choice)}>＋ Tạo phòng riêng</button>
      <p>Phòng bạn mở: {choice.team ? '2 – 2 · ' : ''}{rangeOf(choice.range).name} · {RULES.find(([id]) => id === choice.rule)[1]}</p>
      <form onSubmit={e => { e.preventDefault(); act('join', { code }) }}>
        <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="Nhập mã 6 số" aria-label="Mã phòng" inputMode="numeric" autoComplete="off"/>
        <button disabled={busy || code.length !== 6}>Vào phòng</button>
      </form>
    </>}
    {alerts}
  </section></main>

  const laws = room && [['Cự ly', rangeOf(room.game.range).name], ['Loại bia', rangeOf(room.game.range).face], ['Cách tính', RULES.find(([id]) => id === room.game.rule)[1]]]
  if (waiting && team) return <main className="archery">{bar}<section className="ac-card">
    <h1>Đấu đội 2 – 2</h1>
    <div className="ac-teams">{[0, 1].map(s => <div key={s} className={'ac-side' + s}>
      <h2>{s ? 'Đội xanh' : 'Đội đỏ'}</h2>
      {[s, s + 2].map(i => people[i] ? <p key={i}>{people[i]}</p>
        : <button key={i} disabled={busy} onClick={() => act('swap', { to: i })}>Ngồi vào đây</button>)}
    </div>)}</div>
    {room.host ? <button className="primary ac-go" disabled={busy} onClick={() => { sound.prepare(); act('start') }}>{people.every(Boolean) ? '▶ Bắt đầu' : '▶ Bắt đầu, máy vào chỗ trống'}</button>
      : <p className="ac-note">Chờ chủ phòng bấm bắt đầu…</p>}
    {alerts}<Invite code={room.code} path="ban-cung" people={room.names.map((name, i) => ({ name, bot: room.bots[i], tag: i % 2 ? 'Đội xanh' : 'Đội đỏ' }))} host={room.boss} me={room.seat} size={4} rules={laws}/>
  </section></main>
  if (waiting) return <main className="archery">{bar}<section className="ac-card">
    <h1>Đang chờ đối thủ…</h1>
    {alerts}<Invite code={room.code} path="ban-cung" people={room.names} host={room.boss} me={room.seat} size={2} rules={laws}/>
  </section></main>

  const can = settled && !over && !busy && !offline && shooter === me
  return <main className="archery">
    {bar}
    {match && <><Score match={match} names={names} turn={over ? null : match.turn}
      members={team ? people : undefined} shooter={over ? null : shooter}/>
      <Field match={match} flight={flight} can={can} timed="server" gears={room.skins} sound={sound} onShot={fire} onLanded={landed}>
        {over && <div className="ac-end" role="alert">
          <h2>{won ? team ? 'Đội bạn thắng! 🏆' : 'Bạn thắng! 🏆' : names[1 - side] + ' thắng!'}</h2>
          <p>{!room.game.done ? (room.left === side ? 'Bạn đã rời trận hoặc bỏ lỡ 3 mũi.' : 'Đối thủ đã rời trận hoặc bỏ lỡ 3 mũi.')
            : `Tỉ số ${match.points[0]} – ${match.points[1]}` + (match.rule === 'set' ? ` · Tổng điểm ${totalOf(match, 0)} – ${totalOf(match, 1)}` : '')}</p>
          <p>{room.counted ? 'Đã tính vào bảng xếp hạng.' : 'Trận này không tính xếp hạng.'}</p>
          {room.left !== null && room.game.done && <p>Đối thủ đã rời phòng.</p>}
          {room.left === null && <button className="primary" disabled={busy || room.again.includes(me)} onClick={() => act('again')}>
            {room.again.includes(me) ? 'Chờ mọi người đồng ý…' : room.again.length ? (team ? 'Mọi người muốn chơi lại!' : 'Đối thủ muốn chơi lại!') : 'Chơi lại'}</button>}
          <ModeButton disabled={busy} onClick={() => act('leave')}>Rời phòng</ModeButton>
        </div>}
      </Field>
      <p className="ac-news" role="status">{over ? '' : (news || `Phòng ${room.code}.`) + (shooter === null || flight ? '' : shooter === me ? ' Tới lượt bạn.' : ` Tới lượt ${people[shooter]}.`)}</p>
      {alerts}<Sheet match={match} names={names}/></>}
  </main>
}
