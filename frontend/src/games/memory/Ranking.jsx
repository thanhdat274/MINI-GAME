import React, { useEffect, useState, useRef } from 'react'
import { levels, trios } from './pictures'
import { clock, memoryRequest } from './scores'

export default function Ranking({ size, group = 2 }) {
  const ref = useRef(null), trio = group === 3
  const [level,setLevel] = useState(null)
  const [rows,setRows] = useState(null)
  const [error,setError] = useState('')
  function select(n) {
    setRows(null)
    setError('')
    setLevel(n)
  }
  useEffect(() => {
    if (!level) return
    let current = true
    memoryRequest('ranking/' + (trio ? 300 + level : level))
      .then(data => { if (current) setRows(data) })
      .catch(err => { if (current) setError(err.message) })
    return () => { current = false }
  }, [level])

  const mine = rows?.find(row => row.mine)
  return <>
    <button className="rank-open" onClick={() => { select(size); ref.current.showModal() }}>🏆 Bảng xếp hạng</button>
    <dialog className="ranking" ref={ref} onClose={() => select(null)} aria-label="Bảng xếp hạng Lật ảnh">
      <button className="dismiss" aria-label="Đóng bảng xếp hạng" onClick={() => ref.current.close()}>×</button>
      <small>LẬT ẢNH{trio && ' · BỘ BA'} · TOP 10</small>
      <h2>Bảng xếp hạng</h2>
      <div className="row">
        {(trio ? trios : levels).map(n => <button key={n} aria-pressed={level===n}
          onClick={() => level !== n && select(n)}>{n} {trio ? 'bộ' : 'cặp'}</button>)}
      </div>
      <p>Ít lượt hơn xếp trên. Nếu bằng lượt, ai nhanh hơn sẽ xếp trên.</p>
      {error ? <p role="alert">{error}</p> : !rows ? <p>Đang tải…</p> : !rows.length ?
        <p>Chưa có kết quả. Hãy hoàn thành ván đầu tiên!</p> :
        <table>
          <thead><tr><th>Hạng</th><th>Người chơi</th><th>Lượt</th><th>Thời gian</th></tr></thead>
          <tbody>{rows.map((row,i) =>
            <tr key={i} className={row.mine ? 'mine' : ''}>
              <td>{row.position}</td>
              <td>{row.name}{!!row.mine && <em>Bạn</em>}</td>
              <td>{row.turns}</td><td>{clock(row.seconds)}</td>
            </tr>)}</tbody>
        </table>}
      {!!rows?.length && <p>{mine ? 'Thứ hạng của bạn · #' + mine.position : 'Bạn chưa có thành tích ở mức này.'}</p>}
    </dialog>
  </>
}
