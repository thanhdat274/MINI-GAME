import React, { useEffect, useRef, useState } from 'react'
import { askUser } from '../ask'
import { BLANK, EMPTY, INKS, SIZE, drawLine, fillArea, samplePixels, validPixels } from './avatars.mjs'
import { Pixels } from './Avatar'

const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const TOOLS = [['pen', '✏️ Bút'], ['erase', '🧽 Tẩy'], ['fill', '🪣 Đổ màu']]
const colorName = ink => ink === EMPTY ? 'trống' : INKS.find(([id]) => id === ink)[2]

// Bảng vẽ 16×16: chuột, chạm hoặc phím mũi tên và phím cách.
export default function DrawAvatar({ start, onDone, close }) {
  const dialog = useRef(null), last = useRef(null)
  const [pixels, setPixels] = useState(start || BLANK)
  const [past, setPast] = useState([])
  const [tool, setTool] = useState('pen')
  const [ink, setInk] = useState('a')
  const [cursor, setCursor] = useState(null)
  useEffect(() => { dialog.current.showModal() }, [])

  const remember = () => setPast(old => [...old.slice(-49), pixels])
  const color = tool === 'erase' ? EMPTY : ink
  function begin(at) {
    remember()
    setPixels(tool === 'fill' ? fillArea(pixels, at, ink) : drawLine(pixels, at, at, color))
  }
  function replace(next) {
    if (next === pixels) return
    remember()
    setPixels(next)
  }
  function undo() {
    if (!past.length) return
    setPixels(past.at(-1))
    setPast(past.slice(0, -1))
  }
  const cellOf = event => {
    const box = event.currentTarget.getBoundingClientRect()
    const place = (value, size) => Math.max(0, Math.min(SIZE - 1, Math.floor(value / size * SIZE)))
    return place(event.clientY - box.top, box.height) * SIZE + place(event.clientX - box.left, box.width)
  }
  function down(event) {
    if (event.button || !event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setCursor(null)
    const at = cellOf(event)
    begin(at)
    last.current = tool === 'fill' ? null : at
  }
  function move(event) {
    if (last.current === null || !event.isPrimary) return
    const from = last.current, to = cellOf(event)
    if (from === to) return
    last.current = to
    setPixels(old => drawLine(old, from, to, color))
  }
  const up = () => { last.current = null }
  function key(event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); return undo() }
    const at = cursor ?? 0, step = MOVES[event.key]
    if (step) {
      event.preventDefault()
      const x = at % SIZE + step[0], y = Math.floor(at / SIZE) + step[1]
      setCursor(cursor === null ? 0 : x < 0 || y < 0 || x >= SIZE || y >= SIZE ? at : y * SIZE + x)
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      setCursor(at)
      begin(at)
    }
  }
  const leave = async () => { if (pixels === (start || BLANK) || await askUser('Bỏ tranh đang vẽ?')) close() }

  return <dialog ref={dialog} className="pf-draw" aria-labelledby="pf-draw-title" onCancel={event => { event.preventDefault(); leave() }}>
    <h2 id="pf-draw-title">Vẽ avatar</h2>
    <div className="pf-draw-body">
      <div className="pf-board" role="application" tabIndex={0} aria-label="Bảng vẽ 16 nhân 16 ô. Phím mũi tên để di chuyển, phím cách để tô."
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} onKeyDown={key} onBlur={() => setCursor(null)}>
        <Pixels value={pixels}/>
        {cursor !== null && <i className="pf-cursor" style={{ left: cursor % SIZE / SIZE * 100 + '%', top: Math.floor(cursor / SIZE) / SIZE * 100 + '%' }}/>}
        <b className="sr-only" role="status">{cursor === null ? '' : `Hàng ${Math.floor(cursor / SIZE) + 1}, cột ${cursor % SIZE + 1}, ${colorName(pixels[cursor])}`}</b>
      </div>
      <div className="pf-tools">
        <div className="pf-tool-row" role="group" aria-label="Công cụ">{TOOLS.map(([id, label]) =>
          <button type="button" key={id} aria-pressed={tool === id} onClick={() => setTool(id)}>{label}</button>)}</div>
        <div className="pf-inks" role="group" aria-label="Màu vẽ">{INKS.map(([id, hex, name]) =>
          <button type="button" key={id} aria-label={name} title={name} aria-pressed={tool !== 'erase' && ink === id} style={{ background: hex }}
            onClick={() => { setInk(id); if (tool === 'erase') setTool('pen') }}/>)}</div>
        <div className="pf-tool-row">
          <button type="button" disabled={!past.length} onClick={undo}>↩ Hoàn tác</button>
          <button type="button" disabled={pixels === BLANK} onClick={() => replace(BLANK)}>🗑 Xóa hết</button>
          <button type="button" onClick={() => replace(samplePixels())}>🎲 Mẫu</button>
        </div>
      </div>
    </div>
    <div className="row"><button type="button" onClick={leave}>Hủy</button><button type="button" className="primary" disabled={!validPixels(pixels)} onClick={() => onDone(pixels)}>Dùng avatar này</button></div>
  </dialog>
}
