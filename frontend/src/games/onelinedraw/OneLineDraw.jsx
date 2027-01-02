import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  LEVELS,
  createState,
  getLevel,
  getLevelsByDifficulty,
  getStartHints,
  isStuck,
  resetState,
  stepNode,
  undoStep,
} from './rules.mjs'
import './onelinedraw.css'

const DIFF_OPTIONS = [
  ['easy', 'Dễ', 'Màn 1–6'],
  ['medium', 'Trung bình', 'Màn 7–12'],
  ['hard', 'Khó', 'Màn 13–18'],
]

const DIFF_LABELS = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
}

function solvedKey(player) {
  return JSON.stringify(['onelinedraw:solved', player?.type || 'guest', player?.name || ''])
}

function loadSolved(player) {
  try {
    const raw = read(solvedKey(player))
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export default function OneLineDraw({ player }) {
  const [difficulty, setDifficulty] = useState(() => {
    const saved = read('onelinedraw:diff')
    return DIFF_LABELS[saved] ? saved : 'easy'
  })
  const [playing, setPlaying] = useState(false)
  const [state, setState] = useState(() => createState(1))
  const [solved, setSolved] = useState(() => loadSolved(player))
  const [showHint, setShowHint] = useState(false)
  const draggingRef = useRef(false)
  const svgRef = useRef(null)

  const sound = useSounds('onelinedraw')

  useEffect(() => {
    setSolved(loadSolved(player))
  }, [player?.type, player?.name])

  const groupLevels = getLevelsByDifficulty(difficulty)
  const level = getLevel(state.levelId)
  const hints = showHint ? getStartHints(level) : []
  const stuck = isStuck(state)
  const currentNode = state.path.length > 0 ? state.path[state.path.length - 1] : null
  const usedSet = new Set(state.usedEdges)
  const visitedSet = new Set(state.path)

  function markSolved(levelId) {
    if (solved.includes(levelId)) return
    const next = [...solved, levelId]
    setSolved(next)
    save(solvedKey(player), JSON.stringify(next))
  }

  function applyStep(nodeId) {
    setState(prev => {
      const next = stepNode(prev, nodeId)
      if (next === prev) return prev
      if (next.status === 'won') {
        sound.play('win')
        markSolved(next.levelId)
      } else {
        sound.play('flip')
      }
      return next
    })
  }

  function startGame() {
    save('onelinedraw:diff', difficulty)
    const list = getLevelsByDifficulty(difficulty)
    const firstUnsolved = list.find(l => !solved.includes(l.id)) || list[0]
    setState(createState(firstUnsolved.id))
    setShowHint(false)
    setPlaying(true)
  }

  async function backToStart() {
    if (state.status === 'playing' && state.usedEdges.length > 0) {
      const ok = await askUser('Bỏ nét đang vẽ để đổi cấp độ?')
      if (!ok) return
    }
    setPlaying(false)
  }

  function selectLevel(id) {
    setState(createState(id))
    setShowHint(false)
  }

  function nextLevel() {
    const idx = groupLevels.findIndex(l => l.id === state.levelId)
    if (idx >= 0 && idx + 1 < groupLevels.length) {
      selectLevel(groupLevels[idx + 1].id)
    } else if (state.levelId < LEVELS.length) {
      const nxt = getLevel(state.levelId + 1)
      setDifficulty(nxt.difficulty)
      selectLevel(nxt.id)
    }
  }

  function hitTestNode(clientX, clientY) {
    const svg = svgRef.current
    if (!svg) return null
    const rect = svg.getBoundingClientRect()
    const x = ((clientX - rect.left) / rect.width) * 400
    const y = ((clientY - rect.top) / rect.height) * 340
    for (const n of level.nodes) {
      const dx = n.x - x
      const dy = n.y - y
      if (dx * dx + dy * dy <= 28 * 28) return n.id
    }
    return null
  }

  function handlePointerDown(e) {
    const id = hitTestNode(e.clientX, e.clientY)
    if (id !== null) {
      draggingRef.current = true
      applyStep(id)
    }
  }

  function handlePointerMove(e) {
    if (!draggingRef.current) return
    const id = hitTestNode(e.clientX, e.clientY)
    if (id !== null) applyStep(id)
  }

  function handlePointerUp() {
    draggingRef.current = false
  }

  if (!playing) {
    return (
      <StartScreen path="ve-mot-net" start={startGame}>
        <Choices
          title="Độ khó"
          options={DIFF_OPTIONS}
          value={difficulty}
          onChange={setDifficulty}
        />
      </StartScreen>
    )
  }

  const canGoNext = state.levelId < LEVELS.length

  return (
    <div className="old-wrap">
      <ModeButton onClick={backToStart}>
        ⚙ Đổi độ khó · {DIFF_LABELS[difficulty]}
      </ModeButton>

      <div className="old-bar">
        <div className="old-stats">
          <div className="old-stat">
            <span>Màn</span>
            <strong>{level.id}. {level.name}</strong>
          </div>
          <div className="old-stat">
            <span>Nét</span>
            <strong>{state.usedEdges.length}/{level.edges.length}</strong>
          </div>
        </div>
        <div className="old-actions">
          <button
            type="button"
            className="old-btn"
            disabled={state.path.length === 0 || state.status === 'won'}
            onClick={() => setState(s => undoStep(s))}
          >
            Hoàn tác
          </button>
          <button
            type="button"
            className="old-btn"
            disabled={state.path.length === 0}
            onClick={() => { setState(s => resetState(s)); setShowHint(false) }}
          >
            Làm lại
          </button>
          <button
            type="button"
            className="old-btn"
            onClick={() => setShowHint(h => !h)}
          >
            {showHint ? 'Ẩn gợi ý' : 'Gợi ý'}
          </button>
          <SoundButton sound={sound}/>
        </div>
      </div>

      <div className="old-stage">
        <svg
          ref={svgRef}
          className="old-svg"
          viewBox="0 0 400 340"
          role="img"
          aria-label={`Đồ thị màn ${level.id}: ${level.name}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          {level.edges.map(([u, v], i) => {
            const a = level.nodes.find(n => n.id === u)
            const b = level.nodes.find(n => n.id === v)
            const done = usedSet.has(i)
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={
                  done
                    ? `old-edge-done${state.status === 'won' ? ' old-edge-won' : ''}`
                    : 'old-edge-idle'
                }
              />
            )
          })}

          {level.nodes.map(n => {
            const isCur = currentNode === n.id
            const isVis = visitedSet.has(n.id)
            const isHint = hints.includes(n.id) && state.path.length === 0
            return (
              <g key={n.id} className="old-node">
                {isHint && (
                  <circle cx={n.x} cy={n.y} r="22" className="old-node-hint"/>
                )}
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={isCur ? 15 : 12}
                  className={
                    'old-node-circle' +
                    (isCur ? ' old-node-current' : isVis ? ' old-node-visited' : '')
                  }
                />
              </g>
            )
          })}
        </svg>
      </div>

      {state.status === 'won' && (
        <div className="old-banner old-banner-won" role="status">
          <span>🎉 Hoàn thành màn {level.id}!</span>
          {canGoNext && (
            <button type="button" className="primary" onClick={nextLevel}>
              Màn tiếp theo →
            </button>
          )}
        </div>
      )}

      {stuck && (
        <div className="old-banner old-banner-warn" role="status">
          <span>Hết đường đi tiếp! Hãy hoàn tác hoặc làm lại.</span>
        </div>
      )}

      {showHint && state.path.length === 0 && (
        <div className="old-banner" role="status">
          <span>
            {hints.length === 2
              ? 'Gợi ý: Bắt đầu từ 1 trong 2 đỉnh có vòng vàng.'
              : 'Gợi ý: Màn này có thể bắt đầu từ bất kỳ đỉnh nào!'}
          </span>
        </div>
      )}

      <div className="old-levels" aria-label="Chọn màn">
        {groupLevels.map(l => (
          <button
            key={l.id}
            type="button"
            className="old-lvl"
            data-active={l.id === state.levelId || undefined}
            data-solved={solved.includes(l.id) || undefined}
            onClick={() => selectLevel(l.id)}
          >
            {l.id}
          </button>
        ))}
      </div>
    </div>
  )
}
