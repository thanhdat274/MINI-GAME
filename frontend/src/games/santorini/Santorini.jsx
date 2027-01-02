import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  P1,
  P2,
  DOME,
  POWERS,
  POWER_NAMES,
  createInitialState,
  placeWorker,
  moveWorker,
  buildAt,
  skipExtra,
  getValidMoves,
  getValidBuilds,
  chooseBotPlace,
  chooseBotTurn,
} from './rules.mjs'
import './santorini.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn đi trước'],
  ['local', '2 người cùng máy', 'Luân phiên xây tháp'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi làm quen'],
  ['kho', 'Khó', 'Chặn tháp & vòm'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }

function statsKey(player, level) {
  return `santorini:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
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

export default function Santorini({ player }) {
  const [mode, setMode] = useState(() => (read('santorini:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('santorini:level') === 'de' ? 'de' : 'kho'))
  const [power, setPower] = useState(() => {
    const saved = read('santorini:power')
    return POWER_NAMES[saved] ? saved : 'classic'
  })
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(() => createInitialState())
  const [selected, setSelected] = useState(null)
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('santorini')
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === P2
  const playing = started && !state.done && (state.placedCount[P1] > 0 || state.placedCount[P2] > 0)

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  function startNewGame() {
    setState(createInitialState(power))
    setSelected(null)
    setStarted(true)
  }

  function recordOutcome(next) {
    if (!next.done) return
    if (mode === 'bot') {
      const nextStats = {
        wins: stats.wins + (next.winner === P1 ? 1 : 0),
        losses: stats.losses + (next.winner === P2 ? 1 : 0),
      }
      setStats(nextStats)
      save(statsKey(player, level), JSON.stringify(nextStats))
    }
    if (next.winner === P1 || mode === 'local') sound.play('win')
    else sound.play('miss')
  }

  // Lượt của máy
  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      if (state.phase === 'place') {
        const pos = chooseBotPlace(state, level)
        if (pos >= 0) {
          sound.play('flip')
          setState(placeWorker(state, pos))
        }
      } else if (state.phase === 'move') {
        const act = chooseBotTurn(state, level)
        if (!act) return
        let afterMove = moveWorker(state, act.from, act.to)
        sound.play('flip')
        if (afterMove.phase === 'move2') {
          afterMove = act.to2 !== undefined ? moveWorker(afterMove, act.to, act.to2) : skipExtra(afterMove)
        }
        if (afterMove.done || act.build === null) {
          setState(afterMove)
          recordOutcome(afterMove)
        } else {
          let afterBuild = buildAt(afterMove, act.build)
          if (afterBuild.phase === 'build2') afterBuild = skipExtra(afterBuild)
          setState(afterBuild)
          recordOutcome(afterBuild)
        }
      }
    }, 360)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level])

  async function handleChangeMode() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
  }

  async function handleRestart() {
    if (playing && !(await askUser('Bỏ ván đang chơi để bắt đầu ván mới?'))) return
    startNewGame()
  }

  function handleCellClick(idx) {
    if (!started || state.done || isBotTurn) return

    if (state.phase === 'place') {
      if (state.workers[idx] !== 0) return
      sound.play('flip')
      setState(placeWorker(state, idx))
      return
    }

    if (state.phase === 'move') {
      if (state.workers[idx] === state.turn) {
        setSelected(selected === idx ? null : idx)
        return
      }
      if (selected !== null && getValidMoves(state, selected).includes(idx)) {
        const next = moveWorker(state, selected, idx)
        sound.play(next.done ? 'win' : 'flip')
        setSelected(next.phase === 'move2' ? next.movedTo : null)
        setState(next)
        if (next.done) recordOutcome(next)
      }
      return
    }

    if (state.phase === 'move2') {
      if (getValidMoves(state, state.movedTo).includes(idx)) {
        const next = moveWorker(state, state.movedTo, idx)
        sound.play(next.done ? 'win' : 'flip')
        setSelected(null)
        setState(next)
        if (next.done) recordOutcome(next)
      }
      return
    }

    if (state.phase === 'build' || state.phase === 'build2') {
      if (getValidBuilds(state).includes(idx)) {
        const next = buildAt(state, idx)
        sound.play('match')
        setState(next)
        if (next.done) recordOutcome(next)
      }
    }
  }

  if (!started) {
    return (
      <StartScreen path="co-xay-thap" start={startNewGame}>
        <Choices
          title="Chế độ chơi"
          options={MODES}
          value={mode}
          onChange={v => {
            setMode(v)
            save('santorini:mode', v)
          }}
        />
        {mode === 'bot' && (
          <Choices
            title="Độ khó"
            options={LEVELS}
            value={level}
            onChange={v => {
              setLevel(v)
              save('santorini:level', v)
            }}
          />
        )}
        <Choices
          title="Thẻ Thần Thoại"
          options={POWERS}
          value={power}
          onChange={v => {
            setPower(v)
            save('santorini:power', v)
          }}
        />
      </StartScreen>
    )
  }

  const activeMover = state.phase === 'move2' ? state.movedTo : selected
  const moveTargets =
    (state.phase === 'move' || state.phase === 'move2') && activeMover !== null && !isBotTurn
      ? new Set(getValidMoves(state, activeMover))
      : new Set()
  const buildTargets =
    (state.phase === 'build' || state.phase === 'build2') && !isBotTurn
      ? new Set(getValidBuilds(state))
      : new Set()

  const turnName =
    mode === 'bot'
      ? state.turn === P1
        ? 'Bạn (Xanh)'
        : 'Máy (Cam)'
      : state.turn === P1
        ? 'Người 1 (Xanh)'
        : 'Người 2 (Cam)'

  let phaseText = ''
  if (state.done) {
    const winName =
      mode === 'bot'
        ? state.winner === P1
          ? 'Bạn thắng!'
          : 'Máy thắng!'
        : state.winner === P1
          ? 'Người 1 (Xanh) thắng!'
          : 'Người 2 (Cam) thắng!'
    phaseText =
      state.winReason === 'tower'
        ? `${winName} Đã leo lên tầng 3.`
        : `${winName} Đối thủ hết nước đi.`
  } else if (isBotTurn) {
    phaseText = 'Máy đang suy nghĩ…'
  } else if (state.phase === 'place') {
    phaseText = `${turnName}: đặt thợ xây (${state.placedCount[state.turn] + 1}/2)`
  } else if (state.phase === 'move') {
    phaseText = selected === null ? `${turnName}: chọn thợ để di chuyển` : `${turnName}: chọn ô kề để bước sang`
  } else if (state.phase === 'move2') {
    phaseText = `${turnName}: bước thêm 1 lần nữa hoặc bấm Xây ngay`
  } else if (state.phase === 'build2') {
    phaseText = `${turnName}: xây thêm lần 2 hoặc bấm Kết thúc lượt`
  } else {
    phaseText = `${turnName}: chọn ô kề để xây +1 tầng`
  }

  const modeLabel =
    mode === 'bot'
      ? `⚙ Đổi chế độ · ${MODE_NAMES[mode]} · ${LEVEL_NAMES[level]} · ${POWER_NAMES[power]}`
      : `⚙ Đổi chế độ · ${MODE_NAMES[mode]} · ${POWER_NAMES[power]}`

  return (
    <div className="sn-wrap">
      <ModeButton onClick={handleChangeMode}>{modeLabel}</ModeButton>

      <div className="sn-bar">
        <div className="sn-status" aria-live="polite">
          <span className={`sn-dot ${state.turn === P1 ? 'p1' : 'p2'}`} aria-hidden="true" />
          <span>{phaseText}</span>
        </div>
        <div className="sn-actions">
          {!isBotTurn && !state.done && (state.phase === 'move2' || state.phase === 'build2') && (
            <button
              type="button"
              className="primary"
              onClick={() => {
                const next = skipExtra(state)
                setSelected(null)
                setState(next)
                if (next.done) recordOutcome(next)
              }}
            >
              {state.phase === 'move2' ? 'Xây ngay' : 'Kết thúc lượt'}
            </button>
          )}
          <SoundButton sound={sound} />
          <button type="button" className="sn-btn" onClick={handleRestart}>
            Ván mới
          </button>
        </div>
      </div>

      {state.done && (
        <div className="sn-banner">
          <strong>{phaseText}</strong>
          <button type="button" className="primary" onClick={startNewGame}>
            Chơi lại
          </button>
        </div>
      )}

      <div className="sn-board" role="grid" aria-label="Bàn cờ Xây Tháp 5x5">
        {state.levels.map((lvl, idx) => {
          const worker = state.workers[idx]
          const isSelected = selected === idx
          const isMove = moveTargets.has(idx)
          const isBuild = buildTargets.has(idx)
          const isWinTarget = isMove && lvl === 3

          const cls = [
            'sn-cell',
            isSelected && 'is-selected',
            isMove && 'is-move-target',
            isBuild && 'is-build-target',
            isWinTarget && 'is-win-target',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              key={idx}
              type="button"
              className={cls}
              onClick={() => handleCellClick(idx)}
              aria-label={`Ô ${Math.floor(idx / 5) + 1}-${(idx % 5) + 1}, tầng ${lvl}${worker ? `, thợ ${worker === P1 ? 'Xanh' : 'Cam'}` : ''}`}
            >
              <div className="sn-tower" aria-hidden="true">
                {lvl >= 1 && <div className="sn-tier1" />}
                {lvl >= 2 && <div className="sn-tier2" />}
                {lvl >= 3 && <div className="sn-tier3" />}
                {lvl >= DOME && <div className="sn-dome" />}
              </div>
              {lvl > 0 && lvl < DOME && <span className="sn-lvl-badge">{lvl}</span>}
              {worker !== 0 && (
                <span className={`sn-worker ${worker === P1 ? 'p1' : 'p2'}`} aria-hidden="true">
                  {worker === P1 ? 'X' : 'C'}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="sn-footer">
        <span>Leo tối đa +1 tầng · Xây ô kề · Lên tầng 3 là thắng</span>
        {mode === 'bot' && (
          <span>
            Thắng {stats.wins} · Thua {stats.losses}
          </span>
        )}
      </div>
    </div>
  )
}
