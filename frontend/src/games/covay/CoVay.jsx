import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import {
  EMPTY,
  BLACK,
  WHITE,
  KOMI,
  SIZES,
  freshGame,
  checkMove,
  playMove,
  passTurn,
  resignGame,
  chooseBotMove,
  starPoints,
  settleDead,
  toggleDead,
  estimateDead,
} from './rules.mjs'
import './covay.css'

const SIZE_OPTIONS = [
  [9, '9 × 9', 'Nhanh · 5–10 phút'],
  [13, '13 × 13', 'Chuẩn mini'],
]

const MODES = [
  ['bot', 'Đấu máy', 'Chơi với AI'],
  ['local', '2 người cùng máy', 'Luân phiên đặt quân'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi thư giãn'],
  ['vua', 'Vừa', 'Biết ăn & cứu quân'],
  ['kho', 'Khó', 'Tính chiến thuật'],
]

const LEVEL_NAMES = { de: 'Dễ', vua: 'Vừa', kho: 'Khó' }
const MODE_NAMES = { bot: 'Đấu máy', local: '2 người cùng máy' }
const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N']

function statsKey(player) {
  return `covay:stats:${player?.type || 'guest'}:${player?.name || 'local'}`
}

function loadStats(player) {
  try {
    const raw = JSON.parse(read(statsKey(player)))
    if (raw && typeof raw.wins === 'number') {
      return { wins: raw.wins || 0, losses: raw.losses || 0 }
    }
  } catch {}
  return { wins: 0, losses: 0 }
}

// Ván dừng vì hai bên bỏ lượt thì gạch sẵn quân chết rồi mới tính đất.
const withDead = next =>
  next.done && next.endReason === 'score' ? settleDead(next, estimateDead(next.board, next.size)) : next

function formatScore(val) {
  return Number.isInteger(val) ? String(val) : val.toFixed(1)
}

export default function CoVay({ player }) {
  const [size, setSize] = useState(() => {
    const saved = Number(read('covay:size'))
    return SIZES.includes(saved) ? saved : 9
  })
  const [mode, setMode] = useState(() => (read('covay:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => {
    const saved = read('covay:level')
    return saved && LEVEL_NAMES[saved] ? saved : 'vua'
  })
  const [started, setStarted] = useState(false)
  const [history, setHistory] = useState(() => [freshGame(9)])
  const [notice, setNotice] = useState(null) // { text, warn }
  const [stats, setStats] = useState(() => loadStats(player))

  const sound = useSounds('covay')
  const reportedRef = useRef(false)

  const state = history[history.length - 1]
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === WHITE
  const [settled, setSettled] = useState(false)
  const final = state.done && (settled || state.endReason === 'resign')
  const checking = state.done && !final
  const playing = started && history.length > 1 && !final

  useEffect(() => {
    setStats(loadStats(player))
  }, [player?.type, player?.name])

  const hoshiSet = useMemo(
    () => new Set(starPoints(state.size).map(([r, c]) => r * state.size + c)),
    [state.size]
  )

  function playEndSound(next) {
    if (mode === 'bot') {
      sound.play(next.winner === BLACK ? 'win' : 'miss')
    } else {
      sound.play('win')
    }
  }

  function handleIntersectionClick(r, c) {
    if (checking && mode === 'local' && state.board[r * state.size + c] !== EMPTY) {
      setHistory(prev => [...prev.slice(0, -1), toggleDead(state, r, c)])
      sound.play('flip')
      return
    }
    if (state.done || isBotTurn) return
    const check = checkMove(state, r, c)
    if (!check.ok) {
      if (check.reason === 'suicide') {
        setNotice({ text: 'Không thể đặt quân tự sát (hết khí)!', warn: true })
        sound.play('miss')
      } else if (check.reason === 'ko') {
        setNotice({ text: 'Vi phạm luật Ko (cướp cờ) — hãy đi nước khác trước!', warn: true })
        sound.play('miss')
      }
      return
    }

    const next = playMove(state, r, c)
    if (!next) return
    setHistory(prev => [...prev, next])

    if (next.lastMove.captured.length > 0) {
      setNotice({
        text: `Ăn được ${next.lastMove.captured.length} quân!`,
        warn: false,
      })
      sound.play('match')
    } else {
      setNotice(null)
      sound.play('flip')
    }
  }

  function handlePass() {
    if (state.done || isBotTurn) return
    const mover = state.turn === BLACK ? (mode === 'bot' ? (player?.nick || 'Bạn') : 'Quân Đen') : 'Quân Trắng'
    const next = passTurn(state)
    if (!next) return
    setHistory(prev => [...prev, withDead(next)])
    if (next.done) {
      setNotice({ text: 'Cả hai bên bỏ lượt. Xem lại quân chết rồi chốt điểm.', warn: false })
      sound.play('flip')
    } else {
      setNotice({ text: `${mover} bỏ lượt. Bỏ lượt tiếp sẽ kết thúc ván.`, warn: false })
      sound.play('flip')
    }
  }

  async function handleResign() {
    if (state.done || isBotTurn) return
    const moverName = state.turn === BLACK ? (mode === 'bot' ? 'Bạn' : 'Quân Đen') : 'Quân Trắng'
    if (!(await askUser(`${moverName} chắc chắn muốn đầu hàng ván này?`))) return
    const next = resignGame(state, state.turn)
    if (!next) return
    setHistory(prev => [...prev, next])
    setNotice({ text: `${moverName} đã đầu hàng.`, warn: false })
    playEndSound(next)
  }

  // Lượt của máy (Quân Trắng)
  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      const move = chooseBotMove(state, level)
      const played = move.type === 'pass' ? null : playMove(state, move.r, move.c)
      const next = played || passTurn(state)
      if (!next) return
      setHistory(prev => (prev[prev.length - 1] === state ? [...prev, withDead(next)] : prev))
      if (!played) {
        setNotice({
          text: next.done
            ? 'Máy cũng bỏ lượt. Xem lại quân chết rồi chốt điểm.'
            : 'Máy bỏ lượt. Bạn có thể đi tiếp hoặc bỏ lượt để kết thúc.',
          warn: false,
        })
        sound.play('flip')
      } else if (next.lastMove.captured.length > 0) {
        setNotice({ text: `Máy vừa ăn ${next.lastMove.captured.length} quân của bạn!`, warn: true })
        sound.play('match')
      } else {
        setNotice(null)
        sound.play('flip')
      }
    }, 380)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level, sound])

  // Ghi nhận kết quả & lưu thống kê thắng/thua
  useEffect(() => {
    if (!started || !final) {
      reportedRef.current = false
      return
    }
    if (reportedRef.current) return
    reportedRef.current = true

    // Hai người chung máy thì không biết ai thắng nên không ghi vào hồ sơ.
    if (mode === 'bot') {
      const res = state.winner === BLACK ? 1 : -1
      finishGame('covay', res)
      const prev = loadStats(player)
      const next = { wins: prev.wins + (res > 0 ? 1 : 0), losses: prev.losses + (res < 0 ? 1 : 0) }
      save(statsKey(player), JSON.stringify(next))
      setStats(next)
    }
  }, [started, final, state.winner, mode, player])

  function settle() {
    setSettled(true)
    setNotice(null)
    playEndSound(state)
  }

  // Chưa đồng ý quân nào chết thì quay lại trước hai lượt bỏ và đánh tiếp cho rõ.
  function playOn() {
    setHistory(prev => prev.slice(0, -2))
    setNotice({ text: 'Đánh tiếp để phân rõ sống chết.', warn: false })
  }

  function startNewGame(boardSize = size) {
    reportedRef.current = false
    setHistory([freshGame(boardSize)])
    setSettled(false)
    setNotice(null)
  }

  async function handleRestart() {
    if (playing && !(await askUser('Bỏ ván đang chơi để bắt đầu ván mới?'))) return
    startNewGame(size)
  }

  async function handleLeave() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    startNewGame(size)
    setStarted(false)
    window.scrollTo(0, 0)
  }

  // Đi lại: nếu đấu máy thì lùi về lượt gần nhất của Quân Đen
  const undoTarget = useMemo(() => {
    if (history.length <= 1 || isBotTurn || state.done) return -1
    if (mode === 'bot') {
      for (let i = history.length - 2; i >= 0; i--) {
        if (history[i].turn === BLACK) return i
      }
      return -1
    }
    return history.length - 2
  }, [history, mode, isBotTurn, state.done])

  function handleUndo() {
    if (undoTarget < 0) return
    reportedRef.current = false
    setHistory(prev => prev.slice(0, undoTarget + 1))
    setNotice(null)
    sound.play('flip')
  }

  if (!started) {
    return (
      <StartScreen
        path="co-vay"
        start={() => {
          startNewGame(size)
          setStarted(true)
        }}
      >
        <Choices
          title="Kích thước bàn cờ"
          options={SIZE_OPTIONS}
          value={size}
          onChange={next => {
            setSize(next)
            save('covay:size', String(next))
          }}
        />
        <Choices
          title="Chế độ chơi"
          options={MODES}
          value={mode}
          onChange={next => {
            setMode(next)
            save('covay:mode', next)
          }}
        />
        {mode === 'bot' && (
          <Choices
            title="Độ khó"
            options={LEVELS}
            value={level}
            onChange={next => {
              setLevel(next)
              save('covay:level', next)
            }}
          />
        )}
      </StartScreen>
    )
  }

  const blackName = mode === 'bot' ? (player?.nick || 'Bạn') : 'Quân Đen'
  const whiteName = mode === 'bot' ? `Máy (${LEVEL_NAMES[level]})` : 'Quân Trắng'

  const statusText = checking
    ? 'Hai bên đã dừng, đang kiểm quân'
    : state.done
    ? state.endReason === 'resign'
      ? mode === 'bot'
        ? state.winner === BLACK
          ? 'Máy đầu hàng — Bạn thắng!'
          : 'Bạn đầu hàng — Máy thắng!'
        : `${state.winner === BLACK ? blackName : whiteName} thắng (đối thủ đầu hàng)!`
      : mode === 'bot'
        ? state.winner === BLACK
          ? `Bạn thắng hơn ${formatScore(state.score.margin)} mục!`
          : `Máy thắng hơn ${formatScore(state.score.margin)} mục!`
        : `${state.winner === BLACK ? blackName : whiteName} thắng hơn ${formatScore(state.score.margin)} mục!`
    : isBotTurn
      ? `${whiteName} đang suy nghĩ…`
      : `Lượt của ${state.turn === BLACK ? blackName : whiteName}`

  // Hình học SVG bàn cờ (540×540)
  const SVG_SIZE = 540
  const PAD = state.size === 13 ? 34 : 42
  const STEP = (SVG_SIZE - PAD * 2) / (state.size - 1)
  const STONE_R = STEP * 0.455
  const HIT_R = STEP * 0.49
  const HOSHI_R = state.size === 13 ? 3.8 : 4.6
  const COORD_FONT = state.size === 13 ? 11 : 13
  const TERR_SIZE = STEP * 0.34
  const coordPos = i => PAD + i * STEP

  return (
    <main className="gv" onClickCapture={sound.enabled ? sound.prepare : undefined}>
      <div className="gv-head">
        <h1>Cờ vây mini</h1>
        <SoundButton sound={sound} />
        <ModeButton onClick={handleLeave}>
          ⚙ Đổi chế độ · {state.size}×{state.size} · {MODE_NAMES[mode]}
          {mode === 'bot' ? ' · ' + LEVEL_NAMES[level] : ''}
        </ModeButton>
      </div>

      <div className="gv-top">
        <div className="gv-players">
          <div
            className={
              'gv-card' +
              (!state.done && state.turn === BLACK ? ' is-turn' : '') +
              (final && state.winner === BLACK ? ' is-won' : '')
            }
          >
            <span className="gv-stone-dot is-black" aria-hidden="true" />
            <div className="gv-card-info">
              <strong>{blackName}</strong>
              <small>Đen · Đi trước</small>
            </div>
            <div className="gv-cap" aria-label={`Quân Đen bắt được ${state.captures[BLACK]} quân`}>
              <b>{state.captures[BLACK]}</b>
              <span>Bắt</span>
            </div>
          </div>

          <div
            className={
              'gv-card' +
              (!state.done && state.turn === WHITE ? ' is-turn' : '') +
              (final && state.winner === WHITE ? ' is-won' : '')
            }
          >
            <span className="gv-stone-dot is-white" aria-hidden="true" />
            <div className="gv-card-info">
              <strong>{whiteName}</strong>
              <small>Trắng · +{KOMI}</small>
            </div>
            <div className="gv-cap" aria-label={`Quân Trắng bắt được ${state.captures[WHITE]} quân`}>
              <b>{state.captures[WHITE]}</b>
              <span>Bắt</span>
            </div>
          </div>
        </div>

        <p className="gv-status" role="status">
          {statusText}
        </p>
        {notice && (
          <p className={'gv-banner' + (notice.warn ? ' is-warn' : '')} role="status">
            {notice.warn ? '⚠ ' : '✦ '}
            {notice.text}
          </p>
        )}
      </div>

      <div className="gv-board-wrap">
        <svg
          className="gv-svg"
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          role="grid"
          aria-label={`Bàn cờ vây ${state.size} nhân ${state.size}`}
        >
          <defs>
            <radialGradient id="gv-stone-black" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#63697f" />
              <stop offset="44%" stopColor="#262836" />
              <stop offset="100%" stopColor="#0d0e15" />
            </radialGradient>
            <radialGradient id="gv-stone-white" cx="32%" cy="26%" r="74%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="60%" stopColor="#f2eee6" />
              <stop offset="100%" stopColor="#c5beb2" />
            </radialGradient>
          </defs>

          {/* Tọa độ viền bàn */}
          <g aria-hidden="true">
            {Array.from({ length: state.size }, (_, i) => {
              const p = coordPos(i)
              const rowNum = state.size - i
              return (
                <g key={'c' + i}>
                  <text className="gv-coord" x={p} y={PAD * 0.42} fontSize={COORD_FONT}>
                    {COL_LABELS[i]}
                  </text>
                  <text className="gv-coord" x={p} y={SVG_SIZE - PAD * 0.42} fontSize={COORD_FONT}>
                    {COL_LABELS[i]}
                  </text>
                  <text className="gv-coord" x={PAD * 0.42} y={p} fontSize={COORD_FONT}>
                    {rowNum}
                  </text>
                  <text className="gv-coord" x={SVG_SIZE - PAD * 0.42} y={p} fontSize={COORD_FONT}>
                    {rowNum}
                  </text>
                </g>
              )
            })}
          </g>

          {/* Lưới ngang & dọc */}
          <g aria-hidden="true">
            {Array.from({ length: state.size }, (_, i) => {
              const p = coordPos(i)
              const edge = i === 0 || i === state.size - 1
              const sw = edge ? 2.1 : 1.35
              return (
                <g key={'l' + i}>
                  <line
                    className="gv-grid-line"
                    x1={PAD}
                    y1={p}
                    x2={SVG_SIZE - PAD}
                    y2={p}
                    strokeWidth={sw}
                  />
                  <line
                    className="gv-grid-line"
                    x1={p}
                    y1={PAD}
                    x2={p}
                    y2={SVG_SIZE - PAD}
                    strokeWidth={sw}
                  />
                </g>
              )
            })}
          </g>

          {/* Điểm sao (Hoshi) */}
          <g aria-hidden="true">
            {Array.from(hoshiSet).map(idx => {
              const r = Math.floor(idx / state.size)
              const c = idx % state.size
              return <circle key={'h' + idx} className="gv-hoshi" cx={coordPos(c)} cy={coordPos(r)} r={HOSHI_R} />
            })}
          </g>

          {/* Các giao điểm, quân cờ & lãnh thổ cuối ván */}
          {Array.from({ length: state.size * state.size }, (_, idx) => {
            const r = Math.floor(idx / state.size)
            const c = idx % state.size
            const cx = coordPos(c)
            const cy = coordPos(r)
            const stone = state.board[idx]
            const isDead = Boolean(state.dead?.includes(idx))
            const isLast =
              state.lastMove &&
              state.lastMove.type === 'play' &&
              state.lastMove.r === r &&
              state.lastMove.c === c
            const interactive = !state.done && !isBotTurn && stone === EMPTY
            const markable = checking && mode === 'local' && stone !== EMPTY
            const terr = state.done && state.score ? state.score.territoryMap[idx] : EMPTY
            const label = `${COL_LABELS[c]}${state.size - r}, ${
              stone === BLACK ? 'quân Đen' : stone === WHITE ? 'quân Trắng' : 'giao điểm trống'
            }${isDead ? ', quân chết' : ''}`

            return (
              <g
                key={idx}
                className={'gv-node' + (interactive || markable ? '' : ' is-disabled')}
                role="button"
                tabIndex={interactive || markable ? 0 : -1}
                aria-label={label}
                onClick={() => handleIntersectionClick(r, c)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleIntersectionClick(r, c)
                  }
                }}
              >
                <circle className="gv-hit" cx={cx} cy={cy} r={HIT_R} />
                <circle className="gv-focus-ring" cx={cx} cy={cy} r={STONE_R + 2} />

                {interactive && (
                  <circle
                    className="gv-ghost"
                    cx={cx}
                    cy={cy}
                    r={STONE_R * 0.92}
                    fill={state.turn === BLACK ? '#181924' : '#ffffff'}
                    stroke={state.turn === BLACK ? '#0d0e15' : '#4a455a'}
                    strokeWidth="1.2"
                  />
                )}

                {stone !== EMPTY && (
                  <g
                    key={`s-${idx}-${isLast ? state.moveCount : 'f'}`}
                    className={'gv-stone' + (isLast ? ' is-new' : '') + (isDead ? ' is-dead' : '')}
                  >
                    <circle
                      cx={cx + 1.4}
                      cy={cy + 2.4}
                      r={STONE_R}
                      fill="rgba(28, 22, 16, 0.34)"
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={STONE_R}
                      fill={stone === BLACK ? 'url(#gv-stone-black)' : 'url(#gv-stone-white)'}
                      stroke={stone === BLACK ? '#0e0f16' : '#534d60'}
                      strokeWidth={state.size === 13 ? 1.2 : 1.5}
                    />
                    <path
                      d={`M${cx - STONE_R * 0.52} ${cy - STONE_R * 0.28}a${STONE_R * 0.62} ${
                        STONE_R * 0.62
                      } 0 0 1 ${STONE_R * 0.58} ${-STONE_R * 0.34}`}
                      fill="none"
                      stroke={stone === BLACK ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.92)'}
                      strokeWidth={state.size === 13 ? 1.8 : 2.3}
                      strokeLinecap="round"
                    />
                    {isLast && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={STONE_R * 0.42}
                        fill="none"
                        stroke={stone === BLACK ? '#ffda50' : '#d92e55'}
                        strokeWidth={state.size === 13 ? 2.4 : 2.8}
                      />
                    )}
                  </g>
                )}

                {(stone === EMPTY || isDead) && terr !== EMPTY && (
                  <rect
                    className="gv-territory"
                    x={cx - TERR_SIZE / 2}
                    y={cy - TERR_SIZE / 2}
                    width={TERR_SIZE}
                    height={TERR_SIZE}
                    rx={TERR_SIZE * 0.22}
                    fill={terr === BLACK ? '#181924' : '#ffffff'}
                    stroke={terr === BLACK ? '#ffda50' : '#201d35'}
                    strokeWidth="2"
                  />
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="gv-side">
        {state.done && state.score && (
          <section className="gv-result" aria-live="polite">
            <h2>{checking ? 'Kiểm quân trước khi chốt' : statusText}</h2>
            {checking && (
              <p className="gv-check">
                Quân mờ là quân chết{state.dead?.length ? ` (${state.dead.length} quân)` : ', ván này không có'}.{' '}
                {mode === 'local' ? 'Chạm vào cụm quân để sửa sống hoặc chết.' : 'Thấy chưa đúng thì bấm Đánh tiếp cho rõ.'}
              </p>
            )}
            <div className="gv-score-grid">
              <div className="gv-score-box">
                <small>{blackName} (Đen)</small>
                <strong>{formatScore(state.score.black)}</strong>
                <small>
                  {state.score.blackStones} quân + {state.score.blackTerritory} đất
                </small>
              </div>
              <div className="gv-score-box">
                <small>{whiteName} (Trắng)</small>
                <strong>{formatScore(state.score.white)}</strong>
                <small>
                  {state.score.whiteStones} quân + {state.score.whiteTerritory} đất + {KOMI}
                </small>
              </div>
            </div>
            {checking ? (
              <>
                <button type="button" className="primary" onClick={settle}>
                  ✓ Chốt điểm
                </button>
                <button type="button" onClick={playOn}>
                  ▶ Đánh tiếp
                </button>
              </>
            ) : (
              <button type="button" className="primary" onClick={() => startNewGame(size)}>
                ↻ Chơi ván mới
              </button>
            )}
          </section>
        )}

        <div className="gv-actions">
          <button type="button" disabled={state.done || isBotTurn} onClick={handlePass}>
            ⏭ Bỏ lượt
          </button>
          <button type="button" disabled={undoTarget < 0} onClick={handleUndo}>
            ↶ Đi lại
          </button>
          <button type="button" disabled={state.done || isBotTurn} onClick={handleResign}>
            🏳 Đầu hàng
          </button>
          <button type="button" onClick={handleRestart}>
            ↻ Ván mới
          </button>
        </div>

        {mode === 'bot' && (
          <section className="gv-stats" aria-label="Thống kê đấu máy">
            <div>
              <strong>{stats.wins}</strong>
              <small>Thắng</small>
            </div>
            <div>
              <strong>{stats.losses}</strong>
              <small>Thua</small>
            </div>
            <div>
              <strong>{state.moveCount}</strong>
              <small>Nước đi</small>
            </div>
          </section>
        )}

        <p className="gv-tip">
          <strong>Luật nhanh:</strong> Đen đi trước. Vây kín mọi giao điểm kề (khí) để ăn cụm quân
          địch. Cấm tự sát và cấm lặp ngay thế cờ trước (luật Ko). Hai bên cùng{' '}
          <strong>Bỏ lượt</strong> sẽ tính điểm kiểu Trung Quốc (quân + đất + Komi {KOMI} cho
          Trắng).
        </p>
      </div>
    </main>
  )
}
