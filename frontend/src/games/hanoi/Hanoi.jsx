import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  canMove,
  createGame,
  moveDisk,
  optimalMoves,
  solveHanoi,
  undoMove,
} from './rules.mjs'
import './hanoi.css'

const DISK_OPTIONS = [
  [3, '3 đĩa', '7 bước'],
  [4, '4 đĩa', '15 bước'],
  [5, '5 đĩa', '31 bước'],
  [6, '6 đĩa', '63 bước'],
  [7, '7 đĩa', '127 bước'],
  [8, '8 đĩa', '255 bước'],
]

const DISK_COLORS = [
  '#38bdf8', '#34d399', '#a3e635', '#facc15',
  '#fb923c', '#f87171', '#e879f9', '#818cf8',
]

const PEG_NAMES = ['Cọc A', 'Cọc B', 'Cọc C']

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0))
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

function bestKey(player, disks) {
  return JSON.stringify(['hanoi:best', player?.type || 'guest', player?.name || '', disks])
}

function loadBest(player, disks) {
  try {
    const raw = read(bestKey(player, disks))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function Hanoi({ player }) {
  const [disks, setDisks] = useState(() => {
    const saved = Number(read('hanoi:disks'))
    return saved >= 3 && saved <= 8 ? saved : 4
  })
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame(disks))
  const [selectedPeg, setSelectedPeg] = useState(null)
  const [seconds, setSeconds] = useState(0)
  const [best, setBest] = useState(() => loadBest(player, disks))
  const [isNewBest, setIsNewBest] = useState(false)
  const [autoSolving, setAutoSolving] = useState(false)
  const autoTimerRef = useRef(null)

  const sound = useSounds('hanoi')

  useEffect(() => {
    setBest(loadBest(player, disks))
  }, [player?.type, player?.name, disks])

  useEffect(() => {
    if (!playing || game.status !== 'playing' || autoSolving) return
    const id = setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]')) return
      setSeconds(s => s + 1)
    }, 1000)
    return () => clearInterval(id)
  }, [playing, game.status, autoSolving])

  useEffect(() => {
    return () => {
      if (autoTimerRef.current) clearInterval(autoTimerRef.current)
    }
  }, [])

  function stopAutoSolve() {
    if (autoTimerRef.current) {
      clearInterval(autoTimerRef.current)
      autoTimerRef.current = null
    }
    setAutoSolving(false)
  }

  function startGame() {
    stopAutoSolve()
    save('hanoi:disks', String(disks))
    setGame(createGame(disks))
    setSelectedPeg(null)
    setSeconds(0)
    setIsNewBest(false)
    setPlaying(true)
  }

  async function backToStart() {
    if (game.status === 'playing' && game.moves > 0 && !autoSolving) {
      const ok = await askUser('Bỏ ván đang chơi để đổi số đĩa?')
      if (!ok) return
    }
    stopAutoSolve()
    setPlaying(false)
  }

  async function restartGame() {
    if (game.status === 'playing' && game.moves > 0 && !autoSolving) {
      const ok = await askUser('Chơi lại từ đầu?')
      if (!ok) return
    }
    stopAutoSolve()
    setGame(createGame(disks))
    setSelectedPeg(null)
    setSeconds(0)
    setIsNewBest(false)
  }

  function handlePegClick(pegIdx) {
    if (autoSolving || game.status === 'won') return

    if (selectedPeg === null) {
      if (game.pegs[pegIdx].length > 0) {
        setSelectedPeg(pegIdx)
        sound.play('flip')
      }
      return
    }

    if (selectedPeg === pegIdx) {
      setSelectedPeg(null)
      return
    }

    if (canMove(game, selectedPeg, pegIdx)) {
      const next = moveDisk(game, selectedPeg, pegIdx)
      setGame(next)
      setSelectedPeg(null)
      if (next.status === 'won') {
        sound.play('win')
        const prev = loadBest(player, disks)
        const better = !prev || next.moves < prev.moves || (next.moves === prev.moves && seconds < prev.seconds)
        if (better) {
          const rec = { moves: next.moves, seconds }
          save(bestKey(player, disks), JSON.stringify(rec))
          setBest(rec)
          setIsNewBest(true)
        }
      } else {
        sound.play('match')
      }
    } else {
      sound.play('miss')
      if (game.pegs[pegIdx].length > 0) {
        setSelectedPeg(pegIdx)
      } else {
        setSelectedPeg(null)
      }
    }
  }

  function toggleAutoSolve() {
    if (autoSolving) {
      stopAutoSolve()
      return
    }
    const steps = solveHanoi(disks)
    let fresh = createGame(disks)
    setGame(fresh)
    setSelectedPeg(null)
    setSeconds(0)
    setIsNewBest(false)
    setAutoSolving(true)

    let idx = 0
    const delay = disks >= 7 ? 140 : disks >= 5 ? 240 : 380
    autoTimerRef.current = setInterval(() => {
      if (idx >= steps.length) {
        stopAutoSolve()
        return
      }
      const [from, to] = steps[idx++]
      fresh = moveDisk(fresh, from, to)
      setGame(fresh)
      if (fresh.status === 'won') {
        sound.play('win')
        stopAutoSolve()
      }
    }, delay)
  }

  useEffect(() => {
    if (!playing || autoSolving || game.status !== 'playing') return
    const onKeyDown = e => {
      if (document.querySelector('dialog[open]')) return
      if (e.key === '1') handlePegClick(0)
      else if (e.key === '2') handlePegClick(1)
      else if (e.key === '3') handlePegClick(2)
      else if (e.key === 'Escape') setSelectedPeg(null)
      else if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') {
        setSelectedPeg(null)
        setGame(g => undoMove(g))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (!playing) {
    return (
      <StartScreen path="thap-ha-noi" start={startGame}>
        <Choices
          title="Số đĩa"
          options={DISK_OPTIONS}
          value={disks}
          onChange={setDisks}
          columns={3}
        />
      </StartScreen>
    )
  }

  const optimal = optimalMoves(disks)

  return (
    <div className="hn-wrap">
      <ModeButton onClick={backToStart}>
        ⚙ Đổi số đĩa · {disks} đĩa
      </ModeButton>

      <div className="hn-bar">
        <div className="hn-stats">
          <div className="hn-stat">
            <span>Bước</span>
            <strong>{game.moves}/{optimal}</strong>
          </div>
          <div className="hn-stat">
            <span>⏱</span>
            <strong>{formatTime(seconds)}</strong>
          </div>
          {best && (
            <div className="hn-stat">
              <span>🏆</span>
              <strong>{best.moves} bước</strong>
            </div>
          )}
        </div>
        <div className="hn-actions">
          <button
            type="button"
            className="hn-btn"
            disabled={autoSolving || game.history.length === 0 || game.status === 'won'}
            onClick={() => { setSelectedPeg(null); setGame(g => undoMove(g)) }}
          >
            Hoàn tác
          </button>
          <button type="button" className="hn-btn" onClick={restartGame}>
            Làm lại
          </button>
          <button type="button" className="hn-btn" onClick={toggleAutoSolve}>
            {autoSolving ? 'Dừng máy giải' : 'Xem máy giải'}
          </button>
          <SoundButton sound={sound}/>
        </div>
      </div>

      <div className="hn-board" role="group" aria-label="Bàn Tháp Hà Nội">
        {game.pegs.map((peg, pegIdx) => {
          const isSelected = selectedPeg === pegIdx
          const isTarget = selectedPeg !== null && selectedPeg !== pegIdx && canMove(game, selectedPeg, pegIdx)
          return (
            <button
              key={pegIdx}
              type="button"
              className="hn-peg"
              data-selected={isSelected || undefined}
              data-target={isTarget || undefined}
              disabled={autoSolving}
              aria-label={`${PEG_NAMES[pegIdx]}, ${peg.length} đĩa`}
              onClick={() => handlePegClick(pegIdx)}
            >
              <div className="hn-rod" aria-hidden="true"/>
              <div className="hn-stack">
                {peg.map((disk, idx) => {
                  const isTop = idx === peg.length - 1
                  const widthPct = 28 + (disk / disks) * 66
                  return (
                    <div
                      key={disk}
                      className="hn-disk"
                      data-lifted={(isSelected && isTop) || undefined}
                      style={{
                        width: `${widthPct}%`,
                        background: DISK_COLORS[(disk - 1) % DISK_COLORS.length],
                      }}
                    >
                      {disk}
                    </div>
                  )
                })}
              </div>
              <div className="hn-base" aria-hidden="true"/>
              <span className="hn-label">{PEG_NAMES[pegIdx]}</span>
            </button>
          )
        })}
      </div>

      {game.status === 'won' && (
        <div className="hn-banner" role="status">
          <span>
            {autoSolving
              ? '🤖 Máy đã giải xong!'
              : `🎉 Hoàn thành trong ${game.moves} bước (tối ưu ${optimal})${isNewBest ? ' · Kỷ lục mới!' : ''}`}
          </span>
          <button type="button" className="primary" onClick={startGame}>
            Chơi lại
          </button>
        </div>
      )}

      <p className="hn-tip">
        Chuyển toàn bộ đĩa sang Cọc C. Không đặt đĩa lớn lên đĩa nhỏ. (Phím 1, 2, 3 để chọn cọc)
      </p>
    </div>
  )
}
