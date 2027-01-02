import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  RED,
  BLUE,
  createInitialState,
  getValidPawnMoves,
  canPlaceWall,
  applyPawnMove,
  applyWallPlacement,
  chooseBotMove,
} from './rules.mjs'
import './quoridor.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn cầm phe Đỏ'],
  ['local', '2 người cùng máy', 'Luân phiên đi'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi thư giãn'],
  ['kho', 'Khó', 'Chặn đường thông minh'],
]

const SIZES = [
  ['7', '7×7 (Nhanh)', '6 tường / người'],
  ['9', '9×9 (Chuẩn)', '10 tường / người'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người cùng máy' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }

function statsKey(player, level) {
  return `quoridor:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
}

function loadStats(player, level) {
  try {
    const raw = JSON.parse(read(statsKey(player, level)))
    if (raw && typeof raw.wins === 'number') {
      return { wins: raw.wins || 0, losses: raw.losses || 0 }
    }
  } catch {}
  return { wins: 0, losses: 0 }
}

export default function Quoridor({ player }) {
  const [mode, setMode] = useState(() => (read('quoridor:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('quoridor:level') === 'de' ? 'de' : 'kho'))
  const [sizeOpt, setSizeOpt] = useState(() => (read('quoridor:size') === '9' ? '9' : '7'))
  const [started, setStarted] = useState(false)
  const [tool, setTool] = useState('move') // 'move' | 'H' | 'V'
  const [history, setHistory] = useState(() => [createInitialState(7)])
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('quoridor')
  const state = history[history.length - 1]
  const size = state.size
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === BLUE
  const playing = started && history.length > 1 && !state.done

  const validMoves = useMemo(() => {
    if (state.done || isBotTurn || tool !== 'move') return new Set()
    return new Set(getValidPawnMoves(state, state.turn).map(m => `${m.r},${m.c}`))
  }, [state, isBotTurn, tool])

  const validWalls = useMemo(() => {
    if (state.done || isBotTurn || (tool !== 'H' && tool !== 'V')) return new Set()
    if (state.wallsLeft[state.turn] <= 0) return new Set()
    const set = new Set()
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        if (canPlaceWall(state, r, c, tool, state.turn)) {
          set.add(`${r},${c}`)
        }
      }
    }
    return set
  }, [state, isBotTurn, tool, size])

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  // Tự chuyển về chế độ đi quân nếu hết tường
  useEffect(() => {
    if (tool !== 'move' && state.wallsLeft[state.turn] <= 0) {
      setTool('move')
    }
  }, [state.turn, state.wallsLeft, tool])

  function commitNext(next) {
    if (!next) return false
    setHistory(prev => [...prev, next])
    setTool('move')

    if (next.done) {
      if (mode === 'bot') {
        const nextStats = {
          wins: stats.wins + (next.winner === RED ? 1 : 0),
          losses: stats.losses + (next.winner === BLUE ? 1 : 0),
        }
        setStats(nextStats)
        save(statsKey(player, level), JSON.stringify(nextStats))
      }
      if (next.winner === RED || mode === 'local') sound.play('win')
      else sound.play('miss')
    } else if (next.lastAction?.type === 'wall') {
      sound.play('match')
    } else {
      sound.play('flip')
    }
    return true
  }

  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      const act = chooseBotMove(state, level)
      if (!act) return
      const next =
        act.type === 'move'
          ? applyPawnMove(state, act.r, act.c)
          : applyWallPlacement(state, act.r, act.c, act.dir)
      if (next) commitNext(next)
    }, 380)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level])

  function startMatch() {
    save('quoridor:mode', mode)
    save('quoridor:level', level)
    save('quoridor:size', sizeOpt)
    setHistory([createInitialState(Number(sizeOpt))])
    setTool('move')
    setStarted(true)
  }

  async function changeMode() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
  }

  async function restart() {
    if (playing && !(await askUser('Bỏ ván hiện tại để chơi ván mới?'))) return
    setHistory([createInitialState(Number(sizeOpt))])
    setTool('move')
  }

  function undo() {
    if (isBotTurn || history.length <= 1) return
    const step = mode === 'bot' && history.length >= 3 && state.turn === RED ? 2 : 1
    setHistory(prev => prev.slice(0, Math.max(1, prev.length - step)))
    setTool('move')
  }

  if (!started) {
    return (
      <StartScreen path="co-rao-chan" start={startMatch}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'bot' && (
          <Choices title="Độ khó máy" options={LEVELS} value={level} onChange={setLevel} />
        )}
        <Choices title="Kích thước bàn" options={SIZES} value={sizeOpt} onChange={setSizeOpt} />
      </StartScreen>
    )
  }

  const redName = mode === 'bot' ? (player?.name || 'Bạn') : 'Phe Đỏ'
  const blueName = mode === 'bot' ? `Máy (${LEVEL_NAMES[level]})` : 'Phe Xanh'
  const modeLabel = mode === 'bot'
    ? `⚙ Đổi chế độ · ${MODE_NAMES[mode]} · ${LEVEL_NAMES[level]} · ${size}×${size}`
    : `⚙ Đổi chế độ · ${MODE_NAMES[mode]} · ${size}×${size}`

  let statusText = ''
  if (state.done) {
    const winName = state.winner === RED ? redName : blueName
    statusText = `🏆 ${winName} đã sang tới bờ đối diện và giành chiến thắng!`
  } else if (isBotTurn) {
    statusText = `⏳ ${blueName} đang suy nghĩ...`
  } else {
    const turnName = state.turn === RED ? redName : blueName
    if (tool === 'H') statusText = `${turnName}: Chọn khe để đặt tường ngang`
    else if (tool === 'V') statusText = `${turnName}: Chọn khe để đặt tường dọc`
    else statusText = `Lượt của ${turnName} — chọn ô xanh để đi hoặc đặt tường`
  }

  // Kích thước SVG
  const CELL = 48
  const GAP = 12
  const PAD = 14
  const STEP = CELL + GAP
  const boardPx = PAD * 2 + size * CELL + (size - 1) * GAP

  const cellX = c => PAD + c * STEP
  const cellY = r => PAD + r * STEP

  return (
    <main className="qr">
      <ModeButton onClick={changeMode}>{modeLabel}</ModeButton>

      <header className="qr-head">
        <h1>Cờ Rào Chắn</h1>
        <SoundButton sound={sound} />
      </header>

      <section className="qr-top">
        <div className="qr-players">
          <div className={'qr-card' + (!state.done && state.turn === RED ? ' is-turn' : '') + (state.winner === RED ? ' is-won' : '')}>
            <span className="qr-dot qr-dot-r" aria-hidden="true" />
            <div className="qr-card-body">
              <strong>{redName}</strong>
              <span>Còn {state.wallsLeft[RED]} tường · Đích ↑</span>
            </div>
          </div>
          <div className={'qr-card' + (!state.done && state.turn === BLUE ? ' is-turn' : '') + (state.winner === BLUE ? ' is-won' : '')}>
            <span className="qr-dot qr-dot-b" aria-hidden="true" />
            <div className="qr-card-body">
              <strong>{blueName}</strong>
              <span>Còn {state.wallsLeft[BLUE]} tường · Đích ↓</span>
            </div>
          </div>
        </div>
        <p className={'qr-status' + (state.done ? ' is-win' : '')} aria-live="polite">{statusText}</p>
      </section>

      <section className="qr-board-wrap" aria-label={`Bàn Cờ Rào Chắn ${size}×${size}`}>
        <svg className="qr-svg" viewBox={`0 0 ${boardPx} ${boardPx}`}>
          {/* Các ô bàn cờ */}
          {Array.from({ length: size }, (_, r) =>
            Array.from({ length: size }, (_, c) => {
              const key = `${r},${c}`
              const isValid = validMoves.has(key)
              const cls = [
                'qr-cell',
                r === 0 ? 'is-goal-r' : '',
                r === size - 1 ? 'is-goal-b' : '',
                isValid ? 'is-valid' : '',
              ].filter(Boolean).join(' ')
              return (
                <rect
                  key={key}
                  x={cellX(c)}
                  y={cellY(r)}
                  width={CELL}
                  height={CELL}
                  rx="8"
                  className={cls}
                  onClick={() => isValid && commitNext(applyPawnMove(state, r, c))}
                />
              )
            })
          )}

          {/* Các tường đã đặt */}
          {state.walls.map((w, i) => {
            const isLast =
              state.lastAction?.type === 'wall' &&
              state.lastAction.r === w.r &&
              state.lastAction.c === w.c &&
              state.lastAction.dir === w.dir
            if (w.dir === 'H') {
              return (
                <rect
                  key={i}
                  x={cellX(w.c)}
                  y={cellY(w.r) + CELL + 2}
                  width={CELL * 2 + GAP}
                  height={GAP - 4}
                  rx="4"
                  className={'qr-wall' + (isLast ? ' is-last' : '')}
                />
              )
            }
            return (
              <rect
                key={i}
                x={cellX(w.c) + CELL + 2}
                y={cellY(w.r)}
                width={GAP - 4}
                height={CELL * 2 + GAP}
                rx="4"
                className={'qr-wall' + (isLast ? ' is-last' : '')}
              />
            )
          })}

          {/* Khe đặt tường khi đang chọn chế độ đặt tường */}
          {(tool === 'H' || tool === 'V') &&
            Array.from({ length: size - 1 }, (_, r) =>
              Array.from({ length: size - 1 }, (_, c) => {
                const key = `${r},${c}`
                if (!validWalls.has(key)) return null
                const isH = tool === 'H'
                const x = isH ? cellX(c) : cellX(c) + CELL - 4
                const y = isH ? cellY(r) + CELL - 4 : cellY(r)
                const w = isH ? CELL * 2 + GAP : GAP + 8
                const h = isH ? GAP + 8 : CELL * 2 + GAP
                const hx = isH ? cellX(c) + 6 : cellX(c) + CELL + 3
                const hy = isH ? cellY(r) + CELL + 3 : cellY(r) + 6
                const hw = isH ? CELL * 2 + GAP - 12 : GAP - 6
                const hh = isH ? GAP - 6 : CELL * 2 + GAP - 12
                return (
                  <g key={`slot-${key}`}>
                    <rect x={hx} y={hy} width={hw} height={hh} rx="3" className="qr-slot-hint" />
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      className="qr-slot is-valid"
                      onClick={() => commitNext(applyWallPlacement(state, r, c, tool))}
                    />
                  </g>
                )
              })
            )}

          {/* Quân Đỏ và Xanh */}
          {[RED, BLUE].map(side => {
            const p = state.pawns[side]
            const cx = cellX(p.c) + CELL / 2
            const cy = cellY(p.r) + CELL / 2
            const fill = side === RED ? '#e5484d' : '#2f7df6'
            return (
              <g key={side} style={{ pointerEvents: 'none' }}>
                <circle cx={cx} cy={cy + 2.5} r={CELL * 0.34} fill="rgba(0,0,0,0.28)" />
                <circle cx={cx} cy={cy} r={CELL * 0.34} fill={fill} stroke="#201d35" strokeWidth="2.8" />
                <circle cx={cx - 4} cy={cy - 4} r={CELL * 0.09} fill="rgba(255,255,255,0.45)" />
              </g>
            )
          })}
        </svg>
      </section>

      <aside className="qr-side">
        <div className="qr-tool-bar" role="group" aria-label="Chọn hành động">
          <button
            type="button"
            aria-pressed={tool === 'move'}
            disabled={state.done || isBotTurn}
            onClick={() => setTool('move')}
          >
            🚶 Đi quân
          </button>
          <button
            type="button"
            aria-pressed={tool === 'H'}
            disabled={state.done || isBotTurn || state.wallsLeft[state.turn] <= 0}
            onClick={() => setTool('H')}
          >
            ━ Tường ngang
          </button>
          <button
            type="button"
            aria-pressed={tool === 'V'}
            disabled={state.done || isBotTurn || state.wallsLeft[state.turn] <= 0}
            onClick={() => setTool('V')}
          >
            ┃ Tường dọc
          </button>
        </div>

        <div className="qr-actions">
          <button type="button" onClick={undo} disabled={isBotTurn || history.length <= 1}>↩ Đi lại</button>
          <button type="button" className="primary" onClick={restart}>↻ Ván mới</button>
        </div>

        {mode === 'bot' && (
          <div className="qr-stats">
            <span>Thắng: {stats.wins}</span>
            <span>Thua: {stats.losses}</span>
          </div>
        )}

        <p className="qr-legend">
          Mỗi lượt đi 1 ô (nhảy qua mặt đối thủ nếu đứng kề) hoặc đặt 1 thanh tường dài 2 ô.
          Không được bít kín hoàn toàn đường về đích của bất kỳ bên nào.
        </p>
      </aside>
    </main>
  )
}
