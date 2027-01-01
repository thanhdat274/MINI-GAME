import { finishGame } from '../../results'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import React, { useRef, useState } from 'react'
import { read, save } from '../../storage'
import { seatOf } from '../../rooms'
import StartScreen, { Choices } from '../../StartScreen'
import { MOBS, ally, createRound, createStage, stages, step } from './rules.mjs'
import { between, glide } from './online.mjs'
import { HEROES, THEMES } from './looks.mjs'
import { Bar, Hud, LEVELS, Pad, Stage, useControls, usePlay } from './parts'
import Online, { inviteCode } from './Lobby'
import './bomb.css'

const DT = 1 / 60
const pick = (value, list, fallback) => list.includes(value) ? value : fallback

export default function Bomb({ player }) {
  const stageKey = JSON.stringify(['bomb-stage', player.type, player.name])
  const [cleared, setCleared] = useState(() => Math.min(stages.length, Number(read(stageKey)) || 0))
  const [setup, setSetup] = useState(() => {
    let old = {}
    try { old = JSON.parse(read('bombSetup')) || {} } catch { /* Dùng mặc định. */ }
    return {
      mode: pick(old.mode, ['bot', 'team', 'stage', 'local', 'online'], 'bot'), duel: pick(old.duel, ['free', 'team'], 'free'), bots: pick(old.bots, [1, 2, 3], 3), extra: pick(old.extra, [0, 1, 2, 'team'], 0),
      stage: pick(old.stage, stages.map(l => l.id).slice(0, cleared + 1), 1), level: pick(old.level, LEVELS.map(l => l[0]), 'easy'),
      theme: pick(old.theme, Object.keys(THEMES), 'garden'), wins: pick(old.wins, [1, 2, 3], 2)
    }
  })
  const [mode, setMode] = useState(() => read('bombView') === '2d' ? '2d' : '3d')
  const [sound, setSound] = useState(() => read('bombSound') !== '0')
  const [match, setMatch] = useState(null)
  const [online, setOnline] = useState(() => Boolean(inviteCode() || seatOf('bomb')))
  const change = patch => setSetup(now => {
    const next = { ...now, ...patch }
    save('bombSetup', JSON.stringify(next))
    return next
  })
  const view = value => { setMode(value); save('bombView', value) }
  const shared = { mode, setMode: view, sound: { enabled: sound, toggle: () => { setSound(!sound); save('bombSound', sound ? '0' : '1') } } }
  if (online) return <Online {...shared} setup={setup} back={() => setOnline(false)}/>
  const { mode: kind } = setup, stage = stages[setup.stage - 1]
  if (match) return <Match key={match} {...shared} setup={setup} player={player} again={() => setMatch(match + 1)} quit={() => setMatch(null)}
    cleared={cleared} pass={next => { const n = Math.max(cleared, stage.id); setCleared(n); save(stageKey, String(n)); if (next) { change({ stage: next }); setMatch(match + 1) } }}/>

  const best = Number(read('bombWins:' + setup.level)) || 0
  return <StartScreen path="dat-bom" label={kind === 'online' ? '▶ Vào sảnh online' : undefined} start={() => kind === 'online' ? setOnline(true) : setMatch(1)}>
    <Choices title="Chế độ" value={kind} onChange={mode => change({ mode })} columns={2} options={[
      ['bot', '🤖 Đấu máy', 'Ai nấy đánh'], ['team', '🤝 Đội 2–2', 'Bạn và máy cùng đội'], ['stage', '👹 Phiêu lưu', 'Đã qua ' + cleared + '/' + stages.length + ' màn'],
      ['local', '👥 Cùng máy', 'Hai người, cần bàn phím'], ['online', '🌐 Online', 'Ai nấy đánh hoặc đội 2–2']]}/>
    {kind === 'stage' && <>
      <div className="bomb-stages" role="group" aria-label="Chọn màn">{stages.map(l => <button key={l.id} type="button" disabled={l.id > cleared + 1} aria-pressed={l === stage}
        aria-label={'Màn ' + l.id + (l.id > cleared + 1 ? ', chưa mở' : l.id <= cleared ? ', đã qua' : '')} onClick={() => change({ stage: l.id })}>
        {l.id > cleared + 1 ? '🔒' : l.id}{l.id <= cleared && <small>★</small>}</button>)}</div>
      <p className="entry-note">{THEMES[stage.theme].icon} {THEMES[stage.theme].rule}. Quái: {Object.entries(stage.mobs).map(([k, n]) => n + ' ' + MOBS[k].icon).join(', ')}</p>
    </>}
    {kind === 'online' && <Choices title="Kiểu đấu" value={setup.duel} onChange={duel => change({ duel })} options={[['free', 'Ai nấy đánh', '2–4 người'], ['team', 'Đội 2–2', 'Thiếu người thì máy vào thay']]}/>}
    {kind === 'bot' && <Choices title="Số máy" value={setup.bots} onChange={bots => change({ bots })} options={[1, 2, 3].map(n => [n, String(n)])}/>}
    {kind === 'local' && <Choices title="Thêm máy" value={setup.extra} onChange={extra => change({ extra })} options={[[0, 'Không'], [1, '1'], [2, '2'], ['team', 'Đội 2–2', 'Đấu 2 máy']]}/>}
    {(kind === 'bot' || kind === 'team' || kind === 'local' && setup.extra !== 0) && <Choices title="Độ khó" value={setup.level} onChange={level => change({ level })} options={LEVELS}/>}
    {kind !== 'stage' && kind !== 'online' && <>
      <Choices title="Bản đồ" value={setup.theme} onChange={theme => change({ theme })} options={Object.entries(THEMES).map(([id, t]) => [id, t.icon + ' ' + t.name, t.rule])}/>
      <Choices title="Thắng trận khi được" value={setup.wins} onChange={wins => change({ wins })} options={[1, 2, 3].map(n => [n, n + ' ván'])}/>
    </>}
    <p className="entry-note">{kind === 'local' ? 'Người 1: W A S D và Space. Người 2: phím mũi tên và Enter.' : 'Phím mũi tên hoặc W A S D để đi, Space để đặt bom.'}</p>
    {kind === 'bot' && best > 0 && <p className="entry-note">🏆 Bạn đã thắng {best} trận ở mức này.</p>}
  </StartScreen>
}

function Match({ setup, player, mode, setMode, sound, again, quit, pass }) {
  const stage = setup.mode === 'stage' ? stages[setup.stage - 1] : null, theme = stage?.theme || setup.theme
  const teams = setup.mode === 'team' || setup.mode === 'local' && setup.extra === 'team'
  const bots = teams ? setup.mode === 'team' ? 3 : 2 : setup.mode === 'local' ? setup.extra : setup.bots
  const names = [player.nick || 'Bạn', ...(setup.mode === 'local' ? ['Người chơi 2'] : [])], solo = names.length === 1
  const goal = stage ? 0 : setup.wins, seed = () => Math.floor(Math.random() * 2 ** 32), map = THEMES[theme].map
  const newRound = () => stage ? createStage({ name: names[0], bot: null }, stage, seed(), map) : createRound([
    ...names.map(name => ({ name, bot: null })),
    ...Array.from({ length: bots }, (_, i) => ({ name: 'Máy ' + HEROES[i + names.length].name, bot: setup.level }))
  ], seed(), { map, teams })
  const game = useRef(null)
  game.current ||= { s: newRound(), count: 3, after: 0, wins: Array(4).fill(0) }
  const [paused, setPaused] = useState(false)
  const [result, setResult] = useState(null) // { winner, final }
  const [failed, setFailed] = useState(false)
  const [, redraw] = useState(0)
  const play = usePlay(sound.enabled)
  const controls = useControls({
    solo, idle: () => paused || game.current.s.over,
    pause: () => { if (!game.current.s.over) setPaused(!paused) }, away: () => { if (!game.current.s.over) setPaused(true) }
  })
  React.useEffect(() => {
    const onModal = e => { if (e.detail?.open && !game.current.s.over) setPaused(true) }
    const onKey = e => {
      if (e.code !== 'KeyR' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea') || document.querySelector('dialog[open]')) return
      if (!paused && !result) return
      e.preventDefault()
      if (result) (result.final ? again : nextRound)()
      else again()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('choivui:modal', onModal)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('choivui:modal', onModal) }
  }, [paused, result])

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
        if (stage) {
          if (winner !== null) pass()
          play(winner !== null ? 'win' : 'lose')
          setResult({ winner, final: true })
          return { s: g.s, events: g.s.events.splice(0), still }
        }
        if (winner !== null) g.wins = g.wins.map((n, id) => ally(g.s, id, winner) ? n + 1 : n)
        const final = winner !== null && g.wins[winner] >= setup.wins, mine = winner !== null && ally(g.s, 0, winner)
        if (final) finishGame('bomb', mine ? 1 : -1)
        if (final && mine && setup.mode === 'bot') save('bombWins:' + setup.level, String((Number(read('bombWins:' + setup.level)) || 0) + 1))
        play(winner !== null && (mine || winner < names.length) ? 'win' : 'lose')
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
    <Hud s={s} wins={wins} goal={goal}/>
    <Bar time={s.time} mode={mode} setMode={setMode} sound={sound}>
      <button type="button" disabled={s.over} onClick={() => setPaused(!paused)}>{paused ? 'Tiếp tục' : 'Tạm dừng'}</button>
      <ModeButton onClick={async () => { if (result?.final || await askUser('Bỏ trận đang chơi để đổi chế độ?')) quit() }}>⚙ Đổi chế độ</ModeButton>
    </Bar>
    {failed && mode === '2d' && <p role="status">3D quá nặng với máy này nên game đã chuyển sang 2D.</p>}
    <Stage mode={mode} theme={theme} onFail={() => { setFailed(true); setMode('2d'); setTimeout(setFailed, 5000, false) }} frame={frame}>
      {!paused && !result && count > 0 && <div className="bomb-count" key={Math.ceil(count)}>{Math.ceil(count)}</div>}
      {paused && !result && <div className="bomb-cover"><h2>Tạm dừng</h2>
        <button type="button" className="primary" autoFocus onClick={() => setPaused(false)}>Tiếp tục</button>
        <button type="button" onClick={quit}>Thoát trận</button></div>}
      {result && <div className="bomb-cover" role="status">
        <span aria-hidden="true">{winner ? HEROES[winner.id].icon : '🤝'}</span>
        <h2>{stage ? winner ? 'Qua màn ' + stage.id + '!' : 'Bạn đã bị hạ' : !winner ? 'Hòa ván này' : `${teams ? winner.id < 2 ? 'Đội xanh' : 'Đội đỏ' : winner.name} thắng ${result.final ? 'cả trận!' : 'ván này!'}`}</h2>
        {winner && !teams && <p>Hạ {winner.kills} {stage ? 'quái vật' : 'đối thủ trong ván'}</p>}
        {stage && winner && stage.id < stages.length ? <button type="button" className="primary" autoFocus onClick={() => pass(stage.id + 1)}>Màn tiếp</button>
          : <button type="button" className="primary" autoFocus onClick={result.final ? again : nextRound}>{stage ? 'Chơi lại màn' : result.final ? 'Đấu lại' : 'Ván tiếp theo'}</button>}</div>}
    </Stage>
    {solo && <Pad controls={controls}/>}
  </main>
}
