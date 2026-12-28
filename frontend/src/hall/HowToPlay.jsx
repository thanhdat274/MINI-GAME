import React, { useRef } from 'react'
import { createPortal } from 'react-dom'
import { Extras, guides } from './guides'

// Đọc luật ngay trong ván, không phải rời trang.
export default function HowToPlay({ id, small }) {
  const dialog = useRef(null)
  const { name, goal, steps, figure, caption, extras, tips, score } = guides.find(guide => guide.id === id)
  return <>
    <button type="button" className={'how-open' + (small ? ' small' : '')} aria-haspopup="dialog" aria-label="Cách chơi" title="Cách chơi"
      onClick={() => dialog.current.showModal()}>{small ? '?' : <><b aria-hidden="true">?</b> Cách chơi</>}</button>
    {createPortal(<dialog className="how-to guide" ref={dialog} aria-label={'Cách chơi ' + name}
      onKeyDown={e => e.stopPropagation() /* Phím tắt của ván không chạy khi đang đọc. */}
      onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <div>
        <div className="how-head"><h2>{name}</h2>
          <button type="button" aria-label="Đóng" onClick={() => dialog.current.close()}>×</button></div>
        <p className="guide-goal"><strong>Mục tiêu:</strong> {goal}</p>
        <ol className="guide-steps">{steps.map(step => <li key={step}>{step}</li>)}</ol>
        <figure>{figure}<figcaption>{caption}</figcaption></figure>
        <Extras list={extras}/>
        <h3>Mẹo</h3>
        <ul>{tips.map(tip => <li key={tip}>{tip}</li>)}</ul>
        <h3>Tính điểm</h3>
        <p>{score}</p>
        <p className="how-note">Ván vẫn tiếp tục trong lúc bạn đọc.</p>
      </div>
    </dialog>, document.body)}
  </>
}
