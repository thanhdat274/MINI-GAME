import React, { useRef, useState } from 'react'
import ModeButton from '../ModeButton'
import { askUser } from '../ask'
import GameSelect from './GameSelect'
import './maker.css'

const keys = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }

// Bảng vẽ theo ô, dùng chung cho các game cho người chơi tự vẽ đường.
// `paint(draft, cell, tool, { first, on })` trả về bản vẽ mới, `has(draft, cell, tool)` cho biết ô đã có món đó chưa.
export default function Maker({ title, cols, rows, draft, change, paint, has, tools, themes, empty, wrong, ready, tryLabel = '▶ Chạy thử', test, leave, children }) {
  const [tool, pick] = useState(tools[0][0]), [past, keep] = useState([]), [cursor, move] = useState(null)
  const stroke = useRef(null), latest = useRef(draft)
  latest.current = draft
  function put(cell, first) {
    const next = paint(latest.current, cell, tool, { first, on: stroke.current.on })
    if (next !== latest.current) { latest.current = next; change(next) }
  }
  function begin(cell) {
    keep(list => [...list.slice(-40), draft])
    stroke.current = { on: !has(draft, cell, tool), cell }
    put(cell, true)
  }
  const under = e => {
    const box = e.currentTarget.getBoundingClientRect(), x = Math.floor((e.clientX - box.left) / box.width * cols), y = Math.floor((e.clientY - box.top) / box.height * rows)
    return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : x + y * cols
  }
  function key(e) {
    if (keys[e.key]) {
      e.preventDefault()
      const from = cursor ?? 0, x = from % cols + keys[e.key][0], y = Math.floor(from / cols) + keys[e.key][1]
      move(cursor === null || x < 0 || y < 0 || x >= cols || y >= rows ? from : x + y * cols)
    } else if ((e.key === ' ' || e.key === 'Enter') && cursor !== null) { e.preventDefault(); begin(cursor); stroke.current = null }
  }
  const back = () => { change(past.at(-1)); keep(past.slice(0, -1)) }
  async function clear() {
    if (!await askUser('Xóa hết để vẽ lại từ bảng trống?')) return
    keep(list => [...list, draft]); change(empty(draft))
  }
  return <main className="mk" style={{ '--cols': cols, '--rows': rows, '--tools': tools.length === 6 ? 3 : 5 }}>
    <div className="mk-board">
      <svg viewBox={`0 0 ${cols} ${rows}`} role="application" tabIndex="0" aria-label={'Bảng vẽ' + (cursor === null ? '' : ', hàng ' + (Math.floor(cursor / cols) + 1) + ' cột ' + (cursor % cols + 1))}
        onKeyDown={key} onBlur={() => move(null)}
        onPointerDown={e => {
          if (e.button) return
          const cell = under(e)
          move(null)
          if (cell < 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          begin(cell)
        }}
        onPointerMove={e => { const cell = stroke.current ? under(e) : -1; if (cell >= 0 && cell !== stroke.current.cell) { stroke.current.cell = cell; put(cell, false) } }}
        onPointerUp={() => { stroke.current = null }} onPointerCancel={() => { stroke.current = null }}>
        {children}
        {cursor !== null && <rect x={cursor % cols + .04} y={Math.floor(cursor / cols) + .04} width=".92" height=".92" fill="none" stroke="#ff2e3d" strokeWidth=".08"/>}
      </svg>
    </div>
    <section className="mk-side">
      <h1>{title}</h1>
      <p className="mk-note" role="status">{wrong || ready}</p>
      <div className="mk-tools" role="group" aria-label="Món để vẽ">{tools.map(([id, icon, name]) =>
        <button type="button" key={id} aria-pressed={tool === id} onClick={() => pick(id)}><span aria-hidden="true">{icon}</span>{name}</button>)}</div>
      <div className="mk-row">
        <GameSelect ariaLabel="Cảnh" value={draft.theme} options={themes.map((name, i) => [i, name])} onChange={theme => change({ ...draft, theme })}/>
        <button type="button" disabled={!past.length} onClick={back}>↶ Lùi</button>
        <button type="button" onClick={clear}>Vẽ lại</button>
      </div>
      <button type="button" className="primary mk-try" disabled={Boolean(wrong)} onClick={test}>{tryLabel}</button>
      <ModeButton onClick={leave}>⚙ Đổi chế độ</ModeButton>
    </section>
  </main>
}

// Nút gửi link và câu báo sau khi người vẽ đã tự qua được đường của mình.
export function Share({ send }) {
  const [sent, tell] = useState('')
  return <div className="mk-share">
    <button type="button" className="primary" onClick={async () => tell(await send())}>🔗 Gửi link đố bạn</button>
    {sent && (sent.startsWith('http') ? <input readOnly aria-label="Link đường chơi" value={sent} onFocus={e => e.target.select()}/> : <p role="status">{sent}</p>)}
  </div>
}
