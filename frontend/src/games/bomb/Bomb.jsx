import { finishGame } from '../../results'
import React, { useRef, useState } from 'react'
import { read, save } from '../../storage'
import { seatOf } from '../../rooms'
import { createRound, step } from './rules.mjs'
import { between, glide } from './online.mjs'
import { HEROES, THEMES } from './looks.mjs'
import { Bar, Choice, Hud, LEVELS, Pad, Stage, useControls, usePlay } from './parts'
import Online, { inviteCode } from './Lobby'
import './bomb.css'

const DT = 1 / 60
const pick = (value, list, fallback) => list.includes(value) ? value : fallback

export default function Bomb({ player }) {
  const [setup, setSetup] = useState(() => {
    let old = {}
    try { old = JSON.parse(read('bombSetup')) || {} } catch { /* Dùng mặc định. */ }
    return {
      humans: pick(old.humans, [1, 2], 1), bots: pick(old.bots, [0, 1, 2, 3], 3), level: pick(old.level, LEVELS.map(l => l[0]), 'easy'),
      theme: pick(old.theme, Object.keys(THEMES), 'garden'), wins: pick(old.wins, [1, 2, 3], 2)
    }
  })
  const [mode, setMode] = useState(() => read('bombView') === '2d' ? '2d' : '3d')
  const [sound, setSound] = useState(() => read('bombSound') !== '0')
  const [match, setMatch] = useState(null)
  const [online, setOnline] = useState(() => Boolean(inviteCode() || seatOf('bomb')))
  const change = patch => setSetup(now => {
    const next = { ...now, ...patch }
    next.bots = Math.min(4 - next.humans, Math.max(next.humans === 1 ? 1 : 0, next.bots))
    save('bombSetup', JSON.stringify(next))
    return next
  })
  const view = value => { setMode(value); save('bombView', value) }
  const shared = { mode, setMode: view, sound: { enabled: sound, toggle: () => { setSound(!sound); save('bombSound', sound ? '0' : '1') } } }
  if (online) return <Online {...shared} setup={setup} back={() => setOnline(false)}/>
  if (match) return <Match key={match} {...shared} setup={setup} player={player} again={() => setMatch(match + 1)} quit={() => setMatch(null)}/>

  const best = Number(read('bombWins:' + setup.level)) || 0
  return <main className="bomb bomb-setup">
    <div className="bomb-title">
      <div className="bomb-cast" aria-hidden="true">{HEROES.map(h => <i key={h.name} style={{ background: h.color }}>{h.icon}</i>)}</div>
      <h1>Đặt bom mê cung</h1>
      <p>Phá thùng, nhặt đồ, dồn đối thủ vào góc. Người sống sót cuối cùng thắng ván.</p>
    </div>
    <div className="bomb-options">
      <button type="button" className="bomb-online" onClick={() => setOnline(true)}>🌐 Chơi online 2–4 người</button>
      <Choice label="Người chơi" value={setup.humans} options={[[1, '1 người'], [2, '2 người, chung máy']]} onChange={humans => change({ humans })}/>
      <Choice label="Số máy" value={setup.bots} options={[0, 1, 2, 3].filter(n => n + setup.humans > 1 && n + setup.humans < 5).map(n => [n, String(n)])} onChange={bots => change({ bots })}/>
      {setup.bots > 0 && <Choice label="Độ khó" value={setup.level} options={LEVELS} onChange={level => change({ level })}/>}
      <Choice label="Bản đồ" value={setup.theme} options={Object.entries(THEMES).map(([id, t]) => [id, t.icon + ' ' + t.name])} onChange={theme => change({ theme })}/>
      <Choice label="Thắng trận khi được" value={setup.wins} options={[1, 2, 3].map(n => [n, n + ' ván'])} onChange={wins => change({ wins })}/>
      <Choice label="Hiển thị" value={mode} options={[['3d', '3D'], ['2d', '2D']]} onChange={view}/>
      <button type="button" className="primary bomb-go" onClick={() => setMatch(1)}>Vào trận</button>
      <p className="bomb-keys">{setup.humans === 1
        ? <>Di chuyển: <kbd>W A S D</kbd> hoặc <kbd>← ↑ ↓ →</kbd>. Đặt bom: <kbd>Space</kbd> hoặc <kbd>Enter</kbd>.</>
        : <>{HEROES[0].icon} <kbd>W A S D</kbd> + <kbd>Space</kbd>. {HEROES[1].icon} <kbd>← ↑ ↓ →</kbd> + <kbd>Enter</kbd>. Cần bàn phím.</>}</p>
      {setup.humans === 1 && best > 0 && <p className="bomb-keys">Bạn đã thắng {best} trận ở mức này trên thiết bị này.</p>}
    </div>
  </main>
}

function Match({ setup, player, mode, setMode, sound, again, quit }) {
  const names = [player.nick, ...(setup.humans === 2 ? ['Người chơi 2'] : [])]
  const newRound = () => createRound([
    ...names.map(name => ({ name, bot: null })),
    ...Array.from({ length: setup.bots }, (_, i) => ({ name: 'Máy ' + HEROES[i + names.length].name, bot: setup.level }))
  ], Math.floor(Math.random() * 2 ** 32))
  const game = useRef(null)
  game.current ||= { s: newRound(), count: 3, after: 0, wins: Array(setup.humans + setup.bots).fill(0) }
  const [paused, setPaused] = useState(false)
  const [result, setResult] = useState(null) // { winner, final }
  const [failed, setFailed] = useState(false)
  const [, redraw] = useState(0)
  const play = usePlay(sound.enabled)
  const controls = useControls({
    solo: setup.humans === 1, idle: () => paused || game.current.s.over,
    pause: () => { if (!game.current.s.over) setPaused(!paused) }, away: () => { if (!game.current.s.over) setPaused(true) }
  })

  function frame(dt) {
    const g = game.current, still = paused || Boolean(document.querySelector('dialog[open]'))
    if (!still && g.count > 0) {
      const before = Math.ceil(g.count)
      g.count -= dt
      if (Math.ceil(g.count) !== before) play(g.count > 0 ? 'tick' : 'item')
      controls.read()
    } else if (!still) {
      g.bank = (g.bank || 0) + dt
      while (g.bank >= DT) {
        g.bank -= DT
        if (g.s.over) g.after += DT
        else { const keys = controls.read(); g.drift = glide(g.s, () => step(g.s, keys, DT)) }
      }
      if (g.s.over && g.after > 1.1 && !g.done) {
        g.done = true
        const winner = g.s.winner
        if (winner !== null) g.wins[winner]++
        const final = winner !== null && g.wins[winner] >= setup.wins
        if (final) finishGame('bomb', winner === 0 ? 1 : -1)
        if (final && winner === 0 && setup.humans === 1) save('bombWins:' + setup.level, String((Number(read('bombWins:' + setup.level)) || 0) + 1))
        play(winner !== null && winner < setup.humans ? 'win' : 'lose')
        setResult({ winner, final })
      }
    }
    const events = g.s.events.splice(0)
    for (const name of new Set(events.map(e => e.type))) play(name)
    g.hud = (g.hud || 0) + dt
    if (g.hud > 0.1) { g.hud = 0; redraw(n => n + 1) }
    return { s: g.s.over || g.count > 0 ? g.s : between(g.s, g.drift || [], g.bank / DT), events, still }
  }

  function nextRound() {
    Object.assign(game.current, { s: newRound(), count: 3, after: 0, done: false, drift: [] })
    controls.release()
    setResult(null)
  }

  const { s, count, wins } = game.current
  const winner = result && result.winner !== null ? s.players[result.winner] : null
  return <main className="bomb bomb-match">
    <Hud s={s} wins={wins} goal={setup.wins}/>
    <Bar time={s.time} mode={mode} setMode={setMode} sound={sound}>
      <button type="button" disabled={s.over} onClick={() => setPaused(!paused)}>{paused ? 'Tiếp tục' : 'Tạm dừng'}</button>
    </Bar>
    {failed && mode === '2d' && <p role="status">3D quá nặng với máy này nên game đã chuyển sang 2D.</p>}
    <Stage mode={mode} theme={setup.theme} onFail={() => { setFailed(true); setMode('2d'); setTimeout(setFailed, 5000, false) }} frame={frame}>
      {!paused && !result && count > 0 && <div className="bomb-count" key={Math.ceil(count)}>{Math.ceil(count)}</div>}
      {paused && !result && <div className="bomb-cover"><h2>Tạm dừng</h2>
        <button type="button" className="primary" autoFocus onClick={() => setPaused(false)}>Tiếp tục</button>
        <button type="button" onClick={quit}>Thoát trận</button></div>}
      {result && <div className="bomb-cover" role="status">
        <span aria-hidden="true">{winner ? HEROES[winner.id].icon : '🤝'}</span>
        <h2>{!winner ? 'Hòa ván này' : `${winner.name} thắng ${result.final ? 'cả trận!' : 'ván này!'}`}</h2>
        {winner && <p>Hạ {winner.kills} đối thủ trong ván</p>}
        <button type="button" className="primary" autoFocus onClick={result.final ? again : nextRound}>{result.final ? 'Đấu lại' : 'Ván tiếp theo'}</button>
        <button type="button" onClick={quit}>Đổi thiết lập</button></div>}
    </Stage>
    {setup.humans === 1 && <Pad controls={controls}/>}
  </main>
}
