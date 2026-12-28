import React, { useEffect, useRef, useState } from 'react'

export default function Ranking() {
  const ref = useRef(null)
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setRows(null)
    setError(false)
    fetch('/api/chess/ranking', { signal: controller.signal })
      .then(res => res.ok ? res.json() : Promise.reject())
      .then(data => { if (!controller.signal.aborted) setRows(data) })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [open])

  const mine = rows?.find(row => row.mine)
  return <>
    <button type="button" className="chess-rank-open" onClick={() => { setOpen(true); ref.current.showModal() }}>Bảng xếp hạng</button>
    <dialog className="chess-ranks" aria-label="Bảng xếp hạng Cờ vua" ref={ref} onClose={() => setOpen(false)}>
      <button type="button" className="chess-close" aria-label="Đóng bảng xếp hạng" onClick={() => ref.current.close()}>×</button>
      <h2>Xếp hạng Cờ vua</h2>
      <p>Tính các ván trong phòng online theo điểm Elo. Ai cũng bắt đầu từ 1200, thắng người mạnh hơn được cộng nhiều hơn.</p>
      {error ? <p role="alert">Không tải được bảng xếp hạng. Hãy đóng rồi mở lại.</p> :
        !rows ? <p>Đang tải…</p> : !rows.length ? <p>Chưa có ván nào được tính điểm. Tạo phòng và mời bạn bè để mở màn.</p> : <>
          <p className="chess-my-rank">{mine ? <>
            <strong>Bạn hạng {mine.position}, Elo {mine.rating}</strong><br/>
            {mine.games} ván: {mine.wins} thắng, {mine.losses} thua, {mine.draws} hòa
          </> : 'Bạn chưa có ván nào được tính điểm.'}</p>
          <table>
            <thead><tr><th>Hạng</th><th>Người chơi</th><th>Thắng</th><th>Thua</th><th>Hòa</th><th>Elo</th></tr></thead>
            <tbody>{rows.map((row, i) => <tr key={i} className={row.mine ? 'mine' : ''}>
              <td>{row.position}</td>
              <td>{row.name}{!!row.guest && <em>Khách</em>}{!!row.mine && <em>Bạn</em>}</td>
              <td>{row.wins}</td><td>{row.losses}</td><td>{row.draws}</td><td><b>{row.rating}</b></td>
            </tr>)}</tbody>
          </table>
        </>}
    </dialog>
  </>
}
