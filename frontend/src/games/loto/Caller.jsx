import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { drawOrder, speeds, TOTAL } from './rules.mjs'
import { callText } from './calls.mjs'
import { Now, Numbers, VoiceButton } from './parts'
import { useAwake } from './voice'

const KEY = 'loto-caller'
export function savedCall() {
  try {
    const s = JSON.parse(read(KEY))
    return s?.order?.length === TOTAL && s.count > 0 && s.count < TOTAL ? s : null
  } catch { return null }
}
// Máy làm người hô cho cả nhà chơi vé giấy.
export default function Caller({ speed, rich, resume, voice, sound, back }) {
  const [s, set] = useState(() => resume && savedCall() || { order: drawOrder(), count: 0 })
  const [run, setRun] = useState(true), [text, type] = useState('')
  const [due, setDue] = useState(() => Date.now() + 1500), [now, time] = useState(Date.now())
  const called = s.order.slice(0, s.count), over = s.count >= TOTAL, gap = speeds[speed][1]
  const full = rich && speed < 2, spoken = useRef(s.count)
  useAwake(run && !over)
  useEffect(() => { save(KEY, JSON.stringify(s)) }, [s])
  function next() {
    set(v => ({ ...v, count: Math.min(TOTAL, v.count + 1) }))
    setDue(Date.now() + gap)
  }
  useEffect(() => {
    if (spoken.current === s.count) return
    spoken.current = s.count
    if (!s.count) return
    sound.play('call')
    voice.say(callText(s.order[s.count - 1], full), speed === 2)
  }, [s.count])
  useEffect(() => {
    if (!run || over) return
    const timer = setInterval(() => time(Date.now()), 200)
    return () => clearInterval(timer)
  }, [run, over])
  useEffect(() => { if (run && !over && now >= due && !document.hidden) next() }, [now])
  function toggle() {
    if (!run) { time(Date.now()); setDue(Date.now() + 900) }
    setRun(!run)
  }
  async function again() {
    if (s.count && !over && !await askUser('Bỏ ván đang gọi và bắt đầu ván mới?')) return
    type(''); set({ order: drawOrder(), count: 0 }); spoken.current = 0
    setDue(Date.now() + 1500); time(Date.now()); setRun(true)
  }
  const asked = [...new Set((text.match(/\d+/g) || []).map(Number))].filter(n => n >= 1 && n <= TOTAL)
  const lack = asked.filter(n => !called.includes(n))
  return <main className="loto loto-caller">
    <div className="loto-tools"><b>Người hô · {speeds[speed][0]}</b><VoiceButton voice={voice}/><SoundButton sound={sound}/></div>
    <Now called={called} rich={full} part={run && !over ? Math.max(0, Math.min(1, (due - now) / gap)) : 0}>Chuẩn bị gọi số…</Now>
    {over && <p className="loto-note">Đã gọi đủ 90 số.</p>}
    <div className="loto-actions">
      <button className="primary" disabled={over} onClick={toggle}>{run ? '⏸ Tạm dừng' : '▶ Gọi tiếp'}</button>
      <button disabled={over} onClick={next}>Số tiếp theo</button>
      <button disabled={!s.count || !voice.ready || !voice.enabled} onClick={() => voice.say(callText(called.at(-1), full))}>Đọc lại</button>
      <button onClick={again}>Ván mới</button>
    </div>
    <section className="loto-panel">
      <h2>Dò vé khi có người Kinh</h2>
      <input inputMode="text" aria-label="Các số trên hàng vừa Kinh" placeholder="Ví dụ: 7 23 45 61 88" value={text} maxLength={80}
        onFocus={() => setRun(false)} onChange={e => type(e.target.value)}/>
      {asked.length > 0 && <p role="status" className={lack.length ? 'loto-wrong' : 'loto-right'}>{lack.length ? 'Chưa gọi: ' + lack.join(', ')
        : asked.length < 5 ? `${asked.length} số này đều đã gọi. Nhập đủ 5 số của hàng.` : 'Đúng rồi, các số này đều đã gọi. KINH!'}</p>}
    </section>
    <Numbers called={called} open/>
    <ModeButton onClick={async () => { setRun(false); if (!s.count || over || await askUser('Dừng gọi số? Bạn có thể gọi tiếp ván này sau.')) back() }}>⚙ Đổi chế độ</ModeButton>
  </main>
}
