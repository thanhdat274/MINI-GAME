import React, { useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { errorText, post } from '../../site'
import { read, save } from '../../storage'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { DT, LEVELS, MODES, PRICES, UPGRADES, WEEKLY, buy, cleanGear, createGame, isOver, step } from './rules.mjs'
import { Banner, RocketButton, Facts, Hud, Stage, levelOptions, modeOptions, weekOption, number, useControls, useFit, useSound, useTicking } from './parts'
import Online, { hasSeat, inviteCode } from './Room'
import { ruleOf, weekOf } from '../../weekly.mjs'
import './chicken.css'

const pick = (value, list) => list.includes(value) ? value : list[0]
const parse = text => { try { return JSON.parse(text) } catch { return null } }
const NAMES = ['Người 1', 'Người 2']

export default function Chicken({ player }) {
  const [setup, setSetup] = useState(() => {
    const old = parse(read('gaSetup')) || {}
    return { who: pick(old.who, ['solo', 'local', 'online']), mode: pick(old.mode, [...Object.keys(MODES), 'weekly']), level: pick(old.level, Object.keys(LEVELS)) }
  })
  const [enabled, setEnabled] = useState(() => read('gaSound') !== '0')
  const [resume, setResume] = useState(true)
  const [match, setMatch] = useState(null)
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [online, setOnline] = useState(() => Boolean(inviteCode() || hasSeat()))
  // Đùi gà nhặt được ở mọi ván trên máy này dồn vào xưởng để nâng cấp tàu.
  const yardKey = JSON.stringify(['ga-yard', player.type, player.name])
  const [yard, setYard] = useState(() => { const old = parse(read(yardKey)) || {}; return { legs: Math.max(0, Math.floor(old.legs) || 0), gear: cleanGear(old.gear) } })
  const keepYard = next => { setYard(next); save(yardKey, JSON.stringify(next)) }
  const bank = s => { if (s.eaten) keepYard({ ...yard, legs: yard.legs + s.eaten }) }
  const { who, mode, level } = setup
  const change = patch => { const next = { ...setup, ...patch }; setSetup(next); save('gaSetup', JSON.stringify(next)) }
  const button = { enabled, toggle: () => { setEnabled(!enabled); save('gaSound', enabled ? '0' : '1') } }
  const saveKey = JSON.stringify(['ga-save-v2', player.type, player.name, who])
  const bestKey = (s, side = who) => JSON.stringify(['ga-v2', player.type, player.name, side, ...(s.week !== undefined || s.mode === 'weekly' ? ['tuan', s.week ?? week] : [s.mode, s.level])])
  const week = weekOf(), rule = ruleOf(WEEKLY, week)

  if (online) return <Online sound={button} setup={{ mode, level }} back={() => { change({ who: 'online' }); setOnline(false); window.scrollTo(0, 0) }}/>
  const fresh = (from = setup) => ({ id: Date.now(), who, s: createGame({ players: who === 'local' ? 2 : 1, ...(from.week !== undefined || from.mode === 'weekly' ? { level: 'medium', seed: week, rule, week } : { mode: from.mode, level: from.level, seed: Math.floor(Math.random() * 2 ** 31), gear: yard.gear }) }), run: null })
  if (match) return <Match key={match.id} match={match} sound={button} enabled={enabled} saveKey={saveKey} bestKey={bestKey(match.s)} bank={bank} legs={yard.legs}
    again={() => setMatch(fresh(match.s))} quit={() => { setResume(true); setMatch(null); window.scrollTo(0, 0) }}/>

  const old = who === 'online' ? null : parse(read(saveKey)), going = old?.s?.ships ? old : null
  const best = parse(read(bestKey(setup)))
  function start() {
    if (who === 'online') return setOnline(true)
    if (going && !resume) { bank(going.s); save(saveKey, '') }
    setMatch(going && resume ? { id: Date.now(), who, s: { ...going.s, events: [] }, run: going.run, resumed: true } : fresh())
  }
  return <StartScreen path="ban-ga" start={start}>
    <Choices title="Chế độ" value={who} onChange={value => { change({ who: value }); setResume(true) }} options={[
      ['solo', '🚀 Một mình', 'Tính bảng xếp hạng'], ['local', '👥 Cùng máy', 'Hai người, chung sức'], ['online', '🌐 Chơi online', 'Hai người, hai máy']]}/>
    {going && <Choices title="Ván chơi" value={resume} onChange={setResume} options={[
      [true, 'Chơi tiếp', `${going.s.rule === undefined ? MODES[going.s.mode] + ' · ' + LEVELS[going.s.level].name : 'Tuần: ' + WEEKLY[going.s.rule][1]} · đợt ${going.s.wave + 1}`], [false, 'Ván mới', 'Bỏ ván cũ, giữ kỷ lục']]}/>}
    {!(going && resume) && <>
      <Choices title="Hành trình" value={mode} onChange={value => change({ mode: value })} columns={3} options={[...modeOptions, weekOption]}/>
      {mode === 'weekly' ? <p className="entry-note">{WEEKLY[rule][0]} <b>{WEEKLY[rule][1]}</b> · {WEEKLY[rule][2]}. Ai cũng dùng tàu gốc, độ khó Vừa.</p> : <Choices title="Độ khó" value={level} onChange={value => change({ level: value })} options={levelOptions}/>}
      {who === 'online' ? <p className="entry-note">Áp dụng khi bạn mở phòng, vào phòng vẫn đổi được.</p> : <p className="entry-note">🏆 {best ? `Kỷ lục: ${number(best.score)} điểm, qua ${best.cleared} đợt` : 'Chưa có kỷ lục'}</p>}
    </>}
    {who !== 'online' && <details className="ga-yard entry-choices">
      <summary>🔧 Xưởng tàu · 🍗 {number(yard.legs)}</summary>
      <p>Nhặt đùi gà trong ván để nâng cấp tàu mãi mãi. Ván online dùng tàu gốc cho công bằng.</p>
      <ul>{UPGRADES.map(({ id, icon, name, note }) => {
        const tier = yard.gear[id], price = PRICES[tier]
        return <li key={id}><span aria-hidden="true">{icon}</span>
          <div><b>{name} <i aria-label={`Bậc ${tier} trên ${PRICES.length}`}>{'●'.repeat(tier) + '○'.repeat(PRICES.length - tier)}</i></b><small>{note}</small></div>
          <button type="button" disabled={!price || yard.legs < price} aria-label={price ? `Nâng cấp ${name}, giá ${price} đùi gà` : `${name} đã tối đa`} onClick={() => keepYard(buy(yard, id))}>{price ? '🍗 ' + price : 'Tối đa'}</button></li>
      })}</ul>
      {going && resume && <p>Nâng cấp có tác dụng từ ván mới.</p>}
    </details>}
    {who === 'local' && <p className="entry-note">Người 1: W A S D, Space bắn, E phóng tên lửa. Người 2: phím mũi tên, Enter bắn, / phóng tên lửa. Màn hình cảm ứng thì mỗi người kéo một tàu.</p>}
    {who === 'online' && <p className="entry-note">Chọn hành trình và độ khó trong phòng.</p>}
  </StartScreen>
}

function Match({ match, sound: button, enabled, saveKey, bestKey, bank, legs, again, quit }) {
  const { s, who } = match, solo = who === 'solo'
  const [paused, setPaused] = useState(false)
  const [done, setDone] = useState(null)
  const [rank, setRank] = useState('')
  const live = useRef({ run: match.run, asked: false, left: 0, wave: s.wave, count: match.resumed ? 3 : 0, over: isOver(s), begun: null }).current
  const halt = useRef(false)
  halt.current = paused
  const sound = useSound(enabled)
  const controls = useControls({ solo, ship: id => s.ships[id], idle: () => halt.current || live.over, away: () => pause(), pause: () => halt.current ? unpause() : pause() })
  React.useEffect(() => {
    const onModal = e => { if (e.detail?.open) pause() }
    const onKey = e => {
      if (e.code !== 'KeyR' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea') || document.querySelector('dialog[open]')) return
      if (done) { e.preventDefault(); again() }
      else if (paused) { e.preventDefault(); restart() }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('choivui:modal', onModal)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('choivui:modal', onModal) }
  }, [done, paused])
  useTicking()
  useFit()

  // Ván một mình xin mã ở máy chủ để cuối ván được ghi bảng xếp hạng.
  if (solo && s.rule === undefined && !match.resumed && !live.asked) {
    live.asked = true
    live.begun = post('chicken/begin', { mode: s.mode, level: s.level }).then(({ run }) => { live.run = run; if (!live.over) keep() }, () => {})
  }
  function keep() { save(saveKey, JSON.stringify({ s: { ...s, events: [] }, run: live.run })) }
  function pause() {
    if (halt.current || live.over) return
    halt.current = true
    controls.release()
    keep()
    setPaused(true)
  }
  function unpause() { live.count = 3; halt.current = false; setPaused(false) }
  async function finish() {
    live.over = true
    save(saveKey, '')
    bank(s)
    const old = parse(read(bestKey)), record = s.score > 0 && s.score > (old?.score || 0)
    if (record) save(bestKey, JSON.stringify({ score: s.score, cleared: s.cleared }))
    setDone({ won: s.phase === 'won', record, old: old?.score })
    if (!solo) return
    if (s.rule !== undefined) return setRank('Thử thách tuần chỉ giữ kỷ lục trên máy này.')
    if (!s.cleared) return setRank('Qua ít nhất một đợt mới được ghi bảng xếp hạng.')
    setRank('Đang ghi kết quả…')
    await live.begun
    if (!live.run) return setRank('Không nối được máy chủ lúc bắt đầu nên ván này không vào bảng xếp hạng.')
    const send = () => post('chicken/score', { run: live.run, cleared: s.cleared, score: s.score, kills: s.kills })
    try {
      await send().catch(err => { if (err.status) throw err; return new Promise(ok => setTimeout(ok, 1500)).then(send) })
      setRank('✓ Đã ghi vào bảng xếp hạng.')
    } catch (err) { setRank('Chưa ghi được bảng xếp hạng. ' + errorText(err)) }
  }
  function frame(dt) {
    if (!halt.current && document.querySelector('dialog[open]')) pause() // Đang mở Cách chơi hoặc Cài đặt.
    if (halt.current || live.over) return { s, events: [], names: solo ? null : NAMES, still: halt.current }
    if (live.count > 0) { live.count = Math.max(0, live.count - dt); return { s, events: [], names: solo ? null : NAMES, still: true } }
    live.left += dt
    while (live.left >= DT && !isOver(s)) { live.left -= DT; step(s, controls.read()) }
    const events = s.events.splice(0)
    if (s.wave !== live.wave) { live.wave = s.wave; keep() }
    if (isOver(s)) finish()
    return { s, events, names: solo ? null : NAMES }
  }
  async function leave() {
    if (!done) {
      pause()
      if (!await askUser('Ra ngoài đổi chế độ? Ván này được giữ lại để chơi tiếp.')) return
    }
    quit()
  }
  async function restart() {
    pause()
    if (!await askUser('Bỏ ván đang chơi và bắt đầu ván mới?')) return
    live.over = true
    save(saveKey, '')
    bank(s)
    again()
  }
  return <main className="ga">
    <div className="ga-bar">
      <ModeButton onClick={leave}>⚙ Đổi chế độ</ModeButton>
      <button className="mode-switch" disabled={Boolean(done)} onClick={() => paused ? unpause() : pause()}>{paused ? '▶ Tiếp tục' : '⏸ Dừng'}</button>
      <button className="mode-switch" disabled={Boolean(done)} onClick={restart}>Ván mới</button>
      <SoundButton sound={button}/>
    </div>
    <Hud s={s} names={solo ? null : NAMES}/>
    <Stage frame={frame} controls={controls} sound={sound}>
      {!done && <Banner s={s} count={paused ? 0 : live.count}/>}
      {!done && !paused && s.ships.map((p, id) => <RocketButton key={id} id={id} p={p} controls={controls} side={!solo && !id ? 'left' : 'right'}/>)}
      {paused && !done && <div className="ga-end" role="alert"><h2>Đang tạm dừng</h2><p>Ván đã được lưu trên thiết bị này.</p><button onClick={unpause}>▶ Tiếp tục</button></div>}
      {done && <div className="ga-end" role="alert">
        <h2>{done.won ? '🏆 Vũ trụ bình yên rồi!' : 'Đàn gà thắng rồi!'}</h2>
        <Facts {...s}/>
        <p>{done.record ? '🎉 Kỷ lục mới!' : done.old ? `Kỷ lục của bạn: ${number(done.old)}` : ''}</p>
        {s.eaten > 0 && <p>🍗 Nhặt được {s.eaten}, trong xưởng có {number(legs)}</p>}
        {rank && <p role="status">{rank}</p>}
        <button onClick={again}>Chơi lại</button>
        <a href="/bang-xep-hang">Xem bảng xếp hạng</a>
      </div>}
    </Stage>
    <p className="ga-keys">{solo ? <><kbd>W A S D</kbd> hoặc mũi tên để bay, giữ <kbd>Space</kbd> để bắn, <kbd>E</kbd> phóng tên lửa. Dùng chuột: giữ chuột trái để bắn, chuột phải phóng tên lửa. <kbd>P</kbd> tạm dừng.</>
      : <>Người 1: <kbd>W A S D</kbd> <kbd>Space</kbd> <kbd>E</kbd>. Người 2: <kbd>← ↑ ↓ →</kbd> <kbd>Enter</kbd> <kbd>/</kbd>. <kbd>P</kbd> tạm dừng.</>}</p>
  </main>
}
