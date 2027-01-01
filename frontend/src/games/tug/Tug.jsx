import { finishGame } from '../../results'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import useGameSounds from '../../useGameSounds'
import { Arena, PullButton, files, groundOptions, teams, tones, track, useFit, words } from './parts'
import Online, { hasSeat, inviteCode } from './Room'
import { CHARGE, LIMIT, LIVES, advance, burst, cleanGround, cupNext, foes, fresh, grounds, kindAt, levels, nextRound, press, release } from './rules.mjs'
import './tug.css'

export default function Tug({ player }) {
  const [mode, setMode] = useState('bot')
  const [level, setLevel] = useState('easy')
  const [playing, setPlaying] = useState(false)
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [online, setOnline] = useState(() => Boolean(inviteCode() || hasSeat()))
  const [game, setGame] = useState(() => fresh('bot', 'easy'))
  const [paused, setPaused] = useState(false)
  const [left, setLeft] = useState(LIMIT / 1000)
  const [ready, setReady] = useState(true)
  const sound = useGameSounds('tug:sound', files)
  const live = useRef(game)   // Ván mới nhất, để hai lần bấm sát nhau không ghi đè nhau.
  const origin = useRef(0)    // Mốc performance.now() ứng với giây 0 của hiệp.
  const frozen = useRef(0)    // Thời gian trong hiệp lúc tạm dừng.
  const area = useRef(null)
  const running = playing && !paused && game.status === 'play'
  const [special, setSpecial] = useState(true)
  const [ground, chooseGround] = useState(() => cleanGround(read('tug:ground')))
  const setGround = id => { chooseGround(id); save('tug:ground', id) }
  const cupKey = JSON.stringify(['tug-cup', player.type, player.name])
  const [cup, setCup] = useState(() => {
    try {
      const c = JSON.parse(read(cupKey))
      if (Number.isInteger(c.step) && c.step >= 0 && c.step < foes.length && c.lost >= 0 && c.lost < LIVES) return c
    } catch { /* Chưa có giải đang đá dở. */ }
    return { step: 0, lost: 0 }
  })
  const inCup = String(game.level).startsWith('cup')
  const key = id => JSON.stringify(['tug-v1', player.type, player.name, id])
  // Mỗi sân tính số trận thắng riêng, sân đất giữ khóa cũ.
  const record = (id, place) => place === 'yard' ? id : id + ':' + place
  const wonOf = id => Number(read(key(id))) || 0

  function update(next) {
    if (next === live.current) return
    const before = live.current
    live.current = next
    setGame(next)
    if (before.status !== 'play' || next.status === 'play') return
    const good = next.winner !== null && (next.mode === 'local' || next.winner === 0)
    if (next.status === 'over') {
      finishGame('tug', next.winner === null ? 0 : next.winner === 0 ? 1 : -1)
      if (String(next.level).startsWith('cup')) {
        const now = cupNext(cup, good)
        setCup(now)
        save(cupKey, now.step === foes.length || now.lost >= LIVES ? '' : JSON.stringify(now))
      } else if (next.mode === 'bot' && good) {
        const id = record(next.level, next.ground)
        save(key(id), String(wonOf(id) + 1))
      }
      sound.play(good ? 'win' : 'miss')
    } else sound.play(good ? 'match' : 'miss')
  }
  function begin(next) {
    live.current = next
    setGame(next)
    setPaused(false)
    setReady(true)
    setLeft(LIMIT / 1000)
    origin.current = performance.now()
  }
  const seed = () => 1 + Math.floor(Math.random() * 1e6)
  // Vô địch hoặc bị loại rồi thì bắt đầu giải mới.
  function cupMatch() {
    const over = cup.step >= foes.length || cup.lost >= LIVES
    if (over) setCup({ step: 0, lost: 0 })
    return fresh('bot', foes[over ? 0 : cup.step].id, seed())
  }
  const again = () => inCup ? cupMatch() : fresh(game.mode, game.level, game.special && seed(), game.ground)
  function start() {
    sound.prepare()
    if (mode === 'online') return setOnline(true)
    begin(mode === 'cup' ? cupMatch() : fresh(mode, level, special ? seed() : 0, ground))
    setPlaying(true)
  }
  function pause() {
    if (!running) return
    frozen.current = performance.now() - origin.current
    sound.stop()
    setPaused(true)
  }
  function resume() {
    // Lùi 1,5 giây để kịp bắt lại nhịp.
    origin.current = performance.now() - frozen.current + 1500
    setPaused(false)
  }
  async function leave() {
    if (game.status !== 'over') {
      pause()
      if (!await askUser('Bỏ trận đang chơi để đổi chế độ?')) return
    }
    sound.stop()
    setPlaying(false)
    setPaused(false)
    window.scrollTo(0, 0)
  }
  async function restart() {
    pause()
    if (await askUser('Bỏ trận đang chơi và bắt đầu trận mới?')) begin(again())
  }
  function pull(team, at) {
    if (!running) return
    const next = press(live.current, team, at - origin.current)
    if (next === live.current) return
    update(next)
    sound.play(tones[next.hits[team][0]] || 'flip')
  }
  function letGo(team, at) {
    if (!running) return
    const next = release(live.current, team, at - origin.current)
    if (next === live.current) return
    update(next)
    sound.play(tones[next.hits[team][0]])
  }
  function boost(team) {
    if (!running) return
    const next = burst(live.current, team)
    if (next === live.current) return
    update(next)
    sound.play('match')
  }

  useFit(playing)
  useEffect(() => {
    if (!running) return
    let frame, drummed = -1
    function loop() {
      if (document.querySelector('dialog[open]')) return pause() // Đang mở Cách chơi hoặc Cài đặt.
      const time = performance.now() - origin.current
      update(advance(live.current, time))
      if (live.current.status !== 'play') return
      const now = track(area.current, time, drummed, sound)
      drummed = now.drummed
      setReady(now.ready)
      setLeft(now.left)
      frame = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(frame)
  }, [running, game.round, sound.enabled])

  useEffect(() => {
    if (!running) return
    const codes = game.mode === 'bot' ? { Space: 0 } : { KeyA: 0, KeyL: 1 }
    const boosts = game.mode === 'bot' ? { KeyB: 0 } : { KeyS: 0, KeyK: 1 }
    function up(event) { if (event.code in codes) letGo(codes[event.code], event.timeStamp) }
    function down(event) {
      if (event.code in boosts && !event.repeat && !event.ctrlKey && !event.metaKey && !document.querySelector('dialog[open]')) return boost(boosts[event.code])
      if (document.querySelector('dialog[open]') || !(event.code in codes) || event.ctrlKey || event.metaKey || event.altKey) return
      event.preventDefault()
      if (!event.repeat) pull(codes[event.code], event.timeStamp)
    }
    const hide = () => { if (document.hidden) pause() }
    const modal = e => { if (e.detail?.open) pause() }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('choivui:modal', modal)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('choivui:modal', modal)
    }
  }, [running, game.mode, sound.enabled])

  if (online) return <Online sound={sound} back={() => { setMode('online'); setOnline(false); window.scrollTo(0, 0) }}/>
  if (!playing) return <StartScreen path="keo-co" start={start}>
    <Choices title="Chế độ" value={mode} onChange={setMode} columns={2} options={[
      ['bot', '🤖 Đấu máy', 'Bạn và 2 đồng đội'], ['cup', '🏆 Giải làng', 'Vượt qua ' + foes.length + ' đội'], ['local', '👥 Cùng máy', 'Hai người, 1 đấu 1'],
      ['online', '🌐 Chơi online', '2–8 người, chia hai đội']]}/>
    {mode === 'bot' && <>
      <Choices title="Độ khó" value={level} onChange={setLevel} options={levels.map(l => [l.id, l.name, l.note])}/>
      <p className="entry-note">🏆 Số trận thắng mức {levels.find(l => l.id === level).name}, {grounds[ground].name.toLowerCase()}: {wonOf(record(level, ground))}</p>
    </>}
    {mode === 'cup' && <>
      <ol className="tug-cup">{foes.map((f, i) => <li key={f.id} className={i === cup.step % foes.length ? 'now' : ''}>
        <b>{i < cup.step ? '✓ ' : ''}{f.name}</b><span>{f.note}</span></li>)}</ol>
      <p className="entry-note">Được thua {LIVES - 1} trận, thua trận thứ {LIVES} là dừng giải.{cup.lost && cup.lost < LIVES ? ' Bạn đã thua ' + cup.lost + '.' : ''}</p>
    </>}
    {(mode === 'bot' || mode === 'local') && <Choices title="Sân kéo" value={ground} onChange={setGround} columns={2} options={groundOptions}/>}
    {(mode === 'bot' || mode === 'local') && <Choices title="Kiểu nhịp" value={special} onChange={setSpecial} options={[
      [true, 'Đủ kiểu', 'Nhịp giữ, nhịp đôi, Bung sức'], [false, 'Nhịp thường', 'Chỉ bấm một lần']]}/>}
  </StartScreen>

  const bot = game.mode === 'bot'
  const { status, winner, wins, rope, streak, cheer } = game
  const foe = foes.find(f => f.id === game.level)?.name
  const sideName = team => bot ? (team ? inCup ? foe : 'Đội máy' : 'Đội bạn') : 'Đội ' + teams[team]
  const shown = (team, i) => game.hits[team][i] || game.last[team][i]
  const title = winner === null ? 'Hiệp này hòa' : bot ? sideName(winner) + (status === 'over' ? ' thắng trận!' : ' thắng hiệp!')
    : 'Đội ' + teams[winner] + (status === 'over' ? ' thắng trận!' : ' thắng hiệp!')
  const button = team => {
    const hit = shown(team, 0)
    const kind = kindAt(game, game.beat), next = kindAt(game, game.beat + 1), full = game.charge[team] >= CHARGE
    return <div key={team} className="tug-side"><PullButton team={team} kind={kind} held={game.half[team] !== null && !game.hits[team][0]}
      release={game.special ? at => letGo(team, at) : undefined} disabled={!running} label={bot ? 'Kéo' : 'Đội ' + teams[team] + ' kéo'} pull={at => pull(team, at)}
      hint={bot ? 'Phím cách' : 'Phím ' + (team ? 'L' : 'A')} hit={hit}
      word={ready && running ? 'Chuẩn bị…' : hit ? words[hit] + (streak[team] > 1 ? ' ×' + streak[team] : '') : 'Bấm khi vòng chạm nút'}/>
      {Boolean(game.special) && <>
        <p className="tug-next">{kind === 'hold' ? 'Bấm giữ rồi thả ngay' : kind === 'double' ? 'Bấm nhanh hai lần' : next !== 'tap' ? 'Kế tiếp: ' + (next === 'hold' ? 'GIỮ' : '2 LẦN') : ''}</p>
        <button type="button" className="tug-burst" disabled={!running || !full} onClick={() => boost(team)}>
          <i aria-hidden="true" style={{ transform: `scaleX(${game.burst[team] ? 1 : game.charge[team] / CHARGE})` }}/>
          <span>{game.burst[team] ? '🔥 Đang bung sức!' : '🔥 Bung sức' + (full ? ' · ' + (bot ? 'B' : team ? 'K' : 'S') : ' ' + game.charge[team] + '/' + CHARGE)}</span></button>
      </>}</div>
  }

  return <main className="tug">
    <div className="tug-bar">
      <ModeButton onClick={leave}>⚙ Đổi chế độ</ModeButton>
      <button className="mode-switch" disabled={status !== 'play'} onClick={paused ? resume : pause}>{paused ? '▶ Tiếp tục' : '⏸ Dừng'}</button>
      <button className="mode-switch" disabled={status !== 'play'} onClick={restart}>Ván mới</button>
      <SoundButton sound={sound}/>
    </div>
    <div className="tug-score">
      {[0, 1].map(team => <div key={team} className={'tug-team' + team}>
        {sideName(team)}<b aria-label={'thắng ' + wins[team] + ' hiệp'}>{'●'.repeat(wins[team]) + '○'.repeat(2 - wins[team])}</b></div>)}
      <div className="tug-time">Hiệp {game.round}<b>{left || (status === 'play' ? 'Hiệp phụ' : 0)}</b></div>
    </div>
    <div className="tug-arena">
      <Arena game={game} shown={shown} you={bot ? [0, 0] : null} side={sideName}/>
      {(paused || status !== 'play') && <div className="tug-end" role="alert">
        <h2>{paused ? 'Đang tạm dừng' : title}</h2>
        {!paused && <p>Tỉ số {wins[0]} – {wins[1]} · {bot ? "Bạn" : "Đỏ"} chuẩn {game.perfects[0]}/{game.beat} nhịp{!bot && " · Xanh chuẩn "+game.perfects[1]+"/"+game.beat}</p>}
        {!paused && inCup && status === 'over' && <p>{cup.step >= foes.length ? '🏆 Vô địch giải làng!' : cup.lost >= LIVES ? 'Bạn dừng bước ở giải này.' : 'Trận tới: ' + foes[cup.step].name}</p>}
        <button onClick={paused ? resume : () => begin(status === 'over' ? again() : nextRound(game))}>
          {paused ? '▶ Tiếp tục' : status === 'over' ? inCup ? cup.step >= foes.length || cup.lost >= LIVES ? 'Giải mới' : 'Vào trận' : 'Chơi lại' : 'Hiệp ' + (game.round + 1) + ' →'}</button>
      </div>}
    </div>
    <div className={'tug-pad' + (bot ? '' : ' tug-two')} ref={area}>{bot ? button(0) : [button(0), button(1)]}</div>
  </main>
}
