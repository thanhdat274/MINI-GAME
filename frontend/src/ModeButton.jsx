import React, { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import './modeButton.css'

// Chỗ đặt nút trên thanh đầu trang, ngay sau nút Về kho.
export const ModeSlot = () => <span id="mode-slot"/>

// Nút Đổi chế độ hoặc Rời phòng. Đặt ở đâu trong game cũng được, nút luôn hiện trên thanh đầu trang
// nên mọi game cùng một vị trí, một cỡ. Phần sau dấu · (ví dụ "Đấu máy · Khó") hiện cạnh tên game.
export default function ModeButton({ children = 'Đổi chế độ', onClick, ...props }) {
  const [place, setPlace] = useState()
  useLayoutEffect(() => setPlace([document.getElementById('mode-slot'), document.getElementById('mode-detail')]), [])
  if (!place) return null
  const [label, ...detail] = React.Children.toArray(children).join('').trim().split(' · ')
  const name = label.replace(/^[⚙✎←]\s*/u, ''), about = detail.join(' · ')
  const icon = /^(Rời|Tạm rời|Thôi)/.test(name) ? '⏏' : /^Sửa/.test(name) ? '✎' : '⚙'
  const button = <button {...props} type="button" className="mode-top" title={about ? name + ' (' + about + ')' : name} onClick={event => {
    // Bấm chuột xong thì bỏ chọn nút, để phím cách trong ván không bấm lại nó.
    if (event.detail) event.currentTarget.blur()
    onClick?.(event)
  }}><b aria-hidden="true">{icon}</b><span>{name}</span></button>
  const [slot, caption] = place
  return <>{slot ? createPortal(button, slot) : button}{about && caption && createPortal(' · ' + about, caption)}</>
}
