import React, { useLayoutEffect, useRef } from 'react'

// Thanh thời gian tự rút bằng transform, trình duyệt chạy hết nên game không phải vẽ lại nhiều lần mỗi giây.
// `end` là mốc hết giờ theo performance.now(), `total` là số mili giây khi thanh đầy.
export default function TimeBar({ end, total, color }) {
  const bar = useRef(null)
  useLayoutEffect(() => {
    const left = Math.max(0, end - performance.now())
    const run = bar.current.animate(
      [{ transform: `translateX(${Math.min(1, left / total) * 100 - 100}%)` }, { transform: 'translateX(-100%)' }],
      { delay: Math.max(0, left - total), duration: Math.min(left, total), fill: 'both' })
    return () => run.cancel()
  }, [end, total])
  return <i ref={bar} style={{ width: '100%', background: color }}/>
}
