import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import './kit.css'

// Kỷ lục lưu trên máy theo game, người chơi và mức. `better` so kết quả mới với cũ.
export function useBest(game, player, level, better = (a, b) => a > b) {
  const key = [game, player?.type || 'guest', player?.name || '', level].join(':')
  const [best, setBest] = useState(() => Number(read(key)) || 0)
  useEffect(() => setBest(Number(read(key)) || 0), [key])
  return [best, value => {
    const old = Number(read(key)) || 0
    if (old && !better(value, old)) return
    save(key, String(value))
    setBest(value)
  }]
}

// Gọi `step(dt)` mỗi khung hình khi `running`. dt tính bằng giây, chặn 0,05 để tab ẩn không nhảy cóc.
export function useFrame(running, step) {
  const latest = useRef(step)
  latest.current = step
  useEffect(() => {
    if (!running) return
    let id, last = performance.now()
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!document.querySelector('dialog[open]')) latest.current(dt)
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [running])
}

export function useKeys(active, handlers) {
  const latest = useRef(handlers)
  latest.current = handlers
  useEffect(() => {
    if (!active) return
    const on = kind => e => {
      if (e.target.closest?.('input,textarea,select,button,dialog') && (e.code === 'Space' || e.code === 'Enter')) return
      if (document.querySelector('dialog[open]')) return
      const run = latest.current[kind + e.code]
      if (!run) return
      e.preventDefault()
      if (!e.repeat) run()
    }
    const down = on(''), up = on('up:')
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up) }
  }, [active])
}

export { useSounds }

// Khung trong ván: nút Đổi chế độ trên thanh đầu trang, bảng số và nút âm thanh.
export function Frame({ label, sound, busy, leave, stats, children }) {
  async function change() {
    if (busy && !await askUser('Bỏ ván đang chơi để đổi chế độ?')) return
    leave()
  }
  return <main className="kit-wrap">
    <ModeButton onClick={change}>⚙ Đổi chế độ · {label}</ModeButton>
    <div className="kit-hud">
      {stats.map(([name, value]) => <div key={name}><small>{name}</small>{value}</div>)}
      <SoundButton sound={sound} />
    </div>
    {children}
  </main>
}
