import React, { useRef } from 'react'

// A button that opens a dialog. `onToggle` hears both opening and closing.
export default function Dialog({ title, label, className = '', onToggle, children }) {
  const ref = useRef(null)
  return (
    <>
      <button type="button" className={`ludo-reset-btn ${className}`} onClick={() => { onToggle?.(true); ref.current.showModal() }}>{label}</button>
      <dialog className="ludo-dialog" ref={ref} aria-label={title} onClose={() => onToggle?.(false)}>
        <button type="button" className="ludo-close" aria-label="Đóng" onClick={() => ref.current.close()}>×</button>
        <h2>{title}</h2>
        {children}
      </dialog>
    </>
  )
}
