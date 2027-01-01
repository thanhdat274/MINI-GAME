import React, { useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { Box, Goal, Wall, Worker } from './art'
import { blank, has, isEdge, problem, put } from './draft.mjs'

const tools = [['wall', 'Tường'], ['goal', 'Chỗ đặt'], ['box', 'Thùng'], ['man', 'Người'], ['floor', 'Xóa ô']]
const pictures = { wall: Wall, goal: Goal, box: Box, man: Worker }
const keys = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }

// Bảng vẽ màn. Kéo tay để vẽ tường, chạm từng ô để đặt thùng, chỗ đặt và người.
export default function Maker({ draft, change, test, leave }) {
  const { cols, rows, cells } = draft
  const [tool, pick] = useState('wall'), [past, keep] = useState([]), [cursor, move] = useState(null)
  const stroke = useRef(null)
  const wrong = problem(draft)
  function paint(cell, on) {
    const next = put(draft, cell, tool, on)
    if (next !== draft) change(next)
  }
  function begin(cell) {
    if (isEdge(draft, cell)) return
    keep(list => [...list.slice(-40), draft])
    const on = tool === 'floor' || !has(cells[cell], tool)
    paint(cell, on)
    return on
  }
  const under = e => {
    const box = e.currentTarget.getBoundingClientRect(), x = Math.floor((e.clientX - box.left) / box.width * cols), y = Math.floor((e.clientY - box.top) / box.height * rows)
    return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : x + y * cols
  }
  function key(e) {
    if (keys[e.key]) {
      e.preventDefault()
      const from = cursor ?? cols + 1, x = from % cols + keys[e.key][0], y = Math.floor(from / cols) + keys[e.key][1]
      move(cursor === null ? from : isEdge(draft, x + y * cols) ? from : x + y * cols)
    } else if ((e.key === ' ' || e.key === 'Enter') && cursor !== null) { e.preventDefault(); begin(cursor) }
  }
  async function clear() {
    if (!await askUser('Xóa hết để vẽ lại từ bảng trống?')) return
    keep(list => [...list, draft]); change(blank(cols, rows))
  }
  return <main className="sk-game sk-maker" style={{ '--cols': cols, '--rows': rows }}>
    <section className="sk-side">
      <h1>Tự vẽ màn</h1>
      <p className="sk-note" role="status">{wrong || 'Màn đã hợp lệ. Giải thử một lần để lấy link đố bạn.'}</p>
      <div className="sk-parts" role="group" aria-label="Món để vẽ">{tools.map(([id, name]) => {
        const Picture = pictures[id]
        return <button type="button" key={id} aria-pressed={tool === id} onClick={() => pick(id)}>
          <svg viewBox="0 0 1 1" aria-hidden="true"><rect width="1" height="1" fill="#f3e6cf"/>{Picture ? <Picture/> : <path d="M.25 .25l.5 .5M.75 .25l-.5 .5" stroke="#c23" strokeWidth=".12" strokeLinecap="round"/>}</svg>{name}</button>
      })}</div>
      <div className="sk-tools">
        <button disabled={!past.length} onClick={() => { change(past.at(-1)); keep(past.slice(0, -1)) }}>↶ Lùi</button>
        <button onClick={clear}>Vẽ lại</button>
      </div>
      <button className="primary sk-try" disabled={Boolean(wrong)} onClick={test}>▶ Giải thử</button>
      <ModeButton onClick={leave}>⚙ Đổi chế độ</ModeButton>
      <p className="sk-keys">Kéo chuột để vẽ tường liền nhau. Chạm lại một món để gỡ. Bàn phím: chọn bảng, mũi tên và dấu cách.</p>
    </section>
    <div className="sk-board">
      <svg viewBox={`0 0 ${cols} ${rows}`} role="application" tabIndex="0" aria-label={'Bảng vẽ' + (cursor === null ? '' : ', hàng ' + (Math.floor(cursor / cols) + 1) + ' cột ' + (cursor % cols + 1))}
        onKeyDown={key} onBlur={() => move(null)}
        onPointerDown={e => {
          if (e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          const cell = under(e); move(null)
          if (cell >= 0) stroke.current = begin(cell)
        }}
        onPointerMove={e => { if (stroke.current !== null && stroke.current !== undefined && ['wall', 'floor'].includes(tool)) { const cell = under(e); if (cell >= 0) paint(cell, stroke.current) } }}
        onPointerUp={() => { stroke.current = null }} onPointerCancel={() => { stroke.current = null }}>
        {[...cells].map((c, i) => <g key={i} transform={`translate(${i % cols} ${Math.floor(i / cols)})`}>
          {c === '#' ? <Wall/> : <><rect width="1.01" height="1.01" fill={(i % cols + Math.floor(i / cols)) % 2 ? '#f3e6cf' : '#ead9bb'} stroke="#cdb98f" strokeWidth=".02"/>
            {has(c, 'goal') && <Goal/>}{has(c, 'box') && <Box done={c === '*'}/>}{has(c, 'man') && <Worker/>}</>}
        </g>)}
        {cursor !== null && <rect x={cursor % cols + .04} y={Math.floor(cursor / cols) + .04} width=".92" height=".92" fill="none" stroke="#ff2e3d" strokeWidth=".08"/>}
      </svg>
    </div>
  </main>
}
