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
  WALL,
  rowOf,
  colOf,
  createInitialState,
  countPieces,
  getMovesForPiece,
  applyMove,
  chooseBotMove,
} from './rules.mjs'
import './ataxx.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn cầm phe Đỏ'],
  ['local', '2 người cùng máy', 'Luân phiên đi'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi thư giãn'],
  ['kho', 'Khó', 'Tính nước lây nhiễm'],
]

const MAPS = [
  ['empty', 'Bàn trống', 'Mở rộng tự do'],
  ['walls', 'Có tường chắn', '4 ô chắn giữa bàn'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người cùng máy' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }
const MAP_NAMES = { empty: 'Trống', walls: 'Tường chắn' }

function statsKey(player, level) {
  return `ataxx:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
}

function loadStats(player, level) {
  try {
    const raw = JSON.parse(read(statsKey(player, level)))
    if (raw && typeof raw.wins === 'number') {
      return { wins: raw.wins || 0, losses: raw.losses || 0, draws: raw.draws || 0 }
    }
  } catch {}
  return { wins: 0, losses: 0, draws: 0 }
}

export default function Ataxx({ player }) {
  const [mode, setMode] = useState(() => (read('ataxx:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('ataxx:level') === 'de' ? 'de' : 'kho'))
  const [map, setMap] = useState(() => (read('ataxx:map') === 'walls' ? 'walls' : 'empty'))
  const [started, setStarted] = useState(false)
  const [history, setHistory] = useState(() => [createInitialState('empty')])
  const [selected, setSelected] = useState(-1)
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('ataxx')
  const state = history[history.length - 1]
  const counts = useMemo(() => countPieces(state.board), [state.board])
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === BLUE
  const playing = started && history.length > 1 && !state.done

  const moveMap = useMemo(() => {
    const m = new Map()
    if (selected < 0 || state.done || isBotTurn || state.board[selected] !== state.turn) return m
    for (const mv of getMovesForPiece(state.board, selected)) {
      m.set(mv.to, mv.type)
    }
    return m
  }, [selected, state, isBotTurn])

  const infectedSet = useMemo(() => new Set(state.lastMove?.infected || []), [state.lastMove])

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  function commitMove(from, to) {
    const next = applyMove(state, from, to)
    if (!next) return false
    setHistory(prev => [...prev, next])
    setSelected(-1)

    if (next.done) {
      if (mode === 'bot') {
        const nextStats = {
          wins: stats.wins + (next.winner === RED ? 1 : 0),
          losses: stats.losses + (next.winner === BLUE ? 1 : 0),
          draws: stats.draws + (next.winner === 0 ? 1 : 0),
        }
        setStats(nextStats)
        save(statsKey(player, level), JSON.stringify(nextStats))
      }
      if (next.winner === RED || (mode === 'local' && next.winner !== 0)) sound.play('win')
      else sound.play('miss')
    } else if (next.lastMove?.infected.length > 0) {
      sound.play('match')
    } else {
      sound.play('flip')
    }
    return true
  }

  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      const move = chooseBotMove(state, level)
      if (move) commitMove(move.from, move.to)
    }, 400)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level])

  function startGame() {
    save('ataxx:mode', mode)
    save('ataxx:level', level)
    save('ataxx:map', map)
    setHistory([createInitialState(map)])
    setSelected(-1)
    setStarted(true)
  }

  async function handleNewGame() {
    if (playing && !(await askUser('Bỏ ván đang chơi để bắt đầu ván mới?'))) return
    setHistory([createInitialState(map)])
    setSelected(-1)
  }

  async function handleChangeMode() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
    setSelected(-1)
  }

  function handleUndo() {
    if (history.length <= 1 || isBotTurn) return
    if (mode === 'bot') {
      let idx = history.length - 2
      while (idx > 0 && history[idx].turn === BLUE) idx--
      setHistory(history.slice(0, idx + 1))
    } else {
      setHistory(history.slice(0, -1))
    }
    setSelected(-1)
  }

  function handleCellClick(idx) {
    if (state.done || isBotTurn) return
    if (moveMap.has(idx)) {
      commitMove(selected, idx)
      return
    }
    if (state.board[idx] === state.turn) {
      setSelected(prev => (prev === idx ? -1 : idx))
    } else {
      setSelected(-1)
    }
  }

  if (!started) {
    return (
      <StartScreen path="co-lay-nhiem" start={startGame}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'bot' && <Choices title="Độ khó" options={LEVELS} value={level} onChange={setLevel} />}
        <Choices title="Bản đồ" options={MAPS} value={map} onChange={setMap} />
      </StartScreen>
    )
  }

  const modeLabel =
    mode === 'bot'
      ? `${MODE_NAMES.bot} · ${LEVEL_NAMES[level]} · ${MAP_NAMES[map]}`
      : `${MODE_NAMES.local} · ${MAP_NAMES[map]}`

  let statusText = ''
  if (state.done) {
    if (state.winner === 0) statusText = `Hòa nhau (${counts.red} – ${counts.blue})!`
    else if (state.winner === RED)
      statusText = mode === 'bot' ? `Bạn thắng (${counts.red} – ${counts.blue})!` : `Phe Đỏ thắng (${counts.red} – ${counts.blue})!`
    else
      statusText = mode === 'bot' ? `Máy thắng (${counts.blue} – ${counts.red})!` : `Phe Xanh thắng (${counts.blue} – ${counts.red})!`
  } else if (isBotTurn) {
    statusText = 'Máy đang suy nghĩ...'
  } else if (state.passed) {
    statusText = `Đối thủ hết nước đi! Tiếp tục lượt ${state.turn === RED ? 'Đỏ' : 'Xanh'}.`
  } else {
    statusText = `Lượt ${state.turn === RED ? 'Đỏ' : 'Xanh'} — Chọn quân để nhân bản hoặc nhảy`
  }

  return (
    <main className="ax-wrap">
      <ModeButton onClick={handleChangeMode}>{`⚙ Đổi chế độ · ${modeLabel}`}</ModeButton>

      <div className="ax-hud">
        <div className="ax-score">
          <span className={'ax-pill' + (!state.done && state.turn === RED ? ' is-active' : '')}>
            <i className="ax-dot red" aria-hidden="true" />
            Đỏ: {counts.red}
          </span>
          <span className={'ax-pill' + (!state.done && state.turn === BLUE ? ' is-active' : '')}>
            <i className="ax-dot blue" aria-hidden="true" />
            {mode === 'bot' ? 'Máy' : 'Xanh'}: {counts.blue}
          </span>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="ax-status" aria-live="polite">
        {statusText}
      </div>

      <div className="ax-board-box">
        <div className="ax-board" role="grid" aria-label="Bàn cờ lây nhiễm 7×7">
          {state.board.map((cell, idx) => {
            const r = rowOf(idx)
            const c = colOf(idx)
            const moveType = moveMap.get(idx)
            const isSel = selected === idx
            const canPick = !state.done && !isBotTurn && cell === state.turn
            const isInfected = infectedSet.has(idx)

            return (
              <button
                key={idx}
                type="button"
                disabled={cell === WALL}
                className={
                  'ax-cell' +
                  (cell === WALL ? ' is-wall' : '') +
                  (canPick ? ' can-pick' : '') +
                  (isSel ? ' is-selected' : '') +
                  (moveType === 'clone' ? ' is-clone' : '') +
                  (moveType === 'jump' ? ' is-jump' : '') +
                  (isInfected ? ' is-infected' : '')
                }
                aria-label={`Ô hàng ${r + 1} cột ${c + 1}${cell === RED ? ', quân đỏ' : cell === BLUE ? ', quân xanh' : cell === WALL ? ', tường chắn' : ', trống'}`}
                onClick={() => handleCellClick(idx)}
              >
                {(cell === RED || cell === BLUE) && (
                  <span className={'ax-piece ' + (cell === RED ? 'red' : 'blue')} />
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="ax-legend">
        <span>
          <i className="ax-swatch clone" aria-hidden="true" /> Ô xanh lá: Nhân bản (1 ô)
        </span>
        <span>
          <i className="ax-swatch jump" aria-hidden="true" /> Ô cam: Nhảy (2 ô)
        </span>
      </div>

      <div className="ax-actions">
        <button type="button" onClick={handleUndo} disabled={history.length <= 1 || isBotTurn}>
          ↩ Đi lại
        </button>
        <button type="button" className="primary" onClick={handleNewGame}>
          ↻ Ván mới
        </button>
      </div>

      {mode === 'bot' && (
        <div className="ax-stats">
          Thành tích ({LEVEL_NAMES[level]}): {stats.wins} thắng · {stats.losses} thua · {stats.draws} hòa
        </div>
      )}
    </main>
  )
}
