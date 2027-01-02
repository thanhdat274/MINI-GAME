import React, { useEffect, useRef, useState } from 'react'
import OnlineRoom, { useSeconds } from '../../OnlineRoom'
import SoundButton from '../../SoundButton'
import { MASCOTS, MASCOT_MAP, PICKS, countDice, emptyPicks, totalPicks } from './rules.mjs'
import { OPTIONS, SEATS, SHAKE_TIME, SHOW_TIME } from './online.mjs'
import { PickBar, Plate, Tile } from './Table'

const COLORS = ['#7444eb', '#e63e64', '#2e86de', '#16a34a', '#b45309', '#0f766e']
const people = [2, 3, 4, 5, 6].map(n => [n, n + ' người'])
const rules = [
  ['Số ván', 'rounds', OPTIONS.rounds.map(n => [n, n + ' ván'])],
  ['Số người', 'size', people]
]

export default function BauCuaOnline({ path, values, back, sound }) {
  return (
    <OnlineRoom game="baucua" path={path} seats={SEATS} rules={rules} values={values} back={back} note="Máy bù chỗ trống. Đoán trúng được cộng điểm.">
      {room => <Play key={room.g.match} {...room} sound={sound}/>}
    </OnlineRoom>
  )
}

function Play({ g, play, busy, isHost, replay, now, sound }) {
  const me = g.players[g.me]
  const [picks, setPicks] = useState(me.picks), [last, setLast] = useState(null)
  const [done, setDone] = useState(me.done)
  const seconds = useSeconds(g.until, now)
  // Bát rung một lúc rồi mới mở, tính theo giờ máy chủ để cả phòng thấy cùng lúc.
  const [opened, setOpened] = useState(g.phase !== 'show')
  const sounds = useRef(sound)
  sounds.current = sound

  useEffect(() => { if (g.phase === 'pick') { setPicks(me.picks); setDone(me.done) } }, [g.round, g.phase])
  // Đặt lúc mất mạng thì máy chủ không nhận được: lần đồng bộ sau còn lệch thì gửi lại, chỉ trong đúng ván đó.
  const edited = useRef(0)
  useEffect(() => {
    if (g.phase !== 'pick' || edited.current !== g.round) return
    if (done !== me.done || MASCOTS.some(m => picks[m.id] !== me.picks[m.id])) play({ picks, done })
  }, [g])
  useEffect(() => {
    if (g.phase !== 'show') { setOpened(true); return }
    const wait = g.until - SHOW_TIME + SHAKE_TIME - now()
    if (wait <= 0) { setOpened(true); return }
    setOpened(false)
    sounds.current.play('flip')
    const timer = setTimeout(() => {
      setOpened(true)
      sounds.current.play(me.net > 0 ? 'win' : 'miss')
    }, wait)
    return () => clearTimeout(timer)
  }, [g.round, g.phase])

  const picking = g.phase === 'pick', free = picking && !done
  const shown = picking ? picks : me.picks, used = totalPicks(shown)
  const counts = !picking && opened && g.dice ? countDice(g.dice) : null
  const change = next => { edited.current = g.round; setPicks(next); play({ picks: next }); sound.play('flip') }
  function finish() {
    edited.current = g.round
    if (used) setLast(picks)
    setDone(true)
    play({ picks, done: true })
  }
  const order = g.players.map((p, i) => ({ ...p, i, name: i === g.me ? 'Bạn' : g.names[i] }))
  const hidden = g.phase === 'show' && !opened // Chưa mở bát thì chưa lộ điểm.
  const scoreOf = p => p.score - (hidden ? p.net : 0)
  const top = [...order].sort((a, b) => b.score - a.score), best = top[0].score
  const champions = top.filter(p => p.score === best)
  const won = champions.some(p => p.i === g.me), draw = champions.length === g.players.length
  const waitingFor = order.filter(p => !p.done && !g.bots.includes(p.i)).length

  let banner, tone = ''
  if (g.phase === 'end') {
    banner = draw ? 'Cả bàn bằng điểm, hòa!' : won ? '🏆 Bạn nhiều điểm nhất bàn!' : `🏆 ${champions.map(p => p.name).join(', ')} nhiều điểm nhất!`
    tone = won && !draw ? ' bc-banner-win' : ''
  } else if (picking) {
    banner = done ? `Chờ ${waitingFor} người chốt · ${seconds} giây` : used ? `Đã đoán ${used}/${PICKS} · ${seconds} giây` : `Bấm linh vật bạn đoán · ${seconds} giây`
  } else if (!opened) banner = 'Đang xóc bát…'
  else {
    banner = `${g.dice.map(id => MASCOT_MAP[id].name).join(' · ')} — ${me.net > 0 ? `được ${me.net} điểm` : 'chưa trúng'}`
    tone = me.net > 0 ? ' bc-banner-win' : ''
  }

  return (
    <main className="bc-page bc-online" aria-label="Bầu cua online">
      <div className="bc-hud">
        <div className="bc-stats">
          <span className="bc-pill bc-pill-score" aria-label="Điểm của bạn">⭐ {scoreOf(me)} điểm</span>
          <span className="bc-pill">Ván {g.round}/{g.rounds}</span>
        </div>
        <div className="bc-hud-right"><SoundButton sound={sound}/></div>
      </div>

      <div className="bc-arena">
        <div className="bc-arena-head">
          <span className="bc-role-tag">🎲 Đoán mặt xúc xắc</span>
          <span className="bc-log" aria-label="Các lần mở bát trước">{g.log.slice(hidden ? 1 : 0, 5).map((dice, i) => <i key={i}>{dice.map(id => MASCOT_MAP[id].emoji).join('')}</i>)}</span>
        </div>
        <Plate dice={g.dice && !picking ? g.dice : ['bau', 'cua', 'tom']} bowl={picking ? 'covered' : opened ? 'open' : 'shaking'} settled={!picking} round={g.round}/>
        <div className={'bc-banner' + tone} role="status" aria-live="off">{banner}</div>
        <div className="bc-actions">
          {picking && <button type="button" className="bc-btn-main" disabled={done} onClick={finish}>
            {done ? '✓ Đã chốt' : used ? '✓ Chốt lượt đoán' : 'Bỏ ván này'}</button>}
          {g.phase === 'end' && (isHost ? <button type="button" className="bc-btn-main" disabled={busy} onClick={replay}>↻ Chơi lại</button> : <span>Chờ chủ phòng chơi lại…</span>)}
        </div>
      </div>

      <PickBar left={PICKS - used}>
        <button type="button" className="bc-btn-sub" disabled={!free || !last} onClick={() => change(last)}>Đoán như trước</button>
        <button type="button" className="bc-btn-sub" disabled={!free || !used} onClick={() => change(emptyPicks())}>Xóa</button>
      </PickBar>

      <div className="bc-board" role="group" aria-label="Bàn đoán 6 linh vật">
        {MASCOTS.map(m => (
          <Tile key={m.id} mascot={m} mine={shown[m.id]} hits={counts?.[m.id] || 0} disabled={!free || used >= PICKS} onClick={() => change({ ...picks, [m.id]: picks[m.id] + 1 })}
            others={order.filter(p => p.i !== g.me && p.picks[m.id]).map(p => ({ id: p.i, name: p.name, color: COLORS[p.i], count: p.picks[m.id] }))}/>
        ))}
      </div>

      <div className="bc-bots" aria-label="Người chơi trong bàn">
        {(g.phase === 'end' ? top : order).map(p => (
          <div key={p.i} className={'bc-bot-card' + (p.i === g.me ? ' bc-me' : '')}>
            <div className="bc-bot-head">
              <span className="bc-bot-dot" style={{ backgroundColor: COLORS[p.i] }} aria-hidden="true"/>
              <span>{p.name}</span>
            </div>
            <div className="bc-bot-meta">
              <span>⭐ {scoreOf(p)}</span>
              {picking ? <span>{p.i === g.me ? done && '✓' : p.done && '✓'}</span>
                : !hidden && <span className={p.net > 0 ? 'bc-net-pos' : ''}>+{p.net}</span>}
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}
