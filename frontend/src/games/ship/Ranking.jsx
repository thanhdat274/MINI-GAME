import React, { useEffect, useRef, useState } from 'react'
import { shipRequest } from './api'
import { Badge } from './Profile'
import { winPoints } from './progress.mjs'

const categories = {room:'Hai người',bot:'Đấu máy'}

export default function Ranking({mode='room'}) {
  const ref = useRef(null)
  const [filter,setFilter] = useState(null)
  const [weekly,setWeekly] = useState(true)
  const [rows,setRows] = useState(null)
  const [error,setError] = useState(false)
  function select(next,week=weekly) {
    if (next===filter && week===weekly) return
    setWeekly(week)
    setRows(null)
    setError(false)
    setFilter(next)
  }
  useEffect(()=>{
    if (!filter) return
    let current = true
    shipRequest('ranking/'+filter+(weekly ? '-week' : '')).then(data=>{if (current) setRows(data)}).catch(()=>{if (current) setError(true)})
    return ()=>{current=false}
  },[filter,weekly])
  const mine = rows?.find(row=>row.mine)
  return <>
    <button className="wide" onClick={()=>{select(mode);ref.current.showModal()}}>Bảng xếp hạng</button>
    <dialog className="ship-ranks" ref={ref} aria-label="Bảng xếp hạng Bắn tàu" onClose={()=>select(null)}>
      <button className="ship-close" aria-label="Đóng bảng xếp hạng" onClick={()=>ref.current.close()}>×</button>
      <h2>Bảng xếp hạng</h2>
      <div className="ship-actions">{Object.entries(categories).map(([key,label])=>
        <button key={key} className={filter===key ? 'main' : ''} aria-pressed={filter===key} onClick={()=>select(key)}>{label}</button>)}</div>
      <div className="ship-actions">{[[true,'Tuần này'],[false,'Tất cả']].map(([week,label])=>
        <button key={label} className={weekly===week ? 'main' : ''} aria-pressed={weekly===week} onClick={()=>select(filter,week)}>{label}</button>)}</div>
      <p>{filter==='bot' ? `Thắng máy Dễ được ${winPoints.easy} điểm, Vừa ${winPoints.normal}, Khó ${winPoints.hard}.` : `Mỗi trận thắng được ${winPoints.room} điểm.`}
        {weekly && ' Bảng tuần bắt đầu lại vào thứ Hai.'}</p>
      {error ? <p role="alert">Không tải được bảng xếp hạng. Hãy thử mở lại.</p> : !rows ? <p>Đang tải…</p> :
        !rows.length ? <p>Chưa có trận nào hoàn thành ở mục này.</p> : <>
          <p>{mine ? 'Bạn đang hạng '+mine.position+' với '+mine.points+' điểm.' : 'Bạn chưa có kết quả ở mục này.'}</p>
          <table>
            <thead><tr><th>Hạng</th><th>Người chơi</th><th>Thắng</th><th>Thua</th><th>Điểm</th></tr></thead>
            <tbody>{rows.map((row,i)=><tr key={i} className={row.mine ? 'mine' : ''}>
              <td>{row.position}</td><td><Badge points={row.career}/> {row.name}{!!row.guest && ' (khách)'}</td><td>{row.wins}</td><td>{row.losses}</td><td>{row.points}</td>
            </tr>)}</tbody>
          </table>
        </>}
    </dialog>
  </>
}
