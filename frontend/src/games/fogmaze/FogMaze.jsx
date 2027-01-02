import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MODES,
  createGame,
  visibilityOf,
  movePlayer,
} from './rules.mjs'
import './fogmaze.css'

const formatTime = sec => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

export default function FogMaze({ player }) {
  const [modeId, setModeId] = useState('easy')
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame('easy'))
  const [seconds, setSeconds] = useState(0)
  const [notice, setNotice] = useState('')
  const sound = useSounds('fogmaze')

  const bestKey = id => JSON.stringify(['fogmaze-v1', player.type, player.name, id])
  const readBest = id => {
    try {
      const raw = read(bestKey(id))
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }
  const [best, setBest] = useState(() => readBest('easy'))

  useEffect(() => {
    setBest(readBest(modeId))
  }, [modeId, player.type, player.name])

  useEffect(() => {
    if (!playing || game.status !== 'playing') return
    const timer = setInterval(() => {
      if (!document.querySelector('.cv-ask')) {
        setSeconds(s => s + 1)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [playing, game.status])

  function startWith(id = modeId) {
    setGame(createGame(id))
    setSeconds(0)
    setNotice('')
    setPlaying(true)
  }

  async function restart() {
    if (game.status === 'playing' && game.steps > 0) {
      if (!await askUser('Bỏ mê cung hiện tại và tạo mê cung mới?')) return
    }
    setGame(createGame(modeId))
    setSeconds(0)
    setNotice('')
  }

  async function leave() {
    if (game.status === 'playing' && game.steps > 0) {
      if (!await askUser('Bỏ mê cung đang đi để đổi độ khó?')) return
    }
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  function step(dr, dc) {
    if (game.status !== 'playing') return
    const res = movePlayer(game, dr, dc)
    if (!res.moved) {
      sound.play('miss')
      return
    }
    setGame(res.state)
    if (res.event === 'key') {
      sound.play('match')
      setNotice('🔑 Đã nhặt được chìa khóa! Hãy tìm cổng thoát.')
    } else if (res.event === 'locked') {
      sound.play('miss')
      setNotice('🔒 Cổng đang khóa! Bạn cần tìm chìa khóa trước.')
    } else if (res.event === 'win') {
      sound.play('win')
      setNotice('')
      const prev = readBest(modeId)
      const cur = { steps: res.state.steps, seconds }
      if (!prev || cur.steps < prev.steps || (cur.steps === prev.steps && cur.seconds < prev.seconds)) {
        save(bestKey(modeId), JSON.stringify(cur))
        setBest(cur)
      }
    } else {
      setNotice('')
    }
  }

  useEffect(() => {
    if (!playing || game.status !== 'playing') return
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      const map = {
        ArrowUp: [-1, 0], KeyW: [-1, 0],
        ArrowDown: [1, 0], KeyS: [1, 0],
        ArrowLeft: [0, -1], KeyA: [0, -1],
        ArrowRight: [0, 1], KeyD: [0, 1],
      }
      const dir = map[e.code] || map[e.key]
      if (dir) {
        e.preventDefault()
        step(dir[0], dir[1])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, game, seconds])

  if (!playing) {
    return (
      <StartScreen path="me-cung-den-pin" start={() => startWith(modeId)}>
        <Choices
          title="Độ khó"
          value={modeId}
          onChange={setModeId}
          options={MODES.map(m => [m.id, m.name, m.note])}
        />
        <p className="entry-note">
          🏆 {best ? `Kỷ lục: ${best.steps} bước · ${formatTime(best.seconds)}` : 'Chưa có kỷ lục ở mức này'}
        </p>
      </StartScreen>
    )
  }

  return (
    <div className="fm-wrap">
      <ModeButton onClick={leave}>⚙ Đổi độ khó · {game.mode.name}</ModeButton>
      <div className="fm-bar">
        <div className="fm-stats">
          <span>Bước: <strong>{game.steps}</strong></span>
          <span>Giờ: <strong>{formatTime(seconds)}</strong></span>
          <span><strong>{game.hasKey ? '🔑 Đã có chìa' : '🔒 Chưa có chìa'}</strong></span>
        </div>
        <div className="fm-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={restart}>Mê cung mới</button>
        </div>
      </div>

      <div className="fm-board-box">
        <div
          className="fm-grid"
          style={{ '--n': game.size }}
          role="grid"
          aria-label={`Mê cung ${game.size}×${game.size}`}
        >
          {game.grid.map((row, r) =>
            row.map((cell, c) => {
              const vis = game.status === 'won' ? 'lit' : visibilityOf(game, r, c)
              const isPlayer = r === game.pos.r && c === game.pos.c
              const isKey = !game.hasKey && r === game.keyPos.r && c === game.keyPos.c
              const isExit = r === game.exitPos.r && c === game.exitPos.c
              const cls =
                `fm-cell is-${vis} ` +
                (cell === 1 ? 'is-wall' : 'is-floor') +
                (isPlayer ? ' is-player' : '')

              return (
                <div key={`${r}-${c}`} className={cls}>
                  {isPlayer ? (
                    <span className="fm-player-dot" aria-label="Nhân vật" />
                  ) : vis !== 'fog' && isKey ? (
                    <span aria-label="Chìa khóa">🔑</span>
                  ) : vis !== 'fog' && isExit ? (
                    <span aria-label="Cổng thoát">{game.hasKey ? '🚪' : '🔒'}</span>
                  ) : null}
                </div>
              )
            })
          )}
        </div>
      </div>

      <div className={'fm-msg' + (game.status === 'won' ? ' is-win' : notice ? ' is-warn' : '')} aria-live="polite">
        {game.status === 'won'
          ? `🎉 Thoát mê cung thành công trong ${game.steps} bước (${formatTime(seconds)})!`
          : notice || 'Dùng phím mũi tên, WASD hoặc nút điều hướng để tìm chìa khóa và cổng thoát.'}
      </div>

      {game.status === 'won' ? (
        <div className="fm-btn-row">
          <button type="button" className="primary" onClick={() => startWith(modeId)}>Chơi lại</button>
        </div>
      ) : (
        <div className="fm-dpad" role="group" aria-label="Điều hướng">
          <button type="button" className="fm-up" aria-label="Đi lên" onClick={() => step(-1, 0)}>▲</button>
          <button type="button" className="fm-left" aria-label="Đi trái" onClick={() => step(0, -1)}>◀</button>
          <button type="button" className="fm-down" aria-label="Đi xuống" onClick={() => step(1, 0)}>▼</button>
          <button type="button" className="fm-right" aria-label="Đi phải" onClick={() => step(0, 1)}>▶</button>
        </div>
      )}
    </div>
  )
}
