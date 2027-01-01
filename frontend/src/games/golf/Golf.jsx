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
import { COLS, ROWS, decode, empty as blank, encode, has, kinds, problem, put, readDraft, sample, toCourse } from './own.mjs'
import { THEMES } from './themes.mjs'
import Maker, { Share } from '../../ui/Maker'
import { shareLink } from '../../shareLink'
import { playGolfSound } from './sound.mjs'
import './golf.css'

const MODE_OPTIONS = [
  ['bot', 'Đấu máy', '1 người'],
  ['solo', 'Chơi đơn', 'Kỷ lục'],
  ['local', 'Cùng máy', '2–4 người'],
  ['own', 'Tự vẽ hố', 'Gửi link']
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

// Bảng vẽ hố golf: mỗi ô một món.
function Draw({ draft, ...rest }) {
  const theme = THEMES[MAPS[draft.theme].id], paints = { '#': theme.wall || '#8b5a34', s: '#efd08a', w: theme.water || '#3aa0e8', i: '#d8f3ff' }
  return <Maker title="Tự vẽ hố golf" cols={COLS} rows={ROWS} draft={draft} tools={kinds} themes={MAPS.map(m => m.icon + ' ' + m.name)} empty={blank} wrong={problem(draft)}
    ready="Hố đã có lối đi. Đánh thử vào lỗ để lấy link." has={has} paint={(d, i, kind, { first, on }) => first || !'th'.includes(kind) ? put(d, i, kind, on) : d} {...rest}>
    {[...draft.cells].map((c, i) => {
      const x = i % COLS, y = Math.floor(i / COLS), icon = 'thox'.includes(c) && kinds.find(k => k[0] === c)[1]
      return <g key={i}><rect x={x} y={y} width="1.01" height="1.01" fill={paints[c] || ((x + y) % 2 ? '#7cc95f' : '#70bd54')}/>
        {c === 'h' ? <circle cx={x + .5} cy={y + .5} r=".34" fill="#15202b" stroke="#fff" strokeWidth=".07"/> : icon && <text x={x + .5} y={y + .78} fontSize=".76" textAnchor="middle">{icon}</text>}</g>
    })}
  </Maker>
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
  // Hố tự vẽ: bản vẽ dở lưu trên máy, đánh thử vào lỗ mới có link ?ho= để gửi.
  const [asked] = useState(() => new URLSearchParams(location.search).get('ho')), [gift] = useState(() => decode(asked))
  const draftKey = JSON.stringify(['golf-ve', player?.type, player?.name])
  const [draft, setDraft] = useState(() => readDraft(read(draftKey))), [from, setFrom] = useState(draft ? 'draft' : 'sample'), [making, setMaking] = useState(false)
  const edit = next => { setDraft(next); save(draftKey, JSON.stringify(next)) }
  const [mode, setMode] = useState(gift ? 'gift' : 'bot')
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

  // Hố bạn đố hoặc hố tự vẽ đã đánh vào lỗ: chọn được làm sân khi chơi cùng máy.
  const ready = gift || decode(read(draftKey + ':ma'))
  const pick = next => { setMode(next); if (next !== 'local' && map === 'own') setMap('meadow') }
  const giftKey = JSON.stringify(['golf-ho', player?.type, player?.name, gift?.code])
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
            if (updated.mode === 'solo' && updated.map !== 'mix' && (updated.map !== 'own' || updated.balls[0].inHole)) {
              if (mode === 'own') save(draftKey + ':ma', encode(draft, updated.players[0].total))
              const key = mode === 'own' ? '' : updated.map === 'own' ? giftKey : bestKey(player, updated.holesCount, updated.map)
              const prev = key && Number(read(key))
              const score = updated.players[0].total
              if (key && (!prev || score < prev)) save(key, String(score))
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
  }, [playing, paused, player, showBanner, mode])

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

  async function make() {
    if (from !== 'draft') {
      if (draft && !await askUser('Bản đang vẽ dở sẽ bị thay. Vẽ bản mới?')) return
      edit(from === 'blank' ? blank() : sample()); setFrom('draft')
    }
    setMaking(true)
  }
  function startMatch() {
    const own = mode === 'own' ? toCourse(draft) : mode === 'gift' ? toCourse(gift.draft, gift.strokes) : map === 'own' ? toCourse(ready.draft, ready.strokes) : null
    setState(own ? newMatch({ mode: mode === 'local' ? 'local' : 'solo', course: own, playerCount, playerName: player?.name || 'Bạn' }) : newMatch({ mode, map, level, holesCount, playerCount, playerName: player?.name || 'Bạn' }))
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
    setMaking(mode === 'own')
    setBanner('')
  }

  function handleNextHole() {
    setState(prev => nextHole(prev))
    setBanner('')
  }

  if (!playing && making) return <Draw draft={draft} change={edit} test={startMatch} leave={() => { setFrom('draft'); setMaking(false) }} />
  if (!playing) {
    const own = mode === 'own' || mode === 'gift'
    const best = mode === 'solo' && map !== 'mix' ? read(bestKey(player, holesCount, map)) : null
    return (
      <StartScreen path="golf-mini" start={mode === 'own' ? make : startMatch}>
        <Choices title="Chế độ" columns={gift ? 3 : 2} options={gift ? [['gift', 'Hố bạn đố', gift.strokes + ' gậy là hòa'], ...MODE_OPTIONS] : MODE_OPTIONS} value={mode} onChange={pick} />
        {asked && !gift && <p className="entry-note" role="alert">Link hố golf bị hỏng hoặc thiếu. Hãy xin lại link.</p>}
        {mode === 'gift' && <p className="entry-note">Người vẽ đánh vào lỗ sau {gift.strokes} gậy. {read(giftKey) ? 'Kỷ lục của bạn: ' + read(giftKey) + ' gậy.' : 'Bạn đánh ít gậy hơn được không?'}</p>}
        {mode === 'own' && <><Choices title="Bắt đầu từ" value={from} onChange={setFrom} options={[...draft ? [['draft', 'Bản đang vẽ', 'Vẽ tiếp']] : [], ['sample', 'Hố mẫu', 'Sửa cho nhanh'], ['blank', 'Bảng trống', 'Tự vẽ hết']]} />
          <p className="entry-note">Vẽ xong phải tự đánh vào lỗ một lần thì mới có link để gửi và chọn được hố này khi chơi Cùng máy.</p></>}
        {!own && <><Choices title="Sân chơi" options={mode === 'local' && ready ? [['own', gift ? '🎁 Hố bạn đố' : '✎ Hố tự vẽ', '1 hố'], ...MAP_OPTIONS] : MAP_OPTIONS} value={map} onChange={setMap} columns={3} />
        {map !== 'own' && <Choices title="Số hố" options={HOLES_OPTIONS} value={holesCount} onChange={setHolesCount} />}</>}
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

  const alone = state.map === 'own' && state.mode === 'solo'
  const winner =
    state.status === 'match-done'
      ? [...state.players].sort((a, b) => a.total - b.total)[0]
      : null

  return (
    <main className={'golf-wrap' + (alone ? ' golf-own' : '')}>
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
            {mode === 'own' ? '✎ Sửa hố' : '⚙ Đổi chế độ'}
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
              <h2>{alone ? (!state.balls[0].inHole ? 'Chưa vào lỗ!' : mode === 'own' ? 'Vào lỗ rồi!' : state.players[0].total < gift.strokes ? 'Bạn thắng người vẽ!' : state.players[0].total === gift.strokes ? 'Hòa người vẽ!' : 'Vào lỗ rồi!') : state.mode === 'solo' ? 'Hoàn thành vòng golf!' : `${winner?.name} chiến thắng!`}</h2>
              <p>
                {alone ? mode === 'own' ? state.balls[0].inHole ? 'Mốc cho người chơi: ' + state.players[0].total + ' gậy' : 'Thử lại hoặc sửa hố cho dễ hơn.' : 'Bạn ' + state.players[0].total + ' gậy · Người vẽ ' + gift.strokes + ' gậy' : `Tổng ${state.holesCount} hố · Par ${totalPar}`}
              </p>
              {!alone && <Scorecard state={state} />}
              {alone && mode === 'own' && state.balls[0].inHole && <Share send={() => shareLink('Golf mini', 'Đố bạn đánh vào lỗ trong ' + state.players[0].total + ' gậy!', location.origin + '/golf-mini?ho=' + encode(draft, state.players[0].total))} />}
              <div className="golf-final-actions">
                <button type="button" className="primary" onClick={startMatch}>
                  ↻ Chơi lại
                </button>
                <button type="button" className="mode-switch" onClick={changeMode}>
                  {mode === 'own' ? '✎ Sửa hố' : '⚙ Đổi chế độ'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {state.status !== 'match-done' && !alone && <Scorecard state={state} />}

      <p className="golf-hint">
        Kéo ngược trên sân (Esc để hủy) hoặc dùng ←/→ ngắm, ↑/↓ chỉnh lực, Space đánh · P tạm dừng.
      </p>
    </main>
  )
}
