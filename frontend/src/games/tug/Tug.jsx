import { finishGame } from '../../results'
import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import useGameSounds from '../../useGameSounds'
import { Arena, PullButton, files, teams, tones, track, useFit, words } from './parts'
import Online, { hasSeat, inviteCode } from './Room'
import { LIMIT, advance, fresh, levels, nextRound, press } from './rules.mjs'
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
  const key = id => JSON.stringify(['tug-v1', player.type, player.name, id])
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
      if (next.mode === 'bot' && good) save(key(next.level), String(wonOf(next.level) + 1))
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
  function start() {
    sound.prepare()
    if (mode === 'online') return setOnline(true)
    begin(fresh(mode, level))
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
  function leave() {
    if (game.status !== 'over') {
      pause()
      if (!window.confirm('Bỏ trận đang chơi để đổi chế độ?')) return
    }
    sound.stop()
    setPlaying(false)
    setPaused(false)
    window.scrollTo(0, 0)
  }
  function restart() {
    pause()
    if (window.confirm('Bỏ trận đang chơi và bắt đầu trận mới?')) begin(fresh(game.mode, game.level))
  }
  function pull(team, at) {
    if (!running) return
    const next = press(live.current, team, at - origin.current)
    if (next === live.current) return
    update(next)
    sound.play(tones[next.hits[team][0]])
  }

  useFit(playing)
  useEffect(() => {
    if (!running) return
    let frame, drummed = -1
    function loop() {
      if (document.querySelector('dialog[open]')) return pause() // Đang mở Cách chơi hoặc tài khoản.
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
    function down(event) {
      if (document.querySelector('dialog[open]') || !(event.code in codes) || event.ctrlKey || event.metaKey || event.altKey) return
      event.preventDefault()
      if (!event.repeat) pull(codes[event.code], event.timeStamp)
    }
    const hide = () => { if (document.hidden) pause() }
    window.addEventListener('keydown', down)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('keydown', down)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [running, game.mode, sound.enabled])

  if (online) return <Online sound={sound} back={() => { setMode('online'); setOnline(false); window.scrollTo(0, 0) }}/>
  if (!playing) return <StartScreen path="keo-co" start={start}>
    <Choices title="Chế độ" value={mode} onChange={setMode} options={[
      ['bot', '🤖 Đấu máy', 'Bạn và 2 đồng đội'], ['local', '👥 Cùng máy', 'Hai người, 1 đấu 1'],
      ['online', '🌐 Chơi online', '2–8 người, chia hai đội']]}/>
    {mode === 'bot' && <>
      <Choices title="Độ khó" value={level} onChange={setLevel} options={levels.map(l => [l.id, l.name, l.note])}/>
      <p className="entry-note">🏆 Số trận thắng mức {levels.find(l => l.id === level).name}: {wonOf(level)}</p>
    </>}
  </StartScreen>

  const bot = game.mode === 'bot'
  const { status, winner, wins, rope, streak, cheer } = game
  const sideName = team => bot ? (team ? 'Đội máy' : 'Đội bạn') : 'Đội ' + teams[team]
  const shown = (team, i) => game.hits[team][i] || game.last[team][i]
  const title = winner === null ? 'Hiệp này hòa' : bot ? (winner ? 'Đội máy' : 'Đội bạn') + (status === 'over' ? ' thắng trận!' : ' thắng hiệp!')
    : 'Đội ' + teams[winner] + (status === 'over' ? ' thắng trận!' : ' thắng hiệp!')
  const button = team => {
    const hit = shown(team, 0)
    return <PullButton key={team} team={team} disabled={!running} label={bot ? 'Kéo' : 'Đội ' + teams[team] + ' kéo'} pull={at => pull(team, at)}
      hint={bot ? 'Phím cách' : 'Phím ' + (team ? 'L' : 'A')} hit={hit}
      word={ready && running ? 'Chuẩn bị…' : hit ? words[hit] + (streak[team] > 1 ? ' ×' + streak[team] : '') : 'Bấm khi vòng chạm nút'}/>
  }

  return <main className="tug">
    <div className="tug-bar">
      <button className="mode-switch" onClick={leave}>⚙ Đổi chế độ</button>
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
        {!paused && <p>Tỉ số {wins[0]} – {wins[1]}</p>}
        <button onClick={paused ? resume : () => begin(status === 'over' ? fresh(game.mode, game.level) : nextRound(game))}>
          {paused ? '▶ Tiếp tục' : status === 'over' ? 'Chơi lại' : 'Hiệp ' + (game.round + 1) + ' →'}</button>
      </div>}
    </div>
    <div className={'tug-pad' + (bot ? '' : ' tug-two')} ref={area}>{bot ? button(0) : [button(0), button(1)]}</div>
  </main>
}
