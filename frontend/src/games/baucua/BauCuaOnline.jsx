import React, { useEffect, useRef, useState } from 'react'
import OnlineRoom, { useSeconds } from '../../OnlineRoom'
import SoundButton from '../../SoundButton'
import { MASCOTS, MASCOT_MAP, TABLES, countDice, emptyBets, totalBet } from './rules.mjs'
import { BANKERS, OPTIONS, SEATS, SHAKE_TIME, SHOW_TIME, scoreOf } from './online.mjs'
import { Chips, Plate, Tile, formatCoins, formatDelta } from './Table'

const COLORS = ['#7444eb', '#e63e64', '#2e86de', '#16a34a', '#b45309', '#0f766e']
const people = [2, 3, 4, 5, 6].map(n => [n, n + ' người'])
const rules = [
  ['Nhà cái', 'banker', BANKERS],
  ['Mức bàn', 'table', Object.values(TABLES).map(t => [t.id, t.name])],
  ['Số ván', 'rounds', OPTIONS.rounds.map(n => [n, n + ' ván'])],
  ['Số người', 'size', people]
]

export default function BauCuaOnline({ path, values, back, sound }) {
  return (
    <OnlineRoom game="baucua" path={path} seats={SEATS} rules={rules} values={values} back={back} note="Máy bù chỗ trống. Chỉ dùng xu ảo.">
      {room => <Play key={room.g.match} {...room} sound={sound}/>}
    </OnlineRoom>
  )
}

function Play({ g, play, busy, isHost, replay, now, sound }) {
  const me = g.players[g.me], mine = g.bank === g.me, { chips } = TABLES[g.table]
  const [bets, setBets] = useState(me.bets), [chip, setChip] = useState(chips[0]), [last, setLast] = useState(null)
  const [done, setDone] = useState(me.done)
  const seconds = useSeconds(g.until, now)
  // Bát rung một lúc rồi mới mở, tính theo giờ máy chủ để cả phòng thấy cùng lúc.
  const [opened, setOpened] = useState(g.phase !== 'show')
  const sounds = useRef(sound)
  sounds.current = sound

  useEffect(() => { if (g.phase === 'bet') { setBets(me.bets); setDone(me.done) } }, [g.round, g.phase])
  useEffect(() => {
    if (g.phase !== 'show') { setOpened(true); return }
    const wait = g.until - SHOW_TIME + SHAKE_TIME - now()
    if (wait <= 0) { setOpened(true); return }
    setOpened(false)
    sounds.current.play('flip')
    const timer = setTimeout(() => {
      setOpened(true)
      sounds.current.play(me.net > 0 ? 'win' : me.net < 0 ? 'miss' : 'match')
    }, wait)
    return () => clearTimeout(timer)
  }, [g.round, g.phase])

  const betting = g.phase === 'bet', free = betting && !done && !mine
  const shown = betting ? bets : me.bets, staked = totalBet(shown)
  const left = me.coins - (betting ? staked : 0)
  const counts = !betting && opened && g.dice ? countDice(g.dice) : null
  const change = next => { setBets(next); play({ bets: next }); sound.play('flip') }
  function put(id) {
    const value = chip <= left ? chip : chips.filter(c => c <= left).at(-1)
    if (value) change({ ...bets, [id]: bets[id] + value })
  }
  function finish() {
    if (!mine && staked) setLast(bets)
    setDone(true)
    play({ bets, done: true })
  }
  const order = g.players.map((p, i) => ({ ...p, i, name: i === g.me ? 'Bạn' : g.names[i] }))
  const hidden = g.phase === 'show' && !opened // Chưa mở bát thì chưa lộ tiền thắng thua.
  const coinsOf = p => scoreOf(p) - (hidden ? p.net : 0)
  const top = [...order].sort((a, b) => scoreOf(b) - scoreOf(a)), best = scoreOf(top[0])
  const champions = top.filter(p => scoreOf(p) === best)
  const won = champions.some(p => p.i === g.me), draw = champions.length === g.players.length
  const waitingFor = order.filter(p => !p.done && !g.bots.includes(p.i)).length

  let banner, tone = ''
  if (g.phase === 'end') {
    banner = draw ? 'Cả bàn bằng xu, hòa!' : won ? '🏆 Bạn nhiều xu nhất bàn!' : `🏆 ${champions.map(p => p.name).join(', ')} nhiều xu nhất!`
    tone = won && !draw ? ' bc-banner-win' : ''
  } else if (betting) {
    banner = done ? `Chờ ${waitingFor} người chốt · ${seconds} giây` : mine ? `Bạn làm cái · ${seconds} giây` : staked ? `Đã đặt ${formatCoins(staked)} xu · ${seconds} giây` : `Chọn phỉnh rồi bấm linh vật · ${seconds} giây`
  } else if (!opened) banner = 'Đang xóc bát…'
  else {
    banner = `${g.dice.map(id => MASCOT_MAP[id].name).join(' · ')} — ${me.net > 0 ? `thắng ${formatDelta(me.net)}` : me.net < 0 ? `mất ${formatCoins(-me.net)}` : 'hòa vốn'}`
    tone = me.net > 0 ? ' bc-banner-win' : me.net < 0 ? ' bc-banner-lose' : ''
  }

  return (
    <main className="bc-page bc-online" aria-label="Bầu cua online">
      <div className="bc-hud">
        <div className="bc-stats">
          <span className="bc-pill bc-pill-coins" aria-label="Số xu còn đặt được">🪙 {formatCoins(hidden ? me.coins - me.net : left)} xu</span>
          <span className="bc-pill">Ván {g.round}/{g.rounds}</span>
          {me.debt > 0 && <span className="bc-pill" title="Trừ lại khi xếp hạng">🧧 Ứng {formatCoins(me.debt)}</span>}
        </div>
        <div className="bc-hud-right"><SoundButton sound={sound}/></div>
      </div>

      <div className="bc-arena">
        <div className="bc-arena-head">
          <span className="bc-role-tag">👑 Nhà cái: {g.bank < 0 ? 'Máy' : order[g.bank].name}</span>
          <span className="bc-log" aria-label="Các lần mở bát trước">{g.log.slice(hidden ? 1 : 0, 5).map((dice, i) => <i key={i}>{dice.map(id => MASCOT_MAP[id].emoji).join('')}</i>)}</span>
        </div>
        <Plate dice={g.dice && !betting ? g.dice : ['bau', 'cua', 'tom']} bowl={betting ? 'covered' : opened ? 'open' : 'shaking'} settled={!betting} round={g.round}/>
        <div className={'bc-banner' + tone} role="status" aria-live="off">{banner}</div>
        <div className="bc-actions">
          {betting && <button type="button" className="bc-btn-main" disabled={done} onClick={finish}>
            {done ? '✓ Đã chốt' : mine ? '🎲 Xóc bát' : staked ? '✓ Chốt tiền đặt' : 'Bỏ ván này'}</button>}
          {g.phase === 'end' && (isHost ? <button type="button" className="bc-btn-main" disabled={busy} onClick={replay}>↻ Chơi lại</button> : <span>Chờ chủ phòng chơi lại…</span>)}
        </div>
      </div>

      <Chips chips={chips} value={chip} change={setChip} disabled={c => !free || c > left}>
        <button type="button" className="bc-btn-sub" disabled={!free || !last || totalBet(last) > me.coins} onClick={() => change(last)}>Đặt lại</button>
        <button type="button" className="bc-btn-sub" disabled={!free || !staked} onClick={() => change(emptyBets())}>Xóa cược</button>
      </Chips>

      <div className="bc-board" role="group" aria-label="Bàn đặt cược 6 linh vật">
        {MASCOTS.map(m => (
          <Tile key={m.id} mascot={m} bet={shown[m.id]} hits={counts?.[m.id] || 0} disabled={!free || left < chips[0]} onClick={() => put(m.id)}
            others={order.filter(p => p.i !== g.me && p.bets[m.id]).map(p => ({ id: p.i, name: p.name, color: COLORS[p.i], amount: p.bets[m.id] }))}/>
        ))}
      </div>

      <div className="bc-bots" aria-label="Người chơi trong bàn">
        {(g.phase === 'end' ? top : order).map(p => (
          <div key={p.i} className={'bc-bot-card' + (p.i === g.me ? ' bc-me' : '')}>
            <div className="bc-bot-head">
              <span className="bc-bot-dot" style={{ backgroundColor: COLORS[p.i] }} aria-hidden="true"/>
              <span>{p.i === g.bank && '👑 '}{p.name}</span>
            </div>
            <div className="bc-bot-meta">
              <span>🪙 {formatCoins(coinsOf(p))}</span>
              {betting ? <span>{p.i === g.me ? done && '✓' : p.done && '✓'}</span>
                : !hidden && <span className={p.net > 0 ? 'bc-net-pos' : p.net < 0 ? 'bc-net-neg' : ''}>{formatDelta(p.net)}</span>}
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}
