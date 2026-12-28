import { useEffect, useMemo, useState } from 'react'
import { BOLT_CELLS } from './board.mjs'
import { movePath } from './rules.mjs'
import { applyEvent, ROLL_MS, STEP_MS } from './online.mjs'

// Animates one event at a time, then hands the resulting game to `finish(next)`.
export default function usePlay(state, sound, speed, finish) {
  // { type: 'roll', value } or { type: 'move', move, path, i }
  const [task, setTask] = useState(null)
  const rollMs = ROLL_MS * speed
  const stepMs = STEP_MS * speed

  const start = event => {
    sound.play(event.type === 'roll' ? 'roll' : 'hop')
    setTask(event.type === 'roll' ? event : { ...event, path: movePath(state, event.move), i: 0 })
  }

  // Leaving the match clears the timer with it
  useEffect(() => {
    if (!task) return
    const timer = setTimeout(() => {
      if (task.type === 'move' && task.i + 1 < task.path.length) {
        sound.play('hop')
        setTask({ ...task, i: task.i + 1 })
        return
      }
      const next = applyEvent(state, task)
      if (task.type === 'move') {
        const { kick, targetZone, targetPos } = task.move
        if (next.phase === 'over') sound.play('win')
        else if (kick) sound.play('kick')
        else if (targetZone === 'home') sound.play('home')
        else if (state.options.special && BOLT_CELLS.includes(targetPos)) sound.play('bonus')
      }
      setTask(null)
      finish(next)
    }, task.type === 'roll' ? rollMs : stepMs)
    return () => clearTimeout(timer)
  }, [task])

  // While a pawn walks, show it on the cell it has reached so far
  const shown = useMemo(() => {
    if (task?.type !== 'move') return state
    return {
      ...state,
      players: state.players.map((p, i) => i !== state.turn ? p : {
        ...p,
        pawns: p.pawns.map((q, j) => (j === task.move.pawnIdx ? task.path[task.i] : q))
      })
    }
  }, [state, task])

  return { task, shown, start, stop: () => setTask(null), rollMs, stepMs }
}
