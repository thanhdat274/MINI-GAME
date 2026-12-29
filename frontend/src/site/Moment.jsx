import React, { useEffect, useRef, useState } from 'react'

const COUNT = 18
// Lớp hiệu ứng phủ lên mọi thứ, kể cả hộp kết quả, và không chặn thao tác.
export default function Moment() {
  const [shown, setShown] = useState(null)
  const ref = useRef(null)
  useEffect(() => {
    let id = 0, timer
    const open = ({ detail }) => {
      if (document.documentElement.classList.contains('cv-light')||matchMedia('(prefers-reduced-motion:reduce)').matches) return
      clearTimeout(timer)
      setShown({ ...detail, id: ++id })
      timer = setTimeout(() => setShown(null), 1500)
    }
    window.addEventListener('moment', open)
    return () => { clearTimeout(timer); window.removeEventListener('moment', open) }
  }, [])
  useEffect(() => {
    const node = ref.current
    if (!node?.showPopover) return
    node.hidePopover()
    if (shown) node.showPopover()
  }, [shown])
  return <div ref={ref} popover="manual" className="moment" aria-hidden="true">{shown && <div key={shown.id}>
    {Array.from({ length: COUNT }, (_, n) => <i key={n} style={{ '--a': 360 / COUNT * n + 'deg', '--d': 24 + n * 7 % 20 + 'vmin' }}>{shown.burst}</i>)}
    {shown.text && <strong>{shown.icon} {shown.text}</strong>}
  </div>}</div>
}
