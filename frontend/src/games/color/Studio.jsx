import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import Board, { drawPicture } from './Board'
import { colorAt, hint, nextColor, region, remaining, total } from './rules.mjs'

const dark = hex => {
  const n = parseInt(hex.slice(1), 16)
  return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 < 140
}
function download(pic) {
  const canvas = document.createElement('canvas')
  drawPicture(canvas, pic, Math.floor(960 / pic.size))
  canvas.toBlob(blob => {
    const link = document.createElement('a'), url = URL.createObjectURL(blob)
    link.href = url
    link.download = 'to-mau-' + pic.id + '.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  })
}

// Bàn làm việc dùng chung cho mọi chế độ: tranh, bảng màu và dụng cụ.
// onPaint(các ô, màu) trả về "ok", "miss" hoặc "skip".
export default function Studio({ pic, board, sound, onPaint, onHint, top, note, result, cover, bucket, highlight = true, strict, owners, locked, exit }) {
  const [color, pick] = useState(1), [tool, setTool] = useState('brush'), [mark, setMark] = useState(null)
  const paper = useRef(null), stroke = useRef(null), quiet = useRef(0), timer = useRef(0)
  const left = remaining(pic, board), rest = left.reduce((a, b) => a + b, 0), done = Boolean(result)
  const active = left[color - 1] ? color : nextColor(left, color) || color
  const latest = useRef({})
  latest.current = { active, tool, board, locked, left }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { pick(1); setTool('brush'); setMark(null) }, [pic.id])
  // Màu vừa tô hết thì báo và nhảy sang màu kế.
  const before = useRef(left)
  useEffect(() => {
    if (!done && rest && left.some((n, i) => !n && before.current[i])) sound.play('match')
    before.current = left
    if (active !== color) pick(active)
  }, [board])

  function show(kind, cell) {
    clearTimeout(timer.current)
    setMark({ kind, cell })
    timer.current = setTimeout(() => setMark(null), kind === 'miss' ? 600 : 2500)
  }
  function onCell(i, first) {
    const now = latest.current
    if (now.locked || done) return false
    if (first) stroke.current = now.active
    const paintColor = stroke.current ?? now.active
    if (!first && !strict && colorAt(pic, i) !== paintColor) return
    const cells = now.tool === 'bucket' && colorAt(pic, i) === paintColor ? region(pic, now.board, i) : [i]
    if (!cells.length) return
    const status = onPaint(cells, paintColor)
    if (status === 'miss') { show('miss', i); sound.play('miss'); return false }
    if (status === 'stop') return false
    if (status === 'ok' && performance.now() - quiet.current > 70) { quiet.current = performance.now(); sound.play('flip') }
  }
  function help() {
    const at = hint(pic, board, active, paper.current.center())
    if (at < 0) return
    paper.current.show(at)
    show('hint', at)
    onHint?.()
  }
  // Phím số chọn màu, B/G/H chọn cọ, đổ màu, gợi ý.
  const typed = useRef({ text: '', at: 0 })
  const helpRef = useRef(help); helpRef.current = help
  useEffect(() => {
    function handle(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input,textarea,select') || document.querySelector('dialog[open]')) return
      if (!e.repeat && !done) {
        if (e.code === 'KeyB') { e.preventDefault(); setTool('brush'); return }
        if (e.code === 'KeyG' && bucket) { e.preventDefault(); setTool('bucket'); return }
        if (e.code === 'KeyH' && onHint) { e.preventDefault(); helpRef.current(); return }
      }
      if (!/^\d$/.test(e.key)) return
      const old = typed.current, text = performance.now() - old.at < 700 ? old.text + e.key : e.key
      typed.current = { text, at: performance.now() }
      const n = latest.current.left[+text - 1] ? +text : +e.key
      if (latest.current.left[n - 1]) pick(n)
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [bucket, Boolean(onHint), done])

  return <main className={'tm' + (done ? ' tm-done' : '')}>
    <header className="tm-top">
      <h1>{done || pic.id === 'photo' ? pic.name : 'Tô màu theo số'}</h1>
      <div className="tm-stats">{top}<div>Còn lại<b>{rest}<small> ô</small></b></div></div>
    </header>
    <div className="tm-stage">
      <Board ref={paper} {...{ pic, board, highlight, owners, mark, onCell }} color={active} reveal={done} moving={tool === 'move'} onEnd={() => { stroke.current = null }}
        label={done ? 'Tranh ' + pic.name + ' đã hoàn thành' : 'Tranh tô màu, còn ' + rest + ' trên ' + total(pic) + ' ô. Dùng phím mũi tên để đi, phím cách để tô, phím số để chọn màu.'}/>
      {cover && !done && <div className="tm-cover">{cover}</div>}
    </div>
    <div className="tm-side">
      {done ? <section className="tm-result" role="status">{result}
        <button onClick={() => download(pic)}>⬇ Tải tranh về máy</button></section> : <>
        <div className="tm-palette" role="group" aria-label="Bảng màu">{pic.palette.map((hex, i) =>
          <button key={i} style={{ background: hex, color: dark(hex) ? '#fff' : '#201d35' }} disabled={!left[i]} aria-pressed={active === i + 1}
            aria-label={'Màu ' + (i + 1) + (left[i] ? ', còn ' + left[i] + ' ô' : ', đã xong')} onClick={() => pick(i + 1)}>
            <b>{left[i] ? i + 1 : '✓'}</b><small>{left[i] || 'xong'}</small></button>)}</div>
        <div className="tm-tools" role="group" aria-label="Dụng cụ">
          <button aria-pressed={tool === 'brush'} onClick={() => setTool('brush')}>🖌️<small>Cọ</small></button>
          {bucket && <button aria-pressed={tool === 'bucket'} onClick={() => setTool('bucket')}>🪣<small>Đổ màu</small></button>}
          <button aria-pressed={tool === 'move'} onClick={() => setTool('move')}>✋<small>Kéo</small></button>
          {onHint && <button onClick={help}>💡<small>Tìm ô</small></button>}
          <button aria-label="Thu nhỏ" onClick={() => paper.current.zoom(1 / 1.5)}>➖<small>Thu</small></button>
          <button aria-label="Phóng to" onClick={() => paper.current.zoom(1.5)}>➕<small>Phóng</small></button>
        </div>
        <p className="tm-note" role="status">{note}</p></>}
      <div className="tm-foot"><ModeButton onClick={exit[1]}>{exit[0]}</ModeButton><SoundButton sound={sound}/></div>
    </div>
  </main>
}
