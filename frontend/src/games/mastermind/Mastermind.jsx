import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  COLORS,
  MODES,
  createGame,
  pickColor,
  selectSlot,
  backspace,
  submitGuess,
} from './rules.mjs'
import './mastermind.css'

const colorMap = Object.fromEntries(COLORS.map(c => [c.id, c]))

export default function Mastermind({ player }) {
  const [modeId, setModeId] = useState('easy')
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame('easy'))
  const [notice, setNotice] = useState('')
  const sound = useSounds('mastermind')

  const bestKey = id => JSON.stringify(['mastermind-v1', player.type, player.name, id])
  const bestOf = id => Number(read(bestKey(id))) || 0
  const [best, setBest] = useState(() => bestOf('easy'))

  useEffect(() => {
    setBest(bestOf(modeId))
  }, [modeId, player.type, player.name])

  function startWith(id = modeId) {
    setGame(createGame(id))
    setNotice('')
    setPlaying(true)
  }

  async function restart() {
    if (game.status === 'playing' && game.rows.length > 0) {
      if (!await askUser('Bỏ ván đang chơi và bắt đầu ván mới?')) return
    }
    setGame(createGame(modeId))
    setNotice('')
  }

  async function leave() {
    if (game.status === 'playing' && game.rows.length > 0) {
      if (!await askUser('Bỏ ván đang chơi để đổi độ khó?')) return
    }
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  function handlePick(colorId) {
    if (game.status !== 'playing') return
    sound.play('flip')
    setNotice('')
    setGame(g => pickColor(g, colorId))
  }

  function handleSubmit() {
    const res = submitGuess(game)
    if (!res.ok) {
      sound.play('miss')
      if (res.reason === 'incomplete') setNotice('Hãy chọn đủ màu cho hàng hiện tại.')
      else if (res.reason === 'duplicate') setNotice('Chế độ Dễ không dùng màu trùng nhau.')
      return
    }
    setGame(res.state)
    setNotice('')
    if (res.state.status === 'won') {
      sound.play('win')
      const turns = res.state.rows.length
      const prev = bestOf(modeId)
      if (!prev || turns < prev) {
        save(bestKey(modeId), String(turns))
        setBest(turns)
      }
    } else if (res.state.status === 'lost') {
      sound.play('miss')
    } else {
      sound.play('match')
    }
  }

  useEffect(() => {
    if (!playing || game.status !== 'playing') return
    const palette = COLORS.slice(0, game.mode.colorCount)
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      const num = Number(e.key)
      if (num >= 1 && num <= palette.length) {
        e.preventDefault()
        handlePick(palette[num - 1].id)
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        setGame(g => backspace(g))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        handleSubmit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, game])

  if (!playing) {
    return (
      <StartScreen path="giai-ma-mau-sac" start={() => startWith(modeId)}>
        <Choices
          title="Độ khó"
          value={modeId}
          onChange={setModeId}
          options={MODES.map(m => [m.id, m.name, m.note])}
        />
        <p className="entry-note">
          🏆 {best ? `Kỷ lục ${MODES.find(m => m.id === modeId)?.name}: ${best} lượt` : 'Chưa có kỷ lục ở mức này'}
        </p>
      </StartScreen>
    )
  }

  const palette = COLORS.slice(0, game.mode.colorCount)
  const ended = game.status !== 'playing'
  const activeIdx = game.rows.length

  return (
    <div className="mm-wrap">
      <ModeButton onClick={leave}>⚙ Đổi độ khó · {game.mode.name}</ModeButton>
      <div className="mm-bar">
        <div className="mm-stats">
          <span>Lượt: <strong>{Math.min(game.rows.length + (ended ? 0 : 1), game.mode.maxTurns)}/{game.mode.maxTurns}</strong></span>
          {best > 0 && <span>Kỷ lục: <strong>{best} lượt</strong></span>}
        </div>
        <div className="mm-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={restart}>Ván mới</button>
        </div>
      </div>

      <div className="mm-secret" aria-label="Dãy màu bí mật">
        <span className="mm-secret-label">{ended ? 'Đáp án' : 'Mật mã'}</span>
        <div className="mm-slots">
          {game.secret.map((cid, i) => {
            const c = colorMap[cid]
            return (
              <span
                key={i}
                className={'mm-slot' + (ended ? '' : ' is-hidden')}
                style={ended ? { background: c.hex } : undefined}
                aria-label={ended ? c.name : 'Chưa lộ'}
              >
                {ended ? c.symbol : '?'}
              </span>
            )
          })}
        </div>
      </div>

      <div className="mm-board" role="list" aria-label="Các lượt đoán">
        {Array.from({ length: game.mode.maxTurns }, (_, rowIdx) => {
          const past = game.rows[rowIdx]
          const isActive = !ended && rowIdx === activeIdx
          const pegs = []
          if (past) {
            for (let i = 0; i < past.black; i++) pegs.push('black')
            for (let i = 0; i < past.white; i++) pegs.push('white')
          }
          while (pegs.length < game.mode.slots) pegs.push('empty')

          return (
            <div
              key={rowIdx}
              role="listitem"
              className={'mm-row' + (isActive ? ' is-active' : !past ? ' is-empty' : '')}
            >
              <span className="mm-turn">{rowIdx + 1}</span>
              <div className="mm-slots">
                {Array.from({ length: game.mode.slots }, (_, slotIdx) => {
                  const cid = past ? past.guess[slotIdx] : isActive ? game.current[slotIdx] : null
                  const c = cid ? colorMap[cid] : null
                  if (isActive) {
                    return (
                      <button
                        key={slotIdx}
                        type="button"
                        className={'mm-slot' + (game.cursor === slotIdx ? ' is-cursor' : '')}
                        style={c ? { background: c.hex } : undefined}
                        aria-label={`Ô ${slotIdx + 1}: ${c ? c.name : 'trống'}`}
                        onClick={() => setGame(g => selectSlot(g, slotIdx))}
                      >
                        {c ? c.symbol : ''}
                      </button>
                    )
                  }
                  return (
                    <span
                      key={slotIdx}
                      className="mm-slot"
                      style={c ? { background: c.hex } : undefined}
                      aria-label={c ? c.name : 'trống'}
                    >
                      {c ? c.symbol : ''}
                    </span>
                  )
                })}
              </div>
              <div
                className={'mm-pegs' + (game.mode.slots > 4 ? ' cols-3' : '')}
                aria-label={past ? `${past.black} chốt đen, ${past.white} chốt trắng` : 'Chưa chấm'}
              >
                {pegs.map((p, i) => (
                  <span key={i} className={'mm-peg' + (p !== 'empty' ? ` is-${p}` : '')} />
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div className={'mm-msg' + (game.status === 'won' ? ' is-win' : notice || game.status === 'lost' ? ' is-error' : '')} aria-live="polite">
        {game.status === 'won'
          ? `🎉 Giải mã thành công sau ${game.rows.length} lượt!`
          : game.status === 'lost'
            ? 'Hết lượt rồi! Xem đáp án ở trên và thử lại nhé.'
            : notice}
      </div>

      {ended ? (
        <div className="mm-btn-row">
          <button type="button" className="primary" onClick={() => startWith(modeId)}>Chơi lại</button>
        </div>
      ) : (
        <div className="mm-controls">
          <div className="mm-palette" role="group" aria-label="Bảng chọn màu">
            {palette.map(c => {
              const usedInEasy = !game.mode.allowDuplicates && game.current.includes(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  className="mm-color-btn"
                  style={{ background: c.hex }}
                  disabled={usedInEasy}
                  onClick={() => handlePick(c.id)}
                >
                  <span>{c.name}</span>
                </button>
              )
            })}
          </div>
          <div className="mm-btn-row">
            <button type="button" onClick={() => setGame(g => backspace(g))}>⌫ Xóa</button>
            <button
              type="button"
              className="primary"
              disabled={game.current.some(c => c === null)}
              onClick={handleSubmit}
            >
              ✓ Kiểm tra
            </button>
          </div>
        </div>
      )}

      <div className="mm-legend">
        <span><i className="mm-peg is-black" /> Đúng màu &amp; vị trí</span>
        <span><i className="mm-peg is-white" /> Đúng màu, sai vị trí</span>
      </div>
    </div>
  )
}
