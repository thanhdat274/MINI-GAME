import React from 'react'
import { Choices } from '../../StartScreen'
import { columnOf, goals, speeds } from './rules.mjs'
import { callText, words } from './calls.mjs'

export function Settings({ values, change }) {
  return <>
    <Choices title="Số vé mỗi người" value={values.tickets} onChange={tickets => change({ tickets })}
      options={[1, 2, 3].map(n => [n, n + ' vé', n * 3 + ' hàng'])}/>
    <Choices title="Luật Kinh" value={values.goal} onChange={goal => change({ goal })} options={goals.map(([name, note], i) => [i + 1, name, note])}/>
    <Choices title="Đánh dấu vé" value={values.auto} onChange={auto => change({ auto })}
      options={[[false, 'Tự tay', 'Nghe rồi tự dò'], [true, 'Tự động', 'Máy đánh dấu giúp']]}/>
    <Speed value={values.speed} change={change}/>
  </>
}
export const Speed = ({ value, change }) => <Choices title="Tốc độ gọi" value={value} onChange={speed => change({ speed })}
  options={speeds.map(([name, ms], i) => [i, name, ms / 1000 + ' giây'])}/>

// Vé kiểu tờ lô tô: ô có số nền giấy, ô trống tô màu.
export function Ticket({ rows, index, tone, marks, called, hot, win = [], tap, tag }) {
  return <section className={'loto-ticket tone' + tone} aria-label={'Vé ' + (index + 1)}>
    <header><b>LÔ TÔ</b><span>{tag || 'Vé ' + (index + 1)}</span></header>
    <div className="loto-grid">{rows.flatMap((row, r) => {
      const full = row.every(n => marks.has(n))
      return Array.from({ length: 9 }, (_, c) => {
        const n = row.find(x => columnOf(x) === c), key = r + '-' + c
        if (n === undefined) return <i key={key}/>
        const on = marks.has(n)
        const name = [on && 'on', on && called && !called.has(n) && 'bad', hot?.has(n) && 'hot', win.includes(r) && 'kinh', full && 'full'].filter(Boolean).join(' ')
        return tap ? <button type="button" key={key} className={name} aria-pressed={on} aria-label={'Số ' + n} onClick={() => tap(n)}>{n}</button>
          : <b key={key} className={name}>{n}</b>
      })
    })}</div>
  </section>
}

export function Ball({ n, small }) {
  return <span className={'loto-ball ' + (small ? 'small ' : '') + 'c' + columnOf(n) % 5}><b>{n}</b></span>
}
// Số đang gọi, câu hô và mấy số vừa ra.
export function Now({ called, part, rich, children }) {
  const n = called.at(-1)
  return <div className="loto-now">
    <div className="loto-main" key={n}>{n ? <Ball n={n}/> : <span className="loto-ball wait">?</span>}</div>
    <div className="loto-say">
      <p role="status" aria-live="polite">{n ? callText(n, rich) : children}</p>
      <div className="loto-last" aria-label="Các số vừa gọi">{called.slice(-6, -1).reverse().map(x => <Ball key={x} n={x} small/>)}</div>
      <div className="loto-bar"><i style={{ transform: `scaleX(${part})` }}/></div>
    </div>
    <span className="loto-count"><b>{called.length}</b>/90</span>
  </div>
}
export function Numbers({ called, title = 'Các số đã gọi', open }) {
  const seen = new Set(called), last = called.at(-1)
  return <details className="loto-numbers" open={open}><summary>{title} · {called.length}/90</summary>
    <div className="loto-board">{Array.from({ length: 90 }, (_, i) => i + 1).map(n =>
      <span key={n} className={(seen.has(n) ? 'on ' : '') + (n === last ? 'last' : '')} aria-label={seen.has(n) ? words(n) + ', đã gọi' : undefined}
        aria-hidden={!seen.has(n)}>{n}</span>)}</div>
  </details>
}
export function VoiceButton({ voice }) {
  if (!voice.ready) return null
  const label = voice.enabled ? 'Tắt giọng gọi số' : 'Bật giọng gọi số'
  return <button type="button" className="sound-toggle" aria-label={label} title={label} aria-pressed={voice.enabled} onClick={voice.toggle}>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>{!voice.enabled && <path d="M4 4l16 16"/>}</svg>
  </button>
}
