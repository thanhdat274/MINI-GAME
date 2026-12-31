import React, { useEffect, useState } from 'react'
import GameSelect from '../../ui/GameSelect'
import Board from './Board'
import Ring from './Ring'
import { play, points } from './rules.mjs'

export const speeds = { slow: ['Chậm', 420], normal: ['Vừa', 210], fast: ['Nhanh', 90] }

// Diễn một nước đi theo từng khung hình. `onEnd(next, frames)` chạy khi quân cuối đã nằm yên.
export function useFilm(sound, speed, onEnd) {
  const [film, setFilm] = useState(null)
  useEffect(() => {
    if (!film) return
    const { frames, at, next } = film, { kind } = frames[at], pace = speeds[speed][1]
    if (kind === 'drop') sound.play('flip')
    if (kind === 'capture') {
      sound.play('match')
      if (frames[at].chain > 1) sound.play('flip', .11)
    }
    const wait = kind === 'capture' ? Math.max(pace * 2.5, 420) : kind === 'refill' || kind === 'collect' ? 700 : pace
    const timer = setTimeout(() => {
      if (at + 1 < frames.length) return setFilm({ ...film, at: at + 1 })
      setFilm(null)
      onEnd(next, frames)
    }, wait)
    return () => clearTimeout(timer)
  }, [film])
  return {
    frame: film?.frames[film.at],
    roll(game, from, dir) {
      const frames = [], next = play(game, from, dir, frames)
      if (next) setFilm({ frames, at: 0, next })
      return Boolean(next)
    },
    stop: () => setFilm(null)
  }
}

export function tell(names, side, next, frames) {
  const gain = frames.reduce((n, f) => n + (f.gain || 0), 0), refill = frames.some(f => f.kind === 'refill')
  const count = frames.filter(f => f.gain).length
  const result = count > 1 ? 'ăn liên tiếp ' + count + ' ô, +' + gain + ' điểm!' :
    gain ? 'ăn qua một ô trống, +' + gain + ' điểm!' : 'không ăn được quân nào.'
  const reason = next.done ? 'Mọi người thu dân còn lại trên hàng mình.' : frames.find(f => f.reason)?.reason
  return [names[side], result, reason, refill && names[next.turn] + ' hết dân, phải rải lại 5 dân.'].filter(Boolean).join(' ')
}

// Hướng trên màn hình → chiều đi quanh vòng: hàng trên đi ngược hàng dưới.
// Bàn 3–4 người đã đưa sẵn chiều đi là 1 hoặc -1.
export const wayOf = (at, way) => typeof way === 'number' ? way : (way === 'right') === (at < 6) ? 1 : -1

export function Table({ game, frame, names, icons = [], out, over, active, chosen, onChoose, onPlay }) {
  const view = frame || { ...game, hand: 0, kind: '', at: -1 }, seats = game.taken.length, picked = active.includes(chosen) ? chosen : 0
  const seat = side => {
    const { quan, dan } = view.taken[side], total = points(view.taken[side])
    return <div className={'oaq-seat' + (!over && game.turn === side ? ' current' : '')}>
      <strong>{icons[side] ? icons[side] + ' ' : ''}{names[side]}</strong>
      <span>{quan} quan · {dan < 0 ? `nợ ${-dan} dân` : dan + ' dân'}</span>
      <b aria-label={total + ' điểm'}>{total}</b>
    </div>
  }
  return <div className="oaq-table">
    {seats > 2 ? <Ring view={view} seats={seats} turn={game.turn} over={over} names={names} icons={icons} out={out} active={active} chosen={picked} onChoose={onChoose} onPlay={onPlay}/> : <>
    {seat(1)}
    <Board view={view} turn={game.turn} names={names} active={active} chosen={picked} onChoose={onChoose} onPlay={onPlay}/>
    {seat(0)}</>}
    {frame && <div className="oaq-caption">{frame.kind === 'capture'
      ? (frame.chain > 1 ? 'Liên tiếp ×' + frame.chain : 'Qua một ô trống') + ' · +' + frame.gain + ' điểm'
      : frame.kind === 'refill' ? 'Hết dân trên hàng nhà, rải lại 5 dân.' :
        frame.kind === 'collect' ? 'Thu dân còn lại về mỗi bên.' :
        frame.kind === 'pick' ? 'Bốc ' + frame.hand + ' dân để rải' : 'Rải mỗi ô một dân'}</div>}
  </div>
}

export const Ways = ({ chosen, go, seats = 2 }) => seats > 2 ? <div className="oaq-ways">
  <button disabled={!chosen} onClick={() => go(chosen, -1)}><i aria-hidden="true">↻</i> Xuôi kim đồng hồ</button>
  <button disabled={!chosen} onClick={() => go(chosen, 1)}><i aria-hidden="true">↺</i> Ngược kim đồng hồ</button>
</div> : <div className="oaq-ways">
  <button disabled={!chosen} onClick={() => go(chosen, 'left')}><i aria-hidden="true">←</i> Rải sang trái</button>
  <button disabled={!chosen} onClick={() => go(chosen, 'right')}>Rải sang phải <i aria-hidden="true">→</i></button>
</div>

export const Hint = ({ seats = 2 }) => <p className="oaq-hint">Mẹo: {seats > 2 ? 'vuốt dọc theo hàng để rải luôn.' : 'vuốt ô sang trái hoặc phải để rải luôn.'} Trên máy tính, chọn ô rồi bấm phím mũi tên.</p>

export const Speed = ({ value, onChange }) => <GameSelect label="Tốc độ rải" value={value} options={Object.entries(speeds).map(([id, [label]]) => [id, label])} onChange={onChange}/>
