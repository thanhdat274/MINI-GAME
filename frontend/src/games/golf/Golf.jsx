import React, { useCallback, useEffect, useRef, useState } from 'react'
import { askUser } from '../../ask'
import StartScreen, { Choices } from '../../StartScreen'
import SoundButton from '../../SoundButton'
import { read, save } from '../../storage'
import Course3D from './Course3D'
import Course2D from './Course'
import {
  MAPS,
  advanceTurn,
  chooseBotShot,
  currentCourse,
  formatRelativePar,
  isBallMoving,
  newMatch,
  nextHole,
  scoreLabel,
  stepPhysics
} from './rules.mjs'
import { playGolfSound } from './sound.mjs'
import './golf.css'

const MODE_OPTIONS = [
  ['bot', 'Đấu máy', '1 người'],
  ['solo', 'Chơi đơn', 'Kỷ lục'],
  ['local', 'Cùng máy', '2–4 người']
]
const MAP_OPTIONS = [
  ...MAPS.map(m => [m.id, `${m.icon} ${m.name}`, m.note]),
  ['mix', '🎲 Ngẫu nhiên', 'Trộn 54 hố']
]
const HOLES_OPTIONS = [
  [9, '9 hố', 'Đầy đủ'],
  [3, '3 hố', 'Nhanh']
]
const LEVEL_OPTIONS = [
  ['easy', 'Dễ', ''],
  ['medium', 'Vừa', ''],
  ['hard', 'Khó', '']
]
const COUNT_OPTIONS = [
  [2, '2 người', ''],
  [3, '3 người', ''],
  [4, '4 người', '']
]

// Sân đầu tiên giữ khóa cũ để không mất kỷ lục đã có.
function bestKey(player, holesCount, map) {
  const key = ['golf-best', player?.type || 'guest', player?.name || 'guest', holesCount]
  return JSON.stringify(map === 'meadow' ? key : [...key, map])
}

function Scorecard({ state }) {
  const holes = state.holes
  const live = state.status !== 'match-done'
  const totalPar = holes.reduce((a, c) => a + c.par, 0)
  return (
    <div className="golf-card-panel" role="region" aria-label="Bảng điểm">
      <div className="golf-card-head">
        <h3>Bảng điểm ({state.holesCount} hố · Par {totalPar})</h3>
      </div>
      <div className="golf-table-scroll">
        <table className="golf-score-table">
          <thead>
            <tr>
              <th>Người chơi</th>
              {holes.map((h, i) => <th key={h.id} className={live && i === state.holeIndex ? 'is-now' : ''}>{i + 1}<small>P{h.par}</small></th>)}
              <th>Tổng</th>
              <th>Par</th>
            </tr>
          </thead>
          <tbody>
            {state.players.map((p, i) => {
              const playedScores = p.scores.slice(0, state.holesCount)
              const sum = playedScores.reduce((a, b) => a + (b || 0), 0)
              const parPlayed = holes.slice(0, playedScores.filter(Boolean).length).reduce((a, c) => a + c.par, 0)
              const diff = playedScores.filter(Boolean).length > 0 ? sum - parPlayed : 0
              return (
                <tr key={i} className={live && i === state.turn ? 'is-turn' : ''}>
                  <td>
                    <span className="golf-dot" style={{ background: p.color }} />
                    <span className="golf-name">{p.name}</span>
                  </td>
                  {holes.map((h, hi) => (
                    <td key={h.id} className={live && hi === state.holeIndex ? 'is-now' : ''}>
                      {p.scores[hi] ?? (hi === state.holeIndex ? state.balls[i]?.strokes || '-' : '-')}
                    </td>
                  ))}
                  <td><strong>{sum || '-'}</strong></td>
                  <td>{playedScores.filter(Boolean).length > 0 ? formatRelativePar(diff) : '-'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function Golf({ player }) {
  const [mode, setMode] = useState('bot')
  const [map, setMap] = useState('meadow')
  const [holesCount, setHolesCount] = useState(9)
  const [level, setLevel] = useState('medium')
  const [playerCount, setPlayerCount] = useState(2)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [paused, setPaused] = useState(false)
  const [view3d, setView3d] = useState(true)
  const [banner, setBanner] = useState('')

  const [state, setState] = useState(() =>
    newMatch({ mode, map, level, holesCount, playerCount, playerName: player?.name || 'Bạn' })
  )

  const stateRef = useRef(state)
  const mutedRef = useRef(muted)
  const rafRef = useRef(null)
  const bannerTimer = useRef(null)

  stateRef.current = state
  mutedRef.current = muted

  const course = currentCourse(state)
  const courseMap = MAPS.find(m => m.id === course.map)
  const currentPlayer = state.players[state.turn]
  const currentBall = state.balls[state.turn]
  const totalPar = state.holes.reduce((a, c) => a + c.par, 0)

  const showBanner = useCallback((text, ms = 1800) => {
    setBanner(text)
    if (bannerTimer.current) clearTimeout(bannerTimer.current)
    if (ms > 0) bannerTimer.current = setTimeout(() => setBanner(''), ms)
  }, [])

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    if (bannerTimer.current) clearTimeout(bannerTimer.current)
  }, [])

  // Continuous animation loop for moving obstacles, water ripples, and physics
  useEffect(() => {
    if (!playing || paused) return
    let last = performance.now(), wait = 0
    const loop = (now) => {
      const dtMs = Math.min(40, now - last)
      last = now
      const dt = dtMs / 16.6667
      const cur = stateRef.current

      if (cur.status === 'moving') {
        const nextBalls = cur.balls.map(b => ({ ...b }))
        const b = nextBalls[cur.turn]
        const holeNow = currentCourse(cur)
        const { events } = stepPhysics(b, holeNow, cur.time, dt)

        for (const ev of events) {
          if (ev === 'wall') playGolfSound('wall', mutedRef.current)
          else if (ev === 'bumper') playGolfSound('bumper', mutedRef.current)
          else if (ev === 'portal') playGolfSound('portal', mutedRef.current)
          else if (ev === 'boost') playGolfSound('boost', mutedRef.current)
          else if (ev === 'water' || ev === 'void') {
            playGolfSound('water', mutedRef.current)
            const text = ev === 'void'
              ? (holeNow.map === 'sea' ? 'Bị xoáy nước cuốn!' : 'Bị hố đen nuốt!')
              : MAPS.find(m => m.id === holeNow.map).splash
            showBanner(`${text} +1 gậy phạt`)
          } else if (ev === 'hole') {
            const par = holeNow.par
            const label = scoreLabel(b.strokes, par)
            playGolfSound(b.strokes === 1 ? 'hio' : 'hole', mutedRef.current)
            showBanner(`${cur.players[cur.turn].name}: ${label} (${b.strokes} gậy)`, 2200)
          }
        }

        if (!isBallMoving(b)) {
          const updated = advanceTurn({ ...cur, balls: nextBalls, time: cur.time + dtMs / 1000 })
          if (updated.status === 'match-done') {
            playGolfSound('win', mutedRef.current)
            if (updated.mode === 'solo' && updated.map !== 'mix') {
              const key = bestKey(player, updated.holesCount, updated.map)
              const prev = Number(read(key))
              const score = updated.players[0].total
              if (!prev || score < prev) save(key, String(score))
            }
          }
          setState(updated)
        } else {
          setState({ ...cur, balls: nextBalls, time: cur.time + dtMs / 1000 })
        }
      } else if (cur.status === 'aiming') {
        // Hố không có vật cản chạy thì lúc ngắm chỉ có cờ và mặt nước động, 30 hình mỗi giây là đủ.
        const { movers, spinners } = currentCourse(cur)
        wait += dtMs
        if (movers.length || spinners.length || wait > 30) {
          const step = wait / 1000
          wait = 0
          setState(prev => ({ ...prev, time: prev.time + step }))
        }
      }

      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [playing, paused, player, showBanner])

  const shoot = useCallback((angle, power) => {
    const cur = stateRef.current
    if (cur.status !== 'aiming') return
    const ball = cur.balls[cur.turn]
    if (!ball || ball.inHole) return

    playGolfSound('putt', mutedRef.current)
    const nextBalls = cur.balls.map((b, i) =>
      i === cur.turn
        ? {
            ...b,
            lastX: b.x,
            lastY: b.y,
            roll: 0,
            rest: 0,
            vx: Math.cos(angle) * power,
            vy: Math.sin(angle) * power,
            strokes: b.strokes + 1
          }
        : b
    )
    setState({ ...cur, balls: nextBalls, status: 'moving' })
  }, [])

  // Auto-shoot for Bot turn
  useEffect(() => {
    if (!playing || paused || state.status !== 'aiming') return
    if (!currentPlayer?.isBot) return
    const t = setTimeout(() => {
      const cur = stateRef.current
      if (cur.status !== 'aiming' || !cur.players[cur.turn]?.isBot) return
      const { angle, power } = chooseBotShot(cur.balls[cur.turn], currentCourse(cur), cur.level, cur.time)
      shoot(angle, power)
    }, 650)
    return () => clearTimeout(t)
  }, [playing, paused, state.status, state.turn, state.holeIndex, currentPlayer, shoot])

  useEffect(() => {
    if (!playing || state.status === 'match-done') return
    const onKey = e => {
      if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !document.querySelector('dialog[open]') && !e.target.closest?.('input,select,textarea')) {
        e.preventDefault()
        setPaused(p => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, state.status])

  function startMatch() {
    setState(newMatch({ mode, map, level, holesCount, playerCount, playerName: player?.name || 'Bạn' }))
    setBanner('')
    setPaused(false)
    setPlaying(true)
  }

  async function changeMode() {
    if (state.status !== 'match-done') {
      const ok = await askUser('Bỏ vòng golf đang chơi?')
      if (!ok) return
    }
    setPlaying(false)
    setBanner('')
  }

  function handleNextHole() {
    setState(prev => nextHole(prev))
    setBanner('')
  }

  if (!playing) {
    const best = mode === 'solo' && map !== 'mix' ? read(bestKey(player, holesCount, map)) : null
    return (
      <StartScreen path="golf-mini" start={startMatch}>
        <Choices title="Chế độ" options={MODE_OPTIONS} value={mode} onChange={setMode} />
        <Choices title="Sân chơi" options={MAP_OPTIONS} value={map} onChange={setMap} columns={3} />
        <Choices title="Số hố" options={HOLES_OPTIONS} value={holesCount} onChange={setHolesCount} />
        {mode === 'bot' && (
          <Choices title="Độ khó máy" options={LEVEL_OPTIONS} value={level} onChange={setLevel} />
        )}
        {mode === 'local' && (
          <Choices title="Số người chơi" options={COUNT_OPTIONS} value={playerCount} onChange={setPlayerCount} />
        )}
        {best && (
          <p className="golf-best">Kỷ lục cá nhân ({MAPS.find(m => m.id === map).name}, {holesCount} hố): <strong>{best} gậy</strong></p>
        )}
      </StartScreen>
    )
  }

  const winner =
    state.status === 'match-done'
      ? [...state.players].sort((a, b) => a.total - b.total)[0]
      : null

  return (
    <main className="golf-wrap">
      <div className="golf-hud">
        <div className="golf-hole-info">
          <strong>Hố {state.holeIndex + 1}/{state.holesCount}</strong>
          <span>{courseMap.icon} {course.name} · Par {course.par}</span>
        </div>

        <div className="golf-turn-info">
          <span className="golf-dot" style={{ background: currentPlayer?.color }} />
          <span>{currentPlayer?.name}</span>
          <span className="golf-strokes">Gậy: <b>{currentBall?.strokes ?? 0}</b></span>
        </div>

        <div className="golf-actions">
          <button
            type="button"
            className="golf-icon-btn"
            onClick={() => setView3d(v => !v)}
            title={view3d ? 'Chuyển góc nhìn 2D từ trên' : 'Chuyển góc nhìn 3D'}
          >
            {view3d ? '2D' : '3D'}
          </button>
          <button
            type="button"
            className="golf-icon-btn"
            onClick={() => setPaused(p => !p)}
            aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
          >
            {paused ? '▶' : 'Ⅱ'}
          </button>
          <SoundButton sound={{ enabled: !muted, toggle: () => setMuted(m => !m) }} />
          <button type="button" className="mode-switch" onClick={changeMode}>
            ⚙ Đổi chế độ
          </button>
        </div>
      </div>

      <div className="golf-stage">
        {view3d ? (
          <Course3D
            course={course}
            players={state.players}
            balls={state.balls}
            turn={state.turn}
            time={state.time}
            canAim={!paused && state.status === 'aiming' && !currentPlayer?.isBot}
            onShoot={shoot}
          />
        ) : (
          <Course2D
            course={course}
            players={state.players}
            balls={state.balls}
            turn={state.turn}
            time={state.time}
            canAim={!paused && state.status === 'aiming' && !currentPlayer?.isBot}
            onShoot={shoot}
          />
        )}

        {paused && state.status !== 'match-done' && (
          <div className="golf-overlay">
            <div className="golf-result-card">
              <h2>Đang tạm dừng</h2>
              <p>Hố {state.holeIndex + 1}/{state.holesCount} · {course.name}</p>
              <button type="button" className="primary" onClick={() => setPaused(false)}>▶ Tiếp tục (P)</button>
            </div>
          </div>
        )}

        {banner && (
          <div className="golf-banner" role="status">
            {banner}
          </div>
        )}

        {state.status === 'hole-done' && (
          <div className="golf-overlay">
            <div className="golf-result-card">
              <h2>Hoàn thành hố {state.holeIndex + 1}!</h2>
              <p>Par {course.par} · {course.name}</p>
              <div className="golf-mini-scores">
                {state.players.map((p, i) => (
                  <div key={i} className="golf-mini-row">
                    <span><span className="golf-dot" style={{ background: p.color }} /> {p.name}</span>
                    <strong>{p.scores[state.holeIndex]} gậy ({scoreLabel(p.scores[state.holeIndex], course.par)})</strong>
                  </div>
                ))}
              </div>
              <button type="button" className="primary" onClick={handleNextHole}>
                Hố tiếp theo →
              </button>
            </div>
          </div>
        )}

        {state.status === 'match-done' && (
          <div className="golf-overlay">
            <div className="golf-result-card golf-final-card">
              <h2>{state.mode === 'solo' ? 'Hoàn thành vòng golf!' : `${winner?.name} chiến thắng!`}</h2>
              <p>
                Tổng {state.holesCount} hố · Par {totalPar}
              </p>
              <Scorecard state={state} />
              <div className="golf-final-actions">
                <button type="button" className="primary" onClick={startMatch}>
                  ↻ Chơi lại
                </button>
                <button type="button" className="mode-switch" onClick={changeMode}>
                  ⚙ Đổi chế độ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {state.status !== 'match-done' && <Scorecard state={state} />}

      <p className="golf-hint">
        Kéo ngược trên sân (Esc để hủy) hoặc dùng ←/→ ngắm, ↑/↓ chỉnh lực, Space đánh · P tạm dừng.
      </p>
    </main>
  )
}
