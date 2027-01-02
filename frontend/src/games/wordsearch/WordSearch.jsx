import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  SIZES,
  THEMES,
  checkSelection,
  generatePuzzle,
  getHintCell,
  getLineCells,
  isSolved,
} from './rules.mjs'
import './wordsearch.css'

const THEME_OPTIONS = Object.values(THEMES).map(t => [t.id, t.name])
const SIZE_OPTIONS = Object.values(SIZES).map(s => [s.id, s.name, s.note])

const fmtTime = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

export default function WordSearch({ player }) {
  const [theme, setTheme] = useState('dongvat')
  const [size, setSize] = useState(9)
  const [playing, setPlaying] = useState(false)
  const [puzzle, setPuzzle] = useState(() => generatePuzzle('dongvat', 9))
  const [elapsed, setElapsed] = useState(0)
  const [drag, setDrag] = useState(null) // { start, end }
  const [hintIdx, setHintIdx] = useState(null)
  const sound = useSounds('wordsearch')

  const solved = isSolved(puzzle)
  const bestKey = JSON.stringify(['ws-best', player?.type || 'guest', player?.name || 'guest', theme, size])
  const [best, setBest] = useState(() => Number(read(bestKey)) || 0)

  useEffect(() => {
    setBest(Number(read(bestKey)) || 0)
  }, [bestKey])

  // Clock
  useEffect(() => {
    if (!playing || solved) return
    const timer = setInterval(() => {
      if (!document.querySelector('dialog[open]')) {
        setElapsed(s => s + 1)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [playing, solved])

  // Save best time on win
  const savedRef = useRef(false)
  useEffect(() => {
    if (solved && !savedRef.current) {
      savedRef.current = true
      sound.play('win')
      if (best === 0 || elapsed < best) {
        save(bestKey, String(elapsed))
        setBest(elapsed)
      }
    }
  }, [solved, elapsed, best, bestKey, sound])

  const foundCellSet = useMemo(() => {
    const s = new Set()
    const foundKeys = new Set(puzzle.found)
    for (const pl of puzzle.placements) {
      if (foundKeys.has(pl.key)) {
        for (const i of pl.foundCells || pl.cells) s.add(i)
      }
    }
    return s
  }, [puzzle])

  const activeCells = useMemo(() => {
    if (!drag) return []
    return getLineCells(puzzle.size, drag.start, drag.end) || [drag.start]
  }, [drag, puzzle.size])

  const activeSet = useMemo(() => new Set(activeCells), [activeCells])

  function startNew(t = theme, s = size) {
    savedRef.current = false
    setPuzzle(generatePuzzle(t, s))
    setElapsed(0)
    setDrag(null)
    setHintIdx(null)
    setPlaying(true)
  }

  async function leave() {
    if (!solved && puzzle.found.length > 0) {
      if (!(await askUser('Bỏ bảng từ đang tìm để đổi chế độ?'))) return
    }
    setPlaying(false)
  }

  function finishDrag(endDrag) {
    if (!endDrag) return
    const cells = getLineCells(puzzle.size, endDrag.start, endDrag.end)
    setDrag(null)
    if (!cells || cells.length < 2) return
    const { puzzle: next, matched } = checkSelection(puzzle, cells)
    if (matched) {
      sound.play('match')
      setPuzzle(next)
      setHintIdx(null)
    } else {
      sound.play('miss')
    }
  }

  function onPointerMove(e) {
    if (!drag) return
    const el = document.elementFromPoint(e.clientX, e.clientY)
    const cellEl = el?.closest?.('[data-ws-idx]')
    if (!cellEl) return
    const idx = Number(cellEl.dataset.wsIdx)
    if (!Number.isNaN(idx) && idx !== drag.end) {
      setDrag(d => (d ? { ...d, end: idx } : null))
    }
  }

  function handleHint() {
    if (solved) return
    const idx = getHintCell(puzzle)
    if (idx !== null) {
      sound.play('flip')
      setHintIdx(idx)
      setPuzzle(p => ({ ...p, hintsUsed: p.hintsUsed + 1 }))
    }
  }

  if (!playing) {
    return (
      <StartScreen path="tim-tu-an" start={() => startNew(theme, size)}>
        <Choices title="Chủ đề" options={THEME_OPTIONS} value={theme} onChange={setTheme} columns={3} />
        <Choices title="Kích thước lưới" options={SIZE_OPTIONS} value={size} onChange={setSize} />
      </StartScreen>
    )
  }

  return (
    <div className="ws-wrap" onPointerUp={() => finishDrag(drag)} onPointerCancel={() => setDrag(null)}>
      <ModeButton onClick={leave}>
        ⚙ Đổi chế độ · {THEMES[theme].name} · {size}×{size}
      </ModeButton>

      <div className="ws-hud">
        <div className="ws-stats">
          <div className="ws-stat">
            <small>Đã tìm</small>
            <strong>
              {puzzle.found.length}/{puzzle.placements.length}
            </strong>
          </div>
          <div className="ws-stat">
            <small>Thời gian</small>
            <strong>{fmtTime(elapsed)}</strong>
          </div>
          <div className="ws-stat">
            <small>Kỷ lục</small>
            <strong>{best ? fmtTime(best) : '--:--'}</strong>
          </div>
        </div>
        <div className="ws-hud-right">
          <button type="button" className="ws-hint-btn" disabled={solved} onClick={handleHint}>
            💡 Gợi ý
          </button>
          <SoundButton sound={sound} />
        </div>
      </div>

      {solved && (
        <div className="ws-win" role="status">
          <strong>🎉 Tuyệt vời! Tìm đủ {puzzle.placements.length} từ trong {fmtTime(elapsed)}.</strong>
          <button type="button" className="primary" onClick={() => startNew(theme, size)}>
            Chơi bảng mới
          </button>
        </div>
      )}

      <div
        className="ws-grid"
        style={{ gridTemplateColumns: `repeat(${puzzle.size}, 1fr)` }}
        onPointerMove={onPointerMove}
      >
        {puzzle.grid.map((ch, idx) => {
          const cls = [
            'ws-cell',
            foundCellSet.has(idx) ? 'found' : '',
            activeSet.has(idx) ? 'active' : '',
            hintIdx === idx ? 'hint' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <div
              key={idx}
              data-ws-idx={idx}
              className={cls}
              onPointerDown={e => {
                if (solved) return
                e.preventDefault()
                setDrag({ start: idx, end: idx })
              }}
            >
              {ch}
            </div>
          )
        })}
      </div>

      <div className="ws-words" aria-label="Danh sách từ cần tìm">
        {puzzle.placements.map(pl => {
          const isFound = puzzle.found.includes(pl.key)
          return (
            <span key={pl.key} className={'ws-chip' + (isFound ? ' found' : '')}>
              {pl.label}
            </span>
          )
        })}
      </div>
    </div>
  )
}
