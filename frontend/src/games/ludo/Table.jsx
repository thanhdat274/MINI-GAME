import React, { useEffect, useRef } from 'react'
import SoundButton from '../../SoundButton'
import { progressOf } from './rules.mjs'
import Board2D from './Board2D'
import Dice from './Dice'

// three.js is large, so only the 3D board downloads it
const Board3D = React.lazy(() => import('./Board3D'))

// The board, dice and scores, used by local matches and online rooms
export default function Table({
  state, play, choices, canRoll, onRoll, onSelectPawn, viewMode, setViewMode, sound, actions, result, notice, badges, children
}) {
  const { task, shown, rollMs, stepMs } = play
  const current = state.players[state.turn]
  const rolling = task?.type === 'roll'
  const dice = rolling ? task.value : state.dice || 1

  // Space rolls, 1-4 picks a pawn
  const keys = useRef()
  keys.current = { onRoll, onSelectPawn }
  useEffect(() => {
    const onKey = e => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return
      if (e.code === 'Space' && !e.target.closest('button,a,input')) {
        e.preventDefault()
        keys.current.onRoll()
      } else if (/^[1-4]$/.test(e.key) && !e.target.closest('input')) keys.current.onSelectPawn(e.key - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <main className={`ludo-page ludo-live ${result ? 'ludo-over' : ''}`}>
      <div className="ludo-topbar">
        <div className="ludo-turn-badge" style={{ borderColor: current.color.hex }}>
          <span className="ludo-dot" style={{ background: current.color.hex }} />
          <strong>{current.name}</strong>
          <span>{current.isBot ? '🤖' : '👤'}</span>
        </div>
        <div className="ludo-top-actions">
          <SoundButton sound={sound} />
          <button type="button" className="ludo-switch-btn" onClick={() => setViewMode(viewMode === '2d' ? '3d' : '2d')}>
            {viewMode === '2d' ? '🧊 Sang 3D' : '🗺️ Sang 2D'}
          </button>
          {actions}
        </div>
      </div>

      <div className="ludo-layout">
        <div className="ludo-stage">
          {viewMode === '2d' ? (
            <Board2D state={shown} legalMoves={choices} stepMs={stepMs} onSelectPawn={onSelectPawn} />
          ) : (
            <React.Suspense fallback={<div className="ludo-board-3d ludo-loading">Đang dựng bàn cờ 3D…</div>}>
              <Board3D
                state={shown}
                legalMoves={choices}
                roll={rolling ? task.value : 0}
                dice={dice}
                rollMs={rollMs}
                stepMs={stepMs}
                special={state.options.special}
                canRoll={canRoll}
                onRoll={onRoll}
                onSelectPawn={onSelectPawn}
              />
            </React.Suspense>
          )}
        </div>

        <aside className="ludo-panel">
          {result || (
            <>
              <div className="ludo-message" aria-live="polite">{state.message}</div>
              {state.consecutiveSixes === 2 && state.phase !== 'over' && (
                <p className="ludo-warn" role="status">⚠️ Đã ra 2 con 6 liên tiếp — ra 6 nữa sẽ mất lượt!</p>
              )}
              {state.turnsLeft > 0 && <p className="ludo-left">⏱ Còn {Math.ceil(state.turnsLeft / state.players.length)} lượt mỗi người</p>}
              {notice}
              <div className="ludo-dice-box">
                <Dice value={dice} rolling={rolling} />
                {/* Nút chọn ngựa thay đúng chỗ nút tung, nên bàn cờ và các nút không bị đẩy đi khi đang bấm */}
                {choices.length > 0 ? <div className="pawn-options" role="group" aria-label="Chọn ngựa">
                  {choices.map(m => <button key={m.pawnIdx} type="button" className={m.kick ? 'kick' : undefined} onClick={() => onSelectPawn(m.pawnIdx)}>
                    <b>Ngựa {m.pawnIdx + 1}</b>
                    <small>{m.kick ? 'Đá' : m.type === 'deploy' ? 'Ra sân' : m.targetZone === 'home' ? 'Về ' + m.targetStep : 'Đi ' + dice}</small>
                  </button>)}
                </div> : <button type="button" className="ludo-roll-btn" disabled={!canRoll} onClick={onRoll}>
                  {rolling ? 'Đang tung…' : '🎲 Tung xúc xắc'}
                </button>}
                <p className="ludo-keys keys-only">Phím cách để tung, phím 1–4 để chọn ngựa</p>
              </div>
            </>
          )}
          {children}

          <div className="ludo-scoreboard">
            <h3>Đường về chuồng</h3>
            {shown.players.map((p, idx) => (
              <div key={p.id} className={`ludo-score-row ${idx === state.turn ? 'active' : ''}`}>
                <span className="ludo-dot" style={{ background: p.color.hex }} />
                <span className="ludo-score-name">{p.name}{badges?.[idx]}</span>
                <strong>{p.pawns.filter(q => q.zone === 'home').length}/{p.pawns.length} 🏠</strong>
                <div className="ludo-progress">
                  <i style={{ width: `${progressOf(p) * 100}%`, background: p.color.hex }} />
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </main>
  )
}
