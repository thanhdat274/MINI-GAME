import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  EMPTY,
  RED,
  BLUE,
  COORDS,
  otherSide,
  createInitialState,
  countOnBoard,
  getRemovableIndices,
  getValidDestinations,
  canFly,
  applyPlace,
  applyMove,
  applyRemove,
  chooseBotAction,
} from './rules.mjs'
import './morris.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn cầm phe Đỏ'],
  ['local', '2 người cùng máy', 'Luân phiên đi'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi thư giãn'],
  ['kho', 'Khó', 'Biết tạo và chặn hàng 3'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người cùng máy' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }

// Tọa độ SVG 480×480
const PAD = 54
const STEP = 62
const px = c => PAD + c * STEP
const py = r => PAD + r * STEP

function statsKey(player, level) {
  return `morris:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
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

export default function Morris({ player }) {
  const [mode, setMode] = useState(() => (read('morris:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('morris:level') === 'de' ? 'de' : 'kho'))
  const [started, setStarted] = useState(false)
  const [history, setHistory] = useState(() => [createInitialState(RED)])
  const [selected, setSelected] = useState(-1)
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('morris')
  const state = history[history.length - 1]
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === BLUE
  const playing = started && history.length > 1 && !state.done

  const redOnBoard = useMemo(() => countOnBoard(state.board, RED), [state.board])
  const blueOnBoard = useMemo(() => countOnBoard(state.board, BLUE), [state.board])

  const removableSet = useMemo(() => {
    if (!state.pendingRemove || state.done || isBotTurn) return new Set()
    return new Set(getRemovableIndices(state.board, otherSide(state.turn)))
  }, [state, isBotTurn])

  const validTargets = useMemo(() => {
    if (selected < 0 || state.done || isBotTurn || state.pendingRemove) return new Set()
    if (state.inHand[state.turn] > 0 || state.board[selected] !== state.turn) return new Set()
    return new Set(getValidDestinations(state, selected))
  }, [selected, state, isBotTurn])

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  function commitNext(next) {
    if (!next) return false
    setHistory(prev => [...prev, next])
    setSelected(-1)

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
    } else if (next.pendingRemove || next.lastAction?.type === 'remove') {
      sound.play('match')
    } else {
      sound.play('flip')
    }
    return true
  }

  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      const act = chooseBotAction(state, level)
      if (!act) return
      let next = null
      if (act.type === 'place') next = applyPlace(state, act.idx)
      else if (act.type === 'move') next = applyMove(state, act.from, act.to)
      else if (act.type === 'remove') next = applyRemove(state, act.idx)
      if (next) commitNext(next)
    }, 380)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level])

  function startMatch() {
    save('morris:mode', mode)
    save('morris:level', level)
    setHistory([createInitialState(RED)])
    setSelected(-1)
    setStarted(true)
  }

  async function changeMode() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
    setSelected(-1)
  }

  async function restart() {
    if (playing && !(await askUser('Bỏ ván hiện tại để chơi ván mới?'))) return
    setHistory([createInitialState(RED)])
    setSelected(-1)
  }

  function undo() {
    if (isBotTurn || history.length <= 1) return
    const step = mode === 'bot' && history.length >= 3 && state.turn === RED ? 2 : 1
    setHistory(prev => prev.slice(0, Math.max(1, prev.length - step)))
    setSelected(-1)
  }

  function handleNodeClick(idx) {
    if (state.done || isBotTurn) return

    if (state.pendingRemove) {
      if (removableSet.has(idx)) {
        commitNext(applyRemove(state, idx))
      }
      return
    }

    if (state.inHand[state.turn] > 0) {
      if (state.board[idx] === EMPTY) {
        commitNext(applyPlace(state, idx))
      }
      return
    }

    if (validTargets.has(idx)) {
      commitNext(applyMove(state, selected, idx))
      return
    }

    if (state.board[idx] === state.turn) {
      setSelected(idx === selected ? -1 : idx)
    } else {
      setSelected(-1)
    }
  }

  if (!started) {
    return (
      <StartScreen path="co-coi-xay" start={startMatch}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'bot' && (
          <Choices title="Độ khó máy" options={LEVELS} value={level} onChange={setLevel} />
        )}
      </StartScreen>
    )
  }

  const redName = mode === 'bot' ? (player?.name || 'Bạn') : 'Phe Đỏ'
  const blueName = mode === 'bot' ? `Máy (${LEVEL_NAMES[level]})` : 'Phe Xanh'
  const modeLabel = mode === 'bot'
    ? `⚙ Đổi chế độ · ${MODE_NAMES[mode]} · ${LEVEL_NAMES[level]}`
    : `⚙ Đổi chế độ · ${MODE_NAMES[mode]}`

  let statusText = ''
  if (state.done) {
    const winName = state.winner === RED ? redName : blueName
    const reasonText = state.reason === 'less_than_3' ? 'đối thủ còn dưới 3 quân' : 'chặn hết nước đi'
    statusText = `🏆 ${winName} thắng (${reasonText})!`
  } else if (isBotTurn) {
    statusText = state.pendingRemove
      ? `⏳ ${blueName} đang chọn ăn 1 quân...`
      : `⏳ ${blueName} đang suy nghĩ...`
  } else {
    const turnName = state.turn === RED ? redName : blueName
    if (state.pendingRemove) {
      statusText = `✨ Tạo hàng 3! ${turnName} chọn 1 quân đối thủ có viền vàng để ăn`
    } else if (state.inHand[state.turn] > 0) {
      statusText = `Giai đoạn đặt quân: ${turnName} đặt 1 quân (còn ${state.inHand[state.turn]})`
    } else if (canFly(state, state.turn)) {
      statusText = `${turnName} còn 3 quân — được nhảy tự do tới ô trống bất kỳ`
    } else {
      statusText = selected >= 0
        ? `${turnName}: Chọn giao điểm kề để trượt quân`
        : `Lượt của ${turnName} — chọn quân để di chuyển`
    }
  }

  return (
    <main className="mr">
      <ModeButton onClick={changeMode}>{modeLabel}</ModeButton>

      <header className="mr-head">
        <h1>Cờ Cối Xay</h1>
        <SoundButton sound={sound} />
      </header>

      <section className="mr-top">
        <div className="mr-players">
          <div className={'mr-card' + (!state.done && state.turn === RED ? ' is-turn' : '') + (state.winner === RED ? ' is-won' : '')}>
            <span className="mr-dot mr-dot-r" aria-hidden="true" />
            <div className="mr-card-body">
              <strong>{redName}</strong>
              <span>Trên bàn: {redOnBoard} · Chờ: {state.inHand[RED]}</span>
            </div>
          </div>
          <div className={'mr-card' + (!state.done && state.turn === BLUE ? ' is-turn' : '') + (state.winner === BLUE ? ' is-won' : '')}>
            <span className="mr-dot mr-dot-b" aria-hidden="true" />
            <div className="mr-card-body">
              <strong>{blueName}</strong>
              <span>Trên bàn: {blueOnBoard} · Chờ: {state.inHand[BLUE]}</span>
            </div>
          </div>
        </div>
        <p
          className={'mr-status' + (state.done ? ' is-win' : state.pendingRemove ? ' is-remove' : '')}
          aria-live="polite"
        >
          {statusText}
        </p>
      </section>

      <section className="mr-board-wrap" aria-label="Bàn Cờ Cối Xay 24 giao điểm">
        <svg className="mr-svg" viewBox="0 0 480 480">
          {/* 3 vòng vuông lồng nhau + 4 đường nối trung điểm */}
          <g fill="none" stroke="#5b3412" strokeWidth="4.5" strokeLinejoin="round">
            <rect x={px(0)} y={py(0)} width={STEP * 6} height={STEP * 6} />
            <rect x={px(1)} y={py(1)} width={STEP * 4} height={STEP * 4} />
            <rect x={px(2)} y={py(2)} width={STEP * 2} height={STEP * 2} />
            <line x1={px(3)} y1={py(0)} x2={px(3)} y2={py(2)} />
            <line x1={px(3)} y1={py(4)} x2={px(3)} y2={py(6)} />
            <line x1={px(0)} y1={py(3)} x2={px(2)} y2={py(3)} />
            <line x1={px(4)} y1={py(3)} x2={px(6)} y2={py(3)} />
          </g>

          {/* 24 giao điểm và quân cờ */}
          {COORDS.map(([c, r], idx) => {
            const cx = px(c)
            const cy = py(r)
            const piece = state.board[idx]
            const isSel = idx === selected
            const isTarget = validTargets.has(idx)
            const isRemovable = removableSet.has(idx)
            const isPlaceable = !state.done && !isBotTurn && !state.pendingRemove && state.inHand[state.turn] > 0 && piece === EMPTY

            return (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="7.5" fill="#5b3412" />

                {(isTarget || isPlaceable) && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isTarget ? 14 : 11}
                    fill={isTarget ? 'rgba(34, 197, 94, 0.45)' : 'rgba(34, 197, 94, 0.22)'}
                    stroke="#16a34a"
                    strokeWidth="2.5"
                  />
                )}

                {piece && (
                  <g>
                    {isSel && (
                      <circle cx={cx} cy={cy} r="23" fill="none" stroke="#ff5a36" strokeWidth="4" />
                    )}
                    {isRemovable && (
                      <circle cx={cx} cy={cy} r="24" fill="none" stroke="#f5b700" strokeWidth="4.5" strokeDasharray="6 4" />
                    )}
                    <circle cx={cx} cy={cy + 3} r="18" fill="rgba(0,0,0,0.25)" />
                    <circle
                      cx={cx}
                      cy={cy}
                      r="18"
                      fill={piece === RED ? '#e5484d' : '#2f7df6'}
                      stroke="#201d35"
                      strokeWidth="2.8"
                    />
                    <circle cx={cx - 5} cy={cy - 5} r="4.5" fill="rgba(255,255,255,0.42)" />
                  </g>
                )}

                <circle
                  cx={cx}
                  cy={cy}
                  r="26"
                  className="mr-node-hit"
                  onClick={() => handleNodeClick(idx)}
                  aria-label={`Giao điểm ${idx + 1}`}
                />
              </g>
            )
          })}
        </svg>
      </section>

      <aside className="mr-side">
        <div className="mr-actions">
          <button type="button" onClick={undo} disabled={isBotTurn || history.length <= 1}>↩ Đi lại</button>
          <button type="button" className="primary" onClick={restart}>↻ Ván mới</button>
        </div>

        {mode === 'bot' && (
          <div className="mr-stats">
            <span>Thắng: {stats.wins}</span>
            <span>Thua: {stats.losses}</span>
          </div>
        )}

        <p className="mr-legend">
          Đặt lần lượt 9 quân rồi trượt sang điểm kề (còn 3 quân được nhảy tự do).
          Xếp 3 quân thẳng hàng để ăn 1 quân đối thủ. Đối thủ còn dưới 3 quân hoặc bị chặn hết nước đi là thắng.
        </p>
      </aside>
    </main>
  )
}
