import React, { useEffect, useRef, useState } from 'react'
import { shipRequest } from './api'

const categories = {room:'Hai người',bot:'Đấu máy'}

export default function Ranking({mode='room'}) {
  const ref = useRef(null)
  const [filter,setFilter] = useState(null)
  const [rows,setRows] = useState(null)
  const [error,setError] = useState(false)
  function select(next) {
    if (next===filter) return
    setRows(null)
    setError(false)
    setFilter(next)
  }
  useEffect(()=>{
    if (!filter) return
    let current = true
    shipRequest('ranking/'+filter).then(data=>{if (current) setRows(data)}).catch(()=>{if (current) setError(true)})
    return ()=>{current=false}
  },[filter])
  const mine = rows?.find(row=>row.mine)
  return <>
    <button className="wide" onClick={()=>{select(mode);ref.current.showModal()}}>Bảng xếp hạng</button>
    <dialog className="ship-ranks" ref={ref} aria-label="Bảng xếp hạng Bắn tàu" onClose={()=>select(null)}>
      <button className="ship-close" aria-label="Đóng bảng xếp hạng" onClick={()=>ref.current.close()}>×</button>
      <h2>Bảng xếp hạng</h2>
      <div className="ship-actions">{Object.entries(categories).map(([key,label])=>
        <button key={key} className={filter===key ? 'main' : ''} aria-pressed={filter===key} onClick={()=>select(key)}>{label}</button>)}</div>
      {error ? <p role="alert">Không tải được bảng xếp hạng. Hãy thử mở lại.</p> : !rows ? <p>Đang tải…</p> :
        !rows.length ? <p>Chưa có trận nào hoàn thành ở mục này.</p> : <>
          <p>{mine ? 'Bạn đang hạng '+mine.position+' với '+mine.points+' điểm.' : 'Bạn chưa có kết quả ở mục này.'} Mỗi trận thắng được 3 điểm.</p>
          <table>
            <thead><tr><th>Hạng</th><th>Người chơi</th><th>Thắng</th><th>Thua</th><th>Điểm</th></tr></thead>
            <tbody>{rows.map((row,i)=><tr key={i} className={row.mine ? 'mine' : ''}>
              <td>{row.position}</td><td>{row.name}{!!row.guest && ' (khách)'}</td><td>{row.wins}</td><td>{row.losses}</td><td>{row.points}</td>
            </tr>)}</tbody>
          </table>
        </>}
    </dialog>
  </>
}
