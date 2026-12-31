import React, { useEffect, useRef, useState } from 'react'

const categories = {all:'Tổng',room:'Phòng',local:'Cùng máy',easy:'Dễ',medium:'Trung bình',hard:'Khó'}
// Mỗi cỡ bàn xếp hạng riêng.
const boards = [6,8,10]

export default function Ranking({mode='all',size=8}) {
  const ref = useRef(null)
  const [filter,setFilter] = useState(null)
  const [board,setBoard] = useState(size)
  const [rows,setRows] = useState(null)
  const [error,setError] = useState(false)
  function select(next,cells=board) {
    if (next === filter && cells === board) return
    setRows(null)
    setError(false)
    setFilter(next)
    setBoard(cells)
  }
  useEffect(()=>{
    if (!filter) return
    const controller = new AbortController()
    fetch('/api/reversi/ranking/'+filter+(board===8 ? '' : '-'+board),{signal:controller.signal})
      .then(res=>res.ok ? res.json() : Promise.reject())
      .then(data=>{if (!controller.signal.aborted) setRows(data)})
      .catch(()=>{if (!controller.signal.aborted) setError(true)})
    return ()=>controller.abort()
  },[filter,board])

  const mine = rows?.find(row=>row.mine)
  return <>
    <button className="rv-rank-open" onClick={()=>{select(mode,size);ref.current.showModal()}}>🏆 Bảng xếp hạng</button>
    <dialog className="rv-dialog rv-ranks" aria-label="Bảng xếp hạng Cờ lật" ref={ref} onClose={()=>select(null)}>
      <button className="rv-close" aria-label="Đóng bảng xếp hạng" onClick={()=>ref.current.close()}>×</button>
      <small>CỜ LẬT · TOP 10</small>
      <h2>Bảng xếp hạng</h2>
      <div className="rv-filters">{boards.map(n=>
        <button key={n} aria-pressed={board===n} onClick={()=>select(filter,n)}>{n} × {n}</button>)}</div>
      <div className="rv-filters">{Object.entries(categories).map(([key,label])=>
        <button key={key} aria-pressed={filter===key} onClick={()=>select(key)}>{label}</button>)}</div>
      <p>Thắng +3 · Hòa +1 · Thua +0</p>
      {error ? <p role="alert">Không tải được bảng xếp hạng. Hãy thử mở lại.</p> :
        !rows ? <p>Đang tải…</p> : rows.length===0 ? <p>Chưa có trận nào hoàn thành ở mục này.</p> : <>
          {mine ? <div className="rv-mine">
            <strong>Hạng #{mine.position} · {mine.points} điểm</strong>
            <div>{mine.games} trận · {mine.wins} thắng · {mine.losses} thua · {mine.draws} hòa</div>
          </div> : <p>Bạn chưa có kết quả ở mục này.</p>}
          <table>
            <thead><tr><th>#</th><th>Người chơi</th><th>Thắng</th><th>Thua</th><th>Hòa</th><th>Điểm</th></tr></thead>
            <tbody>{rows.map((row,i)=><tr key={i} className={row.mine?'mine':''}>
              <td>{row.position}</td>
              <td>{row.name}{!!row.mine && <em>Bạn</em>}</td>
              <td>{row.wins}</td><td>{row.losses}</td><td>{row.draws}</td><td><b>{row.points}</b></td>
            </tr>)}</tbody>
          </table>
          <p>Khi bằng điểm, ưu tiên nhiều trận thắng hơn, rồi ít trận thua hơn.</p>
        </>}
    </dialog>
  </>
}
