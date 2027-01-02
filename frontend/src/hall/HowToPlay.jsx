import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import {Trail,useTrail} from './Trail'
import { Extras, guides } from './guides'

function emitModal(open) {
  window.dispatchEvent(new CustomEvent('choivui:modal', { detail: { open, source: 'how-to-play' } }))
}

// Đọc luật ngay trong ván, không phải rời trang.
export default function HowToPlay({ id, small }) {
  const dialog = useRef(null)
  const openedRef = useRef(false)
  const { cover, name, goal, steps, figure, caption, extras, tips, score } = guides.find(guide => guide.id === id)

  const trail=useTrail(id,cover)
  useEffect(() => () => {
    if (openedRef.current) {
      openedRef.current = false
      emitModal(false)
    }
  }, [])

  function openDialog() {
    if (!dialog.current || dialog.current.open) return
    dialog.current.showModal()
    openedRef.current = true
    emitModal(true)
  }

  function handleClose() {
    if (openedRef.current) {
      openedRef.current = false
      emitModal(false)
    }
  }

  return <>
    <button type="button" className={'how-open' + (small ? ' small' : '')} aria-haspopup="dialog" aria-label="Cách chơi" title={trail.active?.goal||"Cách chơi và thử thách"}
      onClick={openDialog}>{small ? '?' : <><b aria-hidden="true">{trail.active?(trail.data.timed&&!trail.remaining?"⌛":"🏅"):"?"}</b><span>{trail.active&&trail.data.timed?Math.floor(trail.remaining/60)+":"+String(trail.remaining%60).padStart(2,"0"):"Cách chơi"}</span></>}</button>
    {createPortal(<dialog className="how-to guide" ref={dialog} aria-label={'Cách chơi ' + name}
      onClose={handleClose}
      onKeyDown={e => e.stopPropagation() /* Phím tắt của ván không chạy khi đang đọc. */}
      onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <div>
        <div className="how-head"><h2>{name}</h2>
          <button type="button" aria-label="Đóng" onClick={() => dialog.current.close()}>×</button></div>
        <p className="guide-goal"><strong>Mục tiêu:</strong> {goal}</p>
        <Trail key={id} trail={trail} close={()=>dialog.current.close()}/>
        <ol className="guide-steps">{steps.map(step => <li key={step}>{step}</li>)}</ol>
        <figure>{figure}<figcaption>{caption}</figcaption></figure>
        <Extras list={extras}/>
        <h3>Mẹo</h3>
        <ul>{tips.map(tip => <li key={tip}>{tip}</li>)}</ul>
        <h3>Tính điểm</h3>
        <p>{score}</p>
        <p className="how-note">Chế độ chơi đơn tự tạm dừng khi hỗ trợ; phòng online vẫn tiếp tục trong lúc bạn đọc.</p>
      </div>
    </dialog>, document.body)}
  </>
}
